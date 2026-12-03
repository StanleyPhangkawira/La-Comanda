import { StepBuildContext, StepBuildOutput } from '../types';
import { buildPluperfectPassiveStep } from './pluperfectPassiveSteps';
import { buildSubjunctivePresentStep } from './subjunctivePresentSteps';

/**
 * Dispatches CEFR B1 grammar steps (Worlds 8–9):
 * - Steps 53–57: Present Subjunctive (formation, WEIRDO, emotions/doubt, impersonal, adverbial)
 * - Steps 58–61: Pluperfect, Impersonal/Passive `se`, True Passive, and Reported Speech
 */
export function buildB1GrammarStep(ctx: StepBuildContext): StepBuildOutput | null {
  if (ctx.stepId >= 53 && ctx.stepId <= 57) {
    return buildSubjunctivePresentStep(ctx);
  }
  if (ctx.stepId >= 58 && ctx.stepId <= 61) {
    return buildPluperfectPassiveStep(ctx);
  }
  return null;
}
