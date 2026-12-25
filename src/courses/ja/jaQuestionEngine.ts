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
import { JA_STEPS } from './jaCurriculum';
import { JA_ALMANAC_CATALOG, JA_VOCAB_ENTRIES } from './jaVocabData';
import {
  buildJaVocabTicket,
  buildJaVocabTicketForEntry,
  findJaEntryForVocabItem,
  unlockedJaEntries,
} from './jaVocabFrames';
import { buildJaMessageCloze, buildJaStepTicketCore } from './jaGrammarBuilder';

export { getJapaneseVisualGuideForShift } from './jaVisualGuide';
export { buildJaVocabTicket } from './jaVocabFrames';
export { buildJaMessageCloze } from './jaGrammarBuilder';

export function generateJapaneseQuestionForStep(
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  levelNumber = 1,
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `ja_step_${stepId}`,
    () => {
      const question = buildJaStepTicketCore(stepId, filterMode, levelNumber, tableCtx, wordSrsById);
      return {
        question,
        frameId: `ja_s${stepId}_${question.inputMode}`,
        conceptId: question.featuredWordIds?.[0] || question.conceptKey,
      };
    },
    tracker
  );
}

export function buildJaTopicTicket(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `ja_topic_${topic.topicNumber}`,
    () => {
      const worldPool = JA_VOCAB_ENTRIES.filter((e) => e.world === topic.sector);
      const pool = worldPool.length >= 4 ? worldPool : JA_VOCAB_ENTRIES.slice(0, 24);
      const target = selectDueCourseVocab(pool, wordSrsById, discoveredWordIds, tracker);
      const question = buildJaVocabTicketForEntry(
        target,
        pool,
        filterMode,
        false,
        tableCtx,
        `${topic.title} (JA)`
      );
      return { question, frameId: `ja_topic_${topic.topicNumber}`, conceptId: target.id };
    },
    tracker
  );
}

function buildJaSrsReviewVocabTicket(
  level: LevelConfig,
  filterMode: PracticeFilterMode,
  discoveredWordIds: string[],
  tracker: ShiftSessionTracker | undefined,
  tableCtx: TableGenerationContext | undefined,
  wordSrsById: Record<string, WordSrsRecord> | undefined
): TicketQuestion {
  const allUnlockedCatalog = JA_ALMANAC_CATALOG.filter((w) => w.unlockShift <= level.levelNumber);
  const safeCatalog =
    allUnlockedCatalog.length >= 6 ? allUnlockedCatalog : JA_ALMANAC_CATALOG.slice(0, 12);
  const allUnlockedEntries = unlockedJaEntries(level.levelNumber);
  const attemptedIds = new Set<string>();
  const titleOverride = level.title.replace(/^Shift \d+\s*·\s*/i, '');

  return pickNonRepeatingQuestion(
    `ja_rev_${level.levelNumber}`,
    () => {
      const srsItem = selectCourseReviewTarget(
        safeCatalog,
        level.levelNumber,
        wordSrsById,
        tracker,
        attemptedIds
      );
      const target =
        (srsItem && findJaEntryForVocabItem(srsItem)) ||
        selectDueCourseVocab(
          allUnlockedEntries,
          wordSrsById,
          discoveredWordIds,
          tracker,
          level.levelNumber
        );
      attemptedIds.add(target.id);
      const question = buildJaVocabTicketForEntry(
        target,
        allUnlockedEntries,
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

export function generateJapaneseQuestionForLevel(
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
      `ja_w1_${level.levelNumber}`,
      () => {
        const question = buildJaVocabTicket(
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
      `ja_msg_${level.levelNumber}`,
      () => {
        const question = buildJaMessageCloze(level.levelNumber, tableCtx);
        return { question, conceptId: question.conceptKey };
      },
      tracker
    );
  }

  if (level.type === 'Review') {
    if (wrongQuestions.length > 0 && Math.random() < 0.35) {
      const recycled = pickRecycledWrongQuestion(wrongQuestions, tracker, 'ja_retry');
      if (recycled) return recycled;
    }
    if (level.legacySteps.length > 0 && Math.random() < 0.4) {
      return generateJapaneseQuestionForStep(
        pickRandom(level.legacySteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return buildJaSrsReviewVocabTicket(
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
    return generateJapaneseQuestionForStep(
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
      const recycled = pickRecycledWrongQuestion(wrongQuestions, tracker, 'ja_boss_retry');
      if (recycled) return recycled;
    }
    const worldSteps =
      level.legacySteps.length > 0
        ? level.legacySteps
        : JA_STEPS.filter((s) => s.sector === level.sector).map((s) => s.stepNumber);
    if (worldSteps.length > 0 && Math.random() < 0.65) {
      return generateJapaneseQuestionForStep(
        pickRandom(worldSteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return buildJaSrsReviewVocabTicket(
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
      return generateJapaneseQuestionForStep(
        pickRandom(level.legacySteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return pickNonRepeatingQuestion(
      `ja_voc_${level.levelNumber}`,
      () => {
        const question = buildJaVocabTicket(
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
    const focusWords = JA_ALMANAC_CATALOG.filter((w) => w.unlockShift === level.vocabFocusShift);
    if (focusWords.some((w) => !discoveredWordIds.includes(w.id))) {
      return pickNonRepeatingQuestion(
        `ja_unseen_${level.levelNumber}`,
        () => {
          const question = buildJaVocabTicket(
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
  return generateJapaneseQuestionForStep(
    effectiveStep,
    filterMode,
    level.levelNumber,
    tracker,
    tableCtx,
    wordSrsById
  );
}
