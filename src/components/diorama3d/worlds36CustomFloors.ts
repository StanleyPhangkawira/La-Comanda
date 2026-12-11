import * as THREE from 'three';

function finalizeCustomFloorTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * WORLD 3 (Madrid Clockwork Brasserie) — Composed sunlit limestone & warm oak parquet floor
 * with an inlaid Belle Epoque cream-and-gold Persian dining border and central compass rosette.
 */
export function createWorld3ClockworkCustomFloorTexture(
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // 1. Warm sunlit travertine & honey-oak outer walkway tiles
    const cols = 24;
    const rows = 12;
    const tw = w / cols;
    const th = h / rows;
    const warmStone = ['#E6CFAF', '#DFC5A2', '#ECD7B9', '#E2C9A6'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = warmStone[(r * 13 + c * 7) % warmStone.length];
        ctx.fillRect(c * tw, r * th, tw, th);
        ctx.strokeStyle = 'rgba(148, 110, 68, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(c * tw + 0.5, r * th + 0.5, tw - 1, th - 1);
      }
    }

    // 2. Grand inlaid Belle Epoque cream-and-gold dining hall carpet/mosaic frame
    const rx = Math.round(w * 0.14);
    const ry = Math.round(h * 0.12);
    const rw = Math.round(w * 0.6);
    const rh = Math.round(h * 0.76);

    // Outer burgundy & brass trim frame
    ctx.fillStyle = '#8B2E2B';
    ctx.fillRect(rx - 14, ry - 14, rw + 28, rh + 28);
    ctx.strokeStyle = '#D4A13E';
    ctx.lineWidth = 5;
    ctx.strokeRect(rx - 10, ry - 10, rw + 20, rh + 20);

    // Ornate cream-and-gold border band
    ctx.fillStyle = '#F7EFE0';
    ctx.fillRect(rx, ry, rw, rh);

    // Repeating geometric diamond/fleuron border motifs
    const step = 28;
    ctx.fillStyle = '#C6923A';
    for (let x = rx + 14; x < rx + rw - 10; x += step) {
      [ry + 14, ry + rh - 14].forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x + 8, y);
        ctx.lineTo(x, y + 7);
        ctx.lineTo(x - 8, y);
        ctx.closePath();
        ctx.fill();
      });
    }
    for (let y = ry + 14; y < ry + rh - 10; y += step) {
      [rx + 14, rx + rw - 14].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x + 8, y);
        ctx.lineTo(x, y + 7);
        ctx.lineTo(x - 8, y);
        ctx.closePath();
        ctx.fill();
      });
    }

    // Inner warm sunlit cream-travertine dining field
    ctx.fillStyle = '#F2E4CC';
    ctx.fillRect(rx + 28, ry + 28, rw - 56, rh - 56);
    ctx.strokeStyle = '#B88435';
    ctx.lineWidth = 3;
    ctx.strokeRect(rx + 28, ry + 28, rw - 56, rh - 56);

    // Subtle inlaid herringbone parquet inside dining field
    ctx.strokeStyle = 'rgba(180, 132, 68, 0.16)';
    ctx.lineWidth = 1.5;
    for (let x = rx + 32; x < rx + rw - 32; x += 26) {
      for (let y = ry + 32; y < ry + rh - 32; y += 26) {
        ctx.strokeRect(x, y, 26, 26);
      }
    }

    // Subtle central brass compass medallion
    const cx = rx + rw * 0.5;
    const cy = ry + rh * 0.5;
    ctx.strokeStyle = 'rgba(198, 146, 58, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeCustomFloorTex(canvas, maxAnisotropy);
}

/**
 * WORLD 4 (Barcelona Market Velvet) — Sunlit Catalan terracotta plaza pavers framed by a
 * vibrant Gaudí trencadís cobalt, saffron & turquoise mosaic border and central fountain rosette.
 */
