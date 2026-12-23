import type { PlayerProgressState } from '../types/game';

interface CachedStorageEntry {
  state: PlayerProgressState;
  dirty: boolean;
  revision: number;
}

const storageCacheMap = new WeakMap<Storage, Map<string, CachedStorageEntry>>();
const pendingFlushes = new Map<string, { storage: Storage; key: string; entry: CachedStorageEntry }>();

let globalSaveRevision = 1;
const revisionByKey = new Map<string, number>();

let flushTimerId: number | null = null;
let flushIdleId: number | null = null;
let lifecycleListenersBound = false;

const COALESCE_DEBOUNCE_MS = 400;
const IDLE_TIMEOUT_MS = 650;

function getStorageBucket(storage: Storage): Map<string, CachedStorageEntry> {
  let bucket = storageCacheMap.get(storage);
  if (!bucket) {
    bucket = new Map<string, CachedStorageEntry>();
    storageCacheMap.set(storage, bucket);
  }
  return bucket;
}

function flushSingleEntry(storage: Storage, key: string, entry: CachedStorageEntry): void {
  if (!entry.dirty) return;
  entry.dirty = false;
  try {
    storage.setItem(key, JSON.stringify(entry.state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function cancelScheduledFlush(): void {
  if (flushTimerId !== null) {
    globalThis.clearTimeout(flushTimerId);
    flushTimerId = null;
  }
  if (flushIdleId !== null && typeof window !== 'undefined') {
    const w = window as unknown as { cancelIdleCallback?: (id: number) => void };
    w.cancelIdleCallback?.(flushIdleId);
    flushIdleId = null;
  }
}

function bindLifecycleFlushListeners(): void {
  if (lifecycleListenersBound || typeof window === 'undefined') return;
  if (typeof window.addEventListener !== 'function') return;
  lifecycleListenersBound = true;

  const flushNow = () => {
    flushAllPendingStorageWrites();
  };

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushNow();
    });
  }
  window.addEventListener('pagehide', flushNow);
  window.addEventListener('beforeunload', flushNow);
}

function scheduleCoalescedFlush(): void {
  if (typeof window === 'undefined') {
    flushAllPendingStorageWrites();
    return;
  }
  bindLifecycleFlushListeners();
  cancelScheduledFlush();

  flushTimerId = globalThis.setTimeout(() => {
    flushTimerId = null;
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof w.requestIdleCallback === 'function') {
      flushIdleId = w.requestIdleCallback(
        () => {
          flushIdleId = null;
          flushAllPendingStorageWrites();
        },
        { timeout: IDLE_TIMEOUT_MS }
      );
    } else {
      flushAllPendingStorageWrites();
    }
  }, COALESCE_DEBOUNCE_MS) as unknown as number;
}

/**
 * Synchronously flushes every dirty in-memory progress entry to `localStorage`.
 * Called automatically on tab hide, pagehide, beforeunload, shift end, purchases,
 * resets, imports, and course switches.
 */
export function flushAllPendingStorageWrites(): void {
  cancelScheduledFlush();
  if (pendingFlushes.size === 0) return;
  const items = Array.from(pendingFlushes.values());
  pendingFlushes.clear();
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    flushSingleEntry(item.storage, item.key, item.entry);
  }
}

/**
 * Reads the latest `PlayerProgressState` from the in-memory hot cache (O(1), zero `JSON.parse`)
 * if available for `(storage, key)`, returning `null` on cold miss.
 */
export function readHotProgressState(
  storage: Storage,
  key: string
): PlayerProgressState | null {
  const bucket = storageCacheMap.get(storage);
  const entry = bucket?.get(key);
  return entry ? entry.state : null;
}

/**
 * Hydrates the in-memory hot cache after a cold `storage.getItem` + `sanitizeProgressState`.
 */
export function seedHotProgressState(
  storage: Storage,
  key: string,
  state: PlayerProgressState
): void {
  const bucket = getStorageBucket(storage);
  const existing = bucket.get(key);
  if (existing && existing.dirty) return;
  const rev = revisionByKey.get(key) ?? globalSaveRevision;
  bucket.set(key, { state, dirty: false, revision: rev });
}

/**
 * Updates the in-memory hot progress cache immediately and either persists synchronously
 * (`immediate: true`) or coalesces writes via 400ms debounce + `requestIdleCallback`.
 */
export function writeCoalescedProgressState(
  storage: Storage | null,
  key: string,
  state: PlayerProgressState,
  immediate: boolean
): number {
  const nextRev = ++globalSaveRevision;
  revisionByKey.set(key, nextRev);
  if (!storage) return nextRev;

  const bucket = getStorageBucket(storage);
  const entry: CachedStorageEntry = {
    state,
    dirty: !immediate,
    revision: nextRev,
  };
  bucket.set(key, entry);

  if (immediate) {
    pendingFlushes.delete(key);
    try {
      storage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  } else {
    pendingFlushes.set(key, { storage, key, entry });
    scheduleCoalescedFlush();
  }
  return nextRev;
}

export function getStorageKeySaveRevision(key: string): number {
  return revisionByKey.get(key) ?? 0;
}

export function hasPendingStorageWrites(): boolean {
  return pendingFlushes.size > 0;
}

export function clearCoalescedStorageCacheForTest(): void {
  cancelScheduledFlush();
  pendingFlushes.clear();
  revisionByKey.clear();
}
