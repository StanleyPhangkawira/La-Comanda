import * as THREE from 'three';
import {
  acquireCachedCanvasTexture,
  getEffectiveMaxAnisotropy,
} from './cache/pbrTextureCache';

const MAX_FLOOR_ZONE_SVG_CACHE = 24;
const floorZoneSvgTexCache = new Map<string, THREE.CanvasTexture>();

function cloneSharedTex(base: THREE.CanvasTexture): THREE.CanvasTexture {
  const clone = base.clone();
  clone.source = base.source;
  clone.needsUpdate = true;
  return clone;
}

export function createKitchenCheckerTexture(
  tileA: string,
  tileB: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  const key = `kitchen_checker|${tileA}|${tileB}|${aniso}`;
  return acquireCachedCanvasTexture(key, () => {
    const size = 128;
    const half = size / 2;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = tileB;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = tileA;
      ctx.fillRect(0, 0, half, half);
      ctx.fillRect(half, half, half, half);
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, half, half);
      ctx.strokeRect(half, 0, half, half);
      ctx.strokeRect(0, half, half, half);
      ctx.strokeRect(half, half, half, half);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
    return tex;
  });
}

export function rasterizeStandaloneSvgToTexture(
  svgMarkup: string,
  width: number,
  height: number,
  maxAnisotropy: number,
  onReady: (tex: THREE.CanvasTexture) => void,
  signal: { cancelled: boolean },
  cacheKey?: string
): void {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  if (cacheKey) {
    const cached = floorZoneSvgTexCache.get(cacheKey);
    if (cached) {
      floorZoneSvgTexCache.delete(cacheKey);
      floorZoneSvgTexCache.set(cacheKey, cached);
      if (!signal.cancelled) {
        onReady(cloneSharedTex(cached));
      }
      return;
    }
  }

  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    URL.revokeObjectURL(url);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = aniso;
    tex.needsUpdate = true;

    if (cacheKey) {
      floorZoneSvgTexCache.set(cacheKey, tex);
      while (floorZoneSvgTexCache.size > MAX_FLOOR_ZONE_SVG_CACHE) {
        const oldestKey = floorZoneSvgTexCache.keys().next().value;
        if (oldestKey === undefined) break;
        const old = floorZoneSvgTexCache.get(oldestKey);
        floorZoneSvgTexCache.delete(oldestKey);
        old?.dispose();
      }
      if (!signal.cancelled) {
        onReady(cloneSharedTex(tex));
      }
      return;
    }

    if (signal.cancelled) {
      tex.dispose();
      return;
    }
    onReady(tex);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

export function makeFloorDecalMaterial(
  usePbr: boolean
): THREE.MeshBasicMaterial | THREE.MeshStandardMaterial {
  const common = {
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  };
  return usePbr
    ? new THREE.MeshStandardMaterial({ ...common, color: 0xffffff, roughness: 0.85, metalness: 0.02 })
    : new THREE.MeshBasicMaterial({ ...common, color: 0xffffff });
}
