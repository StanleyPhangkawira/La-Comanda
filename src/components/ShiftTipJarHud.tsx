import React, { useEffect, useId, useRef, useState } from 'react';
import { TipJarSkinId } from '../types/game';
import { getTipJarSkinSpec } from '../utils/diamondShopCatalog';

export interface ShiftTipJarHudProps {
  shiftTipsEarned: number;
  compact?: boolean;
  skinId?: TipJarSkinId;
}

// 24 layered 3D gold coins across 6 distinct fill states (empty -> shallow -> rising -> mid -> full -> brimming)
const COIN_STACK_POSITIONS: ReadonlyArray<{ cx: number; cy: number; rx: number; ry: number }> = [
  // Layer 1 (base belly)
  { cx: 15, cy: 53.5, rx: 6.8, ry: 2.8 },
  { cx: 26, cy: 54.0, rx: 7.0, ry: 2.8 },
  { cx: 36, cy: 53.2, rx: 6.8, ry: 2.8 },
  { cx: 20, cy: 50.8, rx: 6.9, ry: 2.8 },
  // Layer 2 (tier 2)
  { cx: 32, cy: 50.4, rx: 6.9, ry: 2.8 },
  { cx: 14, cy: 47.6, rx: 6.7, ry: 2.7 },
  { cx: 25, cy: 47.8, rx: 6.9, ry: 2.8 },
  { cx: 36, cy: 47.2, rx: 6.7, ry: 2.7 },
  // Layer 3 (lower-mid)
  { cx: 19, cy: 44.2, rx: 6.7, ry: 2.7 },
  { cx: 31, cy: 44.0, rx: 6.8, ry: 2.7 },
  { cx: 15, cy: 41.0, rx: 6.6, ry: 2.6 },
  { cx: 25, cy: 41.2, rx: 6.8, ry: 2.7 },
  // Layer 4 (upper-mid)
  { cx: 35, cy: 40.6, rx: 6.6, ry: 2.6 },
  { cx: 20, cy: 37.6, rx: 6.6, ry: 2.6 },
  { cx: 31, cy: 37.4, rx: 6.6, ry: 2.6 },
  { cx: 15, cy: 34.2, rx: 6.4, ry: 2.6 },
  // Layer 5 (upper belly)
  { cx: 25, cy: 34.4, rx: 6.6, ry: 2.6 },
  { cx: 35, cy: 34.0, rx: 6.4, ry: 2.6 },
  { cx: 20, cy: 30.8, rx: 6.4, ry: 2.5 },
  { cx: 31, cy: 30.6, rx: 6.4, ry: 2.5 },
  // Layer 6 (brimming near neck)
  { cx: 25, cy: 27.6, rx: 6.4, ry: 2.5 },
  { cx: 17, cy: 25.4, rx: 6.0, ry: 2.4 },
  { cx: 33, cy: 25.4, rx: 6.0, ry: 2.4 },
  { cx: 25, cy: 23.0, rx: 6.0, ry: 2.4 },
];

/**
 * Large 3D-illustrated Glass Tip Jar HUD widget with cork stopper, 24 stacked 3D coin states,
 * overflowing sparkle at high tip totals, and squash-stretch bounce when flying coins land.
 */
