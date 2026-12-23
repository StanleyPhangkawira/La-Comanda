import { getActiveCourseId } from '../courses/activeCourse';
import { getVocabItemsForShift } from '../data/vocabCatalog';
import { tryGenerateNonEsLevelQuestion } from './nonEsQuestionDispatch';
import {
  CustomerWeightTier,
  LevelConfig,
  PracticeFilterMode,
  TicketQuestion,
  WordSrsRecord,
} from '../types/game';
import {
  pickFreshId,
  ShiftSessionTracker,
  shouldServeMessageNote,
  TableGenerationContext,
} from './shiftSession';
import { getTrapWordCountForLevel, pickRandom } from './spanishHelpers';
import { AnswerValidationResult, validateSpanishAnswer } from './answerValidation';
import {
  getUnlockedGrammarStepsForLevel,
  getWorldAppliedGrammarSteps,
  resolveMessageNonNoteStep,
  resolveSafeActiveVerbs,
  resolveVocabSeededGrammarStep,
} from './questionGeneratorHelpers';
import { buildReviewShiftQuestion } from './reviewTicketBuilder';
import {
  generateQuestionForStep,
  resolveEffectiveWordSrs,
} from './stepQuestionGenerator';
import {
  generateAlmanacTranslationQuestion,
  generateMessageClozeQuestion,
  generateQuestionForTopic,
  generateVocabQuestion,
  generateWordTranslationQuestion,
} from './vocabTicketDispatch';

export type { AnswerValidationResult };
export {
  generateAlmanacTranslationQuestion,
  generateMessageClozeQuestion,
  generateQuestionForStep,
  generateQuestionForTopic,
  generateVocabQuestion,
  generateWordTranslationQuestion,
  getTrapWordCountForLevel,
  getUnlockedGrammarStepsForLevel,
  getWorldAppliedGrammarSteps,
  resolveSafeActiveVerbs,
  validateSpanishAnswer,
};

/**
 * Unified level-aware ticket generator supporting Vocab, Grammar, Review (SRS),
 * Message Mini-Notes, Rushes, and Bosses across Worlds 1–12.
 */
