import * as THREE from 'three';
import {
  buildGrayBytes,
  buildNormalBytesFromHeight,
  configureColorTex,
  configureDataTex,
  hash2,
  smoothstep,
  StylizedPbrTextureSet,
} from './world1StylizedPbrMaps';
import {
  acquireCachedPbrSet,
  getEffectiveMaxAnisotropy,
} from './cache/pbrTextureCache';

function shiftHex(hex: string, deltaL: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0.02, Math.min(0.96, hsl.l + deltaL)));
  return `#${c.getHexString()}`;
}

/**
 * Fast in-place albedo painter for the world-height-calibrated (DEFAULT_WALL_HEIGHT = 1120)
 * honey-chestnut wood wainscoting wall texture (<2ms, zero normal-map recomputation).
 */
export function repaintStylizedWoodWallCanvas(
  canvas: HTMLCanvasElement,
  colors?: { plank?: string; panel?: string; trim?: string; cap?: string }
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const plankBase = colors?.plank ?? '#7E4520';
  const panelBase = colors?.panel ?? '#6B3919';
  const trimBase = colors?.trim ?? '#8A4F27';
  const capBase = colors?.cap ?? '#26120A';

  const wallH = 1120;
  const yToCy = (wy: number) => Math.round(h * (1 - wy / wallH));
  const cyBaseTop = yToCy(22);
  const cyWainTop = yToCy(136);
  const cyRailTop = yToCy(156);
  const cyCrownBot = yToCy(462);
  const cyCrownTop = yToCy(494);

  // 1. Vertical tongue-and-groove wood planks
  const plankCount = 6;
  const plankW = w / plankCount;
  const tones = [
    shiftHex(plankBase, -0.015),
    shiftHex(plankBase, 0.014),
    shiftHex(plankBase, -0.032),
    shiftHex(plankBase, 0.028),
    shiftHex(plankBase, -0.022),
    plankBase,
  ];
  const plankTop = shiftHex(plankBase, -0.045);
  const plankBot = shiftHex(plankBase, -0.085);

  for (let i = 0; i < plankCount; i++) {
    const px = i * plankW;
    const g = ctx.createLinearGradient(px, cyCrownTop, px, h);
    g.addColorStop(0, plankTop);
    g.addColorStop(0.45, tones[i % tones.length]);
    g.addColorStop(0.85, tones[(i + 1) % tones.length]);
    g.addColorStop(1, plankBot);
    ctx.fillStyle = g;
    ctx.fillRect(px, 0, plankW, h);

    for (let gIdx = 0; gIdx < 12; gIdx++) {
      const gx = px + 4 + ((gIdx * 17.3 + i * 11) % (plankW - 8));
      const gw = 1.5 + (gIdx % 3) * 1.2;
      ctx.fillStyle = gIdx % 3 === 0 ? 'rgba(255, 214, 158, 0.09)' : 'rgba(38, 15, 4, 0.16)';
      ctx.fillRect(gx, 0, gw, h);
    }

    ctx.fillStyle = 'rgba(32, 12, 4, 0.52)';
    ctx.fillRect(px, 0, 2.8, h);
    ctx.fillStyle = 'rgba(255, 216, 162, 0.16)';
    ctx.fillRect(px + 2.8, 0, 2, h);
  }

  // 1b. Dark dollhouse cutaway exterior above crown molding (y > 494)
  const extG = ctx.createLinearGradient(0, 0, 0, cyCrownTop);
  extG.addColorStop(0, shiftHex(capBase, -0.025));
  extG.addColorStop(0.82, capBase);
  extG.addColorStop(1, shiftHex(capBase, 0.05));
  ctx.fillStyle = extG;
  ctx.fillRect(0, 0, w, cyCrownTop);

  // 2. Crown molding frieze (y = 462..494)
  ctx.fillStyle = shiftHex(trimBase, -0.14);
  ctx.fillRect(0, cyCrownTop, w, cyCrownBot - cyCrownTop);
  ctx.fillStyle = shiftHex(trimBase, 0.09);
  ctx.fillRect(0, cyCrownTop + 2, w, 5);
  ctx.fillStyle = shiftHex(trimBase, -0.05);
  ctx.fillRect(0, cyCrownTop + 7, w, Math.max(4, cyCrownBot - cyCrownTop - 13));
  ctx.fillStyle = 'rgba(24, 10, 4, 0.48)';
  ctx.fillRect(0, cyCrownBot - 5, w, 9);

  // 3. Lower wainscoting backdrop & recessed beveled panels (y = 22..136)
  ctx.fillStyle = panelBase;
  ctx.fillRect(0, cyWainTop, w, cyBaseTop - cyWainTop);
  const panelCount = 2;
  const cellW = w / panelCount;
  const padX = 24;
  const padY = 12;
  const pTop = cyWainTop + padY;
  const pH = Math.max(24, cyBaseTop - cyWainTop - padY * 2);
  const grooveCol = shiftHex(panelBase, -0.11);
  const panelTopCol = shiftHex(panelBase, 0.07);

  for (let i = 0; i < panelCount; i++) {
    const x0 = i * cellW + padX;
    const pw = cellW - padX * 2;
    ctx.fillStyle = grooveCol;
    ctx.fillRect(x0, pTop, pw, pH);
    const pGrad = ctx.createLinearGradient(x0, pTop, x0, pTop + pH);
    pGrad.addColorStop(0, panelTopCol);
    pGrad.addColorStop(1, panelBase);
    ctx.fillStyle = pGrad;
    ctx.fillRect(x0 + 8, pTop + 8, pw - 16, pH - 16);
    ctx.fillStyle = 'rgba(255, 218, 168, 0.24)';
    ctx.fillRect(x0 + 8, pTop + 8, pw - 16, 3);
    ctx.fillRect(x0 + 8, pTop + 8, 3, pH - 16);
    ctx.fillStyle = 'rgba(30, 12, 4, 0.46)';
    ctx.fillRect(x0 + 8, pTop + pH - 11, pw - 16, 3);
    ctx.fillRect(x0 + pw - 11, pTop + 8, 3, pH - 16);
  }

  // 4. Chair rail molding band (y = 136..156)
  ctx.fillStyle = shiftHex(trimBase, 0.1);
  ctx.fillRect(0, cyRailTop, w, 4);
  ctx.fillStyle = trimBase;
  ctx.fillRect(0, cyRailTop + 4, w, Math.max(4, cyWainTop - cyRailTop - 8));
  ctx.fillStyle = shiftHex(trimBase, -0.16);
  ctx.fillRect(0, cyWainTop - 4, w, 5);
  ctx.fillStyle = 'rgba(24, 10, 4, 0.36)';
  ctx.fillRect(0, cyWainTop + 1, w, 9);

  // 5. Baseboard + subtle warm floor-contact AO (y = 0..58)
  ctx.fillStyle = shiftHex(panelBase, -0.07);
  ctx.fillRect(0, cyBaseTop, w, h - cyBaseTop);
  ctx.fillStyle = shiftHex(trimBase, 0.05);
  ctx.fillRect(0, cyBaseTop - 2, w, 3.5);
  const aoTop = yToCy(58);
  const aoG = ctx.createLinearGradient(0, aoTop, 0, h);
  aoG.addColorStop(0, 'rgba(30, 12, 4, 0)');
  aoG.addColorStop(1, 'rgba(30, 12, 4, 0.36)');
  ctx.fillStyle = aoG;
  ctx.fillRect(0, aoTop, w, h - aoTop);
}

