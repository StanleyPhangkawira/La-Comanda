import { getLevelInWorld } from '../data/curriculum/worldScale';
import { ALMANAC_CATALOG } from '../data/vocabCatalog';
import {
  CustomerWeightTier,
  LevelConfig,
  PracticeFilterMode,
  TicketQuestion,
  WordSrsRecord,
} from '../types/game';
import { ShiftSessionTracker, TableGenerationContext } from './shiftSession';
import { pickRandom } from './spanishHelpers';
import { selectSrsReviewWord } from './srsSelector';
import {
  buildContextualVocabForTarget,
  buildWordTranslationForTarget,
} from './vocab/wordTranslationBuilder';
import {
  attachWordMetadata,
  getUnlockedGrammarStepsForLevel,
  pickNonRepeatingQuestion,
} from './questionGeneratorHelpers';

export interface ReviewTicketBuilderArgs {
  level: LevelConfig;
  filterMode: PracticeFilterMode;
  discoveredWordIds: string[];
  tracker?: ShiftSessionTracker;
  tableCtx?: TableGenerationContext;
  requestedWeight?: CustomerWeightTier;
  wrongQuestions: TicketQuestion[];
  wordSrsById?: Record<string, WordSrsRecord>;
  generateStepTicket: (
    stepId: number,
    preferredConceptId?: string
  ) => TicketQuestion;
}

/**
 * Builds an SRS-driven ticket for dedicated `'Review'` shifts (`x8`, `x15`, `x24`, `x30`).
 * - Selects the target word via `selectSrsReviewWord` (respecting 50/50 and 70/30 world mix
 *   policies and strict 4-tier priority ladder).
 * - Weight-1 tickets produce brisk 1-word translation checks anchored on the SRS word.
 * - Weight-3 tickets produce contextual vocab carrier sentences (or Act 2+ grammar carrier
 *   drills seeded with the SRS word on `x15`/`x24`/`x30`).
 */
export function buildReviewShiftQuestion(args: ReviewTicketBuilderArgs): TicketQuestion {
  const {
    level,
    filterMode,
    tracker,
    tableCtx,
    requestedWeight,
    wordSrsById,
    generateStepTicket,
  } = args;

  const currentShift = Math.max(1, level.levelNumber);
  const unlockedCatalog = ALMANAC_CATALOG.filter((item) => item.unlockShift <= currentShift);
  const safeCatalog = unlockedCatalog.length >= 6 ? unlockedCatalog : ALMANAC_CATALOG.slice(0, 12);

  const pickReviewTarget = (extraExclude?: Set<string>) => {
    let exclude = tracker?.usedConceptIds;
    if (extraExclude && extraExclude.size > 0) {
      exclude = new Set(tracker?.usedConceptIds ? Array.from(tracker.usedConceptIds) : []);
      for (const id of extraExclude) exclude.add(id);
    }
    return selectSrsReviewWord(safeCatalog, currentShift, wordSrsById, exclude) || safeCatalog[0];
  };

  // Weight-1 SRS review ticket: brisk 1-word translation anchored on SRS word
  if (requestedWeight === 1) {
    const attemptedIds = new Set<string>();
    return pickNonRepeatingQuestion(
      `review_w1_${currentShift}`,
      () => {
        const target = pickReviewTarget(attemptedIds);
        attemptedIds.add(target.id);
        const built = buildWordTranslationForTarget(
          target,
          safeCatalog,
          currentShift,
          filterMode,
          'SRS Review'
        );
        const qWithKey: TicketQuestion = {
          ...built.question,
          conceptKey: built.question.conceptKey || `srs_word|${target.id}`,
        };
        return {
          question: attachWordMetadata(qWithKey, [target]),
          frameId: built.frameId,
          conceptId: target.id,
        };
      },
      tracker
    );
  }

  // Weight-3 SRS review ticket: contextual vocab carrier or seeded grammar carrier
  const levelInWorld = getLevelInWorld(currentShift);
  const grammarCarrierShare = levelInWorld === 15 ? 0.34 : levelInWorld >= 24 ? 0.25 : 0.15;

  const initialTarget = pickReviewTarget();
  const isGrammarSeedable =
    initialTarget.wordType === 'noun' ||
    initialTarget.wordType === 'adjective' ||
    initialTarget.wordType === 'verb';

  if (isGrammarSeedable && currentShift >= 4 && Math.random() < grammarCarrierShare) {
    const legacyNonNote = level.legacySteps.filter((s) => s !== 40);
    const stepCandidates =
      level.primaryStep && level.primaryStep !== 40
        ? [level.primaryStep, ...legacyNonNote]
        : legacyNonNote.length > 0
        ? legacyNonNote
        : getUnlockedGrammarStepsForLevel(level.levelNumber, level.sector);
    if (stepCandidates.length > 0) {
      const chosenStep = pickRandom(stepCandidates);
      const stepQuestion = generateStepTicket(chosenStep, initialTarget.id);
      return attachWordMetadata(stepQuestion, [initialTarget]);
    }
  }

  const titleLabel =
    levelInWorld === 30
      ? 'SRS Gauntlet · Context'
      : levelInWorld === 24
      ? 'Global Recall · Context'
      : 'SRS Review · Context';

  let usedInitial = false;
  const attemptedIds = new Set<string>();
  return pickNonRepeatingQuestion(
    `review_w3_${currentShift}`,
    () => {
      const target = !usedInitial ? initialTarget : pickReviewTarget(attemptedIds);
      usedInitial = true;
      attemptedIds.add(target.id);
      const built = buildContextualVocabForTarget(
        target,
        currentShift,
        safeCatalog,
        filterMode,
        tracker,
        tableCtx,
        titleLabel
      );
      const qWithKey: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `srs_ctx|${target.id}`,
      };
      return {
        question: attachWordMetadata(qWithKey, [target]),
        frameId: built.frameId,
        conceptId: target.id,
      };
    },
    tracker
  );
}
