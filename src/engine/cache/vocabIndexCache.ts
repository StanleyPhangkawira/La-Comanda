import type { VocabItem, WordSrsRecord } from '../../types/game';

// ── Monotonic SRS Revision Tracking ──────────────────────────────────────────

let srsRevision = 1;

export function getSrsRevision(): number {
  return srsRevision;
}

export function bumpSrsRevision(): number {
  srsRevision += 1;
  return srsRevision;
}

// ── Shift-Indexed Vocab Lookups (O(1) per shift) ─────────────────────────────

const EMPTY_VOCAB: VocabItem[] = [];
const vocabByShiftCache = new WeakMap<readonly VocabItem[], Map<number, VocabItem[]>>();

let shiftIndexHits = 0;
let shiftIndexMisses = 0;

/**
 * Returns all `VocabItem` entries unlocking on `shiftNumber` in O(1) via a lazily built
 * `Map<shift, VocabItem[]>` scoped by catalog reference (supports ES, DE, and JA).
 */
export function getCachedVocabItemsForShift(
  catalog: readonly VocabItem[],
  shiftNumber: number
): VocabItem[] {
  let byShift = vocabByShiftCache.get(catalog);
  if (!byShift) {
    shiftIndexMisses += 1;
    byShift = new Map<number, VocabItem[]>();
    for (let i = 0; i < catalog.length; i++) {
      const item = catalog[i];
      const shift = item.unlockShift;
      let bucket = byShift.get(shift);
      if (!bucket) {
        bucket = [];
        byShift.set(shift, bucket);
      }
      bucket.push(item);
    }
    vocabByShiftCache.set(catalog, byShift);
  } else {
    shiftIndexHits += 1;
  }
  return byShift.get(shiftNumber) ?? EMPTY_VOCAB;
}

// ── Sorted Prefix Index for `getUnlocked*UpToShift` (O(1) memoized) ──────────

interface ShiftPrefixIndex<T extends { unlockShift?: number }> {
  sorted: T[];
  shifts: Int32Array;
  memoByShift: Map<number, T[]>;
}

const prefixIndexCache = new WeakMap<readonly { unlockShift?: number }[], ShiftPrefixIndex<{ unlockShift?: number }>>();

/**
 * Memoizes `list.filter(item => (item.unlockShift || 1) <= shiftNumber)` using a
 * pre-sorted copy + binary search upper bound + per-shift slice cache.
 */
export function getCachedUnlockedUpToShift<T extends { unlockShift?: number }>(
  list: readonly T[],
  shiftNumber: number,
  fallbackCount: number
): T[] {
  let idx = prefixIndexCache.get(list) as ShiftPrefixIndex<T> | undefined;
  if (!idx) {
    const sorted = list.slice().sort((a, b) => (a.unlockShift || 1) - (b.unlockShift || 1));
    const shifts = new Int32Array(sorted.length);
    for (let i = 0; i < sorted.length; i++) {
      shifts[i] = sorted[i].unlockShift || 1;
    }
    idx = { sorted, shifts, memoByShift: new Map() };
    prefixIndexCache.set(list, idx as unknown as ShiftPrefixIndex<{ unlockShift?: number }>);
  }

  const cached = idx.memoByShift.get(shiftNumber);
  if (cached) return cached;

  // Binary search upper bound for `shifts[i] <= shiftNumber`
  const shifts = idx.shifts;
  let lo = 0;
  let hi = shifts.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (shifts[mid] <= shiftNumber) lo = mid + 1;
    else hi = mid;
  }

  const result = lo > 0 ? idx.sorted.slice(0, lo) : list.slice(0, fallbackCount);
  if (idx.memoByShift.size > 400) {
    idx.memoByShift.clear();
  }
  idx.memoByShift.set(shiftNumber, result);
  return result;
}

// ── First-Word Prefix Map for O(tokens) Multiword Extraction ─────────────────

interface MultiwordCandidate {
  headwordLower: string;
  item: VocabItem;
}

interface MultiwordPrefixIndex {
  byFirstWord: Map<string, MultiwordCandidate[]>;
}

