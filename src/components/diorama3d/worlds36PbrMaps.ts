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

function makePbrSetFromCanvas(
  canvas: HTMLCanvasElement,
  height: Float32Array,
  rough: Float32Array,
  bw: number,
  bh: number,
  normalStrength: number,
  repeatY: boolean,
  maxAnisotropy: number
): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  const map = configureColorTex(canvas, true, aniso);
  map.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  const normalBytes = buildNormalBytesFromHeight(height, bw, bh, normalStrength, true, repeatY);
  const roughBytes = buildGrayBytes(rough, bw, bh);
  const normalMap = configureDataTex(normalBytes, bw, bh, true, repeatY, aniso);
  const roughnessMap = configureDataTex(roughBytes, bw, bh, true, repeatY, aniso);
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

function cachedW36Pbr(
  key: string,
  maxAnisotropy: number,
  build: (aniso: number) => StylizedPbrTextureSet
): StylizedPbrTextureSet {
  const aniso = getEffectiveMaxAnisotropy(maxAnisotropy);
  return acquireCachedPbrSet(`w36|${key}|${aniso}`, () => build(aniso));
}

/**
 * WORLD 3 (Madrid Clockwork Brasserie) — Honey-oak chevron parquet floor PBR.
 */
export function createWorld3ClockworkFloorPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  return cachedW36Pbr('w3_floor', maxAnisotropy, (aniso) => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(0, 0, size, size);
    const colW = 64;
    const rowH = 32;
    const shades = ['#C98A4B', '#BC7B3E', '#D59858', '#B16F35', '#CA8E50'];
    for (let col = 0; col < size / colW; col++) {
      const dir = col % 2 === 0 ? 1 : -1;
      for (let row = -2; row < size / rowH + 2; row++) {
        const x0 = col * colW;
        const y0 = row * rowH;
        const shade = shades[Math.floor(hash2(col * 3.1, row * 5.7) * shades.length)];
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(x0 + 1, y0 + (dir > 0 ? 0 : rowH));
        ctx.lineTo(x0 + colW - 1, y0 + (dir > 0 ? rowH : 0));
        ctx.lineTo(x0 + colW - 1, y0 + rowH + (dir > 0 ? rowH : 0) - 2);
        ctx.lineTo(x0 + 1, y0 + rowH + (dir > 0 ? 0 : rowH) - 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(58, 30, 12, 0.36)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }
  const bw = 128;
  const height = new Float32Array(bw * bw);
  const rough = new Float32Array(bw * bw);
  for (let y = 0; y < bw; y++) {
    for (let x = 0; x < bw; x++) {
      const col = Math.floor(x / 16);
      const lx = x % 16;
      const diag = (col % 2 === 0 ? y - lx : y + lx) & 7;
      const seam = Math.min(lx, 15 - lx, diag, 7 - diag);
      const bevel = smoothstep(0.4, 1.8, seam);
      const grain = (hash2(x * 0.8, y * 0.4) - 0.5) * 0.06;
      const idx = y * bw + x;
      height[idx] = 0.25 + bevel * 0.72 + grain;
      rough[idx] = 0.36 + (1 - bevel) * 0.45 + grain * 0.2;
    }
  }
  return makePbrSetFromCanvas(canvas, height, rough, bw, bw, 1.7, true, aniso);
  });
}

/**
 * WORLD 3 — Vintage warm cream plaster upper wall with dark mahogany wainscot paneling & brass rail.
 */
