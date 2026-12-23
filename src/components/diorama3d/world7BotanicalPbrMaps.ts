import * as THREE from 'three';
import {
  buildGrayBytes,
  buildNormalBytesFromHeight,
  configureColorTex,
  configureDataTex,
  StylizedPbrTextureSet,
} from './world1StylizedPbrMaps';

function canvasToNormalizedField(canvas: HTMLCanvasElement, targetSize = 128): Float32Array {
  const small = document.createElement('canvas');
  small.width = targetSize;
  small.height = targetSize;
  const ctx = small.getContext('2d');
  const out = new Float32Array(targetSize * targetSize);
  if (!ctx) {
    out.fill(0.5);
    return out;
  }
  ctx.drawImage(canvas, 0, 0, targetSize, targetSize);
  const data = ctx.getImageData(0, 0, targetSize, targetSize).data;
  for (let i = 0; i < out.length; i++) {
    out[i] = data[i * 4] / 255;
  }
  return out;
}

function finalizePbrSet(
  albedoCanvas: HTMLCanvasElement,
  heightCanvas: HTMLCanvasElement,
  roughCanvas: HTMLCanvasElement,
  maxAnisotropy: number,
  normalStrength = 2.0,
  repeat = true
): StylizedPbrTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const map = configureColorTex(albedoCanvas, repeat, aniso);
  map.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;

  const fieldSize = 128;
  const heightField = canvasToNormalizedField(heightCanvas, fieldSize);
  const roughField = canvasToNormalizedField(roughCanvas, fieldSize);
  const normalBytes = buildNormalBytesFromHeight(
    heightField,
    fieldSize,
    fieldSize,
    normalStrength,
    repeat,
    repeat
  );
  const roughBytes = buildGrayBytes(roughField, fieldSize, fieldSize);
  const normalMap = configureDataTex(normalBytes, fieldSize, fieldSize, repeat, repeat, aniso);
  const roughnessMap = configureDataTex(roughBytes, fieldSize, fieldSize, repeat, repeat, aniso);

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
}

function makeSeededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * WORLD 7 (Botanical Invernadero) — Stylized PBR dining floor maps.
 * - Base (`isFloorUpgraded = false`): Warm sunlit pale-limestone & terracotta courtyard pavers.
 * - Upgraded (`isFloorUpgraded = true`, x23): Painterly mossy terracotta courtyard pavers.
 */
export function createWorld7BotanicalFloorPbrMaps(
  maxAnisotropy = 4,
  isFloorUpgraded = false
): StylizedPbrTextureSet {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;

  const aCtx = albedo.getContext('2d')!;
  const hCtx = height.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const rand = makeSeededRand(isFloorUpgraded ? 723 : 701);

  aCtx.fillStyle = isFloorUpgraded ? '#5E6B48' : '#A99C84';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#383838';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#E0E0E0';
  rCtx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 4;
  const tw = size / cols;
  const th = size / rows;
  const palette = isFloorUpgraded
    ? ['#C97D5C', '#BE7252', '#D28A68', '#B86C4D']
    : ['#E2D8C0', '#D9CEB4', '#EAE1CA', '#D4C8AD'];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * tw;
      const y = r * th;
      const gap = isFloorUpgraded ? 6 : 4;
      aCtx.fillStyle = palette[(r * 5 + c * 3) % palette.length];
      aCtx.beginPath();
      aCtx.roundRect(x + gap, y + gap, tw - gap * 2, th - gap * 2, isFloorUpgraded ? 8 : 4);
      aCtx.fill();

      for (let i = 0; i < 18; i++) {
        const fx = x + gap + 6 + rand() * (tw - gap * 2 - 12);
        const fy = y + gap + 6 + rand() * (th - gap * 2 - 12);
        aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,248,232,0.14)' : 'rgba(92,52,32,0.12)';
        aCtx.beginPath();
        aCtx.arc(fx, fy, 2 + rand() * 5, 0, Math.PI * 2);
        aCtx.fill();
      }

      if (isFloorUpgraded) {
        for (let m = 0; m < 4; m++) {
          const mx = x + (m % 2 === 0 ? 3 : tw - 3);
          const my = y + 14 + rand() * (th - 28);
          aCtx.fillStyle = rand() > 0.4 ? '#557A42' : '#719A54';
          aCtx.beginPath();
          aCtx.arc(mx, my, 4 + rand() * 5, 0, Math.PI * 2);
          aCtx.fill();
        }
      }

      hCtx.fillStyle = '#D4D4D4';
      hCtx.beginPath();
      hCtx.roundRect(x + gap, y + gap, tw - gap * 2, th - gap * 2, isFloorUpgraded ? 8 : 4);
      hCtx.fill();
      rCtx.fillStyle = isFloorUpgraded ? '#B8B8B8' : '#AEAEAE';
      rCtx.fillRect(x + gap, y + gap, tw - gap * 2, th - gap * 2);
    }
  }

  const set = finalizePbrSet(albedo, height, rough, maxAnisotropy, isFloorUpgraded ? 2.4 : 1.7, true);

  if (isFloorUpgraded && typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      aCtx.drawImage(img, 0, 0, size, size);
      set.map.needsUpdate = true;
    };
    img.src = './assets/worlds/w7/w7_floor_terracotta_moss.jpg';
  }
  return set;
}

