import { StepBuildContext, StepBuildOutput } from '../types';
import { buildB2CompoundRelativesStep } from './b2CompoundRelativesSteps';
import { buildB2RelativesNuanceStep } from './b2RelativesNuanceSteps';
import { buildImperfectSubjunctiveStep } from './imperfectSubjunctiveSteps';

export function buildB2GrammarStep(ctx: StepBuildContext): StepBuildOutput | null {
  if (ctx.stepId < 62 || ctx.stepId > 72) return null;
  return (
    buildImperfectSubjunctiveStep(ctx) ??
    buildB2CompoundRelativesStep(ctx) ??
    buildB2RelativesNuanceStep(ctx)
  );
}
