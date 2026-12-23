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

/** Draws a single ornate Andalusian cobalt-and-saffron azulejo star/floral tile inside (x, y, s, s). */
function drawAzulejoTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number
): void {
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;
  ctx.fillStyle = '#FAF5EA';
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);

  // Subtle tile grout & cobalt inner frame
  ctx.strokeStyle = '#C9B8A0';
  ctx.lineWidth = Math.max(1, s * 0.04);
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);

  ctx.strokeStyle = '#2558A8';
  ctx.lineWidth = Math.max(1, s * 0.045);
  ctx.strokeRect(x + s * 0.09, y + s * 0.09, s * 0.82, s * 0.82);

  // 4-petal cobalt floral diamond
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#1E4E9C';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.22, s * 0.1, s * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Diagonal saffron-gold accent leaves
  ctx.fillStyle = '#E5A93B';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(s * 0.2, -s * 0.2, s * 0.065, s * 0.11, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Center cobalt & cream rosette dot
  ctx.fillStyle = '#E5A93B';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E4E9C';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

interface CachedBytes {
  w: number;
  h: number;
  normalBytes: Uint8Array;
  roughBytes: Uint8Array;
}

let cachedStuccoWallFields: CachedBytes | null = null;
function getCachedStuccoWallFields(): CachedBytes {
  if (cachedStuccoWallFields) return cachedStuccoWallFields;
  const w = 128;
  const h = 256;
  const height = new Float32Array(w * h);
  const rough = new Float32Array(w * h);
  const dadoTopY = Math.round(h * 0.82); // compact bottom 18% glazed azulejo dado (~48u on 264u wall)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (y >= dadoTopY) {
        const lx = x % 32;
        const ly = (y - dadoTopY) % 32;
        const d = Math.min(lx, 31 - lx, ly, 31 - ly);
        const bevel = smoothstep(0.8, 3.2, d);
        height[idx] = 0.7 + bevel * 0.25;
        rough[idx] = 0.22 + (1 - bevel) * 0.65;
      } else {
        const stucco =
          (hash2(Math.floor(x * 0.5), Math.floor(y * 0.5)) - 0.5) * 0.14 +
          Math.sin(x * 0.18 + y * 0.09) * 0.04;
        const rail = Math.abs(y - dadoTopY) < 4 ? 0.32 : 0;
        height[idx] = 0.5 + stucco + rail;
        rough[idx] = 0.86 + stucco * 0.12;
      }
    }
  }
  cachedStuccoWallFields = {
    w,
    h,
    normalBytes: buildNormalBytesFromHeight(height, w, h, 1.5, true, false),
    roughBytes: buildGrayBytes(rough, w, h),
  };
  return cachedStuccoWallFields;
}

/**
 * World 2 sunlit whitewashed lime-stucco wall with glazed cobalt-and-gold azulejo dado
 * wainscot along the lower wall (calibrated to seamless 280x560 wall strips).
 */
export function createAndaluzStuccoWallPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  return acquireCachedPbrSet(`w2_stucco_wall|${aniso}`, () => {
    const w = 256;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, h * 0.82);
      grad.addColorStop(0, '#FFFDF8');
      grad.addColorStop(0.65, '#FBF6EE');
      grad.addColorStop(1, '#F1E8DA');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 160; i++) {
        const px = hash2(i * 3.7, 1.3) * w;
        const py = hash2(i * 5.1, 2.7) * (h * 0.8);
        const r = 10 + hash2(i * 7.3, 4.1) * 24;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 254, 250, 0.24)' : 'rgba(214, 196, 174, 0.11)';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      const dadoY = Math.round(h * 0.82);
      const tileS = 48;
      for (let ty = dadoY; ty < h; ty += tileS) {
        for (let tx = 0; tx < w; tx += tileS) {
          drawAzulejoTile(ctx, tx, ty, tileS);
        }
      }

      ctx.fillStyle = '#1E4E9C';
      ctx.fillRect(0, dadoY - 7, w, 8);
      ctx.fillStyle = '#E5A93B';
      ctx.fillRect(0, dadoY - 9, w, 2);
      ctx.fillStyle = 'rgba(42, 24, 14, 0.14)';
      ctx.fillRect(0, dadoY + 1, w, 3);
    }

    const cached = getCachedStuccoWallFields();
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

