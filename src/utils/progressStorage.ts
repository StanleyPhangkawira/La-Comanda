import { BistroUpgradeId, PlayerProgressState, StarDifficulty, TicketQuestion } from '../types/game';
import { CourseId, getActiveCourseId } from '../courses/activeCourse';
import { getCourseWorlds } from '../courses/courseRegistry';
import { CampaignTour, TOTAL_CAMPAIGN_LEVELS, getTourForLevel, getWorldForLevel, getWorldShiftNumbers } from '../data/curriculum/worldScale';
import {
  BISTRO_UPGRADES,
  BistroUpgradeSpec,
  ResolvedUpgradeEffects,
  getUpgradeEffects,
} from './bistroUpgrades';
import {
  CURRENT_PROGRESS_VERSION,
  DEFAULT_PROGRESS_STATE,
  DEFAULT_UPGRADES,
  LEGACY_STORAGE_KEY_V1,
  STORAGE_KEY,
  createFreshProgressState,
  mapLegacy120ShiftTo384,
  sanitizeProgressState,
} from './progressMigration';
import { SRS_INTERVALS, sanitizeWordSrsById, updateWordSrsRecords } from './srsStorageHelpers';
import {
  flushAllPendingStorageWrites,
  getStorageKeySaveRevision,
  readHotProgressState,
  seedHotProgressState,
  writeCoalescedProgressState,
} from './storageWriteCoalescer';

export type { BistroUpgradeSpec, ResolvedUpgradeEffects };
export {
  BISTRO_UPGRADES, CURRENT_PROGRESS_VERSION, DEFAULT_PROGRESS_STATE, DEFAULT_UPGRADES,
  LEGACY_STORAGE_KEY_V1, SRS_INTERVALS, STORAGE_KEY, flushAllPendingStorageWrites,
  getStorageKeySaveRevision, getUpgradeEffects, mapLegacy120ShiftTo384, sanitizeProgressState,
  sanitizeWordSrsById, updateWordSrsRecords,
};

function getLocalStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return (globalThis as unknown as { localStorage?: Storage }).localStorage ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

type ProgressSavedListener = (state: PlayerProgressState, courseId: CourseId) => void;
const progressSavedListeners = new Set<ProgressSavedListener>();

export function subscribeProgressSaved(listener: ProgressSavedListener): () => void {
  progressSavedListeners.add(listener);
  return () => {
    progressSavedListeners.delete(listener);
  };
}

export function getStorageKeyForCourse(courseId: CourseId = getActiveCourseId()): string {
  return courseId === 'es' ? STORAGE_KEY : `${STORAGE_KEY}_${courseId}`;
}

export function saveProgressState(
  state: PlayerProgressState,
  courseId: CourseId = getActiveCourseId(),
  options?: { skipCloudNotify?: boolean; immediate?: boolean }
): void {
  const storage = getLocalStorageSafe();
  const key = getStorageKeyForCourse(courseId);
  const immediate = options?.immediate ?? true;
  writeCoalescedProgressState(storage, key, state, immediate);
  if (!options?.skipCloudNotify) {
    for (const listener of progressSavedListeners) {
      listener(state, courseId);
    }
  }
}

export function loadProgressState(
  courseId: CourseId = getActiveCourseId()
): PlayerProgressState {
  try {
    const storage = getLocalStorageSafe();
    if (!storage) return createFreshProgressState();

    const key = getStorageKeyForCourse(courseId);
    const hot = readHotProgressState(storage, key);
    if (hot) return hot;

    const rawV2 = storage.getItem(key);
    if (rawV2) {
      const sanitized = sanitizeProgressState(JSON.parse(rawV2));
      seedHotProgressState(storage, key, sanitized);
      return sanitized;
    }

    if (courseId === 'es') {
      const legacyV1 = storage.getItem(LEGACY_STORAGE_KEY_V1);
      if (legacyV1) {
        const migrated = sanitizeProgressState(JSON.parse(legacyV1));
        saveProgressState(migrated, 'es', { immediate: true });
        return migrated;
      }
    }
    return createFreshProgressState();
  } catch {
    return createFreshProgressState();
  }
}