export function createWorld3ClockworkWallPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  return cachedW36Pbr('w3_wall', maxAnisotropy, (aniso) => {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const dadoY = Math.round(h * 0.78);
  if (ctx) {
    const wallGrad = ctx.createLinearGradient(0, 0, 0, dadoY);
    wallGrad.addColorStop(0, '#D8C5A6');
    wallGrad.addColorStop(0.14, '#EFE2CA');
    wallGrad.addColorStop(0.84, '#E7D5B8');
    wallGrad.addColorStop(1, '#CDB794');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, dadoY);
    // Hand-plastered limestone mottling for tactile painterly wall depth
    for (let i = 0; i < 320; i++) {
      const mx = hash2(i * 1.7, 3.3) * w;
      const my = hash2(4.1, i * 2.3) * dadoY;
      const mr = 8 + hash2(i * 2.9, i * 1.1) * 20;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,234,0.16)' : 'rgba(154,122,82,0.11)';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Belle Epoque recessed plaster molding frames with soft drop shadow
    for (let px = 14; px < w - 14; px += 116) {
      ctx.fillStyle = 'rgba(124, 92, 56, 0.14)';
      ctx.fillRect(px + 4, 34, 98, dadoY - 62);
      ctx.fillStyle = 'rgba(250, 241, 224, 0.55)';
      ctx.fillRect(px + 2, 32, 96, dadoY - 64);
      ctx.strokeStyle = '#C4A576';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 2, 32, 96, dadoY - 64);
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 6, 36, 88, dadoY - 72);
    }
    // Warm honey-oak wainscot paneling (bright & inviting, never dark box!)
    const woodGrad = ctx.createLinearGradient(0, dadoY, 0, h);
    woodGrad.addColorStop(0, '#C89B68');
    woodGrad.addColorStop(1, '#A67948');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, dadoY, w, h - dadoY);
    // Carved honey-oak inset panels
    for (let px = 14; px < w - 14; px += 116) {
      ctx.strokeStyle = '#DFBA88';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(px, dadoY + 14, 96, h - dadoY - 28);
      ctx.strokeStyle = '#7E552E';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 6, dadoY + 20, 84, h - dadoY - 40);
    }
    // Polished antique brass chair rail
    ctx.fillStyle = '#E0AF48';
    ctx.fillRect(0, dadoY - 7, w, 9);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(0, dadoY - 6, w, 2);
  }
  const bw = 128;
  const bh = 256;
  const dY = Math.round(bh * 0.78);
  const height = new Float32Array(bw * bh);
  const rough = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const idx = y * bw + x;
      if (Math.abs(y - dY) < 4) {
        height[idx] = 0.92;
        rough[idx] = 0.24;
      } else if (y > dY) {
        const lx = x % 64;
        const inFrame = lx > 8 && lx < 56 && y > dY + 12 && y < bh - 18;
        height[idx] = inFrame ? 0.52 : 0.76;
        rough[idx] = 0.44 + (hash2(x, y * 0.3) - 0.5) * 0.08;
      } else {
        height[idx] = 0.5 + (hash2(x * 0.5, y * 0.5) - 0.5) * 0.1;
        rough[idx] = 0.84;
      }
    }
  }
  return makePbrSetFromCanvas(canvas, height, rough, bw, bh, 1.5, false, aniso);
  });
}

/**
 * WORLD 4 (Barcelona Market Velvet) — Catalan rose-terracotta & cream encaustic mosaic floor PBR.
 */
export function createWorld4MarketFloorPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  return cachedW36Pbr('w4_floor', maxAnisotropy, (aniso) => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const tile = 128;
  if (ctx) {
    ctx.fillStyle = '#E6D6C3';
    ctx.fillRect(0, 0, size, size);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const x = c * tile;
        const y = r * tile;
        const isWarm = (r + c) % 2 === 0;
        ctx.fillStyle = isWarm ? '#D97B66' : '#F6E8D5';
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        // Catalan floral rosette medallion in each tile
        const cx = x + tile * 0.5;
        const cy = y + tile * 0.5;
        ctx.strokeStyle = isWarm ? '#F9E6CE' : '#C85A47';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 12, y + 12, tile - 24, tile - 24);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = isWarm ? '#F7D08A' : '#1E7A8C';
        for (let p = 0; p < 4; p++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.ellipse(0, -24, 10, 18, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = isWarm ? '#FFF7ED' : '#D97706';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  const bw = 128;
  const height = new Float32Array(bw * bw);
  const rough = new Float32Array(bw * bw);
  for (let y = 0; y < bw; y++) {
    const ly = y % 32;
    const dy = Math.min(ly, 31 - ly);
    for (let x = 0; x < bw; x++) {
      const lx = x % 32;
      const dx = Math.min(lx, 31 - lx);
      const bevel = smoothstep(0.8, 2.8, Math.min(dx, dy));
      const idx = y * bw + x;
      height[idx] = 0.2 + bevel * 0.78;
      rough[idx] = 0.34 + (1 - bevel) * 0.52;
    }
  }
  return makePbrSetFromCanvas(canvas, height, rough, bw, bw, 1.9, true, aniso);
  });
}

/**
 * WORLD 4 — Warm Catalan plaster upper wall with colorful trencadís ceramic mosaic dado below.
 */
