import {
  BistroUpgradeId,
  PlayerProgressState,
  StarDifficulty,
  TicketQuestion,
} from '../types/game';
import {
  TOTAL_CAMPAIGN_LEVELS,
  getShiftNumber,
} from '../data/curriculum/worldScale';
import { sanitizeWordSrsById } from './srsStorageHelpers';

export const STORAGE_KEY = 'la_comanda_progress_v2';
export const LEGACY_STORAGE_KEY_V1 = 'la_comanda_progress_v1';
/**
 * Schema version history:
 * - v1/v2: legacy 120-level campaign, pre-/6 score & tip economy
 * - v3: legacy 120-level campaign, post-/6 score & tip economy, 5-level upgrades
 * - v4: 384-level (12×32) campaign + per-word SRS (`wordSrsById`), stored under `la_comanda_progress_v2`
 */
export const CURRENT_PROGRESS_VERSION = 4;

export const DEFAULT_UPGRADES: Record<BistroUpgradeId, number> = {
  espresso_pass: 1,
  velvet_cushions: 1,
  drink_cooler: 1,
  bus_cart: 1,
  tip_jar: 1,
};

export const DEFAULT_PROGRESS_STATE: PlayerProgressState = {
  version: CURRENT_PROGRESS_VERSION,
  starsByShift: {},
  discoveredWordIds: [],
  lastShiftNumber: 1,
  preferredDifficulty: 1,
  tips: 0,
  bestScoresByShift: {},
  expertShifts: [],
  upgrades: { ...DEFAULT_UPGRADES },
  activeUpgrades: { ...DEFAULT_UPGRADES },
  wrongQuestions: [],
  inspectorPriorityWrongIds: [],
  wordSrsById: {},
};

/**
 * Bijective 10->32 level-in-world projection preserving World Openers (1->1)
 * and World Bosses (10->32) with zero key collisions across all 120 legacy shifts.
 */
const LEGACY_10_TO_32_SLOT = [1, 4, 7, 11, 14, 17, 21, 25, 28, 32] as const;

/**
 * Maps a legacy 120-level shift number (1..120, 10 shifts/world) into the
 * matching world's shift range in the 384-level (32 shifts/world) campaign.
 */
export function mapLegacy120ShiftTo384(oldShift: number): number {
  const safeOld = Math.max(1, Math.min(120, Math.floor(oldShift)));
  const oldWorld = Math.ceil(safeOld / 10);
  const oldIndexInWorld = (safeOld - 1) % 10;
  return getShiftNumber(oldWorld, LEGACY_10_TO_32_SLOT[oldIndexInWorld]);
}

function mapLegacyUpgradeLevel(raw: number): number {
  const floored = Math.floor(raw);
  if (floored <= 0) return 1;
  if (floored === 1) return 3;
  if (floored === 2) return 4;
  return 5;
}

function resolveMigratedShiftNumber(rawShift: number, isLegacy120Save: boolean): number | null {
  if (!Number.isInteger(rawShift) || rawShift < 1 || rawShift > TOTAL_CAMPAIGN_LEVELS) {
    return null;
  }
  if (isLegacy120Save && rawShift <= 120) {
    return mapLegacy120ShiftTo384(rawShift);
  }
  return rawShift;
}

export function createFreshProgressState(): PlayerProgressState {
  return {
    version: CURRENT_PROGRESS_VERSION,
    starsByShift: {},
    discoveredWordIds: [],
    lastShiftNumber: 1,
    preferredDifficulty: 1,
    tips: 0,
    bestScoresByShift: {},
    expertShifts: [],
    upgrades: { ...DEFAULT_UPGRADES },
    activeUpgrades: { ...DEFAULT_UPGRADES },
    wrongQuestions: [],
    inspectorPriorityWrongIds: [],
    wordSrsById: {},
  };
}

/**
 * Sanitizes and migrates any persisted save (v1, v2, v3, or v4) to the current 384-level schema.
 * Preserves tips, upgrades, activeUpgrades, wrongQuestions, discoveredWordIds, bestScoresByShift,
 * and starsByShift without double-scaling v3+ tips/scores.
 */