export const ShiftTipJarHud: React.FC<ShiftTipJarHudProps> = React.memo(({
  shiftTipsEarned,
  compact = false,
  skinId = 'classic_glass',
}) => {
  const skin = getTipJarSkinSpec(skinId);
  const uid = useId().replace(/:/g, '');
  const [bouncing, setBouncing] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const onCoinHit = () => {
      setBouncing(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setBouncing(false), 180);
    };
    window.addEventListener('la-comanda-tip-coin-hit', onCoinHit);
    return () => {
      window.removeEventListener('la-comanda-tip-coin-hit', onCoinHit);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const visibleCoins =
    shiftTipsEarned <= 0
      ? 0
      : Math.max(
          2,
          Math.min(
            COIN_STACK_POSITIONS.length,
            Math.ceil((shiftTipsEarned / 220) * COIN_STACK_POSITIONS.length)
          )
        );
  const isOverflowing = shiftTipsEarned >= 180;

  const w = compact ? 48 : 72;
  const h = compact ? 54 : 82;

  return (
    <div
      data-tip-jar-target="true"
      title={`Shift Tip Jar: +$${shiftTipsEarned}`}
      className={`relative shrink-0 select-none transition-transform duration-150 ${
        bouncing ? 'scale-115 -translate-y-0.5 brightness-110' : 'scale-100'
      }`}
      style={{ width: w, height: h }}
    >
      <svg
        width={w}
        height={h}
        viewBox="0 0 52 62"
        className="w-full h-full overflow-visible drop-shadow-[0_5px_8px_rgba(18,8,16,0.62)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`cork_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={skin.corkStart} />
            <stop offset="45%" stopColor={skin.corkMid} />
            <stop offset="100%" stopColor={skin.corkEnd} />
          </linearGradient>
          <linearGradient id={`glass_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={skin.glassStart} stopOpacity="0.9" />
            <stop offset="45%" stopColor={skin.glassMid} stopOpacity="0.54" />
            <stop offset="100%" stopColor={skin.glassEnd} stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id={`coinTop_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="55%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <clipPath id={`jarClip_${uid}`}>
            <path d="M 12 18 Q 7 20 7 28 L 7 49 Q 7 57 17 57 L 35 57 Q 45 57 45 49 L 45 28 Q 45 20 40 18 Z" />
          </clipPath>
        </defs>

        {/* Glass Body Back & Bottom Shadow */}
        <ellipse cx="26" cy="57.8" rx="18.5" ry="3.4" fill="#1E1118" opacity="0.45" />
        <path
          d="M 12 18 Q 7 20 7 28 L 7 49 Q 7 57 17 57 L 35 57 Q 45 57 45 49 L 45 28 Q 45 20 40 18 Z"
          fill={`url(#glass_${uid})`}
          stroke={skin.stroke}
          strokeWidth="2.2"
        />

        {/* 24 Layered 3D Stacked Gold Coins */}
        <g clipPath={`url(#jarClip_${uid})`}>
          {COIN_STACK_POSITIONS.slice(0, visibleCoins).map((c, idx) => (
            <g key={idx}>
              <ellipse
                cx={c.cx}
                cy={c.cy + 2.2}
                rx={c.rx}
                ry={c.ry}
                fill="#B45309"
                stroke="#78350F"
                strokeWidth="0.85"
              />
              <ellipse
                cx={c.cx}
                cy={c.cy}
                rx={c.rx}
                ry={c.ry}
                fill={`url(#coinTop_${uid})`}
                stroke="#92400E"
                strokeWidth="0.9"
              />
              <ellipse
                cx={c.cx - c.rx * 0.22}
                cy={c.cy - c.ry * 0.22}
                rx={c.rx * 0.48}
                ry={c.ry * 0.42}
                fill="#FFFBEB"
                opacity="0.72"
              />
            </g>
          ))}
          {visibleCoins >= 4 && (
            <g transform="translate(34.5, 45) rotate(14)">
              <circle cx="0" cy="0" r="6.4" fill={`url(#coinTop_${uid})`} stroke="#78350F" strokeWidth="1.15" />
              <circle cx="0" cy="0" r="4.3" fill="none" stroke="#B45309" strokeWidth="0.85" opacity="0.65" />
              <ellipse cx="-1.8" cy="-1.8" rx="2.1" ry="1.1" fill="#FFFBEB" opacity="0.85" />
            </g>
          )}
          {visibleCoins >= 14 && (
            <g transform="translate(17.5, 36) rotate(-18)">
              <circle cx="0" cy="0" r="6.1" fill={`url(#coinTop_${uid})`} stroke="#78350F" strokeWidth="1.15" />
              <circle cx="0" cy="0" r="4.1" fill="none" stroke="#B45309" strokeWidth="0.85" opacity="0.65" />
              <ellipse cx="-1.7" cy="-1.7" rx="2.0" ry="1.0" fill="#FFFBEB" opacity="0.85" />
            </g>
          )}
        </g>

        {/* Glass Rim, Neck & Specular Reflections */}
        <rect
          x="12"
          y="13.5"
          width="28"
          height="5.2"
          rx="2.6"
          fill={skin.rimFill}
          fillOpacity="0.88"
          stroke={skin.stroke}
          strokeWidth="1.8"
        />
        <path
          d="M 11.5 23 C 9.5 27 9.5 46 11.5 51.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.84"
        />
        <path
          d="M 40.5 24 C 42 29 42 44 40.5 49"
          stroke="#E0F2FE"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.58"
        />

        {/* Chunky 3D Cork Lid */}
        <path
          d="M 14.5 5.5 L 37.5 5.5 L 35.8 14.2 L 16.2 14.2 Z"
          fill={`url(#cork_${uid})`}
          stroke="#78350F"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <ellipse
          cx="26"
          cy="5.5"
          rx="11.5"
          ry="2.6"
          fill={skin.corkStart}
          stroke={skin.corkEnd}
          strokeWidth="1.6"
        />
        <line x1="20" y1="8.8" x2="24" y2="9.1" stroke="#92400E" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
        <line x1="29" y1="11.2" x2="33" y2="10.9" stroke="#92400E" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />

        {/* Brimming Sparkle Stars when Jar is full */}
        {isOverflowing && (
          <g className="animate-spark-flicker">
            <path d="M 8 15 L 9.5 18 L 12.5 19.5 L 9.5 21 L 8 24 L 6.5 21 L 3.5 19.5 L 6.5 18 Z" fill="#FEF08A" />
            <path d="M 43 13 L 44.2 15.5 L 46.8 16.7 L 44.2 17.9 L 43 20.4 L 41.8 17.9 L 39.2 16.7 L 41.8 15.5 Z" fill="#FDE047" />
          </g>
        )}
      </svg>
    </div>
  );
});
