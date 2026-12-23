import * as THREE from 'three';
import {
  acquireCachedPbrSet,
  getEffectiveMaxAnisotropy,
} from './cache/pbrTextureCache';

export interface StylizedPbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  dispose: () => void;
}

export function configureColorTex(
  canvas: HTMLCanvasElement,
  repeat: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = getEffectiveMaxAnisotropy(maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function configureDataTex(
  data: Uint8Array,
  w: number,
  h: number,
  repeatX: boolean,
  repeatY: boolean,
  maxAnisotropy: number
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.flipY = true;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = getEffectiveMaxAnisotropy(maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic fast 2D hash in [0, 1] for subtle organic tile & wood variation. */
export function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function buildNormalBytesFromHeight(
  height: Float32Array,
  w: number,
  h: number,
  strength: number,
  wrapX: boolean,
  wrapY: boolean
): Uint8Array {
  const data = new Uint8Array(w * h * 4);
  const sample = (x: number, y: number): number => {
    const sx = wrapX ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x));
    const sy = wrapY ? ((y % h) + h) % h : Math.max(0, Math.min(h - 1, y));
    return height[sy * w + sx];
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x - 1, y) - sample(x + 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1.0);
      const idx = (y * w + x) * 4;
      data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  return data;
}

export function buildNormalFromHeight(
  height: Float32Array,
  w: number,
  h: number,
  strength: number,
  wrapX: boolean,
  wrapY: boolean,
  maxAnisotropy: number
): THREE.DataTexture {
  const bytes = buildNormalBytesFromHeight(height, w, h, strength, wrapX, wrapY);
  return configureDataTex(bytes, w, h, wrapX, wrapY, maxAnisotropy);
}

export function buildGrayBytes(values: Float32Array, w: number, h: number): Uint8Array {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = Math.max(0, Math.min(255, Math.round(values[i] * 255)));
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  return data;
}

export function buildGrayDataTexture(
  values: Float32Array,
  w: number,
  h: number,
  wrapX: boolean,
  wrapY: boolean,
  maxAnisotropy: number
): THREE.DataTexture {
  return configureDataTex(buildGrayBytes(values, w, h), w, h, wrapX, wrapY, maxAnisotropy);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function shiftHexLightness(hex: string, deltaL: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0.02, Math.min(0.98, hsl.l + deltaL)));
  return `#${c.getHexString()}`;
}

function makePalette4(baseHex: string): [string, string, string, string] {
  return [
    baseHex,
    shiftHexLightness(baseHex, -0.025),
    shiftHexLightness(baseHex, 0.028),
    shiftHexLightness(baseHex, -0.042),
  ];
}

/** Fast in-place 4x4 beveled ceramic checker albedo painter (<1.5ms, zero normal recompute). */
export function repaintCheckeredCeramicCanvas(
  canvas: HTMLCanvasElement,
  lightHex: string,
  darkHex: string,
  groutHex: string
): void {
  const size = canvas.width;
  const cells = 4;
  const tile = size / cells;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const lightPalette = makePalette4(lightHex);
  const darkPalette = makePalette4(darkHex);

  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, size, size);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isDark = (r + c) % 2 === 0;
      const pal = isDark ? darkPalette : lightPalette;
      const pIdx = Math.floor(hash2(c * 3.1 + 1, r * 5.7 + 2) * pal.length) % pal.length;
      const x = c * tile;
      const y = r * tile;

      const g = ctx.createRadialGradient(
        x + tile * 0.44,
        y + tile * 0.4,
        tile * 0.08,
        x + tile * 0.5,
        y + tile * 0.5,
        tile * 0.78
      );
      g.addColorStop(0, pal[pIdx]);
      g.addColorStop(1, pal[(pIdx + 1) % pal.length]);
      ctx.fillStyle = g;
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);

      ctx.fillStyle = 'rgba(255, 252, 238, 0.14)';
      ctx.fillRect(x + 3, y + 3, tile - 6, 3);
      ctx.fillRect(x + 3, y + 3, 3, tile - 6);
      ctx.fillStyle = 'rgba(92, 42, 12, 0.11)';
      ctx.fillRect(x + 3, y + tile - 6, tile - 6, 3);
      ctx.fillRect(x + tile - 6, y + 3, 3, tile - 6);

      for (let s = 0; s < 10; s++) {
        const sx = x + 6 + hash2(c * 17 + s, r * 11 + 3) * (tile - 12);
        const sy = y + 6 + hash2(c * 23 + 5, r * 19 + s) * (tile - 12);
        const sr = 1.0 + hash2(s * 7, c + r) * 1.5;
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255, 250, 232, 0.08)' : 'rgba(110, 56, 18, 0.07)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