export function exportProgressJson(state: PlayerProgressState): string {
  return JSON.stringify(
    { app: 'la_comanda', courseId: getActiveCourseId(), exportedAt: new Date().toISOString(), progress: state },
    null,
    2
  );
}

export function importProgressJson(
  jsonText: string
): { ok: true; state: PlayerProgressState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON object.' };
    }
    const candidate =
      parsed.app === 'la_comanda' && parsed.progress && typeof parsed.progress === 'object'
        ? parsed.progress
        : parsed;
    if (
      typeof (candidate as Record<string, unknown>).starsByShift !== 'object' &&
      !Array.isArray((candidate as Record<string, unknown>).discoveredWordIds)
    ) {
      return { ok: false, error: 'Missing La Comanda progress fields.' };
    }
    const sanitized = sanitizeProgressState(candidate);
    saveProgressState(sanitized);
    return { ok: true, state: sanitized };
  } catch {
    return { ok: false, error: 'Could not parse JSON backup file.' };
  }
}

export function resetProgressState(): PlayerProgressState {
  const fresh = createFreshProgressState();
  saveProgressState(fresh);
  return fresh;
}

export function getTotalStars(starsByShift: Record<number, StarDifficulty>): number {
  let sum = 0;
  for (const val of Object.values(starsByShift)) sum += val || 0;
  return sum;
}

export function getWorldStars(
  worldNumber: number,
  starsByShift: Record<number, StarDifficulty>
): number {
  let sum = 0;
  for (const s of getWorldShiftNumbers(worldNumber)) {
    sum += starsByShift[s] || 0;
  }
  return sum;
}

export function getRequiredStarsForWorldTour(worldNumber: number, tour: CampaignTour): number {
  const world = getCourseWorlds().find((w) => w.worldNumber === worldNumber);
  if (!world) return 0;
  if (tour === 2) {
    return world.requiredTour2Stars ?? (260 + (worldNumber - 1) * 22);
  }
  return world.requiredTotalStars;
}

export function getRequiredStarsForShift(levelNumber: number): number {
  return getRequiredStarsForWorldTour(getWorldForLevel(levelNumber), getTourForLevel(levelNumber));
}

export function isWorldTourUnlocked(
  worldNumber: number,
  tour: CampaignTour,
  starsByShift: Record<number, StarDifficulty>
): boolean {
  return getTotalStars(starsByShift) >= getRequiredStarsForWorldTour(worldNumber, tour);
}

export function isShiftUnlocked(
  levelNumber: number,
  starsByShift: Record<number, StarDifficulty>
): boolean {
  return getTotalStars(starsByShift) >= getRequiredStarsForShift(levelNumber);
}

export function isWorldUnlocked(
  worldNumber: number,
  starsByShift: Record<number, StarDifficulty>
): boolean {
  return isWorldTourUnlocked(worldNumber, 1, starsByShift);
}

export function recordShiftClear(
  prev: PlayerProgressState,
  shiftNumber: number,
  earnedDifficulty: StarDifficulty,
  newlyDiscoveredIds: string[] = [],
  shiftScore: number = 0,
  tipsEarned: number = 0,
  achievedExpert: boolean = false
): PlayerProgressState {
  const bestStar = Math.max(prev.starsByShift[shiftNumber] || 0, earnedDifficulty) as StarDifficulty;
  const bestScore = Math.max(prev.bestScoresByShift[shiftNumber] || 0, Math.floor(shiftScore));
  const mergedWords =
    newlyDiscoveredIds.length > 0
      ? Array.from(new Set([...prev.discoveredWordIds, ...newlyDiscoveredIds]))
      : prev.discoveredWordIds;
  const mergedExpert =
    achievedExpert && !prev.expertShifts.includes(shiftNumber)
      ? [...prev.expertShifts, shiftNumber]
      : prev.expertShifts;

  const next: PlayerProgressState = {
    ...prev,
    starsByShift: { ...prev.starsByShift, [shiftNumber]: bestStar },
    bestScoresByShift: { ...prev.bestScoresByShift, [shiftNumber]: bestScore },
    expertShifts: mergedExpert,
    tips: prev.tips + Math.max(0, Math.floor(tipsEarned)),
    discoveredWordIds: mergedWords,
    lastShiftNumber: Math.min(TOTAL_CAMPAIGN_LEVELS, Math.max(prev.lastShiftNumber, shiftNumber + 1)),
    preferredDifficulty: earnedDifficulty,
  };
  saveProgressState(next);
  return next;
}

