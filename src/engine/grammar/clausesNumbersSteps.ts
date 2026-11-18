import { buildClausesCohesionStep } from './clausesCohesionSteps';
import { buildNumbersTimeQuestionsStep } from './numbersTimeQuestionsSteps';
import { StepBuildContext, StepBuildOutput } from './types';

export function buildClausesNumbersStep(ctx: StepBuildContext): StepBuildOutput | null {
  return buildClausesCohesionStep(ctx) ?? buildNumbersTimeQuestionsStep(ctx);
}
