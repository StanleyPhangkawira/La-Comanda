import { getActiveCourseId } from '../courses/activeCourse';
import { getLoadedDeCourse, getLoadedJaCourse } from '../courses/courseBundles';
import { DINER_DISH_LABELS } from '../data/lexicon';
import {
  AdjectiveEntry,
  InputMode,
  NounEntry,
  PracticeFilterMode,
  TicketQuestion,
  VerbEntry,
  WordSrsRecord,
} from '../types/game';
import { buildArticlesNounsStep } from './grammar/articlesNounsSteps';
import { buildClausesNumbersStep } from './grammar/clausesNumbersSteps';
import { buildPronounsCommandsStep } from './grammar/pronounsCommandsSteps';
import { StepBuildContext, StepBuildOutput } from './grammar/types';
import { buildVerbsTenseStep } from './grammar/verbsTenseSteps';
import { applyPracticeFilterTransform } from './practiceModeTransforms';
import {
  chooseWeightedInputMode,
  ShiftSessionTracker,
  TableGenerationContext,
} from './shiftSession';
import { pickRandom } from './spanishHelpers';
import { selectSpiralItem } from './spiralSelector';
import { getActiveWordSrsSnapshot } from './srsSelector';
import {
  attachWordMetadata,
  getMaxCampaignVocabShift,
  getStepTitle,
  makeTableLabel,
  pickNonRepeatingQuestion,
  resolveSafeActiveAdjs,
  resolveSafeActiveNouns,
  resolveSafeActiveVerbs,
} from './questionGeneratorHelpers';

export function resolveEffectiveWordSrs(
  explicitWordSrsById?: Record<string, WordSrsRecord>,
  tableCtx?: TableGenerationContext
): Record<string, WordSrsRecord> | undefined {
  if (explicitWordSrsById !== undefined) return explicitWordSrsById;
  const ctxSrs = (tableCtx as { wordSrsById?: Record<string, WordSrsRecord> } | undefined)
    ?.wordSrsById;
  if (ctxSrs !== undefined) return ctxSrs;
  return getActiveWordSrsSnapshot();
}

/**
 * 100% Procedural, modular Spanish grammar & sentence generator across all 72 Curriculum Steps.
 * Scoped to vocabulary unlocked up to `maxVocabShift`.
 */
export function generateQuestionForStep(
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  levelNumber: number = 1,
  maxVocabShift: number = getMaxCampaignVocabShift(),
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  preferredConceptId?: string,
  wrongQuestions: TicketQuestion[] = [],
  discoveredWordIds: string[] = [],
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const activeCourse = getActiveCourseId();
  const effectiveSrs = resolveEffectiveWordSrs(wordSrsById, tableCtx);
  if (activeCourse === 'de') {
    const bundle = getLoadedDeCourse();
    if (bundle) {
      return bundle.generateQuestionForStep(
        stepId,
        filterMode,
        levelNumber,
        tracker,
        tableCtx,
        effectiveSrs
      );
    }
  }
  if (activeCourse === 'ja') {
    const bundle = getLoadedJaCourse();
    if (bundle) {
      return bundle.generateQuestionForStep(
        stepId,
        filterMode,
        levelNumber,
        tracker,
        tableCtx,
        effectiveSrs
      );
    }
  }
  return pickNonRepeatingQuestion(
    `step_${stepId}`,
    () => {
      const qId = `q_${stepId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const tableLabel = makeTableLabel();
      const dishName = pickRandom(DINER_DISH_LABELS);
      const stepTitle = getStepTitle(stepId);

      const activeNouns = resolveSafeActiveNouns(maxVocabShift);
      const activeAdjs = resolveSafeActiveAdjs(maxVocabShift);
      const activeVerbs = resolveSafeActiveVerbs(maxVocabShift);

      const pickNoun = (pool: NounEntry[]): NounEntry => {
        const safePool = pool.length > 0 ? pool : activeNouns;
        return selectSpiralItem(safePool, {
          currentShift: maxVocabShift,
          tracker,
          preferredId: preferredConceptId,
          discoveredWordIds,
          wrongQuestions,
          wordSrsById: effectiveSrs,
        });
      };

      const pickVerb = (pool: VerbEntry[]): VerbEntry => {
        const safePool = pool.length > 0 ? pool : activeVerbs;
        return selectSpiralItem(safePool, {
          currentShift: maxVocabShift,
          tracker,
          preferredId: preferredConceptId,
          discoveredWordIds,
          wrongQuestions,
          wordSrsById: effectiveSrs,
        });
      };

      const pickAdj = (pool: AdjectiveEntry[]): AdjectiveEntry => {
        const safePool = pool.length > 0 ? pool : activeAdjs;
        return selectSpiralItem(safePool, {
          currentShift: maxVocabShift,
          tracker,
          preferredId: preferredConceptId,
          discoveredWordIds,
          wrongQuestions,
          wordSrsById: effectiveSrs,
        });
      };

      const chooseMode = (allowed: InputMode[]): InputMode =>
        chooseWeightedInputMode(allowed, filterMode, tracker, tableCtx);

      const ctx: StepBuildContext = {
        qId,
        stepId,
        stepTitle,
        tableLabel,
        dishName,
        levelNumber,
        maxVocabShift,
        activeNouns,
        activeAdjs,
        activeVerbs,
        pickNoun,
        pickVerb,
        pickAdj,
        chooseMode,
        tracker,
        discoveredWordIds,
        wrongQuestions,
      };

      const built: StepBuildOutput =
        buildArticlesNounsStep(ctx) ||
        buildVerbsTenseStep(ctx) ||
        buildPronounsCommandsStep(ctx) ||
        buildClausesNumbersStep(ctx) ||
        buildClausesNumbersStep({ ...ctx, stepId: 40 })!;

      const resolvedConceptId = preferredConceptId || built.conceptId || built.question.inputMode;
      const questionWithConcept: TicketQuestion = {
        ...built.question,
        conceptKey: built.question.conceptKey || `step_${stepId}|${resolvedConceptId}`,
      };
      const modeAdjustedQuestion = applyPracticeFilterTransform(
        questionWithConcept,
        filterMode
      );

      return {
        question: attachWordMetadata(modeAdjustedQuestion),
        frameId: built.frameId,
        conceptId: resolvedConceptId,
      };
    },
    tracker
  );
}
