import { buildB1GrammarStep } from './b1/b1Dispatcher';
import { buildB2GrammarStep } from './b2/b2Dispatcher';
import { buildClausesCohesionStep } from './clausesCohesionSteps';
import { buildNumbersTimeQuestionsStep } from './numbersTimeQuestionsSteps';
import { StepBuildContext, StepBuildOutput } from './types';

export function buildClausesNumbersStep(ctx: StepBuildContext): StepBuildOutput | null {
  if (ctx.stepId >= 53 && ctx.stepId <= 61) {
    return buildB1GrammarStep(ctx);
  }
  if (ctx.stepId >= 62 && ctx.stepId <= 72) {
    return buildB2GrammarStep(ctx);
  }
  return buildClausesCohesionStep(ctx) ?? buildNumbersTimeQuestionsStep(ctx);
}