/**
 * WORLD 7 (Botanical Invernadero) — Deep Forest-Emerald Conservatory Wall Panels PBR maps.
 */
export function createWorld7BotanicalWallPbrMaps(maxAnisotropy = 4): StylizedPbrTextureSet {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;

  const aCtx = albedo.getContext('2d')!;
  const hCtx = height.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const rand = makeSeededRand(742);

  const upperGrad = aCtx.createLinearGradient(0, 0, 0, size);
  upperGrad.addColorStop(0, '#2B4E39');
  upperGrad.addColorStop(0.58, '#234230');
  upperGrad.addColorStop(0.6, '#1D3728');
  upperGrad.addColorStop(1, '#182E22');
  aCtx.fillStyle = upperGrad;
  aCtx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#909090';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#C4C4C4';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size * 0.58;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(134,185,142,0.08)' : 'rgba(18,36,24,0.08)';
    aCtx.beginPath();
    aCtx.arc(x, y, 6 + rand() * 18, 0, Math.PI * 2);
    aCtx.fill();
  }

  const railY = Math.round(size * 0.58);
  aCtx.fillStyle = '#436B50';
  aCtx.fillRect(0, railY - 8, size, 16);
  aCtx.fillStyle = '#6B9476';
  aCtx.fillRect(0, railY - 8, size, 3);
  hCtx.fillStyle = '#E8E8E8';
  hCtx.fillRect(0, railY - 8, size, 16);

  const pw = size / 4;
  for (let p = 0; p < 4; p++) {
    const px = p * pw + 14;
    const py = railY + 20;
    const w = pw - 28;
    const h = size - railY - 46;
    aCtx.fillStyle = '#193224';
    aCtx.fillRect(px, py, w, h);
    aCtx.strokeStyle = '#3C634A';
    aCtx.lineWidth = 4;
    aCtx.strokeRect(px, py, w, h);

    hCtx.fillStyle = '#606060';
    hCtx.fillRect(px + 4, py + 4, w - 8, h - 8);
    hCtx.strokeStyle = '#D0D0D0';
    hCtx.lineWidth = 4;
    hCtx.strokeRect(px, py, w, h);
    rCtx.fillStyle = '#9E9E9E';
    rCtx.fillRect(px, py, w, h);
  }

  aCtx.fillStyle = '#122419';
  aCtx.fillRect(0, size - 22, size, 22);
  hCtx.fillStyle = '#DFDFDF';
  hCtx.fillRect(0, size - 22, size, 22);

  return finalizePbrSet(albedo, height, rough, maxAnisotropy, 1.9, true);
}

/**
 * WORLD 7 (Botanical Invernadero) — Cream-and-Sage Hand-Painted Botanical Ceramic Kitchen Tiles
 * matching the ornate quatrefoil & leaf mosaic ceramic kitchen floor in the reference.
 */
