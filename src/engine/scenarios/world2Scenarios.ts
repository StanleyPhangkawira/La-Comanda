import { ScenarioBlueprint } from './types';
import { WORLD_2_SCENARIOS_A } from './world2/world2ScenariosA';
import { WORLD_2_SCENARIOS_B } from './world2/world2ScenariosB';
import { WORLD_2_SCENARIOS_C } from './world2/world2ScenariosC';

export const WORLD_2_SCENARIOS: ScenarioBlueprint[] = [
  ...WORLD_2_SCENARIOS_A,
  ...WORLD_2_SCENARIOS_B,
  ...WORLD_2_SCENARIOS_C,
];