interface CachedNormalRoughBytes {
  w: number;
  h: number;
  normalBytes: Uint8Array;
  roughBytes: Uint8Array;
}

const tileFieldCache = new Map<string, CachedNormalRoughBytes>();

function getCachedCeramicNormalRough(
  key: string,
  size: number,
  tileRoughMin: number,
  tileRoughMax: number,
  groutRough: number,
  bevelStrength: number
): CachedNormalRoughBytes {
  const cached = tileFieldCache.get(key);
  if (cached) return cached;

  const cells = 4;
  const tile = size / cells;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const groutHalf = Math.max(1.2, size * 0.0043);
  const bevelW = Math.max(3.5, size * 0.0165);

  for (let py = 0; py < size; py++) {
    const r = Math.floor(py / tile);
    const ly = py - r * tile;
    const distY = Math.min(ly, tile - 1 - ly);
    for (let px = 0; px < size; px++) {
      const c = Math.floor(px / tile);
      const lx = px - c * tile;
      const distX = Math.min(lx, tile - 1 - lx);
      const edgeDist = Math.min(distX, distY);

      const bevel = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
      const pillow = Math.sin((lx / tile) * Math.PI) * Math.sin((ly / tile) * Math.PI) * 0.12;
      const micro = (hash2(Math.floor(px * 0.5), Math.floor(py * 0.5)) - 0.5) * 0.03;
      const idx = py * size + px;
      height[idx] = bevel * 0.88 + pillow + micro;

      const cellRoughBias = hash2(c * 13.3, r * 7.9);
      const baseRough = tileRoughMin + cellRoughBias * (tileRoughMax - tileRoughMin);
      rough[idx] = groutRough * (1 - bevel) + (baseRough + micro * 0.5) * bevel;
    }
  }

  const built: CachedNormalRoughBytes = {
    w: size,
    h: size,
    normalBytes: buildNormalBytesFromHeight(height, size, size, bevelStrength, true, true),
    roughBytes: buildGrayBytes(rough, size, size),
  };
  tileFieldCache.set(key, built);
  return built;
}

