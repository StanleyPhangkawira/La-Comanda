import { buildArticlesCoreStep } from './articlesCoreSteps';
import { buildDeterminersPrepositionsStep } from './determinersPrepositionsSteps';
import { StepBuildContext, StepBuildOutput } from './types';

export function buildArticlesNounsStep(ctx: StepBuildContext): StepBuildOutput | null {
  return buildArticlesCoreStep(ctx) ?? buildDeterminersPrepositionsStep(ctx);
}
