import { StepBuildContext, StepBuildOutput } from './types';
import { buildReflexiveGustarStep } from './pronounsCommands/reflexiveGustarSteps';
import { buildObjectPronounStep } from './pronounsCommands/objectPronounSteps';
import { buildImperativeCommandStep } from './pronounsCommands/imperativeCommandSteps';

export function buildPronounsCommandsStep(ctx: StepBuildContext): StepBuildOutput | null {
  return (
    buildReflexiveGustarStep(ctx) ||
    buildObjectPronounStep(ctx) ||
    buildImperativeCommandStep(ctx)
  );
}
