import {
  CustomerWeightTier,
  LevelConfig,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  WordSrsRecord,
} from '../../types/game';
import { pickRandom } from '../../engine/spanishHelpers';
import {
  ShiftSessionTracker,
  shouldServeMessageNote,
  TableGenerationContext,
} from '../../engine/shiftSession';
import { pickNonRepeatingQuestion } from '../../engine/questionGeneratorHelpers';
import {
  pickRecycledWrongQuestion,
  selectCourseReviewTarget,
  selectDueCourseVocab,
} from '../courseSessionHelpers';
import { DE_STEPS } from './deCurriculum';
import { DE_ALMANAC_CATALOG } from './deVocabData';
import {
  buildDeVocabTicket,
  buildDeVocabTicketForTarget,
  unlockedDeVocab,
} from './deVocabFrames';
import { buildDeMessageCloze, buildDeStepTicketCore } from './deGrammarBuilder';

export { getGermanVisualGuideForShift } from './deVisualGuide';
export { buildDeVocabTicket } from './deVocabFrames';
export { buildDeMessageCloze } from './deGrammarBuilder';

export function generateGermanQuestionForStep(
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  levelNumber = 1,
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `de_step_${stepId}`,
    () => {
      const question = buildDeStepTicketCore(stepId, filterMode, levelNumber, tableCtx, wordSrsById);
      return {
        question,
        frameId: `de_s${stepId}_${question.inputMode}`,
        conceptId: question.featuredWordIds?.[0] || question.conceptKey,
      };
    },
    tracker
  );
}

export function buildDeTopicTicket(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `de_topic_${topic.topicNumber}`,
    () => {
      const worldPool = DE_ALMANAC_CATALOG.filter((w) => w.world === topic.sector);
      const pool = worldPool.length >= 4 ? worldPool : DE_ALMANAC_CATALOG.slice(0, 24);
      const target = selectDueCourseVocab(pool, wordSrsById, discoveredWordIds, tracker);
      const question = buildDeVocabTicketForTarget(
        target,
        pool,
        filterMode,
        false,
        tableCtx,
        `${topic.title} (DE)`
      );
      return { question, frameId: `de_topic_${topic.topicNumber}`, conceptId: target.id };
    },
    tracker
  );
}

function buildDeSrsReviewVocabTicket(
  level: LevelConfig,
  filterMode: PracticeFilterMode,
  discoveredWordIds: string[],
  tracker: ShiftSessionTracker | undefined,
  tableCtx: TableGenerationContext | undefined,
  wordSrsById: Record<string, WordSrsRecord> | undefined
): TicketQuestion {
  const allUnlocked = unlockedDeVocab(level.levelNumber);
  const attemptedIds = new Set<string>();
  const titleOverride = level.title.replace(/^Shift \d+\s*·\s*/i, '');

  return pickNonRepeatingQuestion(
    `de_rev_${level.levelNumber}`,
    () => {
      const srsTarget = selectCourseReviewTarget(
        allUnlocked,
        level.levelNumber,
        wordSrsById,
        tracker,
        attemptedIds
      );
      const target =
        srsTarget ||
        selectDueCourseVocab(
          allUnlocked,
          wordSrsById,
          discoveredWordIds,
          tracker,
          level.levelNumber
        );
      attemptedIds.add(target.id);
      const question = buildDeVocabTicketForTarget(
        target,
        allUnlocked,
        filterMode,
        false,
        tableCtx,
        titleOverride
      );
      return { question, conceptId: target.id };
    },
    tracker
  );
}

export function generateGermanQuestionForLevel(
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
  if (requestedWeight === 1) {
    return pickNonRepeatingQuestion(
      `de_w1_${level.levelNumber}`,
      () => {
        const question = buildDeVocabTicket(
          level.levelNumber,
          level.vocabFocusShift,
          filterMode,
          true,
          discoveredWordIds,
          tracker,
          tableCtx,
          wordSrsById
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }

  if (
    requestedWeight === 5 ||
    (requestedWeight === undefined && shouldServeMessageNote(level, tracker, tableCtx))
  ) {
    return pickNonRepeatingQuestion(
      `de_msg_${level.levelNumber}`,
      () => {
        const question = buildDeMessageCloze(level.levelNumber, tableCtx);
        return { question, conceptId: question.conceptKey };
      },
      tracker
    );
  }

  if (level.type === 'Review') {
    if (wrongQuestions.length > 0 && Math.random() < 0.35) {
      const recycled = pickRecycledWrongQuestion(wrongQuestions, tracker, 'de_retry');
      if (recycled) return recycled;
    }
    if (level.legacySteps.length > 0 && Math.random() < 0.4) {
      return generateGermanQuestionForStep(
        pickRandom(level.legacySteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return buildDeSrsReviewVocabTicket(
      level,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      wordSrsById
    );
  }

  if (level.type === 'Message') {
    const chosenStep =
      level.primaryStep ||
      (level.legacySteps.length > 0 ? pickRandom(level.legacySteps) : stepId || 1);
    return generateGermanQuestionForStep(
      chosenStep,
      filterMode,
      level.levelNumber,
      tracker,
      tableCtx,
      wordSrsById
    );
  }

  if (level.type === 'Boss' || level.type === 'Rush') {
    if (wrongQuestions.length > 0 && Math.random() < 0.25) {
      const recycled = pickRecycledWrongQuestion(wrongQuestions, tracker, 'de_boss_retry');
      if (recycled) return recycled;
    }
    const worldSteps =
      level.legacySteps.length > 0
        ? level.legacySteps
        : DE_STEPS.filter((s) => s.sector === level.sector).map((s) => s.stepNumber);
    if (worldSteps.length > 0 && Math.random() < 0.65) {
      return generateGermanQuestionForStep(
        pickRandom(worldSteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return buildDeSrsReviewVocabTicket(
      level,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx,
      wordSrsById
    );
  }

  if (level.type === 'Vocab') {
    if (level.legacySteps.length > 0 && Math.random() < 0.32) {
      return generateGermanQuestionForStep(
        pickRandom(level.legacySteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return pickNonRepeatingQuestion(
      `de_voc_${level.levelNumber}`,
      () => {
        const question = buildDeVocabTicket(
          level.levelNumber,
          level.vocabFocusShift ?? level.levelNumber,
          filterMode,
          false,
          discoveredWordIds,
          tracker,
          tableCtx,
          wordSrsById,
          level.title.replace(/^Shift \d+\s*·\s*/i, '')
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }

  if (level.vocabFocusShift && Math.random() < 0.25) {
    const focusWords = DE_ALMANAC_CATALOG.filter((w) => w.unlockShift === level.vocabFocusShift);
    if (focusWords.some((w) => !discoveredWordIds.includes(w.id))) {
      return pickNonRepeatingQuestion(
        `de_unseen_${level.levelNumber}`,
        () => {
          const question = buildDeVocabTicket(
            level.levelNumber,
            level.vocabFocusShift,
            filterMode,
            false,
            discoveredWordIds,
            tracker,
            tableCtx,
            wordSrsById
          );
          return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
        },
        tracker
      );
    }
  }

  const effectiveStep =
    level.primaryStep ||
    (level.legacySteps.length > 0 ? pickRandom(level.legacySteps) : stepId || 1);
  return generateGermanQuestionForStep(
    effectiveStep,
    filterMode,
    level.levelNumber,
    tracker,
    tableCtx,
    wordSrsById
  );
}