export function createWorld4MarketWallPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  return cachedW36Pbr('w4_wall', maxAnisotropy, (aniso) => {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const dadoY = Math.round(h * 0.52);
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, dadoY);
    g.addColorStop(0, '#FDF3E3');
    g.addColorStop(1, '#F3DFC2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, dadoY);

    ctx.fillStyle = '#EFE3D1';
    ctx.fillRect(0, dadoY, w, h - dadoY);
    const shardCols = ['#E11D48', '#F59E0B', '#0891B2', '#10B981', '#EA580C', '#FDE68A'];
    const cell = 24;
    for (let ty = dadoY + 6; ty < h; ty += cell) {
      for (let tx = 0; tx < w; tx += cell) {
        const col = shardCols[Math.floor(hash2(tx * 0.3, ty * 0.7) * shardCols.length)];
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(tx + 2, ty + 3);
        ctx.lineTo(tx + cell - 3, ty + 2 + (hash2(tx, ty) * 4));
        ctx.lineTo(tx + cell - 2, ty + cell - 3);
        ctx.lineTo(tx + 3, ty + cell - 2);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.fillStyle = '#9F1239';
    ctx.fillRect(0, dadoY - 6, w, 8);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(0, dadoY - 8, w, 2);
  }
  const bw = 128;
  const bh = 256;
  const dY = Math.round(bh * 0.52);
  const height = new Float32Array(bw * bh);
  const rough = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const idx = y * bw + x;
      if (y >= dY) {
        const lx = x % 12;
        const ly = (y - dY) % 12;
        const b = smoothstep(0.6, 2.2, Math.min(lx, 11 - lx, ly, 11 - ly));
        height[idx] = 0.35 + b * 0.6;
        rough[idx] = 0.22 + (1 - b) * 0.62;
      } else {
        height[idx] = 0.5 + (hash2(x * 0.5, y * 0.5) - 0.5) * 0.12;
        rough[idx] = 0.86;
      }
    }
  }
  return makePbrSetFromCanvas(canvas, height, rough, bw, bh, 1.6, false, aniso);
  });
}

/**
 * WORLD 5 (Coastal Cantina Express) — Sun-bleached weathered pale boardwalk timber floor PBR.
 */
export function createWorld5CoastalFloorPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  return cachedW36Pbr('w5_floor', maxAnisotropy, (aniso) => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#B9A489';
    ctx.fillRect(0, 0, size, size);
    const plankH = 64;
    const shades = ['#E9DCC7', '#E2D3BB', '#EFE4D2', '#D9C7AC', '#E7D9C4'];
    for (let r = 0; r < size / plankH; r++) {
      const y = r * plankH;
      const offset = (r % 2) * 128;
      for (let seg = -1; seg < 3; seg++) {
        const x = seg * 256 + offset;
        ctx.fillStyle = shades[Math.floor(hash2(r * 4.3, seg * 2.9) * shades.length)];
        ctx.fillRect(x + 2, y + 2, 252, plankH - 4);
        // Sun-bleached horizontal wood grain streaks
        ctx.fillStyle = 'rgba(255, 252, 245, 0.28)';
        ctx.fillRect(x + 6, y + 12, 240, 5);
        ctx.fillStyle = 'rgba(130, 108, 82, 0.14)';
        ctx.fillRect(x + 12, y + 36, 224, 3);
      }
    }
  }
  const bw = 128;
  const height = new Float32Array(bw * bw);
  const rough = new Float32Array(bw * bw);
  for (let y = 0; y < bw; y++) {
    const ly = y % 16;
    const seamY = Math.min(ly, 15 - ly);
    for (let x = 0; x < bw; x++) {
      const bevel = smoothstep(0.4, 2.0, seamY);
      const grain = (hash2(x * 0.25, y * 1.1) - 0.5) * 0.08;
      const idx = y * bw + x;
      height[idx] = 0.22 + bevel * 0.72 + grain;
      rough[idx] = 0.72 + (1 - bevel) * 0.22;
    }
  }
  return makePbrSetFromCanvas(canvas, height, rough, bw, bw, 1.6, true, aniso);
  });
}

/**
 * WORLD 5 — Crisp whitewashed seaside vertical beadboard timber wall with cobalt/turquoise trim.
 */
export function createWorld5CoastalWallPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  return cachedW36Pbr('w5_wall', maxAnisotropy, (aniso) => {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const trimY = Math.round(h * 0.84);
  if (ctx) {
    ctx.fillStyle = '#F7FBFC';
    ctx.fillRect(0, 0, w, h);
    for (let sx = 0; sx < w; sx += 32) {
      ctx.fillStyle = sx % 64 === 0 ? '#FFFFFF' : '#F0F7FA';
      ctx.fillRect(sx + 1, 0, 30, trimY);
      ctx.fillStyle = 'rgba(148, 179, 198, 0.35)';
      ctx.fillRect(sx, 0, 2, trimY);
    }
    // Cobalt & seafoam seaside tile baseboard
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(0, trimY, w, h - trimY);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, trimY - 8, w, 10);
    ctx.fillStyle = '#BAE6FD';
    for (let tx = 0; tx < w; tx += 32) {
      ctx.fillRect(tx + 4, trimY + 10, 24, 24);
      ctx.fillRect(tx + 4, trimY + 42, 24, 24);
    }
  }
  const bw = 128;
  const bh = 256;
  const height = new Float32Array(bw * bh);
  const rough = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const lx = x % 16;
      const groove = smoothstep(0.4, 2.0, Math.min(lx, 15 - lx));
      const idx = y * bw + x;
      height[idx] = 0.3 + groove * 0.65;
      rough[idx] = y > bh * 0.84 ? 0.32 : 0.74;
    }
  }
  return makePbrSetFromCanvas(canvas, height, rough, bw, bh, 1.5, false, aniso);
  });
}