function createCheckeredCeramicPbrSet(opts: {
  cacheKey: string;
  albedoSize: number;
  dataSize: number;
  lightHex: string;
  darkHex: string;
  groutHex: string;
  tileRoughMin: number;
  tileRoughMax: number;
  groutRough: number;
  bevelStrength: number;
  maxAnisotropy: number;
}): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(opts.maxAnisotropy);
  const pbrKey = `w1_ceramic|${opts.cacheKey}|${opts.lightHex}|${opts.darkHex}|${opts.groutHex}|${aniso}`;
  return acquireCachedPbrSet(pbrKey, () => {
    const canvas = document.createElement('canvas');
    canvas.width = opts.albedoSize;
    canvas.height = opts.albedoSize;
    repaintCheckeredCeramicCanvas(canvas, opts.lightHex, opts.darkHex, opts.groutHex);

    const cached = getCachedCeramicNormalRough(
      opts.cacheKey,
      opts.dataSize,
      opts.tileRoughMin,
      opts.tileRoughMax,
      opts.groutRough,
      opts.bevelStrength
    );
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

/** Rich warm golden-honey & deep amber glazed ceramic dining tiles (cached 256px normal/roughness). */
export function createStylizedDiningTilePbrMaps(
  maxAnisotropy = 8,
  colors?: { light?: string; dark?: string; grout?: string }
): StylizedPbrTextureSet {
  return createCheckeredCeramicPbrSet({
    cacheKey: 'dining_ceramic_128',
    albedoSize: 512,
    dataSize: 128,
    lightHex: colors?.light ?? '#FCCC4E',
    darkHex: colors?.dark ?? '#E5881E',
    groutHex: colors?.grout ?? '#B56114',
    tileRoughMin: 0.22,
    tileRoughMax: 0.32,
    groutRough: 0.88,
    bevelStrength: 2.35,
    maxAnisotropy,
  });
}

/** Clean glossy seafoam & turquoise ceramic kitchen floor tiles. */
export function createStylizedKitchenTilePbrMaps(
  maxAnisotropy = 8,
  colors?: { light?: string; dark?: string; grout?: string }
): StylizedPbrTextureSet {
  return createCheckeredCeramicPbrSet({
    cacheKey: 'kitchen_ceramic_128',
    albedoSize: 256,
    dataSize: 128,
    lightHex: colors?.light ?? '#8FE3D6',
    darkHex: colors?.dark ?? '#48BAAB',
    groutHex: colors?.grout ?? '#36877C',
    tileRoughMin: 0.18,
    tileRoughMax: 0.26,
    groutRough: 0.84,
    bevelStrength: 2.1,
    maxAnisotropy,
  });
}

/** Fast in-place waiting carpet velvet & gold-stitch albedo painter (<1.5ms). */
export function repaintStylizedCarpetCanvas(
  canvas: HTMLCanvasElement,
  velvetHex = '#761E34',
  stitchHex = '#DFB265'
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const darkPipe = shiftHexLightness(velvetHex, -0.11);
  const edgeTone = shiftHexLightness(velvetHex, -0.055);
  const centerTone = shiftHexLightness(velvetHex, 0.025);

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(54, 22, 14, 0.32)';
  ctx.beginPath();
  ctx.roundRect(14, 18, w - 22, h - 26, 36);
  ctx.fill();
  ctx.fillStyle = 'rgba(54, 22, 14, 0.14)';
  ctx.beginPath();
  ctx.roundRect(10, 14, w - 16, h - 18, 40);
  ctx.fill();

  ctx.fillStyle = darkPipe;
  ctx.beginPath();
  ctx.roundRect(16, 14, w - 32, h - 32, 30);
  ctx.fill();

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, edgeTone);
  bg.addColorStop(0.24, velvetHex);
  bg.addColorStop(0.5, centerTone);
  bg.addColorStop(0.76, velvetHex);
  bg.addColorStop(1, edgeTone);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(21, 19, w - 42, h - 42, 26);
  ctx.fill();

  for (let y = 26; y < h - 26; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255, 220, 210, 0.035)' : 'rgba(32, 6, 14, 0.05)';
    ctx.fillRect(28, y, w - 56, 2);
  }

  ctx.strokeStyle = 'rgba(46, 10, 20, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(32, 30, w - 64, h - 64, 19);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = stitchHex;
  ctx.lineWidth = 3.2;
  ctx.setLineDash([9, 6]);
  ctx.beginPath();
  ctx.roundRect(32, 30, w - 64, h - 64, 19);
  ctx.stroke();
  ctx.restore();

  const sunLift = ctx.createLinearGradient(0, 20, 0, h - 20);
  sunLift.addColorStop(0, 'rgba(255, 214, 158, 0.09)');
  sunLift.addColorStop(0.55, 'rgba(255, 214, 158, 0)');
  sunLift.addColorStop(1, 'rgba(34, 8, 16, 0.16)');
  ctx.fillStyle = sunLift;
  ctx.beginPath();
  ctx.roundRect(21, 19, w - 42, h - 42, 26);
  ctx.fill();
}

let cachedCarpetFields: CachedNormalRoughBytes | null = null;

function getCachedCarpetNormalRough(): CachedNormalRoughBytes {
  if (cachedCarpetFields) return cachedCarpetFields;
  const nw = 128;
  const nh = 368;
  const height = new Float32Array(nw * nh);
  const rough = new Float32Array(nw * nh);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const dx = Math.min(x - 10, nw - 11 - x);
      const dy = Math.min(y - 9, nh - 10 - y);
      const d = Math.min(dx, dy);
      const edgeLip = smoothstep(0, 6, d);
      const stitchGroove = 1 - smoothstep(0, 2.2, Math.abs(d - 8));
      const weave = (hash2(x * 0.9, y * 0.9) - 0.5) * 0.14;
      const idx = y * nw + x;
      height[idx] = edgeLip * 0.85 - stitchGroove * 0.25 + weave;
      rough[idx] = stitchGroove > 0.45 ? 0.52 : 0.88 + weave * 0.18;
    }
  }
  cachedCarpetFields = {
    w: nw,
    h: nh,
    normalBytes: buildNormalBytesFromHeight(height, nw, nh, 1.8, false, false),
    roughBytes: buildGrayBytes(rough, nw, nh),
  };
  return cachedCarpetFields;
}

/** Plush velvet waiting carpet runner with cached weave normal & gold-stitch roughness. */
export function createStylizedCarpetPbrMaps(
  maxAnisotropy = 8,
  colors?: { velvet?: string; stitch?: string }
): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  const velvet = colors?.velvet ?? '#761E34';
  const stitch = colors?.stitch ?? '#DFB265';
  return acquireCachedPbrSet(`w1_carpet|${velvet}|${stitch}|${aniso}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 736;
    repaintStylizedCarpetCanvas(canvas, velvet, stitch);

    const cached = getCachedCarpetNormalRough();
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

export {
  createStylizedBacksplashPbrMaps,
  createStylizedWoodWallPbrMaps,
  repaintStylizedWoodWallCanvas,
} from './world1StylizedWallPbrMaps';
