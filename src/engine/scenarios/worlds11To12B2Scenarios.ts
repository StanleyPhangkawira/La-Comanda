import { ScenarioBlueprint } from './types';
import { W11_B2_SCENARIOS } from './b2/w11Scenarios';
import { W12_B2_SCENARIOS } from './b2/w12Scenarios';

export const WORLDS_11_TO_12_B2_SCENARIOS: ScenarioBlueprint[] = [
  ...W11_B2_SCENARIOS,
  ...W12_B2_SCENARIOS,
];
