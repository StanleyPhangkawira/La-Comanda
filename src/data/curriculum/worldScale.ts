/**
 * Centralized campaign scale constants and 2-Loop level/world/tour mapping helpers.
 *
 * 2-Loop Campaign Structure (384 Shifts total):
 * - Tour 1 (Shifts 1..192):   W1 (1-1..1-16) -> W2 (2-1..2-16) -> ... -> W12 (12-1..12-16)
 * - Tour 2 (Shifts 193..384): W1 (1-17..1-32) -> W2 (2-17..2-32) -> ... -> W12 (12-17..12-32)
 *
 * Monotonic `levelNumber` (1..384) remains the canonical CEFR A1 -> B2 teaching & SRS order,
 * while `getWorldForLevel` / `getLevelInWorld` map each shift cleanly onto its visual world slot.
 */

export const LEVELS_PER_WORLD = 32;
export const LEVELS_PER_TOUR_WORLD = 16;
export const TOTAL_WORLDS = 12;
export const TOUR_1_LEVEL_COUNT = LEVELS_PER_TOUR_WORLD * TOTAL_WORLDS; // 192
export const TOTAL_CAMPAIGN_LEVELS = LEVELS_PER_WORLD * TOTAL_WORLDS; // 384
export const TOTAL_LEVELS = TOTAL_CAMPAIGN_LEVELS;

export type WorldAct = 1 | 2 | 3 | 4;
export type CampaignTour = 1 | 2;

/** Clamps a raw shift/level number to the valid campaign range [1, 384]. */
export function clampCampaignLevel(levelNumber: number): number {
  if (!Number.isFinite(levelNumber)) return 1;
  const rounded = Math.floor(levelNumber);
  if (rounded < 1) return 1;
  if (rounded > TOTAL_CAMPAIGN_LEVELS) return TOTAL_CAMPAIGN_LEVELS;
  return rounded;
}

/** Clamps a raw world number to the valid range [1, 12]. */
export function clampWorldNumber(worldNumber: number): number {
  if (!Number.isFinite(worldNumber)) return 1;
  const rounded = Math.floor(worldNumber);
  if (rounded < 1) return 1;
  if (rounded > TOTAL_WORLDS) return TOTAL_WORLDS;
  return rounded;
}

/** Returns Tour 1 (Shifts 1..192) or Tour 2 (Shifts 193..384) for a global campaign shift. */
export function getTourForLevel(levelNumber: number): CampaignTour {
  return clampCampaignLevel(levelNumber) <= TOUR_1_LEVEL_COUNT ? 1 : 2;
}

/**
 * Returns the monotonic CEFR curriculum difficulty tier (1..12) from global shift 1..384.
 * Use this (not `getWorldForLevel`) for difficulty scaling, trap counts, and grammar complexity
 * so Tour 2 World 1 (Shift 193 / 1-17) keeps B1/B2 difficulty rather than dropping back to A1.
 */
export function getCurriculumTierForLevel(levelNumber: number): number {
  return Math.ceil(clampCampaignLevel(levelNumber) / LEVELS_PER_WORLD);
}

/** Returns the 1-indexed visual world (1..12) containing the given campaign shift in the 2-Loop map. */
export function getWorldForLevel(levelNumber: number): number {
  const clamped = clampCampaignLevel(levelNumber);
  if (clamped <= TOUR_1_LEVEL_COUNT) {
    return Math.ceil(clamped / LEVELS_PER_TOUR_WORLD);
  }
  return Math.ceil((clamped - TOUR_1_LEVEL_COUNT) / LEVELS_PER_TOUR_WORLD);
}

/** Returns the 1-indexed level within its world (1..16 in Tour 1, 17..32 in Tour 2). */
export function getLevelInWorld(levelNumber: number): number {
  const clamped = clampCampaignLevel(levelNumber);
  if (clamped <= TOUR_1_LEVEL_COUNT) {
    return ((clamped - 1) % LEVELS_PER_TOUR_WORLD) + 1;
  }
  return ((clamped - TOUR_1_LEVEL_COUNT - 1) % LEVELS_PER_TOUR_WORLD) + LEVELS_PER_TOUR_WORLD + 1;
}

