import React, { useEffect, useRef } from 'react';
import { soundFX } from '../utils/sound';
import { subscribeMasterFrame } from '../utils/masterFrameLoop';

export interface TipCoinSpawnEventDetail {
  id: string;
  x: number;
  y: number;
  coins: number;
  initialDelaySec?: number;
}

interface ActiveFlyingCoin {
  startX: number;
  startY: number;
  popX: number;
  popY: number;
  delaySec: number;
  elapsedSec: number;
  durationSec: number;
  rotationRad: number;
  spinYSpeedRad: number;
  spinZSpeedRad: number;
  scale: number;
  idx: number;
}

interface ActiveSparkle {
  x: number;
  y: number;
  delaySec: number;
  elapsedSec: number;
  durationSec: number;
  scale: number;
}

function findVisibleTipJarCenter(): { x: number; y: number } {
  const nodes = document.querySelectorAll<HTMLElement>('[data-tip-jar-target="true"]');
  for (let i = 0; i < nodes.length; i++) {
    const r = nodes[i].getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.35 };
    }
  }
  return { x: window.innerWidth * 0.52, y: window.innerHeight - 44 };
}

/** Pre-rasterizes one razor-sharp high-DPI thick 3D metallic gold coin sprite. */
function createCoinSpriteCanvas(): HTMLCanvasElement {
  const size = 76;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.scale(2, 2); // 38x38 logical space matching previous SVG viewBox

  // Thick extruded 3D bronze/gold coin edge layers
  const edgeLayers = [
    { cx: 21, cy: 23.2, fill: '#92400E', lw: 2.2 },
    { cx: 20.1, cy: 21.8, fill: '#B45309', lw: 2.0 },
    { cx: 19.2, cy: 20.4, fill: '#D97706', lw: 2.0 },
  ];
  for (const layer of edgeLayers) {
    ctx.beginPath();
    ctx.arc(layer.cx, layer.cy, 13.2, 0, Math.PI * 2);
    ctx.fillStyle = layer.fill;
    ctx.fill();
    ctx.lineWidth = layer.lw;
    ctx.strokeStyle = '#78350F';
    ctx.stroke();
  }

  // Main metallic gold face
  const grad = ctx.createLinearGradient(4, 4, 31, 31);
  grad.addColorStop(0, '#FEF9C3');
  grad.addColorStop(0.45, '#FACC15');
  grad.addColorStop(1, '#D97706');
  ctx.beginPath();
  ctx.arc(17.6, 17.2, 13.2, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#78350F';
  ctx.stroke();

  // Inner debossed coin ring
  ctx.beginPath();
  ctx.arc(17.6, 17.2, 9.4, 0, Math.PI * 2);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.65)';
  ctx.stroke();

  // Specular gleam
  ctx.save();
  ctx.translate(13.3, 12);
  ctx.rotate((-24 * Math.PI) / 180);
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fill();
  ctx.restore();

  // Embossed '$' mark
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(17.6, 11.5);
  ctx.lineTo(17.6, 22.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20.1, 13.7);
  ctx.bezierCurveTo(16.1, 12.3, 14.6, 15.7, 17.6, 16.9);
  ctx.bezierCurveTo(20.6, 18.1, 19.6, 21.7, 15.1, 20.7);
  ctx.stroke();

  return c;
}

/** Pre-rasterizes one crisp 4-point golden star sparkle sprite. */
function createSparkleSpriteCanvas(): HTMLCanvasElement {
  const size = 48;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.scale(2, 2);
  ctx.beginPath();
  ctx.moveTo(12, 2);
  ctx.lineTo(14.4, 9.6);
  ctx.lineTo(22, 12);
  ctx.lineTo(14.4, 14.4);
  ctx.lineTo(12, 22);
  ctx.lineTo(9.6, 14.4);
  ctx.lineTo(2, 12);
  ctx.lineTo(9.6, 9.6);
  ctx.closePath();
  ctx.fillStyle = '#FEF9C3';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#D97706';
  ctx.lineJoin = 'round';
  ctx.stroke();
  return c;
}

/**
 * Single-canvas 60–120fps 3D-tumbling gold coins & star sparkles overlay:
 * Replaces 42 duplicate `<svg>`/`<linearGradient>` nodes and 56 permanent `will-change`
 * compositor layers with one zero-idle-cost HiDPI canvas + ResizeObserver-cached Tip Jar target.
 */
