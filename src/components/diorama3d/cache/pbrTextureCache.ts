import * as THREE from 'three';
import { getDevicePerfProfile } from '../../../utils/devicePerfTier';
import { IS_SOFTWARE_GL } from '../stage/stageTypes';

export interface CachedPbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  dispose: () => void;
}

const MAX_PBR_SET_CACHE = 28;
const MAX_CANVAS_TEX_CACHE = 32;
const MAX_IMAGE_TEX_CACHE = 48;

const pbrSetCache = new Map<string, CachedPbrTextureSet>();
const canvasTexCache = new Map<string, THREE.CanvasTexture>();
const imageTexCache = new Map<string, THREE.Texture>();
const imageElCache = new Map<string, Promise<HTMLImageElement | null>>();
const sharedTexLoader = new THREE.TextureLoader();

/**
 * Caps texture anisotropy consistently to the active device's GPU tier profile
 * so mobile/low-power devices never waste sampler bandwidth while desktops stay crisp.
 */
export function getEffectiveMaxAnisotropy(requested = 8): number {
  const cap = getDevicePerfProfile(IS_SOFTWARE_GL).maxAnisotropy;
  return Math.max(1, Math.min(cap, requested));
}

function cloneTextureSharingSource<T extends THREE.Texture>(base: T): T {
  const clone = base.clone() as T;
  clone.source = base.source;
  clone.needsUpdate = true;
  return clone;
}

function touchLru<K, V>(
  cache: Map<K, V>,
  key: K,
  value: V,
  maxSize: number,
  onEvict: (v: V) => void
): void {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  while (cache.size > maxSize) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldVal = cache.get(oldestKey);
    cache.delete(oldestKey);
    if (oldVal !== undefined) onEvict(oldVal);
  }
}

/**
 * Caches a procedural PBR texture set (`map`, `normalMap`, `roughnessMap`) by `key`
 * and returns a lightweight clone sharing the exact same GPU `THREE.Source` buffers.
 * Calling `.dispose()` on the returned handle only releases the clone wrapper so the
 * cached GPU textures remain instant (0ms) on future world switches & shift restarts.
 */
export function acquireCachedPbrSet(
  key: string,
  factory: () => CachedPbrTextureSet
): CachedPbrTextureSet {
  let base = pbrSetCache.get(key);
  if (!base) {
    base = factory();
  }
  touchLru(pbrSetCache, key, base, MAX_PBR_SET_CACHE, (old) => old.dispose());

  const map = cloneTextureSharingSource(base.map);
  const normalMap = cloneTextureSharingSource(base.normalMap);
  const roughnessMap = cloneTextureSharingSource(base.roughnessMap);

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Caches a standalone procedural `CanvasTexture` by `key` and returns a clone sharing
 * the underlying GPU `THREE.Source` (disposing the returned handle never destroys the cache).
 */
export function acquireCachedCanvasTexture(
  key: string,
  factory: () => THREE.CanvasTexture
): THREE.CanvasTexture {
  let base = canvasTexCache.get(key);
  if (!base) {
    base = factory();
  }
  touchLru(canvasTexCache, key, base, MAX_CANVAS_TEX_CACHE, (old) => old.dispose());
  return cloneTextureSharingSource(base);
}

/**
 * Shared singleton URL texture loader with LRU caching and capped anisotropy.
 * Returns a persistent cached `THREE.Texture` (callers MUST NOT dispose it directly).
 */
export function getCachedUrlTexture(
  url: string,
  opts?: {
    maxAnisotropy?: number;
    generateMipmaps?: boolean;
    onLoad?: (tex: THREE.Texture) => void;
  }
): THREE.Texture {
  const existing = imageTexCache.get(url);
  if (existing) {
    imageTexCache.delete(url);
    imageTexCache.set(url, existing);
    if (opts?.onLoad && existing.image) {
      opts.onLoad(existing);
    }
    return existing;
  }

  const genMipmaps = opts?.generateMipmaps ?? true;
  const aniso = getEffectiveMaxAnisotropy(opts?.maxAnisotropy ?? 4);
  const tex = sharedTexLoader.load(url, (loaded) => {
    loaded.needsUpdate = true;
    opts?.onLoad?.(loaded);
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = genMipmaps;
  tex.minFilter = genMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = aniso;

  touchLru(imageTexCache, url, tex, MAX_IMAGE_TEX_CACHE, (old) => old.dispose());
  return tex;
}

/**
 * Loads & caches a raw `HTMLImageElement` by URL once so procedural canvases that composite
 * painterly JPGs (`w7_floor_terracotta_moss`, `w7_center_rug`, `w7_backdrop_garden`, etc.)
 * resolve synchronously on revisit without re-fetching or racing against disposal.
 */
export function loadCachedImageElement(url: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  const existing = imageElCache.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageElCache.delete(url);
      resolve(null);
    };
    img.src = url;
  });
  imageElCache.set(url, promise);
  return promise;
}
