import { ScenarioBlueprint } from './types';
import { WORLDS_8_TO_10_B2_SCENARIOS } from './worlds8To10B2Scenarios';
import { WORLDS_11_TO_12_B2_SCENARIOS } from './worlds11To12B2Scenarios';

export { WORLDS_8_TO_10_B2_SCENARIOS, WORLDS_11_TO_12_B2_SCENARIOS };

export const WORLDS_8_TO_12_B2_SCENARIOS: ScenarioBlueprint[] = [
  ...WORLDS_8_TO_10_B2_SCENARIOS,
  ...WORLDS_11_TO_12_B2_SCENARIOS,
];
