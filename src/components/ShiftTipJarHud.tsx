import React, { useEffect, useRef, useState } from 'react';
import { TipJarSkinId } from '../types/game';
import { getTipJarSkinSpec } from '../utils/diamondShopCatalog';
import {
  CUSTOM_TIP_JAR_SKIN_SHEETS,
  TIP_JAR_FILL_STATES,
  TIP_JAR_SHEET_COLS,
  TIP_JAR_SHEET_ROWS,
} from '../utils/customGameAssets';

export interface ShiftTipJarHudProps {
  shiftTipsEarned: number;
  compact?: boolean;
  skinId?: TipJarSkinId;
}

/**
 * Computes the discrete 0..9 fill state for the 10-state Tip Jar sprite sheet:
 * - State 0: strictly empty ($0 earned)
 * - States 1..8: smoothly stepping up as tips accumulate
 * - State 9: brimming / overflowing full ($220+ earned)
 */
export function getTipJarFillStateIndex(shiftTipsEarned: number): number {
  if (!Number.isFinite(shiftTipsEarned) || shiftTipsEarned <= 0) return 0;
  const maxState = TIP_JAR_FILL_STATES - 1; // 9
  const ratio = Math.min(1, shiftTipsEarned / 220);
  if (ratio >= 1) return maxState;
  return Math.min(maxState - 1, Math.max(1, Math.ceil(ratio * (maxState - 1))));
}

/**
 * Hand-painted sculptural Tip Jar HUD widget (Classic Apothecary Mason, Crystal Aurora
 * Decanter, Terracotta Floral Piggy, Golden Laurel Amphora) with 10-state batched sprite
 * sheets (empty -> brimming full), dynamic tip-fill aura, overflowing sparkle stars, and
 * squash-stretch bounce when 3D coins land.
 * Automatically reused in both the live Shift HUD and the Diamond Shop previews.
 */
export const ShiftTipJarHud: React.FC<ShiftTipJarHudProps> = React.memo(({
  shiftTipsEarned,
  compact = false,
  skinId = 'classic_glass',
}) => {
  const skin = getTipJarSkinSpec(skinId);
  const sheetSrc =
    CUSTOM_TIP_JAR_SKIN_SHEETS[skinId] ?? CUSTOM_TIP_JAR_SKIN_SHEETS.classic_glass;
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

  const fillState = getTipJarFillStateIndex(shiftTipsEarned);
  const fillRatio = fillState / (TIP_JAR_FILL_STATES - 1);
  const isOverflowing = fillState >= 7;
  const hasCoins = fillState > 0;

  const col = fillState % TIP_JAR_SHEET_COLS;
  const row = Math.floor(fillState / TIP_JAR_SHEET_COLS);
  const bgPosX = TIP_JAR_SHEET_COLS > 1 ? (col / (TIP_JAR_SHEET_COLS - 1)) * 100 : 0;
  const bgPosY = TIP_JAR_SHEET_ROWS > 1 ? (row / (TIP_JAR_SHEET_ROWS - 1)) * 100 : 0;

  const w = compact ? 68 : 96;
  const h = compact ? 72 : 102;
  const spriteSize = compact ? 68 : 96;

  return (
    <div
      data-tip-jar-target="true"
      data-tip-jar-fill-state={fillState}
      title={`Shift Tip Jar: +$${shiftTipsEarned}`}
      className={`relative shrink-0 select-none flex items-center justify-center transition-transform duration-150 ${
        bouncing ? 'scale-115 -translate-y-1' : 'scale-100'
      }`}
      style={{ width: w, height: h }}
    >
      {/* Lightweight Radial Tip Aura (zero CSS blur filter pass over live WebGL) */}
      {hasCoins && (
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-300"
          style={{
            opacity: 0.24 + fillRatio * 0.54,
            background: `radial-gradient(circle at 50% 60%, ${skin.accentGlow} 0%, rgba(250, 204, 21, 0.28) 44%, transparent 72%)`,
          }}
        />
      )}

      {/* Grounded Ambient Base Shadow (replaces GPU drop-shadow alpha-channel filter pass) */}
      <div
        aria-hidden="true"
        className="absolute bottom-1 left-1/2 -translate-x-1/2 w-[78%] h-[22%] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(18, 8, 16, 0.68) 0%, rgba(18, 8, 16, 0.26) 58%, transparent 80%)',
        }}
      />

      {/* Sculptural Hand-Painted 10-State Tip Jar Sprite Sheet Cell */}
      <div
        role="img"
        aria-hidden="true"
        className="relative z-10 pointer-events-none"
        style={{
          width: spriteSize,
          height: spriteSize,
          backgroundImage: `url(${sheetSrc})`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: `${TIP_JAR_SHEET_COLS * 100}% ${TIP_JAR_SHEET_ROWS * 100}%`,
          backgroundPosition: `${bgPosX}% ${bgPosY}%`,
        }}
      />

      {/* Brimming Sparkle Stars when Jar is rich with tips */}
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