export function sanitizeProgressState(rawInput: unknown): PlayerProgressState {
  if (!rawInput || typeof rawInput !== 'object') return createFreshProgressState();
  const parsed = rawInput as Partial<PlayerProgressState>;

  const parsedVersion = typeof parsed.version === 'number' ? parsed.version : 1;
  const isPreV3Save = parsedVersion < 3;
  const isLegacy120Save = parsedVersion < CURRENT_PROGRESS_VERSION;

  const cleanStars: Record<number, StarDifficulty> = {};
  if (parsed.starsByShift && typeof parsed.starsByShift === 'object') {
    for (const [key, val] of Object.entries(parsed.starsByShift)) {
      const targetShift = resolveMigratedShiftNumber(Number(key), isLegacy120Save);
      if (targetShift !== null && (val === 1 || val === 2 || val === 3)) {
        const existing = cleanStars[targetShift] ?? 0;
        cleanStars[targetShift] = Math.max(existing, val) as StarDifficulty;
      }
    }
  }

  const cleanScores: Record<number, number> = {};
  if (parsed.bestScoresByShift && typeof parsed.bestScoresByShift === 'object') {
    for (const [key, val] of Object.entries(parsed.bestScoresByShift)) {
      const targetShift = resolveMigratedShiftNumber(Number(key), isLegacy120Save);
      if (targetShift !== null && typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        const scaled = isPreV3Save ? Math.floor(val / 6) : Math.floor(val);
        cleanScores[targetShift] = Math.max(cleanScores[targetShift] ?? 0, scaled);
      }
    }
  }

  const cleanExpert = Array.isArray(parsed.expertShifts)
    ? Array.from(
        new Set(
          parsed.expertShifts
            .filter((n): n is number => typeof n === 'number' && Number.isInteger(n))
            .map((n) => resolveMigratedShiftNumber(n, isLegacy120Save))
            .filter((n): n is number => n !== null)
        )
      )
    : [];

  const cleanWords = Array.isArray(parsed.discoveredWordIds)
    ? Array.from(
        new Set(parsed.discoveredWordIds.filter((id): id is string => typeof id === 'string'))
      )
    : [];

  let lastShift = 1;
  if (typeof parsed.lastShiftNumber === 'number' && Number.isFinite(parsed.lastShiftNumber)) {
    const mappedLast = resolveMigratedShiftNumber(
      Math.floor(parsed.lastShiftNumber),
      isLegacy120Save
    );
    if (mappedLast !== null) {
      lastShift = mappedLast;
    }
  }

  const prefDiff: StarDifficulty =
    parsed.preferredDifficulty === 2 || parsed.preferredDifficulty === 3
      ? parsed.preferredDifficulty
      : 1;

  const cleanUpgrades: Record<BistroUpgradeId, number> = { ...DEFAULT_UPGRADES };
  if (parsed.upgrades && typeof parsed.upgrades === 'object') {
    for (const key of Object.keys(DEFAULT_UPGRADES) as BistroUpgradeId[]) {
      const rawLv = parsed.upgrades[key];
      if (typeof rawLv === 'number' && Number.isFinite(rawLv)) {
        cleanUpgrades[key] = isPreV3Save
          ? mapLegacyUpgradeLevel(rawLv)
          : Math.min(5, Math.max(1, Math.floor(rawLv)));
      }
    }
  }

  const cleanActiveUpgrades: Record<BistroUpgradeId, number> = { ...cleanUpgrades };
  if (parsed.activeUpgrades && typeof parsed.activeUpgrades === 'object') {
    for (const key of Object.keys(DEFAULT_UPGRADES) as BistroUpgradeId[]) {
      const rawActive = parsed.activeUpgrades[key];
      if (typeof rawActive === 'number' && Number.isFinite(rawActive)) {
        const mappedActive = isPreV3Save ? mapLegacyUpgradeLevel(rawActive) : Math.floor(rawActive);
        cleanActiveUpgrades[key] = Math.min(cleanUpgrades[key], Math.max(1, mappedActive));
      }
    }
  }

  const cleanWrongQuestions: TicketQuestion[] = Array.isArray(parsed.wrongQuestions)
    ? parsed.wrongQuestions.filter(
        (q): q is TicketQuestion =>
          Boolean(q) &&
          typeof q === 'object' &&
          typeof q.id === 'string' &&
          typeof q.spanishPrompt === 'string' &&
          typeof q.correctAnswer === 'string'
      )
    : [];

  const validWrongIds = new Set(cleanWrongQuestions.map((q) => q.id));
  const cleanInspectorPriorityIds = Array.isArray(parsed.inspectorPriorityWrongIds)
    ? Array.from(
        new Set(
          parsed.inspectorPriorityWrongIds.filter(
            (id): id is string => typeof id === 'string' && validWrongIds.has(id)
          )
        )
      )
    : [];

  const rawTips =
    typeof parsed.tips === 'number' && Number.isFinite(parsed.tips) && parsed.tips >= 0
      ? parsed.tips
      : 0;

  return {
    version: CURRENT_PROGRESS_VERSION,
    starsByShift: cleanStars,
    discoveredWordIds: cleanWords,
    lastShiftNumber: lastShift,
    preferredDifficulty: prefDiff,
    tips: isPreV3Save ? Math.floor(rawTips / 6) : Math.floor(rawTips),
    bestScoresByShift: cleanScores,
    expertShifts: cleanExpert,
    upgrades: cleanUpgrades,
    activeUpgrades: cleanActiveUpgrades,
    wrongQuestions: cleanWrongQuestions,
    inspectorPriorityWrongIds: cleanInspectorPriorityIds,
    wordSrsById: sanitizeWordSrsById(parsed.wordSrsById),
  };
}
