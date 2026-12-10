import React from 'react';
import * as THREE from 'three';
import {
  Diorama2DThemeSpec,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import { WALL_TILE_STRIP_W, World1SeamlessWallTileSvg } from './World1WallAssetSvgs';
import {
  enforceCacheLimit,
  rasterizeReactSvgToCanvas,
  resolveDioramaThemeForSwatch,
} from './svgTextureRasterizer';
import { isStylizedPbrBevelsEnabled } from './world1StylizedPbr';
import { getWorldVisualDefinition } from '../../worlds/worldVisualRegistry';

interface CachedWallTileEntry {
  canvas: HTMLCanvasElement | null;
  pending: Array<(canvas: HTMLCanvasElement) => void>;
}

const MAX_WALL_TILE_CACHE = 48;
const wallTileCache = new Map<string, CachedWallTileEntry>();

/**
 * Pure horizontal UV repeat calculation for repeating 280-unit seamless architectural wall strips.
 */
export function computeWallTileRepeatX(length: number): number {
  if (!Number.isFinite(length) || length <= 0) return 0.25;
  return Math.max(0.05, length / WALL_TILE_STRIP_W);
}

export function resolveWallThemeForSwatch(
  swatchId?: string | null,
  fallbackTheme: Diorama2DThemeSpec = getDioramaThemeForWorld(1)
): Diorama2DThemeSpec {
  return resolveDioramaThemeForSwatch(swatchId, fallbackTheme) ?? fallbackTheme;
}

function makeWallRepeatTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  offsetX: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, 1);
  tex.offset.x = offsetX;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lazily rasterizes and caches the 280x560 seamless architectural wall tile (`512x1024`)
 * per swatch/theme and binds a lightweight repeating `CanvasTexture` onto `mat`,
 * reading live `mat.userData.wallRepeatX` and `mat.userData.wallUvOffsetX` on async resolve.
 */
export function bindCachedWallTileToMaterial(params: {
  mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  theme: Diorama2DThemeSpec;
  swatchId?: string | null;
  wallLength: number;
  maxAnisotropy?: number;
  experimentalWorldMode?: boolean;
}): () => void {
  const {
    mat,
    theme,
    swatchId = null,
    wallLength,
    maxAnisotropy = 4,
    experimentalWorldMode = true,
  } = params;
  const resolvedTheme = resolveWallThemeForSwatch(swatchId, theme);
  mat.color.set(resolvedTheme.worldTheme.wallBg);

  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof Image === 'undefined'
  ) {
    return () => {};
  }

  if (isStylizedPbrBevelsEnabled()) {
    const worldVisual = getWorldVisualDefinition(resolvedTheme.id, experimentalWorldMode);
    const customWall = worldVisual.createWallPbrMaps?.({
      theme: resolvedTheme,
      maxAnisotropy,
      swatchId,
    });
    if (customWall) {
      const liveRepeatX =
        typeof mat.userData.wallRepeatX === 'number' && mat.userData.wallRepeatX > 0
          ? (mat.userData.wallRepeatX as number)
          : computeWallTileRepeatX(wallLength);
      const liveOffsetX =
        typeof mat.userData.wallUvOffsetX === 'number'
          ? (mat.userData.wallUvOffsetX as number)
          : 0;
      const { set, normalScale, roughness, metalness, envMapIntensity, lookRole } = customWall;
      set.map.repeat.set(liveRepeatX, 1);
      set.map.offset.x = liveOffsetX;
      set.normalMap.repeat.set(liveRepeatX, 1);
      set.normalMap.offset.x = liveOffsetX;
      set.roughnessMap.repeat.set(liveRepeatX, 1);
      set.roughnessMap.offset.x = liveOffsetX;
      mat.map = set.map;
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.normalMap = set.normalMap;
        mat.normalScale.set(normalScale, normalScale);
        mat.roughnessMap = set.roughnessMap;
        mat.roughness = roughness;
        mat.metalness = metalness;
        mat.envMapIntensity = envMapIntensity;
        if (lookRole) {
          mat.userData.lookRole = lookRole;
        }
      }
      mat.color.setHex(0xffffff);
      mat.needsUpdate = true;
      return () => {
        set.dispose();
      };
    }
  }

  const cacheKey = swatchId ? `swatch:${swatchId}` : `theme:${resolvedTheme.id}`;
  let cancelled = false;
  let ownedTex: THREE.CanvasTexture | null = null;

  const applyCanvas = (canvas: HTMLCanvasElement) => {
    if (cancelled) return;
    ownedTex?.dispose();
    const liveRepeatX =
      typeof mat.userData.wallRepeatX === 'number' && mat.userData.wallRepeatX > 0
        ? (mat.userData.wallRepeatX as number)
        : computeWallTileRepeatX(wallLength);
    const liveOffsetX =
      typeof mat.userData.wallUvOffsetX === 'number'
        ? (mat.userData.wallUvOffsetX as number)
        : 0;
    ownedTex = makeWallRepeatTexture(canvas, liveRepeatX, liveOffsetX, maxAnisotropy);
    mat.map = ownedTex;
    mat.color.setHex(0xffffff);
    mat.needsUpdate = true;
  };

  let entry = wallTileCache.get(cacheKey);
  if (entry) {
    if (entry.canvas) {
      applyCanvas(entry.canvas);
    } else {
      entry.pending.push(applyCanvas);
    }
    return () => {
      cancelled = true;
      ownedTex?.dispose();
      ownedTex = null;
    };
  }

  entry = { canvas: null, pending: [applyCanvas] };
  enforceCacheLimit(wallTileCache, MAX_WALL_TILE_CACHE);
  wallTileCache.set(cacheKey, entry);

  const svgEl = React.createElement(World1SeamlessWallTileSvg, { theme: resolvedTheme });
  rasterizeReactSvgToCanvas({
    element: svgEl,
    width: 512,
    height: 1024,
    onReady: (canvas) => {
      entry!.canvas = canvas;
      const waiters = entry!.pending.splice(0, entry!.pending.length);
      waiters.forEach((fn) => fn(canvas));
    },
    onError: () => {
      wallTileCache.delete(cacheKey);
    },
  });

  return () => {
    cancelled = true;
    ownedTex?.dispose();
    ownedTex = null;
  };
}
