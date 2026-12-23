import {
  getLevelInWorld,
  getWorldForLevel,
} from '../data/curriculum/worldScale';
import { VocabItem, WordSrsRecord } from '../types/game';
import {
  getCachedSrsRankedBuckets,
  pickBestSrsItem,
} from './cache/vocabIndexCache';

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
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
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

  const hasExcludes = Boolean(excludeIds && excludeIds.size > 0);
  const policy = getReviewPoolMixPolicy(currentShift);
  const cached = getCachedSrsRankedBuckets(
    unlockedCatalog,
    currentShift,
    wordSrsById,
    () => {
      const { currentWorldItems, priorWorldItems } = partitionCatalogByReviewBuckets(
        unlockedCatalog,
        currentShift
      );
      return {
        rankedPrior: sortBySrsPriority(priorWorldItems, currentShift, wordSrsById),
        rankedCurrent: sortBySrsPriority(currentWorldItems, currentShift, wordSrsById),
      };
    }
  );

  const firstUnexcluded = (list: VocabItem[]): VocabItem | null => {
    if (!hasExcludes) return list[0] ?? null;
    for (let i = 0; i < list.length; i++) {
      if (!excludeIds!.has(list[i].id)) return list[i];
    }
    return null;
  };

  const bestPrior = firstUnexcluded(cached.rankedPrior);
  const bestCurrent = firstUnexcluded(cached.rankedCurrent);

  if (bestPrior && bestCurrent) {
    return rng() < policy.priorShare ? bestPrior : bestCurrent;
  }
  if (bestPrior) return bestPrior;
  if (bestCurrent) return bestCurrent;

  // Fallback when all items in current/prior buckets are excluded: scan full catalog O(N)
  const unexcludedFallback = pickBestSrsItem(
    unlockedCatalog,
    hasExcludes ? excludeIds : undefined,
    (a, b) => compareSrsPriority(a, b, currentShift, wordSrsById)
  );
  if (unexcludedFallback) return unexcludedFallback;

  // If every single item in unlockedCatalog was excluded, fall back to unrestricted catalog
  if (cached.rankedPrior.length > 0 && cached.rankedCurrent.length > 0) {
    return rng() < policy.priorShare ? cached.rankedPrior[0] : cached.rankedCurrent[0];
  }
  return (
    cached.rankedPrior[0] ??
    cached.rankedCurrent[0] ??
    pickBestSrsItem(unlockedCatalog, undefined, (a, b) =>
      compareSrsPriority(a, b, currentShift, wordSrsById)
    )
  );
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

  const hasExcludes = Boolean(excludeIds && excludeIds.size > 0);
  const policy = getReviewPoolMixPolicy(currentShift);
  const cached = getCachedSrsRankedBuckets(
    unlockedCatalog,
    currentShift,
    wordSrsById,
    () => {
      const { currentWorldItems, priorWorldItems } = partitionCatalogByReviewBuckets(
        unlockedCatalog,
        currentShift
      );
      return {
        rankedPrior: sortBySrsPriority(priorWorldItems, currentShift, wordSrsById),
        rankedCurrent: sortBySrsPriority(currentWorldItems, currentShift, wordSrsById),
      };
    }
  );

  const picked: VocabItem[] = [];
  const pickedIds = new Set<string>();

  const takeFrom = (source: VocabItem[], limit: number, respectExcludes: boolean) => {
    let taken = 0;
    for (let i = 0; i < source.length; i++) {
      if (taken >= limit || picked.length >= safeCount) break;
      const item = source[i];
      if (pickedIds.has(item.id)) continue;
      if (respectExcludes && hasExcludes && excludeIds!.has(item.id)) continue;
      picked.push(item);
      pickedIds.add(item.id);
      taken += 1;
    }
  };

  const hasPriorAvail = hasExcludes
    ? cached.rankedPrior.some((it) => !excludeIds!.has(it.id))
    : cached.rankedPrior.length > 0;
  const hasCurrentAvail = hasExcludes
    ? cached.rankedCurrent.some((it) => !excludeIds!.has(it.id))
    : cached.rankedCurrent.length > 0;

  if (hasPriorAvail && hasCurrentAvail) {
    const priorQuota = Math.round(safeCount * policy.priorShare);
    const currentQuota = safeCount - priorQuota;
    takeFrom(cached.rankedPrior, priorQuota, true);
    takeFrom(cached.rankedCurrent, currentQuota, true);
  }

  // Top up any shortfall from remaining prior/current/unlocked candidates by priority
  if (picked.length < safeCount) {
    if (!cached.rankedAll) {
      cached.rankedAll = sortBySrsPriority(unlockedCatalog, currentShift, wordSrsById);
    }
    takeFrom(cached.rankedAll, safeCount - picked.length, true);
    // If excludes exhausted the entire catalog, fall back to unrestricted catalog
    if (picked.length === 0 && hasExcludes) {
      if (cached.rankedPrior.length > 0 && cached.rankedCurrent.length > 0) {
        const priorQuota = Math.round(safeCount * policy.priorShare);
        const currentQuota = safeCount - priorQuota;
        takeFrom(cached.rankedPrior, priorQuota, false);
        takeFrom(cached.rankedCurrent, currentQuota, false);
      }
      if (picked.length < safeCount) {
        takeFrom(cached.rankedAll, safeCount - picked.length, false);
      }
    }
  }

  return picked;
}
