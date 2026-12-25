import { LevelConfig } from '../../types/game';
import { W01_TO_03_LEVELS } from './levels/w01To03Levels';
import { W04_TO_06_LEVELS } from './levels/w04To06Levels';
import { W07_TO_09_LEVELS } from './levels/w07To09Levels';
import { W10_TO_12_LEVELS } from './levels/w10To12Levels';
import { resolveResortedVocabShiftCopy } from './resortShiftTitles';
import { getTourForLevel, getWorldForLevel } from './worldScale';

const RAW_CAMPAIGN_LEVELS: LevelConfig[] = [
  ...W01_TO_03_LEVELS,
  ...W04_TO_06_LEVELS,
  ...W07_TO_09_LEVELS,
  ...W10_TO_12_LEVELS,
];

/**
 * Full 12-World 2-Loop CEFR A1 -> B2 campaign levels (384 shifts):
 * - Shifts 1..192   -> Tour 1 across Worlds 1..12 (`1-1..1-16` through `12-1..12-16`)
 * - Shifts 193..384 -> Tour 2 across Worlds 1..12 (`1-17..1-32` through `12-17..12-32`)
 * Monotonic `levelNumber` (1..384) preserves the A1->B2 teaching spine while `sector` maps to the visual world
 * and every Vocab shift's title/subtitle stays synced to the real-life frequency word order.
 */
const vocabIndexByWorldTour = new Map<string, number>();

export const CAMPAIGN_LEVELS: LevelConfig[] = RAW_CAMPAIGN_LEVELS.map((lvl) => {
  const sector = getWorldForLevel(lvl.levelNumber);
  if (lvl.type !== 'Vocab') {
    return { ...lvl, sector };
  }
  const key = `${getTourForLevel(lvl.levelNumber)}:${sector}`;
  const idx = vocabIndexByWorldTour.get(key) ?? 0;
  vocabIndexByWorldTour.set(key, idx + 1);
  const copy = resolveResortedVocabShiftCopy(lvl.levelNumber, idx);
  return {
    ...lvl,
    sector,
    title: copy.title,
    subtitle: copy.subtitle,
  };
});