export function addBonusTips(prev: PlayerProgressState, amount: number): PlayerProgressState {
  if (amount <= 0) return prev;
  const next: PlayerProgressState = { ...prev, tips: prev.tips + Math.floor(amount) };
  saveProgressState(next);
  return next;
}

export function spendTips(prev: PlayerProgressState, amount: number): PlayerProgressState {
  const cost = Math.max(0, Math.floor(amount));
  if (cost <= 0 || prev.tips < cost) return prev;
  const next: PlayerProgressState = { ...prev, tips: Math.max(0, prev.tips - cost) };
  saveProgressState(next);
  return next;
}

export function purchaseUpgrade(
  prev: PlayerProgressState,
  upgradeId: BistroUpgradeId
): PlayerProgressState {
  const spec = BISTRO_UPGRADES.find((u) => u.id === upgradeId);
  if (!spec) return prev;
  const currentLevel = Math.max(1, Math.min(spec.maxLevel, prev.upgrades[upgradeId] || 1));
  if (currentLevel >= spec.maxLevel) return prev;
  const cost = spec.costs[currentLevel];
  if (prev.tips < cost) return prev;

  const nextLevel = currentLevel + 1;
  const next: PlayerProgressState = {
    ...prev,
    tips: prev.tips - cost,
    upgrades: { ...prev.upgrades, [upgradeId]: nextLevel },
    activeUpgrades: { ...prev.activeUpgrades, [upgradeId]: nextLevel },
  };
  saveProgressState(next);
  return next;
}

export function setUpgradeActiveLevel(
  prev: PlayerProgressState,
  upgradeId: BistroUpgradeId,
  desiredLevel: number
): PlayerProgressState {
  const ownedLevel = Math.max(1, Math.min(5, prev.upgrades[upgradeId] || 1));
  const clamped = Math.min(ownedLevel, Math.max(1, Math.floor(desiredLevel)));
  if ((prev.activeUpgrades?.[upgradeId] ?? ownedLevel) === clamped) return prev;

  const next: PlayerProgressState = {
    ...prev,
    activeUpgrades: { ...prev.activeUpgrades, [upgradeId]: clamped },
  };
  saveProgressState(next);
  return next;
}

export function addDiscoveredWords(
  prev: PlayerProgressState,
  wordIds: string[]
): PlayerProgressState {
  if (wordIds.length === 0) return prev;
  const set = new Set(prev.discoveredWordIds);
  let changed = false;
  for (const id of wordIds) {
    if (!set.has(id)) {
      set.add(id);
      changed = true;
    }
  }
  if (!changed) return prev;
  const next: PlayerProgressState = { ...prev, discoveredWordIds: Array.from(set) };
  saveProgressState(next, getActiveCourseId(), { immediate: false });
  return next;
}

export function recordWordSrsOutcome(
  prev: PlayerProgressState,
  wordIds: string[],
  currentShift: number,
  wasCorrectWithoutReveal: boolean
): PlayerProgressState {
  if (wordIds.length === 0) return prev;
  const nextWordSrs = updateWordSrsRecords(
    prev.wordSrsById,
    wordIds,
    currentShift,
    wasCorrectWithoutReveal
  );
  const next: PlayerProgressState = { ...prev, wordSrsById: nextWordSrs };
  saveProgressState(next, getActiveCourseId(), { immediate: false });
  return next;
}

