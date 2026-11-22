import { StepBuildContext, StepBuildOutput } from './types';
import { buildPreteriteStep } from './verbsPastFuture/preteriteSteps';
import { buildImperfectStep } from './verbsPastFuture/imperfectSteps';
import { buildPerfectFutureStep } from './verbsPastFuture/perfectFutureSteps';
import { buildConditionalSubjunctiveStep } from './verbsPastFuture/conditionalSubjunctiveSteps';

export function buildVerbsPastFutureStep(ctx: StepBuildContext): StepBuildOutput | null {
  return (
    buildPerfectFutureStep(ctx) ||
    buildPreteriteStep(ctx) ||
    buildImperfectStep(ctx) ||
    buildConditionalSubjunctiveStep(ctx)
  );
}
