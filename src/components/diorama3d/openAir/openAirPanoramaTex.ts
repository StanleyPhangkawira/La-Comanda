import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../../diorama2d/diorama2dThemes';

export function makeOpenAirPanoramaTexture(theme: Diorama2DThemeSpec): THREE.CanvasTexture {
  const { id, worldNumber, worldTheme, exterior } = theme;
  const w = 2048;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // 1. Sky gradient (horizon positioned slightly higher on canvas so de-elevated cylinder shows rich backdrop in 1:1 cam)
    const horizonY = h * 0.56;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
    skyGrad.addColorStop(0, exterior.backdropTop);
    skyGrad.addColorStop(0.65, worldTheme.skyBottom);
    skyGrad.addColorStop(1, exterior.backdropBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = exterior.outerGroundA;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const isCoastal = worldNumber === 5 || worldNumber === 11;
    const isNightSky =
      worldNumber === 8 || worldNumber === 9 || worldTheme.windowStyle === 'starry';
    const isCourtyard = worldNumber === 2;
    const isStreetside = id === 'streetside';
    const isRooftop = id === 'rooftop' || worldNumber === 8 || worldNumber === 9;

    // 2. Stars or soft daylight clouds
    if (isNightSky) {
      ctx.fillStyle = isRooftop ? '#FEF08A' : '#FEF9C3';
      for (let i = 0; i < 110; i++) {
        const sx = ((i * 193) % (w - 20)) + 10;
        const sy = ((i * 61) % Math.floor(horizonY * 0.72)) + 12;
        const sr = (i % 3) * 0.8 + 1.2;
        ctx.globalAlpha = 0.4 + (i % 5) * 0.12;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(255, 253, 247, 0.55)';
      for (let i = 0; i < 10; i++) {
        const cx = i * 210 + 90;
        const cy = 62 + (i % 3) * 28;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 74, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 38, cy + 6, 44, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 42, cy + 8, 48, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. World-specific panoramic skyline / sea / courtyard silhouettes
    if (isCoastal) {
      ctx.fillStyle = exterior.panoramaBuildingA;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      for (let x = 0; x <= w; x += 128) {
        const peak = Math.sin(x * 0.0045) * 34 + Math.cos(x * 0.011) * 16;
        ctx.lineTo(x, horizonY - 24 - Math.max(0, peak));
      }
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      seaGrad.addColorStop(0, worldNumber === 11 ? '#0369A1' : '#0284C7');
      seaGrad.addColorStop(1, worldNumber === 11 ? '#0C4A6E' : '#0E7490');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 40; i++) {
        const wx = (i * 113) % w;
        const wy = horizonY + 18 + (i % 6) * 24;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 24, wy - 5, wx + 48, wy);
        ctx.stroke();
      }
    } else if (isCourtyard) {
      const archSpan = 160;
      for (let x = 0; x < w; x += archSpan) {
        const bh = 110 + ((x / archSpan) % 2) * 24;
        ctx.fillStyle = '#F7EFE2';
        ctx.fillRect(x + 8, horizonY - bh, archSpan - 16, bh + 18);
        ctx.fillStyle = '#C2410C';
        ctx.fillRect(x + 2, horizonY - bh - 14, archSpan - 4, 16);
        ctx.fillStyle = exterior.wallPanel;
        ctx.beginPath();
        ctx.arc(x + archSpan * 0.5, horizonY - 34, 26, Math.PI, 0);
        ctx.lineTo(x + archSpan * 0.5 + 26, horizonY + 12);
        ctx.lineTo(x + archSpan * 0.5 - 26, horizonY + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.ellipse(x + 4, horizonY - 54, 16, 62, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isStreetside) {
      const bWidth = 170;
      for (let i = 0; i < Math.ceil(w / bWidth); i++) {
        const bx = i * bWidth;
        const bh = 136 + (i % 3) * 28;
        ctx.fillStyle = i % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB;
        ctx.fillRect(bx + 4, horizonY - bh, bWidth - 8, bh + 10);
        ctx.fillStyle = exterior.wallCornice;
        ctx.fillRect(bx + 2, horizonY - bh - 10, bWidth - 4, 12);
        ctx.fillStyle = '#FEF3C7';
        for (let wx = 0; wx < 3; wx++) {
          ctx.fillRect(bx + 22 + wx * 46, horizonY - bh + 26, 24, 32);
        }
      }
    } else {
      const haze = ctx.createLinearGradient(0, horizonY - 110, 0, horizonY + 20);
      haze.addColorStop(0, 'rgba(253, 224, 71, 0)');
      haze.addColorStop(
        1,
        worldNumber === 9 ? 'rgba(245, 158, 11, 0.36)' : 'rgba(251, 146, 60, 0.30)'
      );
      ctx.fillStyle = haze;
      ctx.fillRect(0, horizonY - 110, w, 130);

      let x = 0;
      let idx = 0;
      while (x < w) {
        const bw = 58 + ((idx * 37) % 66);
        const bh = 78 + ((idx * 53) % 124);
        ctx.fillStyle = idx % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB;
        ctx.fillRect(x, horizonY - bh, bw - 4, bh + 24);
        ctx.fillStyle = worldNumber === 9 ? '#FBBF24' : '#FEF08A';
        ctx.globalAlpha = 0.72;
        for (let wy = horizonY - bh + 14; wy < horizonY - 12; wy += 20) {
          for (let wx = x + 10; wx < x + bw - 16; wx += 18) {
            if ((wx + wy + idx) % 3 !== 0) ctx.fillRect(wx, wy, 8, 10);
          }
        }
        ctx.globalAlpha = 1;
        x += bw;
        idx++;
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
