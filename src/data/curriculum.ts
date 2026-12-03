import { StepDefinition } from '../types/game';
import { WORLDS } from './curriculum/worlds';
import { CURRICULUM_STEPS_PART1 } from './curriculum/stepsPart1';
import { CURRICULUM_STEPS_PART2 } from './curriculum/stepsPart2';
import { CURRICULUM_STEPS_PART3 } from './curriculum/stepsPart3';
import { CURRICULUM_STEPS_PART4_B1 } from './curriculum/stepsPart4B1';
import { CURRICULUM_STEPS_PART5_B2 } from './curriculum/stepsPart5B2';
import { CAMPAIGN_LEVELS } from './curriculum/campaignLevels';
import { DifficultyProfile, getBaseShiftWeight, getDifficultyProfile } from './curriculum/difficultyProfiles';

export const CURRICULUM_STEPS: StepDefinition[] = [
  ...CURRICULUM_STEPS_PART1,
  ...CURRICULUM_STEPS_PART2,
  ...CURRICULUM_STEPS_PART3,
  ...CURRICULUM_STEPS_PART4_B1,
  ...CURRICULUM_STEPS_PART5_B2,
];

export { WORLDS, CAMPAIGN_LEVELS, getBaseShiftWeight, getDifficultyProfile };
export type { DifficultyProfile };