/**
 * Returns the 1-indexed Act within a 32-level world:
 * 1–8 -> Act 1, 9–16 -> Act 2 (Tour 1), 17–24 -> Act 3, 25–32 -> Act 4 (Tour 2).
 */
export function getActInWorld(levelNumber: number): WorldAct {
  const levelInWorld = getLevelInWorld(levelNumber);
  if (levelInWorld <= 8) return 1;
  if (levelInWorld <= 16) return 2;
  if (levelInWorld <= 24) return 3;
  return 4;
}

/** Returns the inclusive [startShift, endShift] range for one tour (1 or 2) of a world (1..12). */
export function getWorldTourLevelRange(worldNumber: number, tour: CampaignTour): [number, number] {
  const clampedWorld = clampWorldNumber(worldNumber);
  const offset = tour === 1 ? 0 : TOUR_1_LEVEL_COUNT;
  const start = offset + (clampedWorld - 1) * LEVELS_PER_TOUR_WORLD + 1;
  const end = start + LEVELS_PER_TOUR_WORLD - 1;
  return [start, end];
}

/** Returns all 32 global campaign shift numbers belonging to `worldNumber` (16 Tour 1 + 16 Tour 2). */
export function getWorldShiftNumbers(worldNumber: number): number[] {
  const [t1Start, t1End] = getWorldTourLevelRange(worldNumber, 1);
  const [t2Start, t2End] = getWorldTourLevelRange(worldNumber, 2);
  const out: number[] = [];
  for (let s = t1Start; s <= t1End; s++) out.push(s);
  for (let s = t2Start; s <= t2End; s++) out.push(s);
  return out;
}

/** Returns the Tour 1 inclusive [startLevel, endLevel] range for a world (1..12). */
export function getWorldLevelRange(worldNumber: number): [number, number] {
  return getWorldTourLevelRange(worldNumber, 1);
}

/** Maps a (worldNumber 1..12, levelInWorld 1..32) pair to its global campaign shift number (1..384). */
export function getShiftNumber(worldNumber: number, levelInWorld: number): number {
  const clampedWorld = clampWorldNumber(worldNumber);
  const safeLevel = Number.isFinite(levelInWorld) ? Math.floor(levelInWorld) : 1;
  const clampedLevel = Math.max(1, Math.min(LEVELS_PER_WORLD, safeLevel));
  if (clampedLevel <= LEVELS_PER_TOUR_WORLD) {
    return (clampedWorld - 1) * LEVELS_PER_TOUR_WORLD + clampedLevel;
  }
  return TOUR_1_LEVEL_COUNT + (clampedWorld - 1) * LEVELS_PER_TOUR_WORLD + (clampedLevel - LEVELS_PER_TOUR_WORLD);
}

/** Formats a shift as `W-L` (e.g. `1-1`..`1-16`, `2-1`..`2-16`, `1-17`..`1-32`). */
export function formatWorldShiftCode(levelNumber: number): string {
  return `${getWorldForLevel(levelNumber)}-${getLevelInWorld(levelNumber)}`;
}

/** True when the level is the opening shift of Tour 1 (levelInWorld === 1) or Tour 2 (17). */
export function isWorldOpener(levelNumber: number): boolean {
  const pos = getLevelInWorld(levelNumber);
  return pos === 1 || pos === LEVELS_PER_TOUR_WORLD + 1;
}

/** True when the level is the Tour 1 Finale / Mid-World Boss shift (levelInWorld === 16). */
export function isMidWorldBoss(levelNumber: number): boolean {
  return getLevelInWorld(levelNumber) === LEVELS_PER_TOUR_WORLD;
}

/** True when the level is the Tour 2 / World Boss capstone shift (levelInWorld === 32). */
export function isWorldBoss(levelNumber: number): boolean {
  return getLevelInWorld(levelNumber) === LEVELS_PER_WORLD;
}