export function createWorld4MarketCustomFloorTexture(
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cols = 24;
    const rows = 12;
    const tw = w / cols;
    const th = h / rows;
    const terraTones = ['#D68B5F', '#CF8256', '#DC946A', '#D2865B'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = terraTones[(r * 19 + c * 11) % terraTones.length];
        ctx.fillRect(c * tw, r * th, tw, th);
        ctx.fillStyle = 'rgba(255, 240, 218, 0.16)';
        ctx.fillRect(c * tw + 2, r * th + 2, tw - 4, 3);
      }
    }

    // Vibrant Catalan trencadís mosaic border framing the dining plaza
    const drawMosaicTile = (x: number, y: number, s: number, seed: number) => {
      ctx.fillStyle = '#FAF3E3';
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
      const colors = ['#1D4ED8', '#0891B2', '#F59E0B', '#DC2626', '#10B981'];
      const cx = x + s * 0.5;
      const cy = y + s * 0.5;
      ctx.fillStyle = colors[seed % colors.length];
      ctx.beginPath();
      ctx.moveTo(cx, y + 5);
      ctx.lineTo(x + s - 5, cy);
      ctx.lineTo(cx, y + s - 5);
      ctx.lineTo(x + 5, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    };

    const outL = 3;
    const outR = 17;
    const outT = 1;
    const outB = 10;
    for (let c = outL; c <= outR; c++) {
      drawMosaicTile(c * tw, outT * th, tw, c);
      drawMosaicTile(c * tw, outB * th, tw, c + 3);
    }
    for (let r = outT + 1; r < outB; r++) {
      drawMosaicTile(outL * tw, r * th, tw, r + 1);
      drawMosaicTile(outR * tw, r * th, tw, r + 4);
    }

    // Bright cream-and-azure inner plaza tile field
    const innerX = (outL + 1) * tw;
    const innerY = (outT + 1) * th;
    const innerW = (outR - outL - 1) * tw;
    const innerH = (outB - outT - 1) * th;
    ctx.fillStyle = '#F6ECDC';
    ctx.fillRect(innerX, innerY, innerW, innerH);

    // Subtle diamond mosaic grid inside inner plaza
    ctx.strokeStyle = 'rgba(29, 78, 216, 0.22)';
    ctx.lineWidth = 1.6;
    for (let c = outL + 1; c < outR; c++) {
      for (let r = outT + 1; r < outB; r++) {
        ctx.strokeRect(c * tw, r * th, tw, th);
        ctx.fillStyle = (c + r) % 2 === 0 ? 'rgba(8, 145, 178, 0.14)' : 'rgba(245, 158, 11, 0.14)';
        ctx.fillRect(c * tw + 8, r * th + 8, tw - 16, th - 16);
      }
    }

    // Central mosaic fountain medallion
    const fcx = innerX + innerW * 0.5;
    const fcy = innerY + innerH * 0.48;
    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.arc(fcx, fcy, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(fcx, fcy, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06B6D4';
    ctx.beginPath();
    ctx.arc(fcx, fcy, 36, 0, Math.PI * 2);
    ctx.fill();

    // Warm cream grout lines
    ctx.strokeStyle = 'rgba(245, 232, 212, 0.65)';
    ctx.lineWidth = 2;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * tw, 0);
      ctx.lineTo(c * tw, h);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * th);
      ctx.lineTo(w, r * th);
      ctx.stroke();
    }
  }

  return finalizeCustomFloorTex(canvas, maxAnisotropy);
}

/**
 * WORLD 5 (Coastal Cantina Express) — Sunlit seaside terracotta terrace pavers framed by a
 * crisp turquoise & cobalt coastal tile border, with a soft sandy edge along the ocean terrace.
 */
export function createWorld5CoastalCustomFloorTexture(
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cols = 24;
    const rows = 12;
    const tw = w / cols;
    const th = h / rows;
    const sandTerra = ['#DFA076', '#D7956B', '#E4A880', '#DA996F'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = sandTerra[(r * 17 + c * 13) % sandTerra.length];
        ctx.fillRect(c * tw, r * th, tw, th);
        ctx.fillStyle = 'rgba(255, 248, 235, 0.22)';
        ctx.fillRect(c * tw + 2, r * th + 2, tw - 4, 3);
      }
    }

    // Sunlit pale sand/limestone coastal coping strip along the open ocean back edge
    ctx.fillStyle = '#F6E8CC';
    ctx.fillRect(0, 0, w, th * 0.9);

    // Turquoise & white coastal tile border framing the dining deck
    const outL = 3;
    const outR = 17;
    const outT = 1;
    const outB = 10;
    const drawSeaTile = (x: number, y: number, s: number) => {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#E0F7FA';
      ctx.fillRect(x + 5, y + 5, s - 10, s - 10);
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(x + s * 0.5, y + s * 0.5, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
    };
    for (let c = outL; c <= outR; c++) {
      drawSeaTile(c * tw, outT * th, tw);
      drawSeaTile(c * tw, outB * th, tw);
    }
    for (let r = outT + 1; r < outB; r++) {
      drawSeaTile(outL * tw, r * th, tw);
      drawSeaTile(outR * tw, r * th, tw);
    }

    // Crisp sunlit sand-cream grout lines
    ctx.strokeStyle = '#F5E9D6';
    ctx.lineWidth = 2.4;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * tw, 0);
      ctx.lineTo(c * tw, h);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * th);
      ctx.lineTo(w, r * th);
      ctx.stroke();
    }
  }

  return finalizeCustomFloorTex(canvas, maxAnisotropy);
}

/**
 * WORLD 6 (Downtown Studio & Tapas) — Bright, airy polished loft concrete floor with
 * subtle warm sunlit reflection patches, clean architectural expansion seams, and warm oak edge zone.
 */
export function createWorld6StudioCustomFloorTexture(
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Base bright warm-neutral polished loft concrete
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#DCD6CD');
    grad.addColorStop(0.5, '#D2CBC0');
    grad.addColorStop(1, '#C6BFB3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soft sunlit troweled concrete mottling
    for (let i = 0; i < 65; i++) {
      const px = ((i * 157 + 43) % w);
      const py = ((i * 97 + 29) % h);
      const rad = 45 + (i % 5) * 28;
      const g = ctx.createRadialGradient(px, py, 4, px, py, rad);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(255, 250, 240, 0.16)' : 'rgba(140, 130, 118, 0.08)');
      g.addColorStop(1, 'rgba(255, 250, 240, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }

    // Warm sunlit window-light pools near the back factory windows
    [220, 460, 680].forEach((wx) => {
      const sun = ctx.createRadialGradient(wx, 120, 12, wx, 150, 150);
      sun.addColorStop(0, 'rgba(255, 247, 224, 0.34)');
      sun.addColorStop(1, 'rgba(255, 247, 224, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(wx - 160, 0, 320, 320);
    });

    // Clean architectural concrete slab expansion seams
    ctx.strokeStyle = 'rgba(110, 102, 94, 0.24)';
    ctx.lineWidth = 2;
    for (let x = 128; x < w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 128; y < h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  return finalizeCustomFloorTex(canvas, maxAnisotropy);
}