let cachedPaverFields: CachedBytes | null = null;
function getCachedPaverFields(): CachedBytes {
  if (cachedPaverFields) return cachedPaverFields;
  const size = 128;
  const cells = 4;
  const tile = size / cells;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let py = 0; py < size; py++) {
    const ly = py % tile;
    const dy = Math.min(ly, tile - 1 - ly);
    for (let px = 0; px < size; px++) {
      const lx = px % tile;
      const dx = Math.min(lx, tile - 1 - lx);
      const bevel = smoothstep(1.0, 3.6, Math.min(dx, dy));
      const grain = (hash2(px * 0.7, py * 0.7) - 0.5) * 0.05;
      const idx = py * size + px;
      height[idx] = bevel * 0.85 + grain;
      rough[idx] = 0.86 * (1 - bevel) + (0.48 + grain * 0.3) * bevel;
    }
  }
  cachedPaverFields = {
    w: size,
    h: size,
    normalBytes: buildNormalBytesFromHeight(height, size, size, 2.0, true, true),
    roughBytes: buildGrayBytes(rough, size, size),
  };
  return cachedPaverFields;
}

/**
 * World 2 sunlit terracotta courtyard paver floor:
 * - Base (< x23): warm organic clay terracotta pavers with sandy mortar joints.
 * - Upgraded (>= x23): terracotta pavers accented with glazed cobalt-and-saffron azulejo
 *   corner cabochons & delicate tile border inlays.
 */
export function createAndaluzTerracottaFloorPbrMaps(
  maxAnisotropy = 8,
  isFloorUpgraded = false
): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  return acquireCachedPbrSet(`w2_terracotta_floor|${isFloorUpgraded ? 1 : 0}|${aniso}`, () => {
    const size = 512;
    const cells = 4;
    const tile = size / cells;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#EAD5BC';
      ctx.fillRect(0, 0, size, size);

      const clayShades = ['#DC8756', '#D37B4A', '#E29262', '#C97040', '#D98250'];
      for (let r = 0; r < cells; r++) {
        for (let c = 0; c < cells; c++) {
          const x = c * tile;
          const y = r * tile;
          const shadeA = clayShades[Math.floor(hash2(c * 3.3, r * 5.7) * clayShades.length)];
          const shadeB = clayShades[Math.floor(hash2(c * 7.1 + 1, r * 2.9) * clayShades.length)];
          const g = ctx.createLinearGradient(x, y, x + tile, y + tile);
          g.addColorStop(0, shadeA);
          g.addColorStop(1, shadeB);
          ctx.fillStyle = g;
          ctx.fillRect(x + 3, y + 3, tile - 6, tile - 6);

          ctx.fillStyle = 'rgba(255, 240, 220, 0.22)';
          ctx.fillRect(x + 4, y + 4, tile - 8, 3);
          ctx.fillRect(x + 4, y + 4, 3, tile - 8);
          ctx.fillStyle = 'rgba(110, 46, 18, 0.14)';
          ctx.fillRect(x + 4, y + tile - 7, tile - 8, 3);
          ctx.fillRect(x + tile - 7, y + 4, 3, tile - 8);
        }
      }

      if (isFloorUpgraded) {
        const diaR = tile * 0.16;
        for (let r = 0; r <= cells; r++) {
          for (let c = 0; c <= cells; c++) {
            ctx.save();
            ctx.translate(c * tile, r * tile);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = '#FAF5EA';
            ctx.fillRect(-diaR, -diaR, diaR * 2, diaR * 2);
            ctx.fillStyle = '#1E4E9C';
            ctx.fillRect(-diaR * 0.72, -diaR * 0.72, diaR * 1.44, diaR * 1.44);
            ctx.fillStyle = '#E5A93B';
            ctx.fillRect(-diaR * 0.34, -diaR * 0.34, diaR * 0.68, diaR * 0.68);
            ctx.restore();
          }
        }
      }
    }

    const cached = getCachedPaverFields();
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

/**
 * World 2 x23 Courtyard Azulejo Mosaic Rug — frames the central dining courtyard in a
 * crisp repeating cobalt-and-gold Andalusian tile border (matching the reference patio!).
 */
export function createAndaluzCenterMosaicPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  return acquireCachedPbrSet(`w2_center_mosaic|${aniso}`, () => {
    const w = 512;
    const h = 572;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      const tileS = 44;
      const padX = 14;
      const padY = 14;
      const cols = Math.floor((w - padX * 2) / tileS);
      const rows = Math.floor((h - padY * 2) / tileS);
      const startX = Math.round((w - cols * tileS) * 0.5);
      const startY = Math.round((h - rows * tileS) * 0.5);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isOuterBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
          const isInnerRing =
            r >= 3 && r <= rows - 4 && c >= 3 && c <= cols - 4 &&
            (r === 3 || r === rows - 4 || c === 3 || c === cols - 4);
          if (isOuterBorder || isInnerRing) {
            drawAzulejoTile(ctx, startX + c * tileS, startY + r * tileS, tileS);
          }
        }
      }
    }

    const cached = getCachedPaverFields();
    const map = configureColorTex(canvas, false, aniso);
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
