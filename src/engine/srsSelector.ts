import {
  getLevelInWorld,
  getWorldForLevel,
} from '../data/curriculum/worldScale';
import { VocabItem, WordSrsRecord } from '../types/game';

export interface SrsPoolMixPolicy {
  priorShare: number;
  currentShare: number;
  priorWorldLookback: number | 'ALL';
  label: 'act_review' | 'global_recall' | 'standard_review';
}

/**
 * Optional runtime provider registered by React shift controllers so
 * `generateQuestionForLevel` can read live `progress.wordSrsById` without
 * forcing every intermediate caller to thread a new argument.
 * Remains `null` in pure unit tests unless explicitly registered.
 */
let activeWordSrsLookup: (() => Record<string, WordSrsRecord> | undefined) | null = null;

export function registerActiveWordSrsLookup(
  lookup: (() => Record<string, WordSrsRecord> | undefined) | null
): void {
  activeWordSrsLookup = lookup;
}

export function getActiveWordSrsSnapshot(): Record<string, WordSrsRecord> | undefined {
  return activeWordSrsLookup ? activeWordSrsLookup() : undefined;
}

/**
 * Returns the world-bucket mix policy for a Review shift based on its
 * 1..32 `levelInWorld` position:
 * - x8 / x15 (Act 1-2 Review): 50% current World + 50% previous 2 Worlds
 * - x24 / x30 (Global Recall / SRS Gauntlet): 70% ALL prior Worlds + 30% current World
 * - Any other Review shift: 60% ALL prior Worlds + 40% current World
 */
export function getReviewPoolMixPolicy(levelNumber: number): SrsPoolMixPolicy {
  const levelInWorld = getLevelInWorld(levelNumber);
  if (levelInWorld === 8 || levelInWorld === 15) {
    return {
      priorShare: 0.5,
      currentShare: 0.5,
      priorWorldLookback: 2,
      label: 'act_review',
    };
  }
  if (levelInWorld === 24 || levelInWorld === 30) {
    return {
      priorShare: 0.7,
      currentShare: 0.3,
      priorWorldLookback: 'ALL',
      label: 'global_recall',
    };
  }
  return {
    priorShare: 0.6,
    currentShare: 0.4,
    priorWorldLookback: 'ALL',
    label: 'standard_review',
  };
}

/**
 * Returns the strict SRS priority tier (lower number = higher priority):
 * 0: Overdue (`currentShift >= nextDueShift`) AND `mistakeCount > 0`
 * 1: Overdue (`currentShift >= nextDueShift`)
 * 2: Seen & not yet due (ordered by oldest `lastSeenShift`)
 * 3: Unseen unlocked word (`seenCount === 0` or missing record)
 */
export function getSrsPriorityTier(
  wordId: string,
  currentShift: number,
  wordSrsById?: Record<string, WordSrsRecord>
): 0 | 1 | 2 | 3 {
  const rec = wordSrsById?.[wordId];
  if (!rec || rec.seenCount <= 0) return 3;
  const isOverdue = currentShift >= rec.nextDueShift;
  if (isOverdue && rec.mistakeCount > 0) return 0;
  if (isOverdue) return 1;
  return 2;
}

export function isWordSrsOverdue(
  wordId: string,
  currentShift: number,
  wordSrsById?: Record<string, WordSrsRecord>
): boolean {
  const tier = getSrsPriorityTier(wordId, currentShift, wordSrsById);
  return tier === 0 || tier === 1;
}

export function compareSrsPriority(
  a: VocabItem,
  b: VocabItem,
  currentShift: number,
  wordSrsById?: Record<string, WordSrsRecord>
): number {
  const tierA = getSrsPriorityTier(a.id, currentShift, wordSrsById);
  const tierB = getSrsPriorityTier(b.id, currentShift, wordSrsById);
  if (tierA !== tierB) return tierA - tierB;

  const recA = wordSrsById?.[a.id];
  const recB = wordSrsById?.[b.id];

  if (tierA === 0 && recA && recB) {
    // Tier 0: Overdue + mistakes -> highest mistakeCount, then most overdue, then oldest lastSeenShift
    if (recB.mistakeCount !== recA.mistakeCount) {
      return recB.mistakeCount - recA.mistakeCount;
    }
    const overdueA = currentShift - recA.nextDueShift;
    const overdueB = currentShift - recB.nextDueShift;
    if (overdueB !== overdueA) return overdueB - overdueA;
    if (recA.lastSeenShift !== recB.lastSeenShift) {
      return recA.lastSeenShift - recB.lastSeenShift;
    }
  } else if (tierA === 1 && recA && recB) {
    // Tier 1: Overdue (no mistakes) -> most overdue first, then oldest lastSeenShift
    const overdueA = currentShift - recA.nextDueShift;
    const overdueB = currentShift - recB.nextDueShift;
    if (overdueB !== overdueA) return overdueB - overdueA;
    if (recA.lastSeenShift !== recB.lastSeenShift) {
      return recA.lastSeenShift - recB.lastSeenShift;
    }
  } else if (tierA === 2 && recA && recB) {
    // Tier 2: Seen -> oldest lastSeenShift first, then earliest nextDueShift, then mistakeCount
    if (recA.lastSeenShift !== recB.lastSeenShift) {
      return recA.lastSeenShift - recB.lastSeenShift;
    }
    if (recA.nextDueShift !== recB.nextDueShift) {
      return recA.nextDueShift - recB.nextDueShift;
    }
    if (recB.mistakeCount !== recA.mistakeCount) {
      return recB.mistakeCount - recA.mistakeCount;
    }
  }

  // Tier 3 (unseen) and final deterministic tie-breaker
  if (a.unlockShift !== b.unlockShift) return a.unlockShift - b.unlockShift;
  return a.id.localeCompare(b.id);
}

