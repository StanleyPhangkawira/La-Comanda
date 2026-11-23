import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import {
  Diorama2DThemeSpec,
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';
import { WALL_TILE_STRIP_W, World1SeamlessWallTileSvg } from './World1WallAssetSvgs';

interface CachedWallTileEntry {
  canvas: HTMLCanvasElement | null;
  pending: Array<(canvas: HTMLCanvasElement) => void>;
}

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
  if (!swatchId) return fallbackTheme;
  const sw = getCrossWorldMaterialById(swatchId);
  if (!sw) return fallbackTheme;
  if (sw.sourceWorld >= 1 && sw.sourceWorld <= 12) {
    return getDioramaThemeForWorld(sw.sourceWorld);
  }
  if (sw.id.includes('abyss')) return getDioramaThemeById('underwater');
  if (sw.id.includes('neon')) return getDioramaThemeById('neon');
  if (sw.id.includes('rooftop')) return getDioramaThemeById('rooftop');
  if (sw.id.includes('futuristic')) return getDioramaThemeById('futuristic');
  return fallbackTheme;
}

function makeWallRepeatTexture(
  canvas: HTMLCanvasElement,
  wallLength: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(computeWallTileRepeatX(wallLength), 1);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lazily rasterizes and caches the 280x560 seamless architectural wall tile (`512x1024`)
 * per swatch/theme and binds a lightweight repeating `CanvasTexture` onto `mat`.
 */
export function bindCachedWallTileToMaterial(params: {
  mat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  theme: Diorama2DThemeSpec;
  swatchId?: string | null;
  wallLength: number;
  maxAnisotropy?: number;
}): () => void {
  const { mat, theme, swatchId = null, wallLength, maxAnisotropy = 4 } = params;
  const resolvedTheme = resolveWallThemeForSwatch(swatchId, theme);
  mat.color.set(resolvedTheme.worldTheme.wallBg);

  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof Image === 'undefined'
  ) {
    return () => {};
  }

  const cacheKey = swatchId ? `swatch:${swatchId}` : `theme:${resolvedTheme.id}`;
  let cancelled = false;
  let ownedTex: THREE.CanvasTexture | null = null;

  const applyCanvas = (canvas: HTMLCanvasElement) => {
    if (cancelled) return;
    ownedTex?.dispose();
    ownedTex = makeWallRepeatTexture(canvas, wallLength, maxAnisotropy);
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
  wallTileCache.set(cacheKey, entry);

  const svgEl = React.createElement(World1SeamlessWallTileSvg, { theme: resolvedTheme });
  const markup = renderToStaticMarkup(svgEl);
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    URL.revokeObjectURL(url);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 1024);
    ctx.drawImage(img, 0, 0, 512, 1024);
    entry!.canvas = canvas;
    const waiters = entry!.pending.splice(0, entry!.pending.length);
    waiters.forEach((fn) => fn(canvas));
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    wallTileCache.delete(cacheKey);
  };
  img.src = url;

  return () => {
    cancelled = true;
    ownedTex?.dispose();
    ownedTex = null;
  };
}
