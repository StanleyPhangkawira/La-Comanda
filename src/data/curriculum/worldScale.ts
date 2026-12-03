/**
 * Centralized campaign scale constants and level/world/act mapping helpers.
 * All campaign math (12 Worlds × 32 Levels = 384 Levels) routes through this module.
 */

export const LEVELS_PER_WORLD = 32;
export const TOTAL_WORLDS = 12;
export const TOTAL_CAMPAIGN_LEVELS = LEVELS_PER_WORLD * TOTAL_WORLDS; // 384
export const TOTAL_LEVELS = TOTAL_CAMPAIGN_LEVELS;

export type WorldAct = 1 | 2 | 3 | 4;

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

/** Returns the 1-indexed world (1..12) containing the given campaign level. */
export function getWorldForLevel(levelNumber: number): number {
  return Math.ceil(clampCampaignLevel(levelNumber) / LEVELS_PER_WORLD);
}

/** Returns the 1-indexed level within its world (1..32). */
export function getLevelInWorld(levelNumber: number): number {
  return ((clampCampaignLevel(levelNumber) - 1) % LEVELS_PER_WORLD) + 1;
}

/**
 * Returns the 1-indexed Act within a 32-level world:
 * 1–8 -> Act 1, 9–16 -> Act 2, 17–24 -> Act 3, 25–32 -> Act 4.
 */
export function getActInWorld(levelNumber: number): WorldAct {
  const levelInWorld = getLevelInWorld(levelNumber);
  if (levelInWorld <= 8) return 1;
  if (levelInWorld <= 16) return 2;
  if (levelInWorld <= 24) return 3;
  return 4;
}

/** Returns the inclusive [startLevel, endLevel] campaign range for a world (1..12). */
export function getWorldLevelRange(worldNumber: number): [number, number] {
  const clampedWorld = clampWorldNumber(worldNumber);
  const start = (clampedWorld - 1) * LEVELS_PER_WORLD + 1;
  const end = clampedWorld * LEVELS_PER_WORLD;
  return [start, end];
}

/** Maps a (worldNumber 1..12, levelInWorld 1..32) pair to its global campaign shift number (1..384). */
export function getShiftNumber(worldNumber: number, levelInWorld: number): number {
  const clampedWorld = clampWorldNumber(worldNumber);
  const safeLevel = Number.isFinite(levelInWorld) ? Math.floor(levelInWorld) : 1;
  const clampedLevel = Math.max(1, Math.min(LEVELS_PER_WORLD, safeLevel));
  return (clampedWorld - 1) * LEVELS_PER_WORLD + clampedLevel;
}

/** True when the level is the opening shift of its world (levelInWorld === 1). */
export function isWorldOpener(levelNumber: number): boolean {
  return getLevelInWorld(levelNumber) === 1;
}

/** True when the level is the Mid-World Boss shift (levelInWorld === 16). */
export function isMidWorldBoss(levelNumber: number): boolean {
  return getLevelInWorld(levelNumber) === 16;
}

/** True when the level is the World Boss capstone shift (levelInWorld === 32). */
export function isWorldBoss(levelNumber: number): boolean {
  return getLevelInWorld(levelNumber) === 32;
}
