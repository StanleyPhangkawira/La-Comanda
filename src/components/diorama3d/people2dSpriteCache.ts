import React from 'react';
import * as THREE from 'three';
import type { CachedSpriteBundle, ParsedSpriteBundle } from './people2dSvgLayerSplitter';

export const PAPER_DOLL_CANVAS_PX = 384; // 2x supersampled crisp CanvasTexture

/**
 * Shared LRU cache of rasterized Paper-Doll sprite bundles across all active characters.
 * Uses `generateMipmaps = false` with `LinearFilter` to save 33% GPU VRAM and upload time
 * with zero visual change to character rendering.
 */
export function createPaperDollSpriteCacheWithSplitter(
  splitFn: (element: React.ReactElement) => ParsedSpriteBundle,
  maxBundles = 120,
  maxAnisotropy = 4
) {
  const cache = new Map<string, CachedSpriteBundle>();
  let disposed = false;

  const disposeBundle = (bundle: CachedSpriteBundle) => {
    bundle.layers.forEach((l) => l.texture?.dispose());
  };

  const touch = (key: string, bundle: CachedSpriteBundle) => {
    if (cache.has(key)) cache.delete(key);
    cache.set(key, bundle);
    if (cache.size > maxBundles) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) {
        const old = cache.get(oldestKey);
        cache.delete(oldestKey);
        if (old) disposeBundle(old);
      }
    }
  };

  const rasterizeSvgMarkup = (
    markup: string,
    onDone: (tex: THREE.CanvasTexture | null) => void
  ) => {
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (disposed) {
        onDone(null);
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = PAPER_DOLL_CANVAS_PX;
      canvas.height = PAPER_DOLL_CANVAS_PX;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onDone(null);
        return;
      }
      ctx.clearRect(0, 0, PAPER_DOLL_CANVAS_PX, PAPER_DOLL_CANVAS_PX);
      ctx.drawImage(img, 0, 0, PAPER_DOLL_CANVAS_PX, PAPER_DOLL_CANVAS_PX);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(4, maxAnisotropy);
      tex.needsUpdate = true;
      onDone(tex);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      onDone(null);
    };
    img.src = url;
  };

  const getOrRequest = (
    key: string,
    elementFactory: () => React.ReactElement
  ): CachedSpriteBundle => {
    const existing = cache.get(key);
    if (existing) {
      touch(key, existing);
      return existing;
    }

    const parsed = splitFn(elementFactory());
    const bundle: CachedSpriteBundle = {
      key,
      parsed,
      layers: parsed.layers.map((spec) => ({ spec, texture: null })),
      ready: false,
    };
    touch(key, bundle);

    const pendingIndices = bundle.layers
      .map((l, idx) => (l.spec.svgMarkup ? idx : -1))
      .filter((idx) => idx >= 0);

    if (pendingIndices.length === 0) {
      bundle.ready = true;
      return bundle;
    }

    let remaining = pendingIndices.length;
    pendingIndices.forEach((idx) => {
      rasterizeSvgMarkup(bundle.layers[idx].spec.svgMarkup, (tex) => {
        if (disposed || cache.get(key) !== bundle) {
          tex?.dispose();
          return;
        }
        bundle.layers[idx].texture = tex;
        remaining--;
        if (remaining <= 0) {
          bundle.ready = true;
        }
      });
    });

    return bundle;
  };

  const dispose = () => {
    disposed = true;
    cache.forEach(disposeBundle);
    cache.clear();
  };

  return { getOrRequest, dispose };
}
