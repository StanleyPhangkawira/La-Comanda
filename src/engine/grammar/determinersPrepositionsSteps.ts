import { StepBuildContext, StepBuildOutput } from './types';
import { buildDeterminersStep } from './determinersPrepositions/determinersSteps';
import { buildPrepositionsCoreStep } from './determinersPrepositions/prepositionsCoreSteps';
import { buildPorParaStep } from './determinersPrepositions/porParaSteps';

export function buildDeterminersPrepositionsStep(ctx: StepBuildContext): StepBuildOutput | null {
  return (
    buildDeterminersStep(ctx) ||
    buildPrepositionsCoreStep(ctx) ||
    buildPorParaStep(ctx)
  );
}