/**
 * WORLD 6 (Downtown Studio & Tapas) — Warm sunlit natural oak herringbone floor PBR.
 */
export function createWorld6StudioFloorPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  return cachedW36Pbr('w6_floor', maxAnisotropy, (aniso) => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#7A5433';
    ctx.fillRect(0, 0, size, size);
    const cell = 64;
    const oaks = ['#D7A876', '#CFA06C', '#DFB484', '#C49360', '#D4A470'];
    for (let r = 0; r < size / cell; r++) {
      for (let c = 0; c < size / cell; c++) {
        const horiz = (r + c) % 2 === 0;
        const x = c * cell;
        const y = r * cell;
        for (let k = 0; k < 2; k++) {
          ctx.fillStyle = oaks[Math.floor(hash2(r * 5 + k, c * 7 + k) * oaks.length)];
          if (horiz) {
            ctx.fillRect(x + 1, y + k * 32 + 1, cell - 2, 30);
          } else {
            ctx.fillRect(x + k * 32 + 1, y + 1, 30, cell - 2);
          }
        }
      }
    }
  }
  const bw = 128;
  const height = new Float32Array(bw * bw);
  const rough = new Float32Array(bw * bw);
  for (let y = 0; y < bw; y++) {
    for (let x = 0; x < bw; x++) {
      const r = Math.floor(y / 16);
      const c = Math.floor(x / 16);
      const horiz = (r + c) % 2 === 0;
      const lx = horiz ? x % 16 : x % 8;
      const ly = horiz ? y % 8 : y % 16;
      const sx = horiz ? Math.min(lx, 15 - lx) : Math.min(lx, 7 - lx);
      const sy = horiz ? Math.min(ly, 7 - ly) : Math.min(ly, 15 - ly);
      const bevel = smoothstep(0.4, 1.8, Math.min(sx, sy));
      const idx = y * bw + x;
      height[idx] = 0.28 + bevel * 0.7;
      rough[idx] = 0.34 + (1 - bevel) * 0.44;
    }
  }
  return makePbrSetFromCanvas(canvas, height, rough, bw, bw, 1.6, true, aniso);
  });
}

/**
 * WORLD 6 — Tactile exposed warm red-terracotta industrial loft brick wall PBR.
 */
export function createWorld6StudioWallPbrMaps(maxAnisotropy = 8): StylizedPbrTextureSet {
  return cachedW36Pbr('w6_wall', maxAnisotropy, (aniso) => {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const brickW = 64;
  const brickH = 24;
  if (ctx) {
    ctx.fillStyle = '#D6C6B4'; // pale warm mortar
    ctx.fillRect(0, 0, w, h);
    const brickCols = ['#B8543B', '#A64631', '#C46045', '#963C29', '#BA583E'];
    for (let r = 0; r < h / brickH; r++) {
      const off = (r % 2) * (brickW * 0.5);
      for (let c = -1; c <= w / brickW; c++) {
        const bx = c * brickW + off;
        const by = r * brickH;
        ctx.fillStyle = brickCols[Math.floor(hash2(c * 4.1, r * 6.7) * brickCols.length)];
        ctx.fillRect(bx + 2, by + 2, brickW - 4, brickH - 4);
        ctx.fillStyle = 'rgba(255, 224, 198, 0.14)';
        ctx.fillRect(bx + 3, by + 3, brickW - 6, 3);
      }
    }
    // Matte-black industrial steel baseboard plinth
    ctx.fillStyle = '#242224';
    ctx.fillRect(0, h - 38, w, 38);
  }
  const bw = 128;
  const bh = 256;
  const height = new Float32Array(bw * bh);
  const rough = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    const row = Math.floor(y / 12);
    const ly = y % 12;
    const off = (row % 2) * 16;
    for (let x = 0; x < bw; x++) {
      const lx = (x + off) % 32;
      const d = Math.min(lx, 31 - lx, ly, 11 - ly);
      const bevel = smoothstep(0.6, 2.2, d);
      const grit = (hash2(x * 0.9, y * 0.9) - 0.5) * 0.08;
      const idx = y * bw + x;
      height[idx] = y > bh - 19 ? 0.85 : 0.18 + bevel * 0.78 + grit;
      rough[idx] = y > bh - 19 ? 0.42 : 0.82 + (1 - bevel) * 0.14;
    }
  }
  return makePbrSetFromCanvas(canvas, height, rough, bw, bh, 2.4, false, aniso);
  });
}