let cachedWoodWallFields: { w: number; h: number; normalBytes: Uint8Array; roughBytes: Uint8Array } | null =
  null;

function getCachedWoodWallNormalRough() {
  if (cachedWoodWallFields) return cachedWoodWallFields;
  const nw = 256;
  const nh = 512;
  const wallH = 1120;
  const yToNy = (wy: number) => nh * (1 - wy / wallH);
  const nBaseTop = yToNy(22);
  const nWainTop = yToNy(136);
  const nRailTop = yToNy(156);
  const nCrownBot = yToNy(462);
  const nCrownTop = yToNy(494);
  const nPlankW = nw / 6;
  const nCellW = nw / 2;

  const height = new Float32Array(nw * nh);
  const rough = new Float32Array(nw * nh);

  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      let hVal = 0.52;
      let rVal = 0.46 + hash2(Math.floor(x * 0.5), Math.floor(y * 0.08)) * 0.1;

      if (y >= nBaseTop) {
        hVal = 0.72;
        rVal = 0.42;
      } else if (y >= nWainTop) {
        const lx = x % nCellW;
        const dx = Math.min(lx - 12, nCellW - 12 - lx);
        const dy = Math.min(y - (nWainTop + 6), nBaseTop - 6 - y);
        const d = Math.min(dx, dy);
        if (d < 0) {
          hVal = 0.56;
        } else if (d < 4) {
          hVal = 0.25;
          rVal = 0.76;
        } else {
          hVal = 0.25 + smoothstep(4, 10, d) * 0.55;
          rVal = 0.44;
        }
      } else if (y >= nRailTop) {
        const t = (y - nRailTop) / Math.max(1, nWainTop - nRailTop);
        hVal = 0.65 + Math.sin(t * Math.PI) * 0.32;
        rVal = 0.36;
      } else if (y >= nCrownTop && y <= nCrownBot) {
        const t = (y - nCrownTop) / Math.max(1, nCrownBot - nCrownTop);
        hVal = 0.6 + Math.sin(t * Math.PI) * 0.32;
        rVal = 0.38;
      } else {
        const px = x % nPlankW;
        const seamDist = Math.min(px, nPlankW - px);
        const seam = smoothstep(0, 2.2, seamDist);
        const grain = Math.sin(x * 0.9 + Math.sin(y * 0.06) * 2.1) * 0.03;
        hVal = 0.24 + seam * 0.46 + grain;
        rVal = seam < 0.5 ? 0.78 : 0.44 + (grain + 0.03) * 1.4;
      }

      const idx = y * nw + x;
      height[idx] = hVal;
      rough[idx] = rVal;
    }
  }

  cachedWoodWallFields = {
    w: nw,
    h: nh,
    normalBytes: buildNormalBytesFromHeight(height, nw, nh, 2.4, true, false),
    roughBytes: buildGrayBytes(rough, nw, nh),
  };
  return cachedWoodWallFields;
}

