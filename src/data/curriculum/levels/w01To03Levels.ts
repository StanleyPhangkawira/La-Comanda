import { LevelConfig } from '../../../types/game';
import { W01_LEVELS } from './w01Levels';
import { W02_LEVELS } from './w02Levels';
import { W03_LEVELS } from './w03Levels';

export { W01_LEVELS, W02_LEVELS, W03_LEVELS };

/** Combined Worlds 1–3 campaign levels (Lv.1–96). */
export const W01_TO_03_LEVELS: LevelConfig[] = [
  ...W01_LEVELS,
  ...W02_LEVELS,
  ...W03_LEVELS,
];
