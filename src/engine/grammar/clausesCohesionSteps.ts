import { StepBuildContext, StepBuildOutput } from './types';
import { buildConnectorCohesionStep } from './clauses/connectorCohesionSteps';
import { buildComparisonConditionStep } from './clauses/comparisonConditionSteps';
import { buildSubjunctiveClauseStep } from './clauses/subjunctiveClauseSteps';
import { buildRelativeClauseStep } from './clauses/relativeClauseSteps';

export function buildClausesCohesionStep(ctx: StepBuildContext): StepBuildOutput | null {
  return (
    buildConnectorCohesionStep(ctx) ||
    buildComparisonConditionStep(ctx) ||
    buildSubjunctiveClauseStep(ctx) ||
    buildRelativeClauseStep(ctx)
  );
}
