import { ALMANAC_CATALOG, getVocabItemsForShift } from '../data/vocabCatalog';
import {
  AlmanacDrillInputMode,
  CustomerWeightTier,
  LevelConfig,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  WordSrsRecord,
} from '../types/game';
import {
  buildAlmanacTranslationTicket,
  buildContextualVocabTicket,
  buildTopicTicket,
  buildWordTranslationTicket,
} from './contextualVocab';
import { buildModularMessageCloze } from './messageScenarios';
import {
  pickFreshId,
  ShiftSessionTracker,
  shouldServeMessageNote,
  TableGenerationContext,
} from './shiftSession';
import { getTrapWordCountForLevel, pickRandom } from './spanishHelpers';
import { AnswerValidationResult, validateSpanishAnswer } from './answerValidation';
import {
  attachWordMetadata,
  getWorldAppliedGrammarSteps,
  pickNonRepeatingQuestion,
  resolveMessageNonNoteStep,
  resolveSafeActiveVerbs,
  resolveVocabSeededGrammarStep,
} from './questionGeneratorHelpers';
import { buildReviewShiftQuestion } from './reviewTicketBuilder';
import {
  generateQuestionForStep,
  resolveEffectiveWordSrs,
} from './stepQuestionGenerator';

export type { AnswerValidationResult };
export {
  generateQuestionForStep,
  getTrapWordCountForLevel,
  getWorldAppliedGrammarSteps,
  resolveSafeActiveVerbs,
  validateSpanishAnswer,
};

/**
 * Generates contextual sentence blanks, sentence scrambles, and applied orders
 * targeting a specific Vocab Shift.
 */
export function generateVocabQuestion(
  vocabShift: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wrongQuestions: TicketQuestion[] = [],
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const effectiveSrs = resolveEffectiveWordSrs(wordSrsById, tableCtx);
  return pickNonRepeatingQuestion(
    `vocab_${vocabShift}`,
    () => {
      const built = buildContextualVocabTicket(
        vocabShift,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx,
        wrongQuestions,
        effectiveSrs
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `vocab|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItem ? [targetItem] : []),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

export function generateWordTranslationQuestion(
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  wrongQuestions: TicketQuestion[] = [],
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const effectiveSrs = resolveEffectiveWordSrs(wordSrsById);
  return pickNonRepeatingQuestion(
    `word_tr_${maxShift}`,
    () => {
      const built = buildWordTranslationTicket(
        maxShift,
        focusShift,
        filterMode,
        discoveredWordIds,
        tracker,
        wrongQuestions,
        effectiveSrs
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `word|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItem ? [targetItem] : []),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Generates questions strictly scoped to a chosen conversational TopicDefinition.
 */
export function generateQuestionForTopic(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wrongQuestions: TicketQuestion[] = [],
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const effectiveSrs = resolveEffectiveWordSrs(wordSrsById, tableCtx);
  return pickNonRepeatingQuestion(
    `topic_${topic.topicNumber}`,
    () => {
      const built = buildTopicTicket(
        topic,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx,
        wrongQuestions,
        effectiveSrs
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey:
          built.question.conceptKey || `topic_${topic.topicNumber}|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItem ? [targetItem] : []),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Generates exclusively 1-to-1 Spanish <-> English translation tickets from Almanac word IDs.
 */
export function generateAlmanacTranslationQuestion(
  wordIds: string[],
  inputMode: AlmanacDrillInputMode = 'MIXED',
  tracker?: ShiftSessionTracker
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `almanac_${inputMode}`,
    () => {
      const built = buildAlmanacTranslationTicket(wordIds, inputMode, tracker);
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `almanac|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItem ? [targetItem] : []),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Procedurally composes connected 2–3 sentence Mini-Notes (MESSAGE_CLOZE)
 * across Worlds 2..12.
 */
export function generateMessageClozeQuestion(
  shiftNumber: number,
  worldNumber: number,
  tracker?: ShiftSessionTracker,
  discoveredWordIds: string[] = [],
  wrongQuestions: TicketQuestion[] = []
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `msg_w${worldNumber}_s${shiftNumber}`,
    () => {
      const built = buildModularMessageCloze(
        shiftNumber,
        worldNumber,
        tracker,
        false,
        discoveredWordIds,
        wrongQuestions
      );
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `msg|${built.frameId}`,
      };
      return {
        question: attachWordMetadata(qWithKey),
        frameId: built.frameId,
      };
    },
    tracker
  );
}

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

  // Explicit Weight-1 1-word translation ticket
  if (requestedWeight === 1) {
    return generateWordTranslationQuestion(
      level.levelNumber,
      level.vocabFocusShift,
      filterMode,
      discoveredWordIds,
      tracker,
      wrongQuestions,
      effectiveSrs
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

  // Vocab shifts: mix contextual sentence blanks/scrambles with focus-word-seeded grammar drills
  if (level.type === 'Vocab' && level.vocabFocusShift) {
    const shiftWords = getVocabItemsForShift(level.vocabFocusShift);
    const grammarFriendlyIds = shiftWords
      .filter((w) => w.wordType === 'noun' || w.wordType === 'adjective' || w.wordType === 'verb')
      .map((w) => w.id);

    const canRunSeededGrammar = level.levelNumber >= 2 && grammarFriendlyIds.length > 0;
    const grammarShare = level.primaryStep ? 0.42 : 0.32;

    if (canRunSeededGrammar && Math.random() < grammarShare) {
      const targetWordId =
        pickFreshId(grammarFriendlyIds, tracker) || pickRandom(grammarFriendlyIds);
      const chosenStep = resolveVocabSeededGrammarStep(level);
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

  if (level.vocabFocusShift && Math.random() < 0.25) {
    const shiftWords = getVocabItemsForShift(level.vocabFocusShift);
    const hasUnseen = shiftWords.some((w) => !discoveredWordIds.includes(w.id));
    if (hasUnseen) {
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
  const effectiveStep =
    requestedWeight === 3 && rawEffectiveStep === 40
      ? pickRandom(getWorldAppliedGrammarSteps(level.sector))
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
