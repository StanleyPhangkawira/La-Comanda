import React, { useEffect, useRef, useState } from 'react';
import { TipJarSkinId } from '../types/game';
import { getTipJarSkinSpec } from '../utils/diamondShopCatalog';
import { CUSTOM_TIP_JAR_SKINS } from '../utils/customGameAssets';

export interface ShiftTipJarHudProps {
  shiftTipsEarned: number;
  compact?: boolean;
  skinId?: TipJarSkinId;
}

/**
 * Hand-painted sculptural Tip Jar HUD widget (Classic Apothecary Mason, Crystal Aurora
 * Decanter, Terracotta Floral Piggy, Golden Laurel Amphora) with dynamic tip-fill aura,
 * overflowing sparkle stars, and squash-stretch bounce when 3D coins land.
 * Automatically reused in both the live Shift HUD and the Diamond Shop previews.
 */
export const ShiftTipJarHud: React.FC<ShiftTipJarHudProps> = React.memo(({
  shiftTipsEarned,
  compact = false,
  skinId = 'classic_glass',
}) => {
  const skin = getTipJarSkinSpec(skinId);
  const artSrc = CUSTOM_TIP_JAR_SKINS[skinId] ?? CUSTOM_TIP_JAR_SKINS.classic_glass;
  const [bouncing, setBouncing] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const onCoinHit = () => {
      setBouncing(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setBouncing(false), 200);
    };
    window.addEventListener('la-comanda-tip-coin-hit', onCoinHit);
    return () => {
      window.removeEventListener('la-comanda-tip-coin-hit', onCoinHit);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const fillRatio = Math.max(0, Math.min(1, shiftTipsEarned / 220));
  const isOverflowing = shiftTipsEarned >= 160;
  const hasCoins = shiftTipsEarned > 0;

  const w = compact ? 54 : 78;
  const h = compact ? 58 : 86;

  return (
    <div
      data-tip-jar-target="true"
      title={`Shift Tip Jar: +$${shiftTipsEarned}`}
      className={`relative shrink-0 select-none flex items-center justify-center transition-transform duration-150 ${
        bouncing ? 'scale-115 -translate-y-1 brightness-115' : 'scale-100'
      }`}
      style={{ width: w, height: h }}
    >
      {/* Dynamic Golden Tip Aura that intensifies as the jar fills */}
      {hasCoins && (
        <div
          aria-hidden="true"
          className="absolute inset-1 rounded-full pointer-events-none transition-opacity duration-300"
          style={{
            opacity: 0.22 + fillRatio * 0.52,
            background: `radial-gradient(circle at 50% 62%, ${skin.accentGlow} 0%, rgba(250, 204, 21, 0.32) 48%, transparent 74%)`,
            filter: 'blur(5px)',
          }}
        />
      )}

      {/* Sculptural Hand-Painted Tip Jar Art */}
      <img
        src={artSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        className="relative z-10 w-full h-full object-contain pointer-events-none drop-shadow-[0_6px_9px_rgba(18,8,16,0.68)]"
      />

      {/* Rising Golden Fill Glint Bar (subtle tactile fullness cue) */}
      {hasCoins && !compact && (
        <div
          aria-hidden="true"
          className="absolute bottom-1 left-1/2 -translate-x-1/2 z-20 w-[68%] h-1.5 rounded-full bg-[#2A1824]/85 border border-[#FDE68A]/50 overflow-hidden shadow-inner pointer-events-none"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#FDE047] to-[#FEF9C3] transition-all duration-300"
            style={{ width: `${Math.max(12, Math.round(fillRatio * 100))}%` }}
          />
        </div>
      )}

      {/* Brimming Sparkle Stars & Shimmering Coins when Jar is rich with tips */}
      {(isOverflowing || bouncing) && (
        <svg
          viewBox="0 0 64 64"
          className="absolute inset-0 z-20 w-full h-full overflow-visible pointer-events-none"
          aria-hidden="true"
        >
          <g className="animate-spark-flicker">
            <path
              d="M 10 14 L 12 18 L 16 20 L 12 22 L 10 26 L 8 22 L 4 20 L 8 18 Z"
              fill="#FEF08A"
            />
            <path
              d="M 54 11 L 55.6 14.4 L 59 16 L 55.6 17.6 L 54 21 L 52.4 17.6 L 49 16 L 52.4 14.4 Z"
              fill="#FDE047"
            />
            <path
              d="M 32 3 L 33.4 6 L 36.4 7.4 L 33.4 8.8 L 32 11.8 L 30.6 8.8 L 27.6 7.4 L 30.6 6 Z"
              fill="#FFFFFF"
            />
          </g>
        </svg>
      )}
    </div>
  );
});
