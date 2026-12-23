/**
 * Smart idle asset preloader & versioned browser Cache API helper.
 * - Gracefully no-ops in Capacitor native WebViews (where local files are already bundled),
 *   tests/Node, or browsers without `caches`.
 * - Deduplicates in-flight fetches & image decodes, and cleans up stale cache versions.
 */

export const ASSET_CACHE_NAME = 'la-comanda-assets-v1';
const ASSET_CACHE_PREFIX = 'la-comanda-assets-';

const prefetchedUrls = new Set<string>();
const decodedImageUrls = new Set<string>();
let staleCacheCleanupDone = false;

function isCacheApiUsable(): boolean {
  if (typeof window === 'undefined' || typeof caches === 'undefined') return false;
  const proto = window.location?.protocol ?? '';
  // Cache API only supports http(s) origins (skip capacitor://, file://, chrome-extension://)
  return proto === 'https:' || proto === 'http:';
}

/** Removes any previous `la-comanda-assets-*` Cache API buckets once per session. */
export async function pruneStaleAssetCaches(): Promise<void> {
  if (staleCacheCleanupDone || !isCacheApiUsable()) return;
  staleCacheCleanupDone = true;
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith(ASSET_CACHE_PREFIX) && k !== ASSET_CACHE_NAME)
        .map((k) => caches.delete(k))
    );
  } catch {
    // Ignore restricted storage / private-browsing Cache API failures
  }
}

/**
 * Warms a single static asset URL in the versioned Cache API (if on http/https) so
 * repeat world visits, GLB props, textures, and audio clips resolve directly from disk.
 */
export async function cacheAssetUrl(url: string): Promise<boolean> {
  if (!url || prefetchedUrls.has(url)) return true;
  prefetchedUrls.add(url);
  if (!isCacheApiUsable()) return false;

  try {
    void pruneStaleAssetCaches();
    const cache = await caches.open(ASSET_CACHE_NAME);
    const existing = await cache.match(url);
    if (existing) return true;
    const response = await fetch(url, { credentials: 'same-origin' });
    if (response.ok) {
      await cache.put(url, response.clone());
      return true;
    }
  } catch {
    // Allow future retry on transient offline/network error
    prefetchedUrls.delete(url);
  }
  return false;
}

/**
 * Fetches an asset preferring the versioned Cache API (stale-while-cached for immutable
 * static media), falling back seamlessly to standard `fetch()`.
 */
export async function fetchCachedAsset(url: string): Promise<Response> {
  if (!isCacheApiUsable()) {
    return fetch(url, { credentials: 'same-origin' });
  }
  try {
    const cache = await caches.open(ASSET_CACHE_NAME);
    const cached = await cache.match(url);
    if (cached) return cached;
    const response = await fetch(url, { credentials: 'same-origin' });
    if (response.ok) {
      void cache.put(url, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return fetch(url, { credentials: 'same-origin' });
  }
}

/**
 * Eagerly decodes an image URL off the main thread (`img.decode()`) and optionally warms
 * the persistent Cache API entry. Safe no-op in non-DOM environments.
 */
export function preloadAndDecodeImage(url: string): void {
  if (!url || decodedImageUrls.has(url)) return;
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  decodedImageUrls.add(url);

  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  void img.decode?.().catch(() => {});
  void cacheAssetUrl(url);
}

const WORLD_STATIC_ASSETS: Partial<Record<number, readonly string[]>> = {
  1: [
    './assets/worlds/w1/w1_art_hills.jpg',
    './assets/worlds/w1/w1_art_street.jpg',
    './assets/worlds/w1/w1_art_culinary.jpg',
    './assets/worlds/w1/w1_window_garden.jpg',
    './assets/custom/maps/map_w01_cafe.webp',
  ],
  2: ['./assets/custom/maps/map_w02_patio.webp'],
  3: ['./assets/custom/maps/map_w03_clockwork.webp'],
  4: ['./assets/custom/maps/map_w04_market.webp'],
  5: ['./assets/custom/maps/map_w05_coastal.webp'],
  6: ['./assets/custom/maps/map_w06_studio.webp'],
  7: [
    './assets/worlds/w7/w7_art_botanical_1.jpg',
    './assets/worlds/w7/w7_art_botanical_2.jpg',
    './assets/worlds/w7/w7_backdrop_garden.jpg',
    './assets/worlds/w7/w7_floor_terracotta_moss.jpg',
    './assets/worlds/w7/w7_center_rug.jpg',
    './assets/models/w7/w7_fountain.glb',
    './assets/models/w7/w7_garden_bench.glb',
    './assets/models/w7/w7_lantern_sconce.glb',
    './assets/models/w7/w7_hanging_basket.glb',
    './assets/models/w7/w7_botanical_planter.glb',
    './assets/models/w7/w7_arched_window.glb',
    './assets/custom/maps/map_w07_botanical.jpg',
  ],
};

/**
 * Schedules low-priority idle prefetching for a world's static textures/GLB hero props
 * so entering that world's 3D bistro has zero pop-in or network stalls.
 */
export function prefetchWorldAssetsIdle(worldNumber: number): () => void {
  const urls = WORLD_STATIC_ASSETS[worldNumber];
  if (!urls || urls.length === 0 || typeof window === 'undefined') {
    return () => {};
  }

  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      if (url.endsWith('.glb')) {
        void cacheAssetUrl(url);
      } else {
        preloadAndDecodeImage(url);
      }
    }
  };

  const w = window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof w.requestIdleCallback === 'function') {
    const id = w.requestIdleCallback(run, { timeout: 2500 });
    return () => {
      cancelled = true;
      w.cancelIdleCallback?.(id);
    };
  }
  const timer = window.setTimeout(run, 1200);
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}

export function getAssetPreloaderStats() {
  return {
    prefetchedCount: prefetchedUrls.size,
    decodedImageCount: decodedImageUrls.size,
  };
}
