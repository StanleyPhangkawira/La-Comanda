import { getActiveCourseId } from '../courses/activeCourse';
import { getCourseVocabCatalog } from '../courses/courseRegistry';
import {
  buildDeMessageCloze,
  buildDeTopicTicket,
  buildDeVocabTicket,
  generateGermanQuestionForLevel,
} from '../courses/de/deQuestionEngine';
import {
  buildJaMessageCloze,
  buildJaTopicTicket,
  buildJaVocabTicket,
  generateJapaneseQuestionForLevel,
} from '../courses/ja/jaQuestionEngine';
import { dedupeChoices } from '../courses/courseSessionHelpers';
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
  getUnlockedGrammarStepsForLevel,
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
  getUnlockedGrammarStepsForLevel,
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
  const activeCourse = getActiveCourseId();
  const effectiveSrs = resolveEffectiveWordSrs(wordSrsById, tableCtx);
  if (activeCourse === 'de') {
    return pickNonRepeatingQuestion(
      `de_vocab_${vocabShift}`,
      () => {
        const question = buildDeVocabTicket(
          vocabShift,
          vocabShift,
          filterMode,
          false,
          discoveredWordIds,
          tracker,
          tableCtx,
          effectiveSrs
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }
  if (activeCourse === 'ja') {
    return pickNonRepeatingQuestion(
      `ja_vocab_${vocabShift}`,
      () => {
        const question = buildJaVocabTicket(
          vocabShift,
          vocabShift,
          filterMode,
          false,
          discoveredWordIds,
          tracker,
          tableCtx,
          effectiveSrs
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }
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
  wordSrsById?: Record<string, WordSrsRecord>,
  partySize?: number
): TicketQuestion {
  const activeCourse = getActiveCourseId();
  const effectiveSrs = resolveEffectiveWordSrs(wordSrsById);
  if (activeCourse === 'de') {
    return pickNonRepeatingQuestion(
      `de_word_tr_${maxShift}`,
      () => {
        const question = buildDeVocabTicket(
          maxShift,
          focusShift,
          filterMode,
          true,
          discoveredWordIds,
          tracker,
          undefined,
          effectiveSrs
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }
  if (activeCourse === 'ja') {
    return pickNonRepeatingQuestion(
      `ja_word_tr_${maxShift}`,
      () => {
        const question = buildJaVocabTicket(
          maxShift,
          focusShift,
          filterMode,
          true,
          discoveredWordIds,
          tracker,
          undefined,
          effectiveSrs
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }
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
        effectiveSrs,
        partySize
      );
      const featuredIds =
        built.question.featuredWordIds && built.question.featuredWordIds.length > 0
          ? built.question.featuredWordIds
          : [built.targetWordId];
      const targetItems = featuredIds
        .map((id) => ALMANAC_CATALOG.find((w) => w.id === id))
        .filter((w): w is NonNullable<typeof w> => Boolean(w));
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `word|${built.targetWordId}`,
      };
      return {
        question: attachWordMetadata(qWithKey, targetItems),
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
  const activeCourse = getActiveCourseId();
  const effectiveSrs = resolveEffectiveWordSrs(wordSrsById, tableCtx);
  if (activeCourse === 'de') {
    return buildDeTopicTicket(topic, filterMode, discoveredWordIds, tracker, tableCtx, effectiveSrs);
  }
  if (activeCourse === 'ja') {
    return buildJaTopicTicket(topic, filterMode, discoveredWordIds, tracker, tableCtx, effectiveSrs);
  }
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
  const activeCourse = getActiveCourseId();
  if (activeCourse !== 'es') {
    return pickNonRepeatingQuestion(
      `almanac_${activeCourse}_${inputMode}`,
      () => {
        const catalog = getCourseVocabCatalog(activeCourse);
        const pool =
          wordIds.length > 0 ? catalog.filter((w) => wordIds.includes(w.id)) : catalog.slice(0, 16);
        const safePool = pool.length > 0 ? pool : catalog.slice(0, 12);
        const freshId = pickFreshId(
          safePool.map((w) => w.id),
          tracker
        );
        const target = (freshId && safePool.find((w) => w.id === freshId)) || pickRandom(safePool);
        const askToTarget = Math.random() < 0.5;
        const useCloze =
          inputMode === 'WRITING_CLOZE' || (inputMode === 'MIXED' && Math.random() < 0.4);
        const sameTypePool = catalog.filter(
          (w) => w.id !== target.id && w.wordType === target.wordType
        );
        const fallbackPool = catalog.filter((w) => w.id !== target.id);
        const distractorSource = sameTypePool.length >= 3 ? sameTypePool : fallbackPool;
        if (askToTarget) {
          const choices = dedupeChoices(
            target.headword,
            distractorSource.sort(() => Math.random() - 0.5).slice(0, 6).map((d) => d.headword)
          );
          const langName = activeCourse === 'de' ? 'German' : 'Japanese';
          const question: TicketQuestion = {
            id: `alm_${activeCourse}_${target.id}_${Date.now()}`,
            stepId: 0,
            stepTitle: `Almanac Drill (${langName})`,
            tableLabel: 'Almanac',
            dishName: target.english,
            inputMode: useCloze ? 'CLOZE' : 'FOUR_CHOICE',
            answerLanguage: 'es',
            isWordTranslation: true,
            englishPrompt: `Translate into ${langName}: "${target.english}"`,
            spanishPrompt: useCloze ? `Translate: "${target.english}" → ___` : `"${target.english}"`,
            correctAnswer: target.headword,
            acceptedAlternatives: target.forms,
            choices: useCloze ? undefined : choices,
            explanation: `${target.headword} = ${target.english}. ${target.exampleEs} (${target.exampleEn})`,
            featuredWordIds: [target.id],
            conceptKey: `almanac_${activeCourse}|${target.id}`,
          };
          return { question, frameId: `alm_${activeCourse}_to_target`, conceptId: target.id };
        }
        const choices = dedupeChoices(
          target.english,
          distractorSource.sort(() => Math.random() - 0.5).slice(0, 6).map((d) => d.english)
        );
        const question: TicketQuestion = {
          id: `alm_${activeCourse}_${target.id}_${Date.now()}`,
          stepId: 0,
          stepTitle: 'Almanac Drill (EN)',
          tableLabel: 'Almanac',
          dishName: target.headword,
          inputMode: useCloze ? 'CLOZE' : 'FOUR_CHOICE',
          answerLanguage: 'en',
          isWordTranslation: true,
          englishPrompt: `Translate into English: ${target.headword}`,
          spanishPrompt: target.headword,
          correctAnswer: target.english,
          choices: useCloze ? undefined : choices,
          explanation: `${target.headword} = ${target.english}. ${target.exampleEs} (${target.exampleEn})`,
          featuredWordIds: [target.id],
          conceptKey: `almanac_${activeCourse}|${target.id}`,
        };
        return { question, frameId: `alm_${activeCourse}_to_en`, conceptId: target.id };
      },
      tracker
    );
  }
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
  const activeCourse = getActiveCourseId();
  if (activeCourse === 'de') {
    return pickNonRepeatingQuestion(
      `de_msg_w${worldNumber}_s${shiftNumber}`,
      () => {
        const question = buildDeMessageCloze(shiftNumber);
        return { question, conceptId: question.conceptKey };
      },
      tracker
    );
  }
  if (activeCourse === 'ja') {
    return pickNonRepeatingQuestion(
      `ja_msg_w${worldNumber}_s${shiftNumber}`,
      () => {
        const question = buildJaMessageCloze(shiftNumber);
        return { question, conceptId: question.conceptKey };
      },
      tracker
    );
  }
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
  const activeCourse = getActiveCourseId();
  if (activeCourse === 'de') {
    return generateGermanQuestionForLevel(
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
  }
  if (activeCourse === 'ja') {
    return generateJapaneseQuestionForLevel(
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
  }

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
    const unseenUnusedFocus = shiftWords.filter(
      (w) => !discoveredWordIds.includes(w.id) && !tracker?.usedConceptIds.has(w.id)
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
    const unseenUnusedFocus = shiftWords.filter(
      (w) => !discoveredWordIds.includes(w.id) && !tracker?.usedConceptIds.has(w.id)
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
