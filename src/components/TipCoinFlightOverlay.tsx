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
  id: string;
  startX: number;
  startY: number;
  popX: number;
  popY: number;
  delaySec: number;
  elapsedSec: number;
  durationSec: number;
  rotationDeg: number;
  spinYSpeed: number;
  spinZSpeed: number;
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

/**
 * 60fps 3D-perspective tumbling gold coins + glowing star sparkles
 * bursting from tables and bezier-arcing directly into the HUD Glass Tip Jar.
 */
export const TipCoinFlightOverlay: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const coinsRef = useRef<ActiveFlyingCoin[]>([]);
  const sparklesRef = useRef<ActiveSparkle[]>([]);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let seq = 0;
    let lastTs = performance.now();
    let cachedTarget: { x: number; y: number } | null = null;

    const refreshTarget = () => {
      cachedTarget = findVisibleTipJarCenter();
    };

    const stopLoop = () => {
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
    };

    const ensureLoop = () => {
      if (unsubscribeRef.current) return;
      lastTs = performance.now();
      unsubscribeRef.current = subscribeMasterFrame('OVERLAY', tick);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const root = containerRef.current;
      const coins = coinsRef.current;
      const sparkles = sparklesRef.current;

      if (root) {
        if (!cachedTarget) refreshTarget();
        const target = cachedTarget ?? { x: window.innerWidth * 0.52, y: window.innerHeight - 44 };
        const children = root.children;
        let nodeIdx = 0;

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
            // Grow big while floating & hovering so coin reward feels juicy
            sc = c.scale * (0.72 + 0.66 * Math.sin(Math.min(1, p * 1.15) * (Math.PI * 0.5)));
          } else {
            const flyP = (activeT - hoverDur) / Math.max(0.1, c.durationSec - hoverDur);
            const t = Math.min(1, flyP * flyP * (3 - 2 * flyP));
            const ctrlX = (c.popX + target.x) * 0.5 + (c.idx % 2 === 0 ? -48 : 48);
            const ctrlY = Math.min(c.popY, target.y) - 74;
            const inv = 1 - t;
            x = inv * inv * c.popX + 2 * inv * t * ctrlX + t * t * target.x;
            y = inv * inv * c.popY + 2 * inv * t * ctrlY + t * t * target.y;
            // Shrink cleanly from big float size down to fit into the Tip Jar mouth
            sc = c.scale * (1.38 - 0.92 * t);
          }
          const rotZ = c.rotationDeg + activeT * c.spinZSpeed;
          const rotY = activeT * c.spinYSpeed;
          const el = children[nodeIdx] as HTMLElement | undefined;
          if (el) {
            el.style.display = 'block';
            el.style.transform = `translate3d(${(x - 17).toFixed(1)}px, ${(y - 17).toFixed(1)}px, 0) perspective(160px) rotateY(${rotY.toFixed(0)}deg) rotateZ(${rotZ.toFixed(0)}deg) scale(${sc.toFixed(2)})`;
            el.style.opacity = '1';
          }
          nodeIdx += 1;
        }

        const coinEndIdx = 42;
        let sparkleIdx = coinEndIdx;
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const s = sparkles[i];
          s.elapsedSec += dt;
          if (s.elapsedSec < s.delaySec) continue;
          const activeT = s.elapsedSec - s.delaySec;
          if (activeT >= s.durationSec) {
            sparkles.splice(i, 1);
            continue;
          }
          const el = children[sparkleIdx] as HTMLElement | undefined;
          if (el) {
            const p = activeT / s.durationSec;
            const sc = s.scale * Math.sin(p * Math.PI);
            el.style.display = 'block';
            el.style.transform = `translate3d(${(s.x - 10).toFixed(1)}px, ${(s.y - 10 - p * 18).toFixed(1)}px, 0) scale(${sc.toFixed(2)})`;
            el.style.opacity = `${(1 - p * 0.65).toFixed(2)}`;
          }
          sparkleIdx += 1;
        }

        for (let k = nodeIdx; k < coinEndIdx; k++) {
          (children[k] as HTMLElement).style.display = 'none';
        }
        for (let k = sparkleIdx; k < children.length; k++) {
          (children[k] as HTMLElement).style.display = 'none';
        }
      }

      if (coins.length === 0 && sparkles.length === 0) {
        stopLoop();
      }
    };

    const onSpawn = (ev: Event) => {
      const detail = (ev as CustomEvent<TipCoinSpawnEventDetail>).detail;
      if (!detail) return;
      refreshTarget();
      const baseDelay = Math.max(0, detail.initialDelaySec ?? 0);
      const count = Math.max(2, Math.min(6, detail.coins || 4));
      for (let i = 0; i < count; i++) {
        if (coinsRef.current.length >= 42) break;
        const angle = (-Math.PI * 0.85) + (i / Math.max(1, count - 1)) * (Math.PI * 0.7);
        const radius = 22 + (i % 2) * 14;
        seq += 1;
        coinsRef.current.push({
          id: `${detail.id}_c${seq}`,
          startX: detail.x,
          startY: detail.y,
          popX: detail.x + Math.cos(angle) * radius,
          popY: detail.y + Math.sin(angle) * radius - 16,
          delaySec: baseDelay + i * 0.055,
          elapsedSec: 0,
          durationSec: 1.22,
          rotationDeg: (i - 1.5) * 16,
          spinYSpeed: (i % 2 === 0 ? 1 : -1) * 520,
          spinZSpeed: (i % 2 === 0 ? 1 : -1) * 140,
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

    window.addEventListener('la-comanda-tip-spawn', onSpawn);
    window.addEventListener('resize', refreshTarget, { passive: true });
    return () => {
      window.removeEventListener('la-comanda-tip-spawn', onSpawn);
      window.removeEventListener('resize', refreshTarget);
      stopLoop();
    };
  }, []);

  // Pre-allocate 42 thick 3D-shaded coin nodes + 14 4-point star sparkle nodes
  const coinNodes = Array.from({ length: 42 }, (_, idx) => (
    <div
      key={`c-${idx}`}
      style={{ display: 'none', willChange: 'transform, opacity' }}
      className="fixed top-0 left-0 w-[34px] h-[34px] pointer-events-none drop-shadow-[0_4px_5px_rgba(88,42,10,0.48)]"
    >
      <svg width="34" height="34" viewBox="0 0 38 38">
        <defs>
          <linearGradient id={`flyCoinFace_${idx}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="45%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        {/* Multi-layered thick 3D extruded coin edge */}
        <circle cx="21" cy="23.2" r="13.2" fill="#92400E" stroke="#78350F" strokeWidth="2.2" />
        <circle cx="20.1" cy="21.8" r="13.2" fill="#B45309" stroke="#78350F" strokeWidth="2.0" />
        <circle cx="19.2" cy="20.4" r="13.2" fill="#D97706" stroke="#78350F" strokeWidth="2.0" />
        {/* Main Metallic Coin Face */}
        <circle cx="17.6" cy="17.2" r="13.2" fill={`url(#flyCoinFace_${idx})`} stroke="#78350F" strokeWidth="2.2" />
        <circle cx="17.6" cy="17.2" r="9.4" fill="none" stroke="#B45309" strokeWidth="1.4" opacity="0.65" />
        {/* Bright Specular Gleam */}
        <ellipse cx="13.3" cy="12" rx="4.2" ry="2.2" transform="rotate(-24 13.3 12)" fill="#FFFFFF" opacity="0.88" />
        <path
          d="M 17.6 11.5 V 22.9 M 20.1 13.7 C 16.1 12.3 14.6 15.7 17.6 16.9 C 20.6 18.1 19.6 21.7 15.1 20.7"
          fill="none"
          stroke="#92400E"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </div>
  ));

  const sparkleNodes = Array.from({ length: 14 }, (_, idx) => (
    <div
      key={`s-${idx}`}
      style={{ display: 'none', willChange: 'transform, opacity' }}
      className="fixed top-0 left-0 w-[20px] h-[20px] pointer-events-none drop-shadow-[0_0_5px_rgba(254,240,138,0.9)]"
    >
      <svg width="20" height="20" viewBox="0 0 24 24">
        <path
          d="M12 2 L14.4 9.6 L22 12 L14.4 14.4 L12 22 L9.6 14.4 L2 12 L9.6 9.6 Z"
          fill="#FEF9C3"
          stroke="#D97706"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  ));

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-[29] overflow-hidden"
      aria-hidden="true"
    >
      {coinNodes}
      {sparkleNodes}
    </div>
  );
};
