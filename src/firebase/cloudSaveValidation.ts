import {
  BistroUpgradeId,
  BoosterId,
  PlayerProgressState,
  QolUnlockId,
  StarDifficulty,
  WordSrsRecord,
} from '../types/game';
import { CourseId } from '../courses/activeCourse';
import {
  CURRENT_PROGRESS_VERSION,
  DEFAULT_BOOSTERS,
  DEFAULT_QOL_UNLOCKS,
  DEFAULT_UPGRADES,
  sanitizeProgressState,
} from '../utils/progressMigration';

// Verbatim validation boundaries synchronized with firebase-blueprint.json & firestore.rules
export const VALID_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const VALID_COURSES: readonly CourseId[] = ['es', 'de', 'ja'];
export const MAX_ID_LENGTH = 128;
export const MAX_DISPLAY_NAME_LENGTH = 120;
export const MAX_PHOTO_URL_LENGTH = 512;
export const MAX_SHIFT_NUMBER = 384;
export const MAX_TIPS = 100_000_000;
export const MAX_DIAMONDS = 10_000_000;
export const MAX_REVEAL_TOKENS = 100_000;
export const MAX_SHIFTS_MAP = 400;
export const MAX_EXPERT_SHIFTS = 400;
export const MAX_DISCOVERED_WORDS = 6000;
export const MAX_WRONG_QUESTIONS = 50;
export const MAX_SRS_ENTRIES = 6000;

export function isValidFirestoreId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= MAX_ID_LENGTH && VALID_ID_PATTERN.test(id);
}

export function isValidCourseId(courseId: string): courseId is CourseId {
  return courseId === 'es' || courseId === 'de' || courseId === 'ja';
}

export function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefinedDeep(val);
      }
    }
    return out as T;
  }
  return value;
}

function clampRecordEntries<V>(record: Record<string, V>, maxEntries: number): Record<string, V> {
  const entries = Object.entries(record);
  if (entries.length <= maxEntries) return record;
  return Object.fromEntries(entries.slice(0, maxEntries));
}

export interface CourseSaveMutableFields {
  version: number;
  lastShiftNumber: number;
  preferredDifficulty: StarDifficulty;
  tips: number;
  diamonds: number;
  revealTokens: number;
  activeOpeningCapital: boolean;
  starsByShift: Record<string, StarDifficulty>;
  bestScoresByShift: Record<string, number>;
  expertShifts: number[];
  discoveredWordIds: string[];
  upgrades: Record<BistroUpgradeId, number>;
  activeUpgrades: Record<BistroUpgradeId, number>;
  boosters: Record<BoosterId, number>;
  qolUnlocks: Record<QolUnlockId, boolean>;
  cosmetics: PlayerProgressState['cosmetics'];
  quests: PlayerProgressState['quests'];
  wrongQuestions: PlayerProgressState['wrongQuestions'];
  inspectorPriorityWrongIds: string[];
  wordSrsById: Record<string, WordSrsRecord>;
}