const multiwordIndexByCatalog = new WeakMap<readonly VocabItem[], MultiwordPrefixIndex>();
const MULTIWORD_CLEAN_RE = /^[¡¿"'([{-]+|[.,!?;:"')\]}]+$/g;

function normalizeWordEdge(raw: string): string {
  return raw.toLowerCase().replace(MULTIWORD_CLEAN_RE, '');
}

function getMultiwordPrefixIndex(catalog: readonly VocabItem[]): MultiwordPrefixIndex {
  let index = multiwordIndexByCatalog.get(catalog);
  if (index) return index;

  const byFirstWord = new Map<string, MultiwordCandidate[]>();
  const multi = catalog
    .filter((item) => item.headword.includes(' '))
    .sort((a, b) => b.headword.length - a.headword.length);

  for (let i = 0; i < multi.length; i++) {
    const item = multi[i];
    const headwordLower = item.headword.toLowerCase();
    const spaceIdx = headwordLower.indexOf(' ');
    const firstWord = normalizeWordEdge(spaceIdx > 0 ? headwordLower.slice(0, spaceIdx) : headwordLower);
    if (!firstWord) continue;
    let bucket = byFirstWord.get(firstWord);
    if (!bucket) {
      bucket = [];
      byFirstWord.set(firstWord, bucket);
    }
    bucket.push({ headwordLower, item });
  }

  index = { byFirstWord };
  multiwordIndexByCatalog.set(catalog, index);
  return index;
}

/**
 * Matches multiword phrases from `catalog` against `text` in O(tokens_in_text) using
 * a first-word prefix `Map`, replacing O(685) linear `.includes()` scans per ticket.
 */
export function matchMultiwordPhrasesFast(
  textLower: string,
  rawTokens: readonly string[],
  catalog: readonly VocabItem[],
  out: Map<string, VocabItem>
): void {
  const { byFirstWord } = getMultiwordPrefixIndex(catalog);
  const checkedFirstWords = new Set<string>();
  for (let i = 0; i < rawTokens.length; i++) {
    const first = normalizeWordEdge(rawTokens[i]);
    if (!first || checkedFirstWords.has(first)) continue;
    checkedFirstWords.add(first);
    const bucket = byFirstWord.get(first);
    if (!bucket) continue;
    for (let j = 0; j < bucket.length; j++) {
      const cand = bucket[j];
      if (!out.has(cand.item.id) && textLower.includes(cand.headwordLower)) {
        out.set(cand.item.id, cand.item);
      }
    }
  }
}

// ── SRS Ranked Bucket Cache & O(N) Top-1 Selection ───────────────────────────

interface SrsCachedEntry {
  currentShift: number;
  srsRev: number;
  wordSrsRef: Record<string, WordSrsRecord> | undefined;
  rankedPrior: VocabItem[];
  rankedCurrent: VocabItem[];
  rankedAll?: VocabItem[];
}

const srsBucketCache = new WeakMap<readonly VocabItem[], SrsCachedEntry>();

let srsCacheHits = 0;
let srsCacheMisses = 0;

export function getCachedSrsRankedBuckets(
  unlockedCatalog: readonly VocabItem[],
  currentShift: number,
  wordSrsById: Record<string, WordSrsRecord> | undefined,
  buildBuckets: () => { rankedPrior: VocabItem[]; rankedCurrent: VocabItem[] }
): SrsCachedEntry {
  const rev = srsRevision;
  const existing = srsBucketCache.get(unlockedCatalog);
  if (
    existing &&
    existing.currentShift === currentShift &&
    existing.srsRev === rev &&
    existing.wordSrsRef === wordSrsById
  ) {
    srsCacheHits += 1;
    return existing;
  }

  srsCacheMisses += 1;
  const { rankedPrior, rankedCurrent } = buildBuckets();
  const entry: SrsCachedEntry = {
    currentShift,
    srsRev: rev,
    wordSrsRef: wordSrsById,
    rankedPrior,
    rankedCurrent,
  };
  srsBucketCache.set(unlockedCatalog, entry);
  return entry;
}

/**
 * O(N) minimum-priority selection over `items` (skipping excluded IDs) without
 * allocating a cloned array or running O(N log N) `.sort()`.
 */
export function pickBestSrsItem(
  items: readonly VocabItem[],
  excludeIds: ReadonlySet<string> | undefined,
  compareFn: (a: VocabItem, b: VocabItem) => number
): VocabItem | null {
  let best: VocabItem | null = null;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (excludeIds && excludeIds.has(item.id)) continue;
    if (best === null || compareFn(item, best) < 0) {
      best = item;
    }
  }
  return best;
}

export function clearVocabAndSrsCaches(): void {
  bumpSrsRevision();
  shiftIndexHits = 0;
  shiftIndexMisses = 0;
  srsCacheHits = 0;
  srsCacheMisses = 0;
}

export function getVocabCacheStats() {
  return {
    srsRevision,
    shiftIndexHits,
    shiftIndexMisses,
    srsCacheHits,
    srsCacheMisses,
  };
}
