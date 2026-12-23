import * as THREE from 'three';
import {
  buildGrayBytes,
  buildNormalBytesFromHeight,
  configureColorTex,
  configureDataTex,
  hash2,
  repaintCheckeredCeramicCanvas,
  repaintStylizedCarpetCanvas,
  smoothstep,
  StylizedPbrTextureSet,
} from './world1StylizedPbrMaps';
import {
  acquireCachedPbrSet,
  getEffectiveMaxAnisotropy,
} from './cache/pbrTextureCache';

function shiftHexL(hex: string, deltaL: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0.02, Math.min(0.98, hsl.l + deltaL)));
  return `#${c.getHexString()}`;
}

/**
 * Repaints the 4x4 dining ceramic checker canvas with progression-tier detail:
 * - Base (< x23): clean beveled glazed ceramic checker tiles.
 * - Upgraded (>= x23): luxury inlaid bistro mosaic with crisp framed inner borders
 *   and sunlit gold/cream cabochon diamond inlays at tile intersections.
 */
export function repaintStylizedDiningTileByTier(
  canvas: HTMLCanvasElement,
  lightHex: string,
  darkHex: string,
  groutHex: string,
  isFloorUpgraded: boolean
): void {
  repaintCheckeredCeramicCanvas(canvas, lightHex, darkHex, groutHex);
  if (!isFloorUpgraded) return;

  const size = canvas.width;
  const cells = 4;
  const tile = size / cells;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const goldInlay = shiftHexL(lightHex, 0.14);
  const darkInlay = shiftHexL(groutHex, -0.06);

  // Subtle framed inner inlay border on each tile
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * tile;
      const y = r * tile;
      const isDark = (r + c) % 2 === 0;
      ctx.strokeStyle = isDark ? 'rgba(255, 236, 178, 0.34)' : 'rgba(181, 97, 20, 0.22)';
      ctx.lineWidth = Math.max(1.5, tile * 0.02);
      ctx.strokeRect(x + tile * 0.12, y + tile * 0.12, tile * 0.76, tile * 0.76);
    }
  }

  // Cabochon diamond medallions at every tile corner intersection (wraps seamlessly)
  const diaR = tile * 0.135;
  for (let r = 0; r <= cells; r++) {
    for (let c = 0; c <= cells; c++) {
      const cx = c * tile;
      const cy = r * tile;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = darkInlay;
      ctx.fillRect(-diaR, -diaR, diaR * 2, diaR * 2);
      ctx.fillStyle = goldInlay;
      ctx.fillRect(-diaR * 0.72, -diaR * 0.72, diaR * 1.44, diaR * 1.44);
      ctx.restore();
    }
  }
}

/**
 * Repaints the waiting carpet runner canvas by progression tier:
 * - Base (< x6): clean understated woven bistro runner (no gold stitching or medallions).
 * - Upgraded (>= x6): full royal plush velvet runner with gleaming gold dashed stitching,
 *   double inner frame, corner diamond filigree, and end tassels.
 */
export function repaintStylizedCarpetByTier(
  canvas: HTMLCanvasElement,
  velvetHex = '#761E34',
  stitchHex = '#DFB265',
  isCarpetUpgraded = false
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (!isCarpetUpgraded) {
    // Base (< x6): clean matte woven runner with subtle tonal piping (no gold embroidery)
    const baseTone = shiftHexL(velvetHex, 0.05);
    const edgeTone = shiftHexL(velvetHex, -0.04);
    const trimTone = shiftHexL(velvetHex, -0.1);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(54, 22, 14, 0.24)';
    ctx.beginPath();
    ctx.roundRect(16, 18, w - 26, h - 26, 30);
    ctx.fill();

    ctx.fillStyle = trimTone;
    ctx.beginPath();
    ctx.roundRect(18, 16, w - 36, h - 36, 26);
    ctx.fill();

    const bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, edgeTone);
    bg.addColorStop(0.5, baseTone);
    bg.addColorStop(1, edgeTone);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(24, 22, w - 48, h - 48, 22);
    ctx.fill();

    for (let y = 28; y < h - 28; y += 5) {
      ctx.fillStyle = y % 10 === 0 ? 'rgba(255, 232, 220, 0.03)' : 'rgba(32, 10, 16, 0.04)';
      ctx.fillRect(30, y, w - 60, 2);
    }

    ctx.strokeStyle = 'rgba(255, 240, 220, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(34, 32, w - 68, h - 68, 16);
    ctx.stroke();
    return;
  }

  // Upgraded (>= x6): plush velvet + gold dashed stitching + ornate corner diamonds & fringe
  repaintStylizedCarpetCanvas(canvas, velvetHex, stitchHex);

  // Inner subtle gold hairline border
  ctx.strokeStyle = stitchHex;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(42, 40, w - 84, h - 84, 14);
  ctx.stroke();

  // Four corner diamond medallions
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = stitchHex;
  const corners: Array<[number, number]> = [
    [52, 52],
    [w - 52, 52],
    [52, h - 52],
    [w - 52, h - 52],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  });

  // Subtle gold fringe accents along top & bottom runner edges
  ctx.globalAlpha = 0.72;
  for (let fx = 42; fx <= w - 42; fx += 10) {
    ctx.fillRect(fx - 1.5, 9, 3, 7);
    ctx.fillRect(fx - 1.5, h - 18, 3, 7);
  }
  ctx.globalAlpha = 1;
}

