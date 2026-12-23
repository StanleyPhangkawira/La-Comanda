import * as THREE from 'three';
import type { CharacterFaceMode } from '../people3d/people3dFaceBuilder';
import { getEffectiveMaxAnisotropy } from './pbrTextureCache';

// =========================================================================
// 1. SINGLETON SHARED PROCEDURAL UTILITY TEXTURES (GLOW / SHADOW / SUNBEAM)
// =========================================================================

export interface SharedUtilityTextures {
  warmGlowTex: THREE.CanvasTexture;
  windowGlowTex: THREE.CanvasTexture;
  sparkGlowTex: THREE.CanvasTexture;
  sunbeamTex: THREE.CanvasTexture;
  softShadowBasicTex: THREE.CanvasTexture;
  softShadowPbrTex: THREE.CanvasTexture;
  sunnyWindowGlassTex: THREE.CanvasTexture;
}

let cachedUtilityTextures: SharedUtilityTextures | null = null;

function makeNoMipRadialCanvasTex(
  stops: Array<[number, string]>,
  size = 128
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size * 0.5;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeNoMipSunbeamTex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradY = ctx.createLinearGradient(0, 0, 0, 256);
    gradY.addColorStop(0, 'rgba(255, 251, 224, 0.52)');
    gradY.addColorStop(0.42, 'rgba(224, 248, 255, 0.24)');
    gradY.addColorStop(1, 'rgba(224, 248, 255, 0.0)');
    ctx.fillStyle = gradY;
    ctx.fillRect(0, 0, 128, 256);

    ctx.globalCompositeOperation = 'destination-in';
    const gradX = ctx.createLinearGradient(0, 0, 128, 0);
    gradX.addColorStop(0, 'rgba(0,0,0,0)');
    gradX.addColorStop(0.18, 'rgba(0,0,0,1)');
    gradX.addColorStop(0.82, 'rgba(0,0,0,1)');
    gradX.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradX;
    ctx.fillRect(0, 0, 128, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeSunnyGlassTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(214, 240, 255, 0.28)';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(106, 0);
    ctx.lineTo(0, 260);
    ctx.lineTo(0, 125);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(132, 0);
    ctx.lineTo(168, 0);
    ctx.lineTo(0, 380);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = getEffectiveMaxAnisotropy(4);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Returns process-wide singleton utility textures (`warmGlowTex`, `softShadowTex`, etc.)
 * so switching worlds never repaints or re-uploads identical 128x128 glow/shadow assets.
 * Callers MUST NOT dispose these textures.
 */
export function getSharedUtilityTextures(): SharedUtilityTextures {
  if (cachedUtilityTextures) return cachedUtilityTextures;
  cachedUtilityTextures = {
    warmGlowTex: makeNoMipRadialCanvasTex([
      [0, 'rgba(254, 249, 195, 0.85)'],
      [0.26, 'rgba(253, 224, 71, 0.42)'],
      [0.58, 'rgba(245, 158, 11, 0.16)'],
      [1, 'rgba(245, 158, 11, 0.0)'],
    ]),
    windowGlowTex: makeNoMipRadialCanvasTex([
      [0, 'rgba(224, 249, 255, 0.58)'],
      [0.45, 'rgba(103, 232, 249, 0.22)'],
      [1, 'rgba(103, 232, 249, 0.0)'],
    ]),
    sparkGlowTex: makeNoMipRadialCanvasTex([
      [0, 'rgba(254, 249, 195, 0.95)'],
      [0.32, 'rgba(56, 189, 248, 0.55)'],
      [0.68, 'rgba(250, 204, 21, 0.22)'],
      [1, 'rgba(56, 189, 248, 0.0)'],
    ]),
    softShadowPbrTex: makeNoMipRadialCanvasTex([
      [0, 'rgba(18, 10, 6, 0.35)'],
      [0.54, 'rgba(18, 10, 6, 0.16)'],
      [1, 'rgba(18, 10, 6, 0.0)'],
    ]),
    softShadowBasicTex: makeNoMipRadialCanvasTex([
      [0, 'rgba(42, 18, 12, 0.34)'],
      [0.58, 'rgba(42, 18, 12, 0.16)'],
      [1, 'rgba(42, 18, 12, 0.0)'],
    ]),
    sunbeamTex: makeNoMipSunbeamTex(),
    sunnyWindowGlassTex: makeSunnyGlassTex(),
  };
  return cachedUtilityTextures;
}

// =========================================================================
// 2. SINGLETON SHARED MICRO-GRAIN TEXTURES (WORLDS 2–7 DECOR PROPS)
// =========================================================================

let sharedMicroGrains: {
  organic: THREE.CanvasTexture;
  directional: THREE.CanvasTexture;
} | null = null;

function createMicroGrainCanvasTex(isWoodLike: boolean): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAEAEA';
    ctx.fillRect(0, 0, size, size);
    let seed = isWoodLike ? 913 : 377;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    if (isWoodLike) {
      for (let y = 0; y < size; y += 2) {
        const shade = Math.round(218 + (rand() - 0.5) * 34);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(0, y, size, 2);
      }
      ctx.strokeStyle = 'rgba(120,120,120,0.16)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 18; i++) {
        const y0 = rand() * size;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(
          size * 0.35,
          y0 + (rand() - 0.5) * 10,
          size * 0.7,
          y0 + (rand() - 0.5) * 10,
          size,
          y0
        );
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < 420; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 2 + rand() * 8;
        const shade = Math.round(224 + (rand() - 0.5) * 38);
        ctx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.10)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared singleton micro-grain bump/albedo textures for Worlds 2–7 decor props.
 * Callers MUST NOT dispose these textures.
 */
export function getSharedMicroGrainTextures(): {
  organic: THREE.CanvasTexture;
  directional: THREE.CanvasTexture;
} {
  if (!sharedMicroGrains) {
    sharedMicroGrains = {
      organic: createMicroGrainCanvasTex(false),
      directional: createMicroGrainCanvasTex(true),
    };
  }
  return sharedMicroGrains;
}

// =========================================================================
// 3. GLOBAL LRU VOXEL CHARACTER FACE MATERIAL CACHE
// =========================================================================

const MAX_FACE_MAT_CACHE = 180;
const globalFaceMatCache = new Map<string, { mat: THREE.Material; tex: THREE.CanvasTexture }>();

/**
 * Process-wide LRU cache of pixel-crisp 3D character face decal materials so world switches
 * never repaint or re-upload identical voxel face textures. Callers MUST NOT dispose returned mats.
 */
export function getGlobalCachedFaceDecalMat(
  isStylizedPbr: boolean,
  browHex: string,
  cheekHex: string,
  mode: CharacterFaceMode,
  isFeminine: boolean,
  hasFreckles: boolean,
  paintCanvas: () => HTMLCanvasElement
): THREE.Material {
  const key = `${isStylizedPbr ? 1 : 0}|${browHex}|${cheekHex}|${mode}|${isFeminine ? 1 : 0}|${hasFreckles ? 1 : 0}`;
  const existing = globalFaceMatCache.get(key);
  if (existing) {
    globalFaceMatCache.delete(key);
    globalFaceMatCache.set(key, existing);
    return existing.mat;
  }

  const canvas = paintCanvas();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  const mat = isStylizedPbr
    ? new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.72,
        metalness: 0.0,
        envMapIntensity: 0.34,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    : new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });

  globalFaceMatCache.set(key, { mat, tex });
  while (globalFaceMatCache.size > MAX_FACE_MAT_CACHE) {
    const oldestKey = globalFaceMatCache.keys().next().value;
    if (oldestKey === undefined) break;
    const old = globalFaceMatCache.get(oldestKey);
    globalFaceMatCache.delete(oldestKey);
    if (old) {
      old.mat.dispose();
      old.tex.dispose();
    }
  }
  return mat;
}