export function persistWordSrsOutcomeToStorage(
  wordIds: string[],
  currentShift: number,
  wasCorrectWithoutReveal: boolean
): PlayerProgressState {
  return recordWordSrsOutcome(loadProgressState(), wordIds, currentShift, wasCorrectWithoutReveal);
}

function findMatchingWrongQuestion(
  wrongQuestions: TicketQuestion[],
  question: TicketQuestion
): TicketQuestion | undefined {
  const fp = `${question.spanishPrompt.trim().toLowerCase()}|${question.correctAnswer.trim().toLowerCase()}`;
  const conceptKey = question.conceptKey?.trim().toLowerCase();
  return wrongQuestions.find(
    (q) =>
      q.id === question.id ||
      (conceptKey && q.conceptKey?.trim().toLowerCase() === conceptKey) ||
      `${q.spanishPrompt.trim().toLowerCase()}|${q.correctAnswer.trim().toLowerCase()}` === fp
  );
}

export function recordWrongQuestion(
  prev: PlayerProgressState,
  question: TicketQuestion
): PlayerProgressState {
  if (findMatchingWrongQuestion(prev.wrongQuestions, question)) return prev;
  const next: PlayerProgressState = {
    ...prev,
    wrongQuestions: [...prev.wrongQuestions, question].slice(-50),
  };
  saveProgressState(next, getActiveCourseId(), { immediate: false });
  return next;
}

export function recordInspectorPriorityWrongQuestion(
  prev: PlayerProgressState,
  question: TicketQuestion
): PlayerProgressState {
  const existing = findMatchingWrongQuestion(prev.wrongQuestions, question);
  const nextWrongQuestions = existing
    ? prev.wrongQuestions
    : [...prev.wrongQuestions, question].slice(-50);
  const targetId = existing ? existing.id : question.id;
  const validWrongIds = new Set(nextWrongQuestions.map((q) => q.id));
  const prevPriority = (prev.inspectorPriorityWrongIds || []).filter(
    (id) => id !== targetId && validWrongIds.has(id)
  );
  const next: PlayerProgressState = {
    ...prev,
    wrongQuestions: nextWrongQuestions,
    inspectorPriorityWrongIds: [targetId, ...prevPriority],
  };
  saveProgressState(next);
  return next;
}

export function consumeInspectorPriorityWrongId(
  prev: PlayerProgressState,
  questionId: string
): PlayerProgressState {
  const current = prev.inspectorPriorityWrongIds || [];
  if (!current.includes(questionId)) return prev;
  const next: PlayerProgressState = {
    ...prev,
    inspectorPriorityWrongIds: current.filter((id) => id !== questionId),
  };
  saveProgressState(next);
  return next;
}

export function removeWrongQuestion(
  prev: PlayerProgressState,
  questionId: string
): PlayerProgressState {
  const filtered = prev.wrongQuestions.filter((q) => q.id !== questionId);
  const prevPriority = prev.inspectorPriorityWrongIds || [];
  const filteredPriority = prevPriority.filter((id) => id !== questionId);
  if (
    filtered.length === prev.wrongQuestions.length &&
    filteredPriority.length === prevPriority.length
  ) {
    return prev;
  }
  const next: PlayerProgressState = {
    ...prev,
    wrongQuestions: filtered,
    inspectorPriorityWrongIds: filteredPriority,
  };
  saveProgressState(next);
  return next;
}

export {
  applyShiftEventsToQuests,
  buyBooster,
  buyOrEquipTipJarSkin,
  buyOrEquipWorkerOutfit,
  buyQolUnlock,
  buyRevealTokenPack,
  claimQuestAndSave,
  consumeCalmBell,
  consumeOpeningCapital,
  refreshCyclingQuestAndSave,
  setOpeningCapitalActive,
  spendRevealToken,
  syncDailyWeeklyQuestsAndSave,
} from './metaProgressActions';
