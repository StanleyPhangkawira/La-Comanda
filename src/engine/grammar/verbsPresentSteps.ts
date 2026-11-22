import { StepBuildContext, StepBuildOutput } from './types';
import { buildPresentSerEstarStep } from './verbsPresent/presentSerEstarSteps';
import { buildPresentRegularStep } from './verbsPresent/presentRegularSteps';
import { buildPresentStemIrregStep } from './verbsPresent/presentStemIrregSteps';

export function buildVerbsPresentStep(ctx: StepBuildContext): StepBuildOutput | null {
  return (
    buildPresentSerEstarStep(ctx) ||
    buildPresentRegularStep(ctx) ||
    buildPresentStemIrregStep(ctx)
  );
}