export const TipCoinFlightOverlay: React.FC = React.memo(() => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coinsRef = useRef<ActiveFlyingCoin[]>([]);
  const sparklesRef = useRef<ActiveSparkle[]>([]);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let lastTs = performance.now();
    let cachedTarget: { x: number; y: number } | null = null;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const coinSprite = createCoinSpriteCanvas();
    const sparkleSprite = createSparkleSpriteCanvas();

    const syncCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.max(1, Math.round(viewW * dpr));
      const ph = Math.max(1, Math.round(viewH * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      cachedTarget = findVisibleTipJarCenter();
    };

    syncCanvasSize();

    const stopLoop = () => {
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    const ensureLoop = () => {
      if (unsubscribeRef.current) return;
      lastTs = performance.now();
      unsubscribeRef.current = subscribeMasterFrame('OVERLAY', tick);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const coins = coinsRef.current;
      const sparkles = sparklesRef.current;

      if (canvas && ctx) {
        if (!cachedTarget) cachedTarget = findVisibleTipJarCenter();
        const target = cachedTarget;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, viewW, viewH);

        // 1. Draw flying 3D-tumbling gold coins
        for (let i = coins.length - 1; i >= 0; i--) {
          const c = coins[i];
          c.elapsedSec += dt;
          if (c.elapsedSec < c.delaySec) continue;

          const activeT = c.elapsedSec - c.delaySec;
          if (activeT >= c.durationSec) {
            window.dispatchEvent(new CustomEvent('la-comanda-tip-coin-hit'));
            soundFX.playTipCoinClink(c.idx);
            coins.splice(i, 1);
            continue;
          }

          const hoverDur = 0.56;
          let x: number;
          let y: number;
          let sc = c.scale;
          if (activeT <= hoverDur) {
            const p = activeT / hoverDur;
            const ease = 1 - Math.pow(1 - p, 2.2);
            x = c.startX + (c.popX - c.startX) * ease;
            y = c.startY + (c.popY - c.startY) * ease - Math.sin(p * Math.PI) * 20;
            sc = c.scale * (0.72 + 0.66 * Math.sin(Math.min(1, p * 1.15) * (Math.PI * 0.5)));
          } else {
            const flyP = (activeT - hoverDur) / Math.max(0.1, c.durationSec - hoverDur);
            const t = Math.min(1, flyP * flyP * (3 - 2 * flyP));
            const ctrlX = (c.popX + target.x) * 0.5 + (c.idx % 2 === 0 ? -48 : 48);
            const ctrlY = Math.min(c.popY, target.y) - 74;
            const inv = 1 - t;
            x = inv * inv * c.popX + 2 * inv * t * ctrlX + t * t * target.x;
            y = inv * inv * c.popY + 2 * inv * t * ctrlY + t * t * target.y;
            sc = c.scale * (1.38 - 0.92 * t);
          }

          const rotZ = c.rotationRad + activeT * c.spinZSpeedRad;
          const cosY = Math.cos(activeT * c.spinYSpeedRad);
          const spinScaleX = Math.max(0.22, Math.abs(cosY));

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rotZ);
          ctx.scale(sc * spinScaleX, sc);
          ctx.drawImage(coinSprite, -17, -17, 34, 34);
          ctx.restore();
        }

        // 2. Draw bursting star sparkles
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const s = sparkles[i];
          s.elapsedSec += dt;
          if (s.elapsedSec < s.delaySec) continue;
          const activeT = s.elapsedSec - s.delaySec;
          if (activeT >= s.durationSec) {
            sparkles.splice(i, 1);
            continue;
          }
          const p = activeT / s.durationSec;
          const sc = s.scale * Math.sin(p * Math.PI);
          if (sc <= 0.02) continue;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p * 0.65);
          ctx.translate(s.x, s.y - p * 18);
          ctx.scale(sc, sc);
          ctx.drawImage(sparkleSprite, -10, -10, 20, 20);
          ctx.restore();
        }
      }

      if (coins.length === 0 && sparkles.length === 0) {
        stopLoop();
      }
    };

    const onSpawn = (ev: Event) => {
      const detail = (ev as CustomEvent<TipCoinSpawnEventDetail>).detail;
      if (!detail) return;
      if (!cachedTarget) cachedTarget = findVisibleTipJarCenter();
      const baseDelay = Math.max(0, detail.initialDelaySec ?? 0);
      const count = Math.max(2, Math.min(6, detail.coins || 4));
      for (let i = 0; i < count; i++) {
        if (coinsRef.current.length >= 42) break;
        const angle = -Math.PI * 0.85 + (i / Math.max(1, count - 1)) * (Math.PI * 0.7);
        const radius = 22 + (i % 2) * 14;
        coinsRef.current.push({
          startX: detail.x,
          startY: detail.y,
          popX: detail.x + Math.cos(angle) * radius,
          popY: detail.y + Math.sin(angle) * radius - 16,
          delaySec: baseDelay + i * 0.055,
          elapsedSec: 0,
          durationSec: 1.22,
          rotationRad: (((i - 1.5) * 16) * Math.PI) / 180,
          spinYSpeedRad: (((i % 2 === 0 ? 1 : -1) * 520) * Math.PI) / 180,
          spinZSpeedRad: (((i % 2 === 0 ? 1 : -1) * 140) * Math.PI) / 180,
          scale: 0.96 + (i % 2) * 0.14,
          idx: i,
        });
      }
      for (let s = 0; s < 3; s++) {
        if (sparklesRef.current.length >= 16) break;
        sparklesRef.current.push({
          x: detail.x + (s - 1) * 26,
          y: detail.y - 10 - (s % 2) * 14,
          delaySec: baseDelay,
          elapsedSec: 0,
          durationSec: 0.44,
          scale: 0.85 + s * 0.14,
        });
      }
      ensureLoop();
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncCanvasSize);
      ro.observe(document.documentElement);
    }

    window.addEventListener('la-comanda-tip-spawn', onSpawn);
    window.addEventListener('resize', syncCanvasSize, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('la-comanda-tip-spawn', onSpawn);
      window.removeEventListener('resize', syncCanvasSize);
      stopLoop();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-[29]"
      aria-hidden="true"
    />
  );
});
