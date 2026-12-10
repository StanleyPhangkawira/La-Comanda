import {
  BistroUpgradeId,
  BoosterId,
  CosmeticsProgressState,
  PlayerProgressState,
  QolUnlockId,
  QuestInstance,
  QuestsProgressState,
  StarDifficulty,
  TicketQuestion,
  TipJarSkinId,
  WorkerOutfitId,
} from '../types/game';
import {
  TOTAL_CAMPAIGN_LEVELS,
  getShiftNumber,
} from '../data/curriculum/worldScale';
import {
  createInitialQuestsState,
  syncQuestsCalendarAndSlots,
} from '../engine/questsEngine';
import { TIP_JAR_SKINS, WORKER_OUTFIT_SKINS } from './diamondShopCatalog';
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

export const DEFAULT_BOOSTERS: Record<BoosterId, number> = {
  calm_bell: 0,
  opening_capital: 0,
  streak_shield: 0,
};

export const DEFAULT_QOL_UNLOCKS: Record<QolUnlockId, boolean> = {
  extra_quest_slot: false,
  fast_quest_refresh: false,
};

export function createDefaultCosmeticsState(): CosmeticsProgressState {
  return {
    ownedTipJarSkins: ['classic_glass'],
    equippedTipJarSkin: 'classic_glass',
    ownedWorkerOutfits: ['classic'],
    equippedWorkerOutfit: 'classic',
  };
}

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
  diamonds: 0,
  revealTokens: 0,
  boosters: { ...DEFAULT_BOOSTERS },
  activeOpeningCapital: false,
  qolUnlocks: { ...DEFAULT_QOL_UNLOCKS },
  cosmetics: createDefaultCosmeticsState(),
  quests: createInitialQuestsState({}),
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
    diamonds: 0,
    revealTokens: 0,
    boosters: { ...DEFAULT_BOOSTERS },
    activeOpeningCapital: false,
    qolUnlocks: { ...DEFAULT_QOL_UNLOCKS },
    cosmetics: createDefaultCosmeticsState(),
    quests: createInitialQuestsState({}),
  };
}

function sanitizeQuestList(raw: unknown): QuestInstance[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (q): q is QuestInstance =>
      Boolean(q) &&
      typeof q === 'object' &&
      typeof q.id === 'string' &&
      typeof q.metric === 'string' &&
      typeof q.target === 'number' &&
      q.target > 0 &&
      typeof q.progress === 'number' &&
      typeof q.diamondReward === 'number'
  );
}

function sanitizeCosmetics(raw: unknown): CosmeticsProgressState {
  const validJarIds = new Set<string>(TIP_JAR_SKINS.map((s) => s.id));
  const validOutfitIds = new Set<string>(WORKER_OUTFIT_SKINS.map((o) => o.id));
  const fallback = createDefaultCosmeticsState();
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Partial<CosmeticsProgressState>;

  const jars = Array.isArray(r.ownedTipJarSkins)
    ? Array.from(new Set(['classic_glass', ...r.ownedTipJarSkins.filter((id): id is TipJarSkinId => typeof id === 'string' && validJarIds.has(id))])) as TipJarSkinId[]
    : fallback.ownedTipJarSkins;
  const equippedJar =
    typeof r.equippedTipJarSkin === 'string' && jars.includes(r.equippedTipJarSkin as TipJarSkinId)
      ? (r.equippedTipJarSkin as TipJarSkinId)
      : 'classic_glass';

  const outfits = Array.isArray(r.ownedWorkerOutfits)
    ? Array.from(new Set(['classic', ...r.ownedWorkerOutfits.filter((id): id is WorkerOutfitId => typeof id === 'string' && validOutfitIds.has(id))])) as WorkerOutfitId[]
    : fallback.ownedWorkerOutfits;
  const equippedOutfit =
    typeof r.equippedWorkerOutfit === 'string' && outfits.includes(r.equippedWorkerOutfit as WorkerOutfitId)
      ? (r.equippedWorkerOutfit as WorkerOutfitId)
      : 'classic';

  return {
    ownedTipJarSkins: jars,
    equippedTipJarSkin: equippedJar,
    ownedWorkerOutfits: outfits,
    equippedWorkerOutfit: equippedOutfit,
  };
}

