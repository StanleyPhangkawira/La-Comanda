import { StepDefinition } from '../types/game';
import { WORLDS } from './curriculum/worlds';
import { CURRICULUM_STEPS_PART1 } from './curriculum/stepsPart1';
import { CURRICULUM_STEPS_PART2 } from './curriculum/stepsPart2';
import { CURRICULUM_STEPS_PART3 } from './curriculum/stepsPart3';
import { CAMPAIGN_LEVELS } from './curriculum/campaignLevels';
import { DifficultyProfile, getBaseShiftWeight, getDifficultyProfile } from './curriculum/difficultyProfiles';

export const CURRICULUM_STEPS: StepDefinition[] = [
  ...CURRICULUM_STEPS_PART1,
  ...CURRICULUM_STEPS_PART2,
  ...CURRICULUM_STEPS_PART3,
];

export { WORLDS, CAMPAIGN_LEVELS, getBaseShiftWeight, getDifficultyProfile };
export type { DifficultyProfile };