export function buildCourseSaveMutablePayload(state: PlayerProgressState): CourseSaveMutableFields {
  const clean = sanitizeProgressState(state);

  const starsByShift: Record<string, StarDifficulty> = {};
  for (const [k, v] of Object.entries(clean.starsByShift).slice(0, MAX_SHIFTS_MAP)) {
    starsByShift[String(k)] = v;
  }

  const bestScoresByShift: Record<string, number> = {};
  for (const [k, v] of Object.entries(clean.bestScoresByShift).slice(0, MAX_SHIFTS_MAP)) {
    bestScoresByShift[String(k)] = Math.max(0, Math.floor(v));
  }

  const discoveredWordIds = clean.discoveredWordIds
    .slice(0, MAX_DISCOVERED_WORDS)
    .map((id) => clampString(id, MAX_ID_LENGTH))
    .filter((id) => id.length > 0);

  const wrongQuestions = stripUndefinedDeep(clean.wrongQuestions.slice(-MAX_WRONG_QUESTIONS));
  const inspectorPriorityWrongIds = (clean.inspectorPriorityWrongIds ?? [])
    .slice(0, MAX_WRONG_QUESTIONS)
    .map((id) => clampString(id, MAX_ID_LENGTH))
    .filter((id) => id.length > 0);

  const wordSrsById = stripUndefinedDeep(
    clampRecordEntries(clean.wordSrsById ?? {}, MAX_SRS_ENTRIES)
  );

  return {
    version: Math.min(10, Math.max(1, Math.floor(clean.version || CURRENT_PROGRESS_VERSION))),
    lastShiftNumber: Math.min(MAX_SHIFT_NUMBER, Math.max(1, Math.floor(clean.lastShiftNumber))),
    preferredDifficulty: clean.preferredDifficulty,
    tips: Math.min(MAX_TIPS, Math.max(0, Math.floor(clean.tips))),
    diamonds: Math.min(MAX_DIAMONDS, Math.max(0, Math.floor(clean.diamonds))),
    revealTokens: Math.min(MAX_REVEAL_TOKENS, Math.max(0, Math.floor(clean.revealTokens))),
    activeOpeningCapital: Boolean(clean.activeOpeningCapital),
    starsByShift,
    bestScoresByShift,
    expertShifts: clean.expertShifts.slice(0, MAX_EXPERT_SHIFTS).map((n) => Math.floor(n)),
    discoveredWordIds,
    upgrades: { ...clean.upgrades },
    activeUpgrades: { ...clean.activeUpgrades },
    boosters: { ...clean.boosters },
    qolUnlocks: { ...clean.qolUnlocks },
    cosmetics: stripUndefinedDeep(clean.cosmetics),
    quests: stripUndefinedDeep(clean.quests),
    wrongQuestions,
    inspectorPriorityWrongIds,
    wordSrsById,
  };
}

export function buildProgressFingerprint(state: PlayerProgressState): string {
  return JSON.stringify(buildCourseSaveMutablePayload(state));
}

export function hasMeaningfulLocalProgress(state: PlayerProgressState): boolean {
  if (Object.keys(state.starsByShift).length > 0) return true;
  if (state.discoveredWordIds.length > 0) return true;
  if (state.tips > 0 || state.diamonds > 0 || state.revealTokens > 0) return true;
  if (state.lastShiftNumber > 1) return true;
  if (Object.keys(state.wordSrsById ?? {}).length > 0) return true;
  for (const key of Object.keys(DEFAULT_UPGRADES) as BistroUpgradeId[]) {
    if ((state.upgrades[key] || 1) > 1) return true;
  }
  if (state.cosmetics.ownedTipJarSkins.length > 1 || state.cosmetics.ownedWorkerOutfits.length > 1) {
    return true;
  }
  return false;
}