/** World-height-calibrated warm wood wainscoting PBR set (cached normal & roughness fields!). */
export function createStylizedWoodWallPbrMaps(
  maxAnisotropy = 8,
  colors?: { plank?: string; panel?: string; trim?: string; cap?: string }
): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  const p = colors?.plank ?? '#7E4520';
  const pa = colors?.panel ?? '#6B3919';
  const tr = colors?.trim ?? '#8A4F27';
  const cp = colors?.cap ?? '#26120A';
  return acquireCachedPbrSet(`w1_wood_wall|${p}|${pa}|${tr}|${cp}|${aniso}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    repaintStylizedWoodWallCanvas(canvas, colors);

    const cached = getCachedWoodWallNormalRough();
    const map = configureColorTex(canvas, true, aniso);
    map.wrapT = THREE.ClampToEdgeWrapping;
    const normalMap = configureDataTex(cached.normalBytes, cached.w, cached.h, true, false, aniso);
    const roughnessMap = configureDataTex(cached.roughBytes, cached.w, cached.h, true, false, aniso);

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

let cachedBacksplashFields: { w: number; h: number; normalBytes: Uint8Array; roughBytes: Uint8Array } | null =
  null;

function getCachedBacksplashNormalRough() {
  if (cachedBacksplashFields) return cachedBacksplashFields;
  const size = 256;
  const rows = 8;
  const cols = 4;
  const rw = size / cols;
  const rh = size / rows;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let py = 0; py < size; py++) {
    const r = Math.floor(py / rh);
    const ly = py - r * rh;
    const xShift = (r % 2) * (rw * 0.5);
    for (let px = 0; px < size; px++) {
      const shiftedX = (((px - xShift) % size) + size) % size;
      const lx = shiftedX % rw;
      const d = Math.min(Math.min(lx, rw - 1 - lx), Math.min(ly, rh - 1 - ly));
      const bev = smoothstep(1.2, 4.5, d);
      const idx = py * size + px;
      height[idx] = bev * 0.85;
      rough[idx] = 0.84 * (1 - bev) + 0.2 * bev;
    }
  }
  cachedBacksplashFields = {
    w: size,
    h: size,
    normalBytes: buildNormalBytesFromHeight(height, size, size, 2.0, true, true),
    roughBytes: buildGrayBytes(rough, size, size),
  };
  return cachedBacksplashFields;
}

/** Glossy staggered warm-cream & pale-mint ceramic subway tiles for the COCINA backsplash. */
export function createStylizedBacksplashPbrMaps(maxAnisotropy = 4): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  return acquireCachedPbrSet(`w1_backsplash|${aniso}`, () => {
    const size = 256;
    const rows = 8;
    const cols = 4;
    const rw = size / cols;
    const rh = size / rows;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const tones = ['#F6FCFA', '#EDF7F4', '#FFFFFF', '#F0F9F7'];

    if (ctx) {
      ctx.fillStyle = '#B8CECA';
      ctx.fillRect(0, 0, size, size);
      for (let r = 0; r < rows; r++) {
        const xShift = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * rw + xShift;
          const y = r * rh;
          const tIdx = Math.floor(hash2(c * 5 + 3, r * 9 + 1) * tones.length) % tones.length;
          ctx.fillStyle = tones[tIdx];
          ctx.fillRect(x + 1.5, y + 1.5, rw - 3, rh - 3);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fillRect(x + 2.5, y + 2.5, rw - 5, 3);
        }
      }
    }

    const cached = getCachedBacksplashNormalRough();
    const map = configureColorTex(canvas, true, aniso);
    const normalMap = configureDataTex(cached.normalBytes, cached.w, cached.h, true, true, aniso);
    const roughnessMap = configureDataTex(cached.roughBytes, cached.w, cached.h, true, true, aniso);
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