export function createWorld7KitchenCeramicPbrMaps(maxAnisotropy = 4): StylizedPbrTextureSet {
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;

  const aCtx = albedo.getContext('2d')!;
  const hCtx = height.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;

  // Warm cream glaze & grout
  aCtx.fillStyle = '#B8B09A';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#484848';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#D8D8D8';
  rCtx.fillRect(0, 0, size, size);

  const cells = 2;
  const tile = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * tile;
      const y = r * tile;
      const cx = x + tile * 0.5;
      const cy = y + tile * 0.5;

      // Cream ceramic glaze tile body
      aCtx.fillStyle = (r + c) % 2 === 0 ? '#F4EFE1' : '#ECE6D4';
      aCtx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
      hCtx.fillStyle = '#D6D6D6';
      hCtx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
      rCtx.fillStyle = '#7E7E7E'; // satin ceramic glaze
      rCtx.fillRect(x + 3, y + 3, tile - 6, tile - 6);

      // Inner sage geometric frame
      aCtx.strokeStyle = '#7C9476';
      aCtx.lineWidth = 2.5;
      aCtx.strokeRect(x + 10, y + 10, tile - 20, tile - 20);

      // 4-petal botanical olive/sage quatrefoil medallion in center
      aCtx.fillStyle = '#6B8866';
      for (let p = 0; p < 4; p++) {
        const ang = (p * Math.PI) / 2;
        aCtx.save();
        aCtx.translate(cx + Math.cos(ang) * 18, cy + Math.sin(ang) * 18);
        aCtx.rotate(ang);
        aCtx.beginPath();
        aCtx.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
        aCtx.fill();
        aCtx.restore();
      }

      // Diagonal sage leaf buds at corners
      aCtx.fillStyle = '#97AE8E';
      for (let d = 0; d < 4; d++) {
        const ang = (d * Math.PI) / 2 + Math.PI / 4;
        aCtx.beginPath();
        aCtx.arc(cx + Math.cos(ang) * 34, cy + Math.sin(ang) * 34, 6.5, 0, Math.PI * 2);
        aCtx.fill();
      }

      // Warm terracotta-gold floral center dot
      aCtx.fillStyle = '#C98A5B';
      aCtx.beginPath();
      aCtx.arc(cx, cy, 7, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.fillStyle = '#F6EFE0';
      aCtx.beginPath();
      aCtx.arc(cx, cy, 2.8, 0, Math.PI * 2);
      aCtx.fill();
    }
  }

  return finalizePbrSet(albedo, height, rough, maxAnisotropy, 1.8, true);
}

/**
 * WORLD 7 (Botanical Invernadero) — Ceramic & Botanical Mosaic Host Carpet / Queue Walkway.
 * Replaces generic fabric carpet with hand-painted cream, sage & terracotta ceramic tile borders
 * matching the reference conservatory aesthetic (upgrades at x6 with ornate floral rosettes).
 */