/** Paints a plush woven PBR Center Rug albedo canvas for the x23 floor upgrade beat. */
export function repaintStylizedCenterRugCanvas(
  canvas: HTMLCanvasElement,
  velvetHex = '#761E34',
  stitchHex = '#DFB265'
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const darkEdge = shiftHexL(velvetHex, -0.11);
  const midVelvet = velvetHex;
  const centerVelvet = shiftHexL(velvetHex, 0.04);

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(54, 22, 14, 0.28)';
  ctx.beginPath();
  ctx.roundRect(18, 22, w - 30, h - 34, 40);
  ctx.fill();

  ctx.fillStyle = darkEdge;
  ctx.beginPath();
  ctx.roundRect(20, 18, w - 40, h - 40, 34);
  ctx.fill();

  const rad = ctx.createRadialGradient(w * 0.5, h * 0.5, 32, w * 0.5, h * 0.5, w * 0.52);
  rad.addColorStop(0, centerVelvet);
  rad.addColorStop(0.75, midVelvet);
  rad.addColorStop(1, darkEdge);
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.roundRect(28, 26, w - 56, h - 56, 28);
  ctx.fill();

  for (let y = 34; y < h - 34; y += 5) {
    ctx.fillStyle = y % 10 === 0 ? 'rgba(255, 228, 210, 0.032)' : 'rgba(30, 8, 14, 0.045)';
    ctx.fillRect(36, y, w - 72, 2);
  }

  // Ornate double gold border
  ctx.strokeStyle = stitchHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(44, 42, w - 88, h - 88, 20);
  ctx.stroke();

  ctx.save();
  ctx.lineWidth = 2.4;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.roundRect(58, 56, w - 116, h - 116, 14);
  ctx.stroke();
  ctx.restore();

  // Subtle central diamond rosette medallion
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = stitchHex;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 3;
  ctx.strokeRect(-42, -42, 84, 84);
  ctx.strokeRect(-26, -26, 52, 52);
  ctx.restore();
}

let cachedCenterRugFields: {
  w: number;
  h: number;
  normalBytes: Uint8Array;
  roughBytes: Uint8Array;
} | null = null;

function getCachedCenterRugNormalRough() {
  if (cachedCenterRugFields) return cachedCenterRugFields;
  const nw = 192;
  const nh = 216;
  const height = new Float32Array(nw * nh);
  const rough = new Float32Array(nw * nh);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const dx = Math.min(x - 10, nw - 11 - x);
      const dy = Math.min(y - 10, nh - 11 - y);
      const d = Math.min(dx, dy);
      const edgeLip = smoothstep(0, 7, d);
      const stitchGroove = 1 - smoothstep(0, 2.4, Math.abs(d - 10));
      const weave = (hash2(x * 0.9, y * 0.9) - 0.5) * 0.14;
      const idx = y * nw + x;
      height[idx] = edgeLip * 0.85 - stitchGroove * 0.22 + weave;
      rough[idx] = stitchGroove > 0.45 ? 0.5 : 0.88 + weave * 0.18;
    }
  }
  cachedCenterRugFields = {
    w: nw,
    h: nh,
    normalBytes: buildNormalBytesFromHeight(height, nw, nh, 1.8, false, false),
    roughBytes: buildGrayBytes(rough, nw, nh),
  };
  return cachedCenterRugFields;
}

/** Plush velvet PBR Center Rug (matching the PBR waiting carpet) for the x23 floor beat. */
export function createStylizedCenterRugPbrMaps(
  maxAnisotropy = 8,
  colors?: { velvet?: string; stitch?: string }
): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  const velvet = colors?.velvet ?? '#761E34';
  const stitch = colors?.stitch ?? '#DFB265';
  return acquireCachedPbrSet(`w1_center_rug|${velvet}|${stitch}|${aniso}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 572;
    repaintStylizedCenterRugCanvas(canvas, velvet, stitch);

    const cached = getCachedCenterRugNormalRough();
    const map = configureColorTex(canvas, false, aniso);
    const normalMap = configureDataTex(cached.normalBytes, cached.w, cached.h, false, false, aniso);
    const roughnessMap = configureDataTex(cached.roughBytes, cached.w, cached.h, false, false, aniso);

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
  });
}
