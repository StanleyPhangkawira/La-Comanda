import { ScenarioBlueprint } from './types';
import { W08_B2_SCENARIOS } from './b2/w08Scenarios';
import { W09_B2_SCENARIOS } from './b2/w09Scenarios';
import { W10_B2_SCENARIOS } from './b2/w10Scenarios';

export const WORLDS_8_TO_10_B2_SCENARIOS: ScenarioBlueprint[] = [
  ...W08_B2_SCENARIOS,
  ...W09_B2_SCENARIOS,
  ...W10_B2_SCENARIOS,
];
