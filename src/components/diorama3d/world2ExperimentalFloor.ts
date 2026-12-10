import * as THREE from 'three';

function drawAzulejoRosetteTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
): void {
  const cx = x + size * 0.5;
  const cy = y + size * 0.5;
  const r = size * 0.42;

  ctx.fillStyle = '#FAF5EA';
  ctx.fillRect(x, y, size, size);

  // Outer cobalt frame
  ctx.strokeStyle = '#1E4E9C';
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.strokeRect(x + size * 0.05, y + size * 0.05, size * 0.9, size * 0.9);

  // Corner sky-blue triangles
  ctx.fillStyle = '#5D9CEC';
  const tri = size * 0.22;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + tri, y);
  ctx.lineTo(x, y + tri);
  ctx.closePath();
  ctx.moveTo(x + size, y);
  ctx.lineTo(x + size - tri, y);
  ctx.lineTo(x + size, y + tri);
  ctx.closePath();
  ctx.moveTo(x, y + size);
  ctx.lineTo(x + tri, y + size);
  ctx.lineTo(x, y + size - tri);
  ctx.closePath();
  ctx.moveTo(x + size, y + size);
  ctx.lineTo(x + size - tri, y + size);
  ctx.lineTo(x + size, y + size - tri);
  ctx.closePath();
  ctx.fill();

  // Ochre-gold diamond ring
  ctx.fillStyle = '#E5A93B';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.88);
  ctx.lineTo(cx + r * 0.88, cy);
  ctx.lineTo(cx, cy + r * 0.88);
  ctx.lineTo(cx - r * 0.88, cy);
  ctx.closePath();
  ctx.fill();

  // 4-petal cobalt rosette
  ctx.fillStyle = '#1E4E9C';
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(ang) * r * 0.36,
      cy + Math.sin(ang) * r * 0.36,
      r * 0.28,
      r * 0.16,
      ang,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Center gold star dot
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Paints World 2 Experimental Courtyard's sunlit terracotta paver floor with
 * cobalt-blue & ochre-gold azulejo mosaic outer courtyard frame and inner central table frame,
 * matching the Patio Andaluz reference artwork.
 */
export function createWorld2ExperimentalFloorTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cols = 24;
    const rows = 12;
    const tileW = w / cols;
    const tileH = h / rows;

    const terraTones = ['#D0845A', '#C97B52', '#D78D64', '#CC7F56', '#D48960'];

    // 1. Warm terracotta courtyard square tiles
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * tileW;
        const y = r * tileH;
        const hash = (r * 31 + c * 17) % terraTones.length;
        ctx.fillStyle = terraTones[hash];
        ctx.fillRect(x, y, tileW, tileH);

        // Subtle warm sunlit bevel along top/left edges of each terracotta paver
        ctx.fillStyle = 'rgba(255, 232, 206, 0.18)';
        ctx.fillRect(x + 2, y + 2, tileW - 4, 3);
        ctx.fillRect(x + 2, y + 2, 3, tileH - 4);
      }
    }

    // 2. Outer rectangular azulejo mosaic border framing the dining courtyard
    const outLeft = 4;
    const outRight = 18;
    const outTop = 1;
    const outBot = 10;
    for (let c = outLeft; c <= outRight; c++) {
      drawAzulejoRosetteTile(ctx, c * tileW, outTop * tileH, tileW);
      drawAzulejoRosetteTile(ctx, c * tileW, outBot * tileH, tileW);
    }
    for (let r = outTop + 1; r < outBot; r++) {
      drawAzulejoRosetteTile(ctx, outLeft * tileW, r * tileH, tileW);
      drawAzulejoRosetteTile(ctx, outRight * tileW, r * tileH, tileW);
    }

    // 3. Inner square azulejo mosaic frame surrounding the central table
    const inLeft = 9;
    const inRight = 13;
    const inTop = 4;
    const inBot = 7;
    for (let c = inLeft; c <= inRight; c++) {
      drawAzulejoRosetteTile(ctx, c * tileW, inTop * tileH, tileW);
      drawAzulejoRosetteTile(ctx, c * tileW, inBot * tileH, tileW);
    }
    for (let r = inTop + 1; r < inBot; r++) {
      drawAzulejoRosetteTile(ctx, inLeft * tileW, r * tileH, tileW);
      drawAzulejoRosetteTile(ctx, inRight * tileW, r * tileH, tileW);
    }

    // 4. Warm cream-sand grout lines across the entire courtyard grid
    ctx.strokeStyle = '#E8D4BA';
    ctx.lineWidth = 2.4;
    for (let c = 0; c <= cols; c++) {
      const gx = c * tileW;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      const gy = r * tileH;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}
