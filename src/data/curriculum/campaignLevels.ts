import { LevelConfig } from '../../types/game';
import { W01_TO_03_LEVELS } from './levels/w01To03Levels';
import { W04_TO_06_LEVELS } from './levels/w04To06Levels';
import { W07_TO_09_LEVELS } from './levels/w07To09Levels';
import { W10_TO_12_LEVELS } from './levels/w10To12Levels';

/**
 * Full 12-World CEFR A1 -> B2 campaign levels (384 shifts: 12 Worlds × 32 Levels).
 */
export const CAMPAIGN_LEVELS: LevelConfig[] = [
  ...W01_TO_03_LEVELS,
  ...W04_TO_06_LEVELS,
  ...W07_TO_09_LEVELS,
  ...W10_TO_12_LEVELS,
];