export function mergeLocalAndCloudProgress(
  localRaw: PlayerProgressState,
  cloudRaw: PlayerProgressState
): PlayerProgressState {
  const local = sanitizeProgressState(localRaw);
  const cloud = sanitizeProgressState(cloudRaw);
  if (!hasMeaningfulLocalProgress(local)) return cloud;

  const starsByShift: Record<number, StarDifficulty> = { ...cloud.starsByShift };
  for (const [k, v] of Object.entries(local.starsByShift)) {
    const shift = Number(k);
    starsByShift[shift] = Math.max(starsByShift[shift] || 0, v) as StarDifficulty;
  }

  const bestScoresByShift: Record<number, number> = { ...cloud.bestScoresByShift };
  for (const [k, v] of Object.entries(local.bestScoresByShift)) {
    const shift = Number(k);
    bestScoresByShift[shift] = Math.max(bestScoresByShift[shift] || 0, v);
  }

  const expertShifts = Array.from(new Set([...cloud.expertShifts, ...local.expertShifts])).slice(
    0,
    MAX_EXPERT_SHIFTS
  );
  const discoveredWordIds = Array.from(
    new Set([...cloud.discoveredWordIds, ...local.discoveredWordIds])
  ).slice(0, MAX_DISCOVERED_WORDS);

  const upgrades = { ...DEFAULT_UPGRADES };
  const activeUpgrades = { ...DEFAULT_UPGRADES };
  for (const key of Object.keys(DEFAULT_UPGRADES) as BistroUpgradeId[]) {
    const bestOwned = Math.max(cloud.upgrades[key] || 1, local.upgrades[key] || 1);
    upgrades[key] = bestOwned;
    activeUpgrades[key] = Math.min(
      bestOwned,
      Math.max(cloud.activeUpgrades[key] || 1, local.activeUpgrades[key] || 1)
    );
  }

  const boosters = { ...DEFAULT_BOOSTERS };
  for (const key of Object.keys(DEFAULT_BOOSTERS) as BoosterId[]) {
    boosters[key] = Math.max(cloud.boosters[key] || 0, local.boosters[key] || 0);
  }

  const qolUnlocks = { ...DEFAULT_QOL_UNLOCKS };
  for (const key of Object.keys(DEFAULT_QOL_UNLOCKS) as QolUnlockId[]) {
    qolUnlocks[key] = Boolean(cloud.qolUnlocks[key] || local.qolUnlocks[key]);
  }

  const ownedTipJarSkins = Array.from(
    new Set([...cloud.cosmetics.ownedTipJarSkins, ...local.cosmetics.ownedTipJarSkins])
  );
  const ownedWorkerOutfits = Array.from(
    new Set([...cloud.cosmetics.ownedWorkerOutfits, ...local.cosmetics.ownedWorkerOutfits])
  );

  const wordSrsById: Record<string, WordSrsRecord> = { ...(cloud.wordSrsById ?? {}) };
  for (const [wordId, rec] of Object.entries(local.wordSrsById ?? {})) {
    const existing = wordSrsById[wordId];
    if (!existing) {
      wordSrsById[wordId] = rec;
    } else if (rec.seenCount > existing.seenCount) {
      wordSrsById[wordId] = rec;
    }
  }

  const pickCloudQuests =
    cloud.quests.streak.bestStreak >= local.quests.streak.bestStreak &&
    cloud.quests.seedCounter >= local.quests.seedCounter;

  return sanitizeProgressState({
    version: CURRENT_PROGRESS_VERSION,
    starsByShift,
    bestScoresByShift,
    expertShifts,
    discoveredWordIds,
    lastShiftNumber: Math.max(cloud.lastShiftNumber, local.lastShiftNumber),
    preferredDifficulty: cloud.preferredDifficulty,
    tips: Math.max(cloud.tips, local.tips),
    diamonds: Math.max(cloud.diamonds, local.diamonds),
    revealTokens: Math.max(cloud.revealTokens, local.revealTokens),
    activeOpeningCapital: Boolean(cloud.activeOpeningCapital || local.activeOpeningCapital),
    upgrades,
    activeUpgrades,
    boosters,
    qolUnlocks,
    cosmetics: {
      ownedTipJarSkins,
      equippedTipJarSkin:
        cloud.cosmetics.equippedTipJarSkin !== 'classic_glass'
          ? cloud.cosmetics.equippedTipJarSkin
          : local.cosmetics.equippedTipJarSkin,
      ownedWorkerOutfits,
      equippedWorkerOutfit:
        cloud.cosmetics.equippedWorkerOutfit !== 'classic'
          ? cloud.cosmetics.equippedWorkerOutfit
          : local.cosmetics.equippedWorkerOutfit,
    },
    quests: pickCloudQuests ? cloud.quests : local.quests,
    wrongQuestions: cloud.wrongQuestions.length > 0 ? cloud.wrongQuestions : local.wrongQuestions,
    inspectorPriorityWrongIds:
      (cloud.inspectorPriorityWrongIds?.length ?? 0) > 0
        ? (cloud.inspectorPriorityWrongIds ?? [])
        : (local.inspectorPriorityWrongIds ?? []),
    wordSrsById: clampRecordEntries(wordSrsById, MAX_SRS_ENTRIES),
  });
}