function sanitizeQuestsState(
  raw: unknown,
  cleanStars: Record<number, StarDifficulty>
): QuestsProgressState {
  const base = createInitialQuestsState(cleanStars);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<QuestsProgressState>;
  const cycling = sanitizeQuestList(r.cycling);
  const daily = sanitizeQuestList(r.daily);
  const weekly =
    r.weekly && typeof r.weekly === 'object' && typeof r.weekly.id === 'string' && r.weekly.target > 0
      ? r.weekly
      : base.weekly;
  const streak =
    r.streak && typeof r.streak === 'object'
      ? {
          currentStreak: Math.max(0, Math.floor(r.streak.currentStreak || 0)),
          bestStreak: Math.max(0, Math.floor(r.streak.bestStreak || 0)),
          lastCompletedDay: typeof r.streak.lastCompletedDay === 'string' ? r.streak.lastCompletedDay : null,
          claimedMilestones: Array.isArray(r.streak.claimedMilestones)
            ? r.streak.claimedMilestones.filter((n): n is number => typeof n === 'number')
            : [],
          shieldUsedOnDay: typeof r.streak.shieldUsedOnDay === 'string' ? r.streak.shieldUsedOnDay : null,
        }
      : base.streak;

  return {
    cycling: cycling.length >= 3 ? cycling : base.cycling,
    daily: daily.length === 3 ? daily : base.daily,
    dailyDate: typeof r.dailyDate === 'string' ? r.dailyDate : base.dailyDate,
    dailyBonusClaimed: Boolean(r.dailyBonusClaimed),
    weekly,
    weeklyWeekKey: typeof r.weeklyWeekKey === 'string' ? r.weeklyWeekKey : base.weeklyWeekKey,
    streak,
    lastFreeRefreshAt: typeof r.lastFreeRefreshAt === 'number' && Number.isFinite(r.lastFreeRefreshAt) ? Math.max(0, r.lastFreeRefreshAt) : 0,
    seedCounter: typeof r.seedCounter === 'number' && Number.isFinite(r.seedCounter) ? Math.max(101, Math.floor(r.seedCounter)) : base.seedCounter,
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

  const cleanDiamonds =
    typeof parsed.diamonds === 'number' && Number.isFinite(parsed.diamonds) && parsed.diamonds >= 0
      ? Math.floor(parsed.diamonds)
      : 0;
  const cleanRevealTokens =
    typeof parsed.revealTokens === 'number' && Number.isFinite(parsed.revealTokens) && parsed.revealTokens >= 0
      ? Math.floor(parsed.revealTokens)
      : 0;

  const cleanBoosters: Record<BoosterId, number> = { ...DEFAULT_BOOSTERS };
  if (parsed.boosters && typeof parsed.boosters === 'object') {
    for (const key of Object.keys(DEFAULT_BOOSTERS) as BoosterId[]) {
      const val = parsed.boosters[key];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        cleanBoosters[key] = Math.floor(val);
      }
    }
  }

  const cleanQol: Record<QolUnlockId, boolean> = { ...DEFAULT_QOL_UNLOCKS };
  if (parsed.qolUnlocks && typeof parsed.qolUnlocks === 'object') {
    for (const key of Object.keys(DEFAULT_QOL_UNLOCKS) as QolUnlockId[]) {
      cleanQol[key] = Boolean(parsed.qolUnlocks[key]);
    }
  }

  const cleanCosmetics = sanitizeCosmetics(parsed.cosmetics);
  const rawQuests = sanitizeQuestsState(parsed.quests, cleanStars);
  const synced = syncQuestsCalendarAndSlots(rawQuests, cleanStars, cleanQol, cleanBoosters);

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
    diamonds: cleanDiamonds,
    revealTokens: cleanRevealTokens,
    boosters: synced.boosters,
    activeOpeningCapital: Boolean(parsed.activeOpeningCapital),
    qolUnlocks: cleanQol,
    cosmetics: cleanCosmetics,
    quests: synced.quests,
  };
}
