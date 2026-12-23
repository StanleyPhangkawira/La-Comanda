import { getActiveCourseId } from '../courses/activeCourse';
import { VOCAB_BY_ID } from '../data/vocabCatalog';
import {
  AlmanacDrillInputMode,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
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
  generateNonEsAlmanacTranslationQuestion,
  tryGenerateNonEsMessageClozeQuestion,
  tryGenerateNonEsTopicQuestion,
  tryGenerateNonEsVocabQuestion,
  tryGenerateNonEsWordTranslationQuestion,
} from './nonEsQuestionDispatch';
import {
  attachWordMetadata,
  pickNonRepeatingQuestion,
} from './questionGeneratorHelpers';
import { ShiftSessionTracker, TableGenerationContext } from './shiftSession';
import { resolveEffectiveWordSrs } from './stepQuestionGenerator';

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
  const nonEs = tryGenerateNonEsVocabQuestion(
    activeCourse,
    vocabShift,
    filterMode,
    discoveredWordIds,
    tracker,
    tableCtx,
    effectiveSrs
  );
  if (nonEs) return nonEs;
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
      const targetItem = VOCAB_BY_ID[built.targetWordId];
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
  const nonEs = tryGenerateNonEsWordTranslationQuestion(
    activeCourse,
    maxShift,
    focusShift,
    filterMode,
    discoveredWordIds,
    tracker,
    effectiveSrs
  );
  if (nonEs) return nonEs;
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
      const targetItems: VocabItem[] = [];
      for (let i = 0; i < featuredIds.length; i++) {
        const item = VOCAB_BY_ID[featuredIds[i]];
        if (item) targetItems.push(item);
      }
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
  const nonEs = tryGenerateNonEsTopicQuestion(
    activeCourse,
    topic,
    filterMode,
    discoveredWordIds,
    tracker,
    tableCtx,
    effectiveSrs
  );
  if (nonEs) return nonEs;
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
      const targetItem = VOCAB_BY_ID[built.targetWordId];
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
    return generateNonEsAlmanacTranslationQuestion(activeCourse, wordIds, inputMode, tracker);
  }
  return pickNonRepeatingQuestion(
    `almanac_${inputMode}`,
    () => {
      const built = buildAlmanacTranslationTicket(wordIds, inputMode, tracker);
      const targetItem = VOCAB_BY_ID[built.targetWordId];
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
  const nonEs = tryGenerateNonEsMessageClozeQuestion(
    activeCourse,
    shiftNumber,
    worldNumber,
    tracker
  );
  if (nonEs) return nonEs;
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