export function generateQuestionForLevel(
  level: LevelConfig,
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  requestedWeight?: CustomerWeightTier,
  wrongQuestions: TicketQuestion[] = [],
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const activeCourse = getActiveCourseId();
  const nonEs = tryGenerateNonEsLevelQuestion(
    activeCourse,
    level,
    stepId,
    filterMode,
    discoveredWordIds,
    tracker,
    tableCtx,
    requestedWeight,
    wrongQuestions,
    wordSrsById
  );
  if (nonEs) return nonEs;

  const effectiveSrs = resolveEffectiveWordSrs(wordSrsById, tableCtx);

  // Dedicated SRS Review shift branch (routes both W1 and W3 through srsSelector.ts)
  if (level.type === 'Review') {
    return buildReviewShiftQuestion({
      level,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      requestedWeight,
      wrongQuestions,
      wordSrsById: effectiveSrs,
      generateStepTicket: (chosenStep, preferredConceptId) =>
        generateQuestionForStep(
          chosenStep,
          filterMode,
          level.levelNumber,
          level.levelNumber,
          tracker,
          tableCtx,
          preferredConceptId,
          wrongQuestions,
          discoveredWordIds,
          effectiveSrs
        ),
    });
  }

  // Explicit Weight-1 vocab translation ticket (1–2 guests: 1 word, 3–4: 2 words, 5–6: 3 words)
  if (requestedWeight === 1) {
    return generateWordTranslationQuestion(
      level.levelNumber,
      level.vocabFocusShift,
      filterMode,
      discoveredWordIds,
      tracker,
      wrongQuestions,
      effectiveSrs,
      tableCtx?.partySize
    );
  }

  // Explicit Weight-5 Mini-Note or unrequested Message Note check
  if (
    requestedWeight === 5 ||
    (requestedWeight === undefined && shouldServeMessageNote(level, tracker, tableCtx))
  ) {
    return generateMessageClozeQuestion(
      level.levelNumber,
      level.sector,
      tracker,
      discoveredWordIds,
      wrongQuestions
    );
  }

  // Message shifts serving non-W5 tickets: respect primaryStep when present
  if (level.type === 'Message') {
    const chosenStep = resolveMessageNonNoteStep(level);
    return generateQuestionForStep(
      chosenStep,
      filterMode,
      level.levelNumber,
      level.levelNumber,
      tracker,
      tableCtx,
      undefined,
      wrongQuestions,
      discoveredWordIds,
      effectiveSrs
    );
  }

  // Vocab shifts: drain unseen focus words via party-scaled multi-word translations when needed,
  // then mix contextual sentence blanks/scrambles with focus-word-seeded grammar drills
  if (level.type === 'Vocab' && level.vocabFocusShift) {
    const shiftWords = getVocabItemsForShift(level.vocabFocusShift);
    const discoveredSet = discoveredWordIds.length > 0 ? new Set(discoveredWordIds) : null;
    const unseenUnusedFocus = shiftWords.filter(
      (w) => (!discoveredSet || !discoveredSet.has(w.id)) && !tracker?.usedConceptIds.has(w.id)
    );
    // When a larger party (3–6 guests) arrives and multiple unseen shift words remain,
    // use a multi-word vocab translation ticket (2–3 words) so 20+ word shifts fit comfortably
    if ((tableCtx?.partySize ?? 1) >= 3 && unseenUnusedFocus.length >= 2) {
      return generateWordTranslationQuestion(
        level.levelNumber,
        level.vocabFocusShift,
        filterMode,
        discoveredWordIds,
        tracker,
        wrongQuestions,
        effectiveSrs,
        tableCtx?.partySize
      );
    }

    const grammarFriendlyIds = shiftWords
      .filter((w) => w.wordType === 'noun' || w.wordType === 'adjective' || w.wordType === 'verb')
      .map((w) => w.id);

    const seededGrammarStep = resolveVocabSeededGrammarStep(level);
    const canRunSeededGrammar = seededGrammarStep !== null && grammarFriendlyIds.length > 0;
    const grammarShare = unseenUnusedFocus.length > 0 ? 0.2 : level.primaryStep ? 0.42 : 0.32;

    if (canRunSeededGrammar && Math.random() < grammarShare) {
      const targetWordId =
        pickFreshId(grammarFriendlyIds, tracker) || pickRandom(grammarFriendlyIds);
      const chosenStep = seededGrammarStep;
      return generateQuestionForStep(
        chosenStep,
        filterMode,
        level.levelNumber,
        level.levelNumber,
        tracker,
        tableCtx,
        targetWordId,
        wrongQuestions,
        discoveredWordIds,
        effectiveSrs
      );
    }

    return generateVocabQuestion(
      level.vocabFocusShift,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      wrongQuestions,
      effectiveSrs
    );
  }

  if (level.vocabFocusShift) {
    const shiftWords = getVocabItemsForShift(level.vocabFocusShift);
    const discoveredSet = discoveredWordIds.length > 0 ? new Set(discoveredWordIds) : null;
    const unseenUnusedFocus = shiftWords.filter(
      (w) => (!discoveredSet || !discoveredSet.has(w.id)) && !tracker?.usedConceptIds.has(w.id)
    );
    if (unseenUnusedFocus.length > 0) {
      if ((tableCtx?.partySize ?? 1) >= 3 && unseenUnusedFocus.length >= 2) {
        return generateWordTranslationQuestion(
          level.levelNumber,
          level.vocabFocusShift,
          filterMode,
          discoveredWordIds,
          tracker,
          wrongQuestions,
          effectiveSrs,
          tableCtx?.partySize
        );
      }
      return generateVocabQuestion(
        level.vocabFocusShift,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx,
        wrongQuestions,
        effectiveSrs
      );
    }
  }

  const rawEffectiveStep = stepId || level.primaryStep || level.legacySteps[0] || 1;
  const unlockedFallbackSteps = getUnlockedGrammarStepsForLevel(level.levelNumber, level.sector);
  const effectiveStep =
    requestedWeight === 3 && rawEffectiveStep === 40
      ? (unlockedFallbackSteps.length > 0 ? pickRandom(unlockedFallbackSteps) : 1)
      : rawEffectiveStep;
  return generateQuestionForStep(
    effectiveStep,
    filterMode,
    level.levelNumber,
    level.levelNumber,
    tracker,
    tableCtx,
    undefined,
    wrongQuestions,
    discoveredWordIds,
    effectiveSrs
  );
}
