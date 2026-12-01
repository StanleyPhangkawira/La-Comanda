import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Diorama2DThemeSpec,
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import { getCrossWorldMaterialById } from '../../utils/editor/crossWorldMaterials';

/**
 * Single source of truth resolving any cross-world material swatch ID (including all 5
 * experimental worlds such as 'streetside') to its corresponding `Diorama2DThemeSpec`.
 */
export function resolveDioramaThemeForSwatch(
  swatchId?: string | null,
  fallbackTheme: Diorama2DThemeSpec | null = null
): Diorama2DThemeSpec | null {
  if (!swatchId) return fallbackTheme;
  const sw = getCrossWorldMaterialById(swatchId);
  if (!sw) return fallbackTheme;
  if (sw.sourceWorld >= 1 && sw.sourceWorld <= 12) {
    return getDioramaThemeForWorld(sw.sourceWorld);
  }
  if (sw.id.includes('abyss')) return getDioramaThemeById('underwater');
  if (sw.id.includes('neon')) return getDioramaThemeById('neon');
  if (sw.id.includes('streetside')) return getDioramaThemeById('streetside');
  if (sw.id.includes('rooftop')) return getDioramaThemeById('rooftop');
  if (sw.id.includes('futuristic')) return getDioramaThemeById('futuristic');
  return fallbackTheme;
}

/**
 * Rasterizes a React SVG element into an offscreen HTMLCanvasElement of `(width, height)`.
 * Revokes its temporary Blob URL immediately on load/error.
 */
export function rasterizeReactSvgToCanvas(params: {
  element: React.ReactElement;
  width: number;
  height: number;
  onReady: (canvas: HTMLCanvasElement) => void;
  onError?: () => void;
}): void {
  const { element, width, height, onReady, onError } = params;
  const markup = renderToStaticMarkup(element);
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    URL.revokeObjectURL(url);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onError?.();
      return;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    onReady(canvas);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    onError?.();
  };
  img.src = url;
}

/** Evicts oldest entries when a Map cache exceeds `maxEntries`. */
export function enforceCacheLimit<K, V>(cache: Map<K, V>, maxEntries: number): void {
  while (cache.size > maxEntries) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
}