function getItemWorld(item: VocabItem): number {
  if (typeof item.world === 'number' && Number.isFinite(item.world) && item.world >= 1) {
    return Math.floor(item.world);
  }
  return getWorldForLevel(item.unlockShift || 1);
}

export interface ReviewBucketPartition {
  policy: SrsPoolMixPolicy;
  currentWorld: number;
  currentWorldItems: VocabItem[];
  priorWorldItems: VocabItem[];
}

export function partitionCatalogByReviewBuckets(
  unlockedCatalog: VocabItem[],
  currentShift: number
): ReviewBucketPartition {
  const currentWorld = getWorldForLevel(currentShift);
  const policy = getReviewPoolMixPolicy(currentShift);

  const currentWorldItems: VocabItem[] = [];
  const priorWorldItems: VocabItem[] = [];
  const minPriorWorld =
    policy.priorWorldLookback === 'ALL'
      ? 1
      : Math.max(1, currentWorld - policy.priorWorldLookback);

  for (const item of unlockedCatalog) {
    const itemWorld = getItemWorld(item);
    if (itemWorld === currentWorld) {
      currentWorldItems.push(item);
    } else if (currentWorld > 1 && itemWorld >= minPriorWorld && itemWorld < currentWorld) {
      priorWorldItems.push(item);
    }
  }

  return {
    policy,
    currentWorld,
    currentWorldItems,
    priorWorldItems,
  };
}

function sortBySrsPriority(
  items: VocabItem[],
  currentShift: number,
  wordSrsById?: Record<string, WordSrsRecord>
): VocabItem[] {
  return [...items].sort((a, b) => compareSrsPriority(a, b, currentShift, wordSrsById));
}

/**
 * Selects a single SRS review word from `unlockedCatalog` for `currentShift`.
 * Respects the x8/x15 (50/50) and x24/x30 (70/30) world-bucket mix policies
 * and falls back gracefully in World 1 (where no prior worlds exist) or when
 * one bucket is exhausted.
 */
export function selectSrsReviewWord(
  unlockedCatalog: VocabItem[],
  currentShift: number,
  wordSrsById?: Record<string, WordSrsRecord>,
  excludeIds?: Set<string>,
  rng: () => number = Math.random
): VocabItem | null {
  if (unlockedCatalog.length === 0) return null;

  const filtered =
    excludeIds && excludeIds.size > 0
      ? unlockedCatalog.filter((item) => !excludeIds.has(item.id))
      : unlockedCatalog;
  const candidateCatalog = filtered.length > 0 ? filtered : unlockedCatalog;

  const { policy, currentWorldItems, priorWorldItems } = partitionCatalogByReviewBuckets(
    candidateCatalog,
    currentShift
  );

  let chosenBucket: VocabItem[];
  if (priorWorldItems.length > 0 && currentWorldItems.length > 0) {
    chosenBucket = rng() < policy.priorShare ? priorWorldItems : currentWorldItems;
  } else if (priorWorldItems.length > 0) {
    chosenBucket = priorWorldItems;
  } else if (currentWorldItems.length > 0) {
    chosenBucket = currentWorldItems;
  } else {
    chosenBucket = candidateCatalog;
  }

  const ranked = sortBySrsPriority(chosenBucket, currentShift, wordSrsById);
  return ranked[0] ?? null;
}

/**
 * Builds an ordered batch of up to `count` distinct SRS review words matching the
 * shift's exact world-mix quota (50/50 on x8 & x15, 70/30 on x24 & x30, 60/40 otherwise),
 * with strict SRS priority inside each bucket and graceful World 1 fallback.
 */
export function selectSrsReviewPool(
  unlockedCatalog: VocabItem[],
  currentShift: number,
  count: number,
  wordSrsById?: Record<string, WordSrsRecord>,
  excludeIds?: Set<string>
): VocabItem[] {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0 || unlockedCatalog.length === 0) return [];

  const filtered =
    excludeIds && excludeIds.size > 0
      ? unlockedCatalog.filter((item) => !excludeIds.has(item.id))
      : unlockedCatalog;
  const candidateCatalog = filtered.length > 0 ? filtered : unlockedCatalog;

  const { policy, currentWorldItems, priorWorldItems } = partitionCatalogByReviewBuckets(
    candidateCatalog,
    currentShift
  );

  const rankedPrior = sortBySrsPriority(priorWorldItems, currentShift, wordSrsById);
  const rankedCurrent = sortBySrsPriority(currentWorldItems, currentShift, wordSrsById);

  const picked: VocabItem[] = [];
  const pickedIds = new Set<string>();

  const takeFrom = (source: VocabItem[], limit: number) => {
    let taken = 0;
    for (const item of source) {
      if (taken >= limit || picked.length >= safeCount) break;
      if (pickedIds.has(item.id)) continue;
      picked.push(item);
      pickedIds.add(item.id);
      taken += 1;
    }
  };

  if (rankedPrior.length > 0 && rankedCurrent.length > 0) {
    const priorQuota = Math.round(safeCount * policy.priorShare);
    const currentQuota = safeCount - priorQuota;
    takeFrom(rankedPrior, priorQuota);
    takeFrom(rankedCurrent, currentQuota);
  }

  // Top up any shortfall from remaining prior/current/unlocked candidates by priority
  if (picked.length < safeCount) {
    const rankedAll = sortBySrsPriority(candidateCatalog, currentShift, wordSrsById);
    takeFrom(rankedAll, safeCount - picked.length);
  }

  return picked;
}
