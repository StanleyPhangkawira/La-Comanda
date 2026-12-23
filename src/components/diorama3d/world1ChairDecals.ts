import * as THREE from 'three';
import { BistroColor } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { getEffectiveMaxAnisotropy } from './cache/pbrTextureCache';

export interface ChairDecalPool {
  getStreakMat: (seatColor: BistroColor, streak: number) => THREE.MeshBasicMaterial;
  getSuitMat: (seatColor: BistroColor) => THREE.MeshBasicMaterial;
  dispose: () => void;
}

function drawSuitSymbol(
  ctx: CanvasRenderingContext2D,
  colorId: BistroColor,
  cx: number,
  cy: number,
  r: number,
  fill: string
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (colorId === 'CORAL') {
    // Heart emblem
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.85);
    ctx.bezierCurveTo(
      cx - r * 1.15,
      cy + r * 0.15,
      cx - r * 1.05,
      cy - r * 0.95,
      cx,
      cy - r * 0.3
    );
    ctx.bezierCurveTo(
      cx + r * 1.05,
      cy - r * 0.95,
      cx + r * 1.15,
      cy + r * 0.15,
      cx,
      cy + r * 0.85
    );
    ctx.closePath();
    ctx.fill();
  } else if (colorId === 'TEAL') {
    // Crisp 4-point diamond
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.95);
    ctx.lineTo(cx + r * 0.78, cy);
    ctx.lineTo(cx, cy + r * 0.95);
    ctx.lineTo(cx - r * 0.78, cy);
    ctx.closePath();
    ctx.fill();
  } else if (colorId === 'GOLD') {
    // 5-point star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r * 0.96 : r * 0.42;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (colorId === 'PLUM') {
    // 3-leaf club + stem
    const lobes: Array<[number, number, number]> = [
      [cx, cy - r * 0.42, r * 0.44],
      [cx - r * 0.46, cy + r * 0.12, r * 0.42],
      [cx + r * 0.46, cy + r * 0.12, r * 0.42],
    ];
    lobes.forEach(([lx, ly, lr]) => {
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.12);
    ctx.lineTo(cx - r * 0.28, cy + r * 0.88);
    ctx.lineTo(cx + r * 0.28, cy + r * 0.88);
    ctx.closePath();
    ctx.fill();
  } else {
    // GREEN (and default): 4-leaf clover + stem
    const lobes: Array<[number, number]> = [
      [cx - r * 0.38, cy - r * 0.36],
      [cx + r * 0.38, cy - r * 0.36],
      [cx - r * 0.38, cy + r * 0.24],
      [cx + r * 0.38, cy + r * 0.24],
    ];
    lobes.forEach(([lx, ly]) => {
      ctx.beginPath();
      ctx.arc(lx, ly, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.lineWidth = Math.max(3, r * 0.22);
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.25);
    ctx.lineTo(cx, cy + r * 0.92);
    ctx.stroke();
  }

  ctx.restore();
}

let globalChairDecalPool: ChairDecalPool | null = null;

/**
 * Process-wide singleton procedural CanvasTexture decals for 3D bistro chairs:
 * - Seat-cushion streak multiplier badges (`x2`..`x9`)
 * - Backrest geometric suit emblems matching BistroSuitEmblemSVG (Heart/Diamond/Star/Club/Clover)
 * Persists across all 12 world switches with `generateMipmaps = false` for crisp decals & 33% less VRAM.
 */
export function getGlobalChairDecalPool(maxAnisotropy = 4): ChairDecalPool {
  if (globalChairDecalPool) return globalChairDecalPool;
  const streakCache = new Map<string, THREE.MeshBasicMaterial>();
  const suitCache = new Map<string, THREE.MeshBasicMaterial>();
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);

  const makeDecalMat = (canvas: HTMLCanvasElement): THREE.MeshBasicMaterial => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  };

  const getStreakMat = (seatColor: BistroColor, streak: number): THREE.MeshBasicMaterial => {
    const clampedStreak = Math.max(2, Math.min(9, Math.round(streak)));
    const key = `${seatColor}_${clampedStreak}`;
    const existing = streakCache.get(key);
    if (existing) return existing;

    const theme = BISTRO_COLOR_THEMES[seatColor];
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 128, 128);

      // Soft cream pill backing so streak multiplier reads effortlessly on any chair color
      ctx.fillStyle = 'rgba(255, 253, 247, 0.94)';
      ctx.beginPath();
      ctx.roundRect(12, 26, 104, 76, 36);
      ctx.fill();

      ctx.strokeStyle = theme.darkHex;
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.fillStyle = theme.darkHex;
      ctx.font = '900 54px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`x${clampedStreak}`, 64, 66);
    }

    const mat = makeDecalMat(canvas);
    streakCache.set(key, mat);
    return mat;
  };

  const getSuitMat = (seatColor: BistroColor): THREE.MeshBasicMaterial => {
    const existing = suitCache.get(seatColor);
    if (existing) return existing;

    const theme = BISTRO_COLOR_THEMES[seatColor];
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 128, 128);

      // Cream medallion disc matching BistroSuitEmblemSVG
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = theme.trimHex;
      ctx.lineWidth = 9;
      ctx.stroke();

      drawSuitSymbol(ctx, seatColor, 64, 64, 30, theme.darkHex);
    }

    const mat = makeDecalMat(canvas);
    suitCache.set(seatColor, mat);
    return mat;
  };

  globalChairDecalPool = {
    getStreakMat,
    getSuitMat,
    // Global singleton persists across worlds to eliminate canvas repaints & GPU re-uploads
    dispose: () => {},
  };
  return globalChairDecalPool;
}

export function createChairDecalPool(maxAnisotropy = 4): ChairDecalPool {
  return getGlobalChairDecalPool(maxAnisotropy);
}
