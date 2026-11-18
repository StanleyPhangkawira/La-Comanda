import { StepBuildContext, StepBuildOutput } from './types';
import { buildVerbsPastFutureStep } from './verbsPastFutureSteps';
import { buildVerbsPresentStep } from './verbsPresentSteps';

export function buildVerbsTenseStep(ctx: StepBuildContext): StepBuildOutput | null {
  return buildVerbsPresentStep(ctx) ?? buildVerbsPastFutureStep(ctx);
}
