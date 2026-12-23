import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { getSharedMicroGrainTextures } from './cache/threeAssetCache';

export interface DecorResourceTracker {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  makeMat: (
    hex: string,
    roughness?: number,
    metalness?: number,
    envMapIntensity?: number
  ) => THREE.Material;
  makeGlassMat: (
    hex: string,
    opacity?: number,
    roughness?: number,
    metalness?: number
  ) => THREE.Material;
  disposeAll: () => void;
}

/**
 * Enables grounded 3D shadow casting & receiving across a subtree of static/animated meshes.
 */
export function enablePbrShadowsOnSubtree(root: THREE.Object3D, usePbr: boolean): void {
  if (!usePbr) return;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const isTransparent = Boolean(mat && 'transparent' in mat && mat.transparent);
    const isBasicUnlit = mat instanceof THREE.MeshBasicMaterial;
    obj.castShadow = !isTransparent && !isBasicUnlit;
    obj.receiveShadow = !isTransparent;
  });
}

/**
 * Deduplicated PBR resource tracker for Worlds 2–7 architectural & decor builders.
 * - Shares process-wide singleton micro-grain bump/albedo textures (0ms per world switch).
 * - Deduplicates `makeMat` & `makeGlassMat` by exact material parameter signature so
 *   `mergeStaticMeshesByMaterial` collapses duplicate draw calls across sub-builders.
 */
export function createDecorResourceTracker(usePbr: boolean): DecorResourceTracker {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const matCache = new Map<string, THREE.Material>();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  // Shared singleton micro-grain textures (never disposed on world switch!)
  const grains = usePbr ? getSharedMicroGrainTextures() : null;
  const organicGrainTex = grains ? grains.organic : null;
  const directionalGrainTex = grains ? grains.directional : null;

  const makeMat = (
    hex: string,
    roughness = 0.52,
    metalness = 0.12,
    envMapIntensity = 0.68
  ): THREE.Material => {
    const key = usePbr
      ? `std|${hex.toLowerCase()}|${roughness.toFixed(2)}|${metalness.toFixed(2)}|${envMapIntensity.toFixed(2)}`
      : `bas|${hex.toLowerCase()}`;
    const existing = matCache.get(key);
    if (existing) return existing;

    if (!usePbr) {
      const m = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) }));
      matCache.set(key, m);
      return m;
    }
    const useDir =
      metalness >= 0.45 || (roughness >= 0.42 && roughness <= 0.62 && metalness <= 0.12);
    const grain = useDir ? directionalGrainTex : organicGrainTex;
    const m = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        map: grain,
        bumpMap: grain,
        bumpScale: metalness >= 0.5 ? 0.45 : 0.95,
        roughness,
        metalness,
        envMapIntensity,
      })
    );
    matCache.set(key, m);
    return m;
  };

  const makeGlassMat = (
    hex: string,
    opacity = 0.45,
    roughness = 0.12,
    metalness = 0.14
  ): THREE.Material => {
    const key = usePbr
      ? `glstd|${hex.toLowerCase()}|${opacity.toFixed(2)}|${roughness.toFixed(2)}|${metalness.toFixed(2)}`
      : `glbas|${hex.toLowerCase()}|${opacity.toFixed(2)}`;
    const existing = matCache.get(key);
    if (existing) return existing;

    const m = trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity: 1.25,
            transparent: true,
            opacity,
            depthWrite: false,
          })
        : new THREE.MeshBasicMaterial({
            color: new THREE.Color(hex),
            transparent: true,
            opacity,
            depthWrite: false,
          })
    );
    matCache.set(key, m);
    return m;
  };

  const disposeAll = () => {
    matCache.clear();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return { trackGeo, trackMat, trackTex, makeMat, makeGlassMat, disposeAll };
}

/**
 * Resolves the active 0..4 decoration progression tier.
 */
export function resolveDecorTier(isDecorUpgraded: boolean, decorTier?: number): number {
  if (typeof decorTier === 'number' && Number.isFinite(decorTier)) {
    return Math.max(0, Math.min(4, Math.floor(decorTier)));
  }
  return isDecorUpgraded ? 3 : 0;
}

export interface TieredDecorGroups {
  /** Root groups for tiers 0..4 (each holds a `static` sub-group that gets batched). */
  roots: [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  statics: [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  /** Registers a lazy builder for `tier` (1..4) that only runs & batches on first unlock. */
  setLazyTierBuilder: (tier: 1 | 2 | 3 | 4, buildFn: () => void) => void;
  mergeAllStatics: (trackGeo: <T extends THREE.BufferGeometry>(g: T) => T) => void;
  applyTier: (effectiveTier: number) => void;
}

export function createTieredDecorGroups(parent: THREE.Group, prefix: string): TieredDecorGroups {
  const roots = [0, 1, 2, 3, 4].map((t) => {
    const g = new THREE.Group();
    g.name = `${prefix}_tier_${t}`;
    parent.add(g);
    return g;
  }) as [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];

  const statics = roots.map((r, t) => {
    const sg = new THREE.Group();
    sg.name = `${prefix}_tier_${t}_static`;
    r.add(sg);
    return sg;
  }) as [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];

  const lazyBuilders: Array<(() => void) | null> = [null, null, null, null, null];
  const mergedTiers: boolean[] = [false, false, false, false, false];
  let savedTrackGeo: (<T extends THREE.BufferGeometry>(g: T) => T) | null = null;

  const finalizeTier = (t: number) => {
    if (mergedTiers[t]) return;
    mergedTiers[t] = true;
    enablePbrShadowsOnSubtree(roots[t], true);
    if (statics[t].children.length > 0 && savedTrackGeo) {
      mergeStaticMeshesByMaterial(statics[t], savedTrackGeo);
    }
  };

  const setLazyTierBuilder: TieredDecorGroups['setLazyTierBuilder'] = (tier, buildFn) => {
    lazyBuilders[tier] = buildFn;
  };

  const mergeAllStatics = (trackGeo: <T extends THREE.BufferGeometry>(g: T) => T) => {
    savedTrackGeo = trackGeo;
    for (let t = 0; t < roots.length; t++) {
      // Only merge tiers that were eagerly populated (skip registered lazy tiers until unlocked)
      if (!lazyBuilders[t]) {
        finalizeTier(t);
      }
    }
  };

  let lastTier = -1;
  const applyTier = (effectiveTier: number) => {
    if (effectiveTier === lastTier) return;
    lastTier = effectiveTier;
    for (let t = 1; t < roots.length; t++) {
      const show = effectiveTier >= t;
      if (show && lazyBuilders[t]) {
        const fn = lazyBuilders[t]!;
        lazyBuilders[t] = null;
        fn();
        finalizeTier(t);
      }
      roots[t].visible = show;
    }
  };

  applyTier(0);

  return { roots, statics, setLazyTierBuilder, mergeAllStatics, applyTier };
}