export function createWorld7WaitingCeramicPbrMaps(
  maxAnisotropy = 4,
  isCarpetUpgraded = false
): StylizedPbrTextureSet {
  const w = 256;
  const h = 736;
  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const height = document.createElement('canvas');
  height.width = w;
  height.height = h;
  const rough = document.createElement('canvas');
  rough.width = w;
  rough.height = h;

  const aCtx = albedo.getContext('2d')!;
  const hCtx = height.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;

  // Transparent outer margin so ceramic runner sits organically on the terracotta floor
  aCtx.clearRect(0, 0, w, h);
  hCtx.fillStyle = '#404040';
  hCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#C8C8C8';
  rCtx.fillRect(0, 0, w, h);

  const padX = 24;
  const padY = 26;
  const rw = w - padX * 2;
  const rh = h - padY * 2;

  // Outer sage-emerald ceramic border frame
  aCtx.fillStyle = isCarpetUpgraded ? '#3E6548' : '#5E7C5D';
  aCtx.beginPath();
  aCtx.roundRect(padX, padY, rw, rh, 18);
  aCtx.fill();

  // Inner warm cream glazed ceramic tile field
  aCtx.fillStyle = '#F2EAD8';
  aCtx.beginPath();
  aCtx.roundRect(padX + 12, padY + 12, rw - 24, rh - 24, 12);
  aCtx.fill();

  hCtx.fillStyle = '#D4D4D4';
  hCtx.beginPath();
  hCtx.roundRect(padX, padY, rw, rh, 18);
  hCtx.fill();
  rCtx.fillStyle = '#848484';
  rCtx.fillRect(padX + 12, padY + 12, rw - 24, rh - 24);

  // Repeating hand-painted ceramic tiles down the queue runner
  const tileH = 74;
  const count = Math.floor((rh - 36) / tileH);
  const startY = padY + (rh - count * tileH) * 0.5;
  for (let i = 0; i < count; i++) {
    const ty = startY + i * tileH;
    const cx = w * 0.5;
    const cy = ty + tileH * 0.5;

    // Subtle tile grout frame
    aCtx.strokeStyle = 'rgba(104, 124, 96, 0.45)';
    aCtx.lineWidth = 2;
    aCtx.strokeRect(padX + 20, ty + 4, rw - 40, tileH - 8);

    // Ceramic botanical medallion
    aCtx.fillStyle = isCarpetUpgraded ? '#6E8F6A' : '#8BA482';
    for (let p = 0; p < 4; p++) {
      const ang = (p * Math.PI) / 2;
      aCtx.save();
      aCtx.translate(cx + Math.cos(ang) * 16, cy + Math.sin(ang) * 16);
      aCtx.rotate(ang);
      aCtx.beginPath();
      aCtx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    }

    // Terracotta & cream center ceramic rosette (richer gold/rose ring when upgraded at x6)
    aCtx.fillStyle = isCarpetUpgraded ? '#C96D52' : '#BA7B57';
    aCtx.beginPath();
    aCtx.arc(cx, cy, isCarpetUpgraded ? 9 : 6.5, 0, Math.PI * 2);
    aCtx.fill();

    if (isCarpetUpgraded) {
      aCtx.strokeStyle = '#DFB664';
      aCtx.lineWidth = 2;
      aCtx.beginPath();
      aCtx.arc(cx, cy, 24, 0, Math.PI * 2);
      aCtx.stroke();
    }
  }

  return finalizePbrSet(albedo, height, rough, maxAnisotropy, 1.6, false);
}

/**
 * WORLD 7 (Botanical Invernadero) — Upgraded (x23) Circular Woven Botanical Tapestry Rug.
 * Alpha-masked to a clean circle with braided fringe edge so it sits organically over the floor.
 */
export function createWorld7CenterRugPbrMaps(maxAnisotropy = 4): StylizedPbrTextureSet {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;

  const aCtx = albedo.getContext('2d')!;
  const hCtx = height.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;

  const cx = size * 0.5;
  const cy = size * 0.5;
  const outerR = 238;

  // Transparent background outside the circular medallion rug!
  aCtx.clearRect(0, 0, size, size);
  const drawFallbackRug = () => {
    aCtx.clearRect(0, 0, size, size);
    const rings: Array<[number, string]> = [
      [outerR, '#5A7858'],
      [220, '#EFE7D4'],
      [196, '#B86A66'],
      [172, '#E8DFCA'],
      [118, '#6E8E6A'],
      [70, '#D9A76A'],
    ];
    rings.forEach(([rad, col]) => {
      aCtx.fillStyle = col;
      aCtx.beginPath();
      aCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      aCtx.fill();
    });
  };
  drawFallbackRug();

  hCtx.fillStyle = '#9C9C9C';
  hCtx.fillRect(0, 0, size, size);
  hCtx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (let y = 0; y < size; y += 4) {
    hCtx.beginPath();
    hCtx.moveTo(0, y);
    hCtx.lineTo(size, y);
    hCtx.stroke();
  }
  rCtx.fillStyle = '#E4E4E4';
  rCtx.fillRect(0, 0, size, size);

  const set = finalizePbrSet(albedo, height, rough, maxAnisotropy, 1.1, false);

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      aCtx.clearRect(0, 0, size, size);
      aCtx.save();
      aCtx.beginPath();
      aCtx.arc(cx, cy, outerR, 0, Math.PI * 2);
      aCtx.clip();
      aCtx.drawImage(img, 0, 0, size, size);
      aCtx.restore();
      set.map.needsUpdate = true;
    };
    img.src = './assets/worlds/w7/w7_center_rug.jpg';
  }

  return set;
}
