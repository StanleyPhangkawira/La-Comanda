import React from 'react';
import { WorldThemePalette } from '../../data/worldThemes';

/**
 * Post-meal Savory Tapas Platter (Lv. 55+)
 * Glazed terracotta ceramic plate with golden patatas bravas, aioli drizzle,
 * paprika dust, and twin manchego/olive skewers.
 */
export const TapasPlateSVG: React.FC<{
  x: number;
  y: number;
  scale?: number;
  eatProgress?: number;
}> = ({ x, y, scale = 1, eatProgress }) => {
  const showRing = typeof eatProgress === 'number';
  const clamped = showRing ? Math.min(1, Math.max(0, eatProgress)) : 0;
  const circumference = 2 * Math.PI * 14.5;
  const ringDashOffset = circumference * clamped;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {showRing && (
        <>
          <circle cx="0" cy="0" r="14.5" fill="none" stroke="#FED7AA" strokeWidth="2.2" opacity="0.68" />
          <circle
            cx="0"
            cy="0"
            r="14.5"
            fill="none"
            stroke="#EA580C"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={ringDashOffset}
            transform="rotate(-90)"
          />
        </>
      )}
      <ellipse cx="2" cy="4.2" rx="13" ry="7.4" fill="url(#softFloorEllipseShadow)" />
      {/* Terracotta Ceramic Tapas Cazuela / Platter */}
      <ellipse cx="0" cy="2.1" rx="12.6" ry="6.9" fill="#7C2D12" />
      <ellipse cx="0" cy="0" rx="12.6" ry="6.9" fill="#C2410C" />
      <ellipse cx="0" cy="-0.4" rx="10" ry="5.2" fill="#FFF7ED" />

      {/* Crispy Patatas Bravas Cubes & Paprika Glaze */}
      <rect x="-6.5" y="-3.8" width="5" height="4.2" rx="1.2" fill="#F59E0B" />
      <rect x="-1.2" y="-4.6" width="5.2" height="4.2" rx="1.2" fill="#FBBF24" />
      <rect x="2.2" y="-1.8" width="4.8" height="4" rx="1.2" fill="#D97706" />
      <rect x="-4.5" y="-0.6" width="5.2" height="4" rx="1.2" fill="#F59E0B" />
      {/* Spicy Bravas Salsa & Garlic Aioli Swirl */}
      <path d="M -5 -2 Q 0 -4.8 4.8 -1" fill="none" stroke="#DC2626" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M -4 0.5 Q 0 -1.5 4.2 1.2" fill="none" stroke="#FFFBEB" strokeWidth="1.5" strokeLinecap="round" />
      {/* Pintxo Olive Skewer + Rosemary Sprig */}
      <line x1="-6" y1="-6.5" x2="5" y2="-4.2" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="-1.8" cy="-5.5" r="2.1" fill="#65A30D" />
      <circle cx="-1.5" cy="-5.6" r="0.8" fill="#EF4444" />
      <circle cx="2.5" cy="-4.6" r="1.8" fill="#FDE68A" />
    </g>
  );
};

/**
 * Kitchen Lower-Counter Tapas Stand (Lv. 55+)
 * Iberian walnut & terracotta ceramic tile sideboard displaying fresh tapas cazuelas.
 */
export const TapasStandSVG: React.FC<{
  x: number;
  y: number;
  worldTheme: WorldThemePalette;
  hasTapas: boolean;
  isArmed?: boolean;
  highlightUnlock?: boolean;
  onClick?: () => void;
}> = ({
  x,
  y,
  worldTheme,
  hasTapas,
  isArmed = false,
  highlightUnlock = false,
  onClick,
}) => (
  <g
    transform={`translate(${x}, ${y})`}
    onClick={(e) => {
      if (!hasTapas) return;
      e.stopPropagation();
      onClick?.();
    }}
    className={hasTapas ? 'cursor-pointer' : ''}
  >
    {/* Subtle Cast Floor Shadow */}
    <ellipse cx="6" cy="24" rx="44" ry="13" fill="url(#softFloorEllipseShadow)" pointerEvents="none" />

    {highlightUnlock && (
      <ellipse
        cx="0"
        cy="2"
        rx="56"
        ry="38"
        fill="url(#stationGoldenGlowGrad)"
        pointerEvents="none"
      />
    )}

    {isArmed && (
      <ellipse
        cx="0"
        cy="2"
        rx="54"
        ry="36"
        fill="url(#stationGoldenGlowGrad)"
        className="animate-drink-pulse"
        pointerEvents="none"
      />
    )}

    {/* Carved Wood Cabinet & Terracotta Side Lip */}
    <rect x="-38" y="-12" width="76" height="36" rx="10" fill={worldTheme.tableSide} />
    <rect x="-38" y="-22" width="76" height="34" rx="10" fill={worldTheme.tableTop} />
    {/* Spanish Ceramic Mosaic Front Panel */}
    <rect x="-31" y="4" width="62" height="14" rx="3" fill="#FFF7ED" fillOpacity="0.88" />
    <rect x="-27" y="7" width="12" height="8" rx="1.8" fill="#C2410C" fillOpacity="0.8" />
    <rect x="-11" y="7" width="12" height="8" rx="1.8" fill="#0F766E" fillOpacity="0.8" />
    <rect x="5" y="7" width="12" height="8" rx="1.8" fill="#D97706" fillOpacity="0.8" />
    <rect x="20" y="7" width="8" height="8" rx="1.8" fill="#C2410C" fillOpacity="0.8" />

    {/* Warm Marble Serving Slab Top */}
    <rect x="-34" y="-22" width="68" height="22" rx="7" fill="#D5C3A6" />
    <rect x="-34" y="-25" width="68" height="20" rx="7" fill="#FFFBEB" />

    {/* Raised Olivewood Tapas Display Pedestal + Stacked Terracotta Dishes */}
    <g transform="translate(-14, -22)">
      <ellipse cx="0" cy="4" rx="13" ry="5" fill="#78350F" />
      <ellipse cx="0" cy="2" rx="13" ry="5" fill="#B45309" />
      <TapasPlateSVG x={0} y={-4} scale={0.96} />
    </g>

    {/* Crusty Baguette & Olive Bowl Accent on Right */}
    <g transform="translate(18, -17)">
      <ellipse cx="0" cy="4" rx="10.5" ry="4.8" fill="#78350F" />
      <ellipse cx="0" cy="2.2" rx="10.5" ry="4.5" fill="#D97706" />
      <ellipse cx="-2" cy="-1.5" rx="6.5" ry="3.2" transform="rotate(-16)" fill="#F59E0B" />
      <line x1="-4" y1="-2" x2="-2" y2="0" stroke="#FEF3C7" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="0" y1="-3" x2="2" y2="-1" stroke="#FEF3C7" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="5.5" cy="2.5" r="2.4" fill="#65A30D" />
    </g>
  </g>
);

/**
 * Acoustic Vinyl Turntable Station (Lv. 34+)
 * Sits on bottom-center counter near wall. Limited to 2 uses per shift:
 * while spinning (12s), shields all seated tables from phone annoyance & eases drain (-25%).
 */
export const AcousticVinylStationSVG: React.FC<{
  x: number;
  y: number;
  worldTheme: WorldThemePalette;
  usesRemaining: number;
  maxUses: number;
  activeSec: number;
  cooldownSec: number;
  cooldownTotalSec: number;
  highlightUnlock?: boolean;
  onClick?: () => void;
}> = ({
  x,
  y,
  worldTheme,
  usesRemaining,
  maxUses,
  activeSec,
  cooldownSec,
  cooldownTotalSec,
  highlightUnlock = false,
  onClick,
}) => {
  const isSpinning = activeSec > 0;
  const isReady = usesRemaining > 0 && cooldownSec <= 0 && !isSpinning;
  const isDepleted = usesRemaining <= 0 && !isSpinning;
  const cooldownPct =
    cooldownTotalSec > 0 ? Math.max(0, Math.min(1, 1 - cooldownSec / cooldownTotalSec)) : 1;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={isReady ? 'cursor-pointer' : 'cursor-default'}
    >
      {/* Floor Cast Shadow */}
      <ellipse cx="6" cy="22" rx="44" ry="13.5" fill="url(#softFloorEllipseShadow)" pointerEvents="none" />

      {highlightUnlock && (
        <ellipse
          cx="0"
          cy="2"
          rx="58"
          ry="36"
          fill="url(#stationGoldenGlowGrad)"
          pointerEvents="none"
        />
      )}

      {isReady && (
        <g pointerEvents="none" className="animate-station-ready">
          <ellipse cx="0" cy="3" rx="54" ry="34" fill="url(#stationGoldenOuterGrad)" />
          <ellipse cx="0" cy="2" rx="42" ry="25" fill="url(#stationGoldenGlowGrad)" />
        </g>
      )}

      {/* Ambient Sound Aura Waves When Spinning */}
      {isSpinning && (
        <g pointerEvents="none">
          <ellipse
            cx="0"
            cy="0"
            rx="50"
            ry="30"
            fill="#6366F1"
            fillOpacity="0.2"
            className="animate-drink-pulse"
          />
          <ellipse
            cx="0"
            cy="0"
            rx="60"
            ry="36"
            fill="none"
            stroke="#A5B4FC"
            strokeWidth="2.2"
            strokeOpacity="0.7"
            className="animate-spark-flicker"
          />
        </g>
      )}

      {/* Tapered Mid-Century Brass Legs */}
      <rect x="-32" y="16" width="5" height="10" rx="2" fill="#B45309" />
      <rect x="27" y="16" width="5" height="10" rx="2" fill="#B45309" />

      {/* Walnut Console Body */}
      <rect x="-39" y="-12" width="78" height="32" rx="10" fill={worldTheme.tableSide} />
      <rect x="-39" y="-22" width="78" height="30" rx="10" fill="#7C4A2D" />
      <rect x="-35" y="-20" width="70" height="22" rx="7" fill="#D6C7B2" />
      <rect x="-35" y="-22" width="70" height="19" rx="7" fill="#EFE7DA" />

      {/* Brushed Turntable Platter & Grooved Black Vinyl LP */}
      <g transform="translate(-8, -12)">
        <ellipse cx="0" cy="2" rx="21.5" ry="12" fill="#64748B" />
        <ellipse cx="0" cy="0" rx="21.5" ry="12" fill="#1E293B" />
        <ellipse cx="0" cy="0" rx="18" ry="10" fill="none" stroke="#334155" strokeWidth="1" />
        <ellipse cx="0" cy="0" rx="13.5" ry="7.4" fill="none" stroke="#334155" strokeWidth="1" />
        {/* Moving Specular Vinyl Groove Gleam When Active */}
        <path
          d="M -16 -3 A 18 10 0 0 1 -5 -8.8 M 7 7.8 A 18 10 0 0 1 16 2"
          fill="none"
          stroke={isSpinning ? '#A5B4FC' : '#94A3B8'}
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity={isSpinning ? 0.92 : 0.4}
          className={isSpinning ? 'animate-spark-flicker' : ''}
        />
        {/* Warm Terracotta-Gold Record Label & Center Spindle */}
        <ellipse cx="0" cy="0" rx="7" ry="4" fill="#E11D48" />
        <ellipse cx="0" cy="0" rx="3.8" ry="2.2" fill="#FDE68A" />
        <circle cx="0" cy="0" r="1.4" fill="#CBD5E1" />
      </g>

      {/* Chrome S-Tonearm (Swings Over Record While Active) */}
      <g transform="translate(22, -18)">
        <circle cx="0" cy="0" r="5" fill="#475569" />
        <circle cx="0" cy="-0.6" r="3.4" fill="#CBD5E1" />
        <g transform={isSpinning ? 'rotate(24)' : 'rotate(-6)'}>
          <path d="M 0 0 Q -4 8 -14 14" fill="none" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="-17" y="12.5" width="5.5" height="3.2" rx="1" transform="rotate(-24 -14 14)" fill="#1E293B" />
        </g>
        {/* Brass Tempo/Volume Knobs */}
        <circle cx="4" cy="12" r="2.8" fill={isReady ? '#34D399' : isSpinning ? '#818CF8' : '#94A3B8'} />
        <circle cx="-3" cy="14" r="2.2" fill="#D97706" />
      </g>

      {/* Front Grille Speaker + Charge Pips (2 plays per shift) */}
      <rect x="-32" y="9" width="38" height="8" rx="3" fill="#2A1824" fillOpacity="0.65" />
      <line x1="-28" y1="13" x2="2" y2="13" stroke="#9A7D64" strokeWidth="1.3" strokeDasharray="2 3" />
      <g transform="translate(20, 13)">
        {Array.from({ length: maxUses }).map((_, idx) => {
          const filled = idx < usesRemaining;
          return (
            <circle
              key={idx}
              cx={idx * 10 - 5}
              cy="0"
              r="3.6"
              fill={filled ? '#34D399' : '#334155'}
              stroke="#1E293B"
              strokeWidth="1.1"
            />
          );
        })}
      </g>

      {/* Cooldown / Active Bar Under Cabinet */}
      {!isDepleted && (
        <g transform="translate(0, 21)">
          <rect x="-24" y="0" width="48" height="5" rx="2.5" fill="#1E1B4B" fillOpacity="0.7" />
          <rect
            x="-22.6"
            y="1"
            width={
              isSpinning
                ? Math.max(4, (activeSec / 12) * 45.2)
                : isReady
                ? 45.2
                : Math.max(4, cooldownPct * 45.2)
            }
            height="3"
            rx="1.5"
            fill={isSpinning ? '#818CF8' : isReady ? '#34D399' : '#F59E0B'}
          />
        </g>
      )}

      {/* Floating Eighth-Note + Timer Badge While Active */}
      {isSpinning && (
        <g transform="translate(0, -40)" pointerEvents="none">
          <g className="animate-float-bubble">
            <rect x="-27" y="-12" width="54" height="22" rx="11" fill="#312E81" />
            <rect x="-27" y="-14" width="54" height="22" rx="11" fill="#6366F1" />
            {/* Crisp Vector Musical Note */}
            <g transform="translate(-12, -2)">
              <ellipse cx="-2" cy="3" rx="3" ry="2.1" transform="rotate(-18 -2 3)" fill="#FFFDF7" />
              <path d="M 0.5 2.5 L 0.5 -5.5 L 6 -7 L 6 -4.5 L 0.5 -3" fill="#FFFDF7" />
            </g>
            <text
              x="9"
              y="1"
              textAnchor="middle"
              fill="#FFFDF7"
              fontSize="12"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              {Math.ceil(activeSec)}s
            </text>
          </g>
        </g>
      )}
    </g>
  );
};

/**
 * Luxury Bistro Stylist Table Transformation (Lv. 47+)
 * Replaces bare tabletop with a full draped crimson velvet tablecloth,
 * scalloped gold-piped skirt overhang, fringed champagne runner, turned brass
 * 3-branch candelabra, and crystal rose bud vase.
 */
interface WorldStylistPalette {
  skirtSide: string;
  skirtMain: string;
  pleatHex: string;
  scallopFill: string;
  topMain: string;
  topInner: string;
  trimGold: string;
  trimAccent: string;
  runnerShadow: string;
  runnerMain: string;
  runnerStripe: string;
  tasselFill: string;
}

const WORLD_STYLIST_PALETTES: Record<number, WorldStylistPalette> = {
  1: {
    skirtSide: '#9F1239',
    skirtMain: '#BE123C',
    pleatHex: '#E11D48',
    scallopFill: '#FFFDF7',
    topMain: '#D94854',
    topInner: '#F46A6A',
    trimGold: '#FDE68A',
    trimAccent: '#F59E0B',
    runnerShadow: '#E7DAC6',
    runnerMain: '#FFFDF7',
    runnerStripe: '#E07A5F',
    tasselFill: '#FDE68A',
  },
  2: {
    skirtSide: '#172554',
    skirtMain: '#1E3A8A',
    pleatHex: '#1D4ED8',
    scallopFill: '#FDE68A',
    topMain: '#1D4ED8',
    topInner: '#2563EB',
    trimGold: '#FDE68A',
    trimAccent: '#38BDF8',
    runnerShadow: '#D4DBE6',
    runnerMain: '#FFFDF7',
    runnerStripe: '#1E40AF',
    tasselFill: '#FACC15',
  },
  3: {
    skirtSide: '#064E3B',
    skirtMain: '#047857',
    pleatHex: '#059669',
    scallopFill: '#F59E0B',
    topMain: '#047857',
    topInner: '#10B981',
    trimGold: '#FDE68A',
    trimAccent: '#D97706',
    runnerShadow: '#6D1D2E',
    runnerMain: '#9F1239',
    runnerStripe: '#FDE68A',
    tasselFill: '#FDE68A',
  },
  4: {
    skirtSide: '#581C87',
    skirtMain: '#6B21A8',
    pleatHex: '#7E22CE',
    scallopFill: '#FDE047',
    topMain: '#7E22CE',
    topInner: '#9333EA',
    trimGold: '#FDE68A',
    trimAccent: '#F472B6',
    runnerShadow: '#D97706',
    runnerMain: '#FEF3C7',
    runnerStripe: '#C026D3',
    tasselFill: '#FACC15',
  },
  5: {
    skirtSide: '#0F172A',
    skirtMain: '#1E3A8A',
    pleatHex: '#1D4ED8',
    scallopFill: '#E2E8F0',
    topMain: '#1E40AF',
    topInner: '#2563EB',
    trimGold: '#F8FAFC',
    trimAccent: '#38BDF8',
    runnerShadow: '#CBD5E1',
    runnerMain: '#F8FAFC',
    runnerStripe: '#0284C7',
    tasselFill: '#E2E8F0',
  },
  6: {
    skirtSide: '#18181B',
    skirtMain: '#27272A',
    pleatHex: '#3F3F46',
    scallopFill: '#FBBF24',
    topMain: '#334155',
    topInner: '#475569',
    trimGold: '#FDE68A',
    trimAccent: '#14B8A6',
    runnerShadow: '#0F766E',
    runnerMain: '#14B8A6',
    runnerStripe: '#FEF3C7',
    tasselFill: '#FBBF24',
  },
  7: {
    skirtSide: '#14532D',
    skirtMain: '#166534',
    pleatHex: '#15803D',
    scallopFill: '#FCE7F3',
    topMain: '#15803D',
    topInner: '#16A34A',
    trimGold: '#FDE68A',
    trimAccent: '#F9A8D4',
    runnerShadow: '#E5BDCB',
    runnerMain: '#FDF2F8',
    runnerStripe: '#EC4899',
    tasselFill: '#FBCFE8',
  },
  8: {
    skirtSide: '#7F1D1D',
    skirtMain: '#881337',
    pleatHex: '#9F1239',
    scallopFill: '#BE123C',
    topMain: '#BE123C',
    topInner: '#E11D48',
    trimGold: '#FDE68A',
    trimAccent: '#F59E0B',
    runnerShadow: '#EAE0CC',
    runnerMain: '#FFFDF7',
    runnerStripe: '#F59E0B',
    tasselFill: '#FDE68A',
  },
  9: {
    skirtSide: '#7C2D12',
    skirtMain: '#9A3412',
    pleatHex: '#C2410C',
    scallopFill: '#FDE047',
    topMain: '#C2410C',
    topInner: '#EA580C',
    trimGold: '#FDE68A',
    trimAccent: '#FBBF24',
    runnerShadow: '#881337',
    runnerMain: '#BE123C',
    runnerStripe: '#FDE68A',
    tasselFill: '#FBBF24',
  },
  10: {
    skirtSide: '#143627',
    skirtMain: '#1B4D38',
    pleatHex: '#236348',
    scallopFill: '#F5E6D3',
    topMain: '#166534',
    topInner: '#15803D',
    trimGold: '#FDE68A',
    trimAccent: '#EF4444',
    runnerShadow: '#7F1D1D',
    runnerMain: '#B91C1C',
    runnerStripe: '#FFFDF7',
    tasselFill: '#FEF3C7',
  },
  11: {
    skirtSide: '#1E1B4B',
    skirtMain: '#312E81',
    pleatHex: '#3730A3',
    scallopFill: '#E0F2FE',
    topMain: '#3730A3',
    topInner: '#4338CA',
    trimGold: '#E2E8F0',
    trimAccent: '#7DD3FC',
    runnerShadow: '#BAE6FD',
    runnerMain: '#F0F9FF',
    runnerStripe: '#0284C7',
    tasselFill: '#E0F2FE',
  },
  12: {
    skirtSide: '#3B0764',
    skirtMain: '#4C1D95',
    pleatHex: '#5B21B6',
    scallopFill: '#FACC15',
    topMain: '#6D28D9',
    topInner: '#7C3AED',
    trimGold: '#FDE047',
    trimAccent: '#F59E0B',
    runnerShadow: '#DDD6FE',
    runnerMain: '#FFFBEB',
    runnerStripe: '#D97706',
    tasselFill: '#FDE047',
  },
};

export const TableCandleDecorSVG: React.FC<{
  x: number;
  y: number;
  tw: number;
  th: number;
  frontDepth?: number;
  isDirty?: boolean;
  isDecorated: boolean;
  setupTimerSec: number;
  setupTotalSec?: number;
  worldNumber?: number;
  isFurnitureUpgraded?: boolean;
}> = ({
  x,
  y,
  tw,
  th,
  frontDepth = 18,
  isDirty = false,
  isDecorated,
  setupTimerSec,
  worldNumber = 8,
  isFurnitureUpgraded = false,
}) => {
  if (!isDecorated && setupTimerSec <= 0) return null;

  const isSettingUp = setupTimerSec > 0;
  const w = Math.max(1, Math.min(12, worldNumber));
  const palette = WORLD_STYLIST_PALETTES[w] ?? WORLD_STYLIST_PALETTES[8];

  // Conform cloth silhouette smoothly to world table shapes on x4+
  const clothRx = isFurnitureUpgraded
    ? w === 6 || w === 11
      ? Math.round(th * 0.44)
      : w === 2 || w === 3 || w === 10
        ? 9
        : 18
    : 16;

  // Compute subtle scallop drape positions along front table skirt
  const scallopCount = Math.max(5, Math.round(tw / 24));
  const scallopStep = (tw - 14) / scallopCount;

  const renderWorldCenterpiece = () => {
    // W1: Sunlit Clay Terracotta Candle Trio + Wildflowers
    if (w === 1) {
      return (
        <g>
          <ellipse cx="0" cy="-6" rx="26" ry="14" fill="#FDE047" fillOpacity="0.2" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <ellipse cx="0" cy="4.2" rx="8.5" ry="3.2" fill="#9A3412" />
            <path d="M -6.5 3.5 L -5 -4 L 5 -4 L 6.5 3.5 Z" fill="#C2410C" />
            <ellipse cx="0" cy="-4" rx="5.2" ry="1.9" fill="#EA580C" />
            <rect x="-4.2" y="-11.5" width="2.8" height="7.5" rx="1" fill="#FFFBEB" />
            <rect x="-1.4" y="-14" width="2.8" height="10" rx="1" fill="#FFFDF7" />
            <rect x="1.6" y="-10.5" width="2.8" height="6.5" rx="1" fill="#FFFBEB" />
            <g className="animate-spark-flicker">
              {[{ fx: -2.8, fy: -13.5 }, { fx: 0, fy: -16 }, { fx: 3, fy: -12.5 }].map((fl, i) => (
                <g key={i}>
                  <circle cx={fl.fx} cy={fl.fy} r="3" fill="#FDE047" fillOpacity="0.34" />
                  <path d={`M ${fl.fx} ${fl.fy + 1.4} C ${fl.fx - 1.4} ${fl.fy + 1.4} ${fl.fx - 1.2} ${fl.fy - 0.8} ${fl.fx} ${fl.fy - 2.2} C ${fl.fx + 1.2} ${fl.fy - 0.8} ${fl.fx + 1.4} ${fl.fy + 1.4} ${fl.fx} ${fl.fy + 1.4} Z`} fill="#F97316" />
                </g>
              ))}
            </g>
          </g>
          <g transform="translate(10, 1)">
            <ellipse cx="0" cy="3.5" rx="4.5" ry="2" fill="#9A3412" />
            <path d="M -3.5 3 L -4 -4 L 4 -4 L 3.5 3 Z" fill="#E07A5F" />
            <line x1="-1" y1="-4" x2="-2.5" y2="-10.5" stroke="#15803D" strokeWidth="1.5" />
            <line x1="1" y1="-4" x2="3" y2="-9" stroke="#16A34A" strokeWidth="1.4" />
            <circle cx="-2.5" cy="-11" r="2.8" fill="#FFFFFF" />
            <circle cx="-2.5" cy="-11" r="1.2" fill="#FACC15" />
            <circle cx="3" cy="-9.5" r="2.6" fill="#E11D48" />
          </g>
        </g>
      );
    }

    // W2: Pierced Moorish Andalusian Lantern + Seville Orange Blossoms
    if (w === 2) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="27" ry="15" fill="#FDE047" fillOpacity="0.24" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <ellipse cx="0" cy="4.2" rx="8" ry="3" fill="#1E293B" />
            <rect x="-5.5" y="-10" width="11" height="13" rx="2" fill="#1E3A8A" stroke="#FDE68A" strokeWidth="1.2" />
            <rect x="-3.5" y="-8" width="7" height="9" rx="1.2" fill="#FEF08A" className="animate-spark-flicker" />
            <path d="M -6.5 -10 Q 0 -18 6.5 -10 Z" fill="#0F172A" stroke="#FACC15" strokeWidth="1.1" />
            <circle cx="0" cy="-17" r="1.8" fill="#FDE047" />
          </g>
          <g transform="translate(10, 0)">
            <ellipse cx="0" cy="3.8" rx="4.8" ry="2" fill="#1E3A8A" />
            <path d="M -3.8 3.2 Q -4.4 -3.5 0 -5.5 Q 4.4 -3.5 3.8 3.2 Z" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1" />
            <line x1="0" y1="-5" x2="-1" y2="-11" stroke="#15803D" strokeWidth="1.5" />
            <circle cx="-1" cy="-11.5" r="2.8" fill="#FFFFFF" />
            <circle cx="3" cy="-9" r="2.4" fill="#F97316" />
          </g>
        </g>
      );
    }

    // W3: Clockwork Brass Gear Oil Lamp + Pocket Watch Medallion
    if (w === 3) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="27" ry="15" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <ellipse cx="0" cy="4" rx="8.5" ry="3" fill="#78350F" />
            <circle cx="0" cy="1.8" r="6" fill="#D97706" stroke="#FDE68A" strokeWidth="1.4" strokeDasharray="2.5 2" />
            <rect x="-1.5" y="-11" width="3" height="12" fill="#F59E0B" />
            <path d="M -8 -5 L 8 -5" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
            <circle cx="-7.5" cy="-10" r="3.4" fill="#FEF3C7" fillOpacity="0.92" stroke="#D97706" strokeWidth="1" />
            <circle cx="7.5" cy="-10" r="3.4" fill="#FEF3C7" fillOpacity="0.92" stroke="#D97706" strokeWidth="1" />
            <circle cx="-7.5" cy="-10" r="1.6" fill="#F97316" className="animate-spark-flicker" />
            <circle cx="7.5" cy="-10" r="1.6" fill="#F97316" className="animate-spark-flicker" />
          </g>
          <g transform="translate(10.5, 1)">
            <circle cx="0" cy="-1" r="4.6" fill="#B45309" />
            <circle cx="0" cy="-2" r="4.2" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.2" />
            <path d="M 0 -2 L 0 -4.5 M 0 -2 L 2.2 -1" stroke="#2A1824" strokeWidth="1.1" strokeLinecap="round" />
          </g>
        </g>
      );
    }

    // W4: Barcelona Modernisme Stained-Glass Lantern + Citrus Bouquet
    if (w === 4) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="27" ry="15" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <ellipse cx="0" cy="4" rx="7.5" ry="2.8" fill="#581C87" />
            <rect x="-1.4" y="-7" width="2.8" height="10" fill="#D97706" />
            <path d="M -7 -7 C -7 -16 7 -16 7 -7 Z" fill="#F43F5E" stroke="#FDE047" strokeWidth="1.2" />
            <path d="M -3 -7 C -3 -14 3 -14 3 -7 Z" fill="#FDE047" fillOpacity="0.88" className="animate-spark-flicker" />
          </g>
          <g transform="translate(11, 0)">
            <path d="M -3.5 3.6 L -4.5 -4 L 4.5 -4 L 3.5 3.6 Z" fill="#FDE68A" stroke="#7E22CE" strokeWidth="1" />
            <circle cx="-1" cy="-10.5" r="3" fill="#EC4899" />
            <circle cx="3" cy="-8.5" r="2.4" fill="#F59E0B" />
          </g>
        </g>
      );
    }

    // W5: Coastal Brass Gimbal Hurricane Lantern + Seashell Centerpiece
    if (w === 5) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="26" ry="14" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <ellipse cx="0" cy="4" rx="8" ry="2.8" fill="#92400E" />
            <rect x="-4.5" y="-12" width="9" height="13" rx="3" fill="#E0F2FE" fillOpacity="0.85" stroke="#D97706" strokeWidth="1.4" />
            <rect x="-1.8" y="-8" width="3.6" height="8" rx="1" fill="#FFFDF7" />
            <circle cx="0" cy="-9.8" r="2.1" fill="#F97316" className="animate-spark-flicker" />
            <rect x="-5.8" y="-14" width="11.6" height="2.8" rx="1.4" fill="#F59E0B" />
          </g>
          <g transform="translate(10.5, 1)">
            <ellipse cx="0" cy="2.6" rx="5.5" ry="2.8" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1" />
            <path d="M -4 2 L 0 -3 L 4 2" fill="none" stroke="#94A3B8" strokeWidth="1" />
            <circle cx="2" cy="1" r="1.5" fill="#FDE68A" />
          </g>
        </g>
      );
    }

    // W6: Mid-Century Sculptural Brass Dual-Taper + Ceramic Bud Vase
    if (w === 6) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="26" ry="14" fill="#FDE047" fillOpacity="0.2" className="animate-spark-flicker" />
          <g transform="translate(-6, -1)">
            <ellipse cx="0" cy="4" rx="7.5" ry="2.4" fill="#B45309" />
            <path d="M -7 -10 Q 0 -3 7 -10" fill="none" stroke="#FACC15" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="-1.2" y="-5" width="2.4" height="8" fill="#F59E0B" />
            <rect x="-8.4" y="-18" width="2.8" height="8" rx="1" fill="#FFFDF7" />
            <rect x="5.6" y="-18" width="2.8" height="8" rx="1" fill="#FFFDF7" />
            <circle cx="-7" cy="-19.8" r="2.2" fill="#F97316" className="animate-spark-flicker" />
            <circle cx="7" cy="-19.8" r="2.2" fill="#F97316" className="animate-spark-flicker" />
          </g>
          <g transform="translate(11, 0)">
            <path d="M -3.5 3.6 Q -5.5 -2 0 -6 Q 5.5 -2 3.5 3.6 Z" fill="#FFFDF7" />
            <line x1="0" y1="-6" x2="2" y2="-13" stroke="#0F766E" strokeWidth="1.7" strokeLinecap="round" />
            <ellipse cx="2.5" cy="-12" rx="3" ry="1.4" transform="rotate(-25 2.5 -12)" fill="#14B8A6" />
          </g>
        </g>
      );
    }

    // W7: Conservatory Glass Bell-Jar Cloche + Blooming Hibiscus
    if (w === 7) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="28" ry="15" fill="#FDE047" fillOpacity="0.24" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <ellipse cx="0" cy="4" rx="8.5" ry="3" fill="#78350F" />
            <path d="M -6.5 3 L -6.5 -7 C -6.5 -14 6.5 -14 6.5 -7 L 6.5 3 Z" fill="#ECFDF5" fillOpacity="0.72" stroke="#A7F3D0" strokeWidth="1.2" />
            <rect x="-2" y="-5" width="4" height="7" rx="1" fill="#FFFBEB" />
            <circle cx="0" cy="-7" r="2.4" fill="#F97316" className="animate-spark-flicker" />
            <circle cx="0" cy="-13.5" r="1.6" fill="#FDE68A" />
          </g>
          <g transform="translate(11, 0)">
            <ellipse cx="0" cy="3.6" rx="4.5" ry="2" fill="#166534" />
            <path d="M -3.4 3 L -4 -4 L 4 -4 L 3.4 3 Z" fill="#FCE7F3" />
            <circle cx="-1" cy="-10.5" r="3.2" fill="#EC4899" />
            <circle cx="-1" cy="-10.5" r="1.1" fill="#FDE047" />
            <circle cx="3" cy="-8" r="2.2" fill="#F472B6" />
          </g>
        </g>
      );
    }

    // W9: Bazaar Amber Filigree Lantern + Saffron Spice Bowl
    if (w === 9) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="28" ry="15" fill="#FDE047" fillOpacity="0.25" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <ellipse cx="0" cy="4" rx="8" ry="3" fill="#7C2D12" />
            <polygon points="0,-16 6,-9 4,3 -4,3 -6,-9" fill="#D97706" stroke="#FDE047" strokeWidth="1.1" />
            <polygon points="0,-13 3.5,-8 2,0 -2,0 -3.5,-8" fill="#FEF08A" className="animate-spark-flicker" />
          </g>
          <g transform="translate(10.5, 1)">
            <path d="M -5 1 Q 0 6 5 1 Z" fill="#F59E0B" />
            <ellipse cx="0" cy="1" rx="5" ry="2" fill="#EA580C" />
            <circle cx="-1.5" cy="0.5" r="1.4" fill="#FACC15" />
          </g>
        </g>
      );
    }

    // W10: Timber Chalet Beeswax Log Candle + Winterberry Pinecones
    if (w === 10) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="27" ry="14" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <rect x="-9" y="0" width="18" height="5" rx="2.5" fill="#78350F" />
            <rect x="-7" y="-8.5" width="3.4" height="9" rx="1" fill="#FFFBEB" />
            <rect x="-1.7" y="-11" width="3.4" height="11.5" rx="1" fill="#FFFDF7" />
            <rect x="3.6" y="-8" width="3.4" height="8.5" rx="1" fill="#FFFBEB" />
            <g className="animate-spark-flicker">
              <circle cx="-5.3" cy="-10.5" r="2" fill="#F97316" />
              <circle cx="0" cy="-13" r="2.3" fill="#F97316" />
              <circle cx="5.3" cy="-10" r="2" fill="#F97316" />
            </g>
          </g>
          <g transform="translate(11, 1)">
            <ellipse cx="0" cy="2" rx="4.5" ry="2.2" fill="#14532D" />
            <circle cx="-1.5" cy="-1" r="2" fill="#DC2626" />
            <circle cx="1.8" cy="-0.5" r="1.8" fill="#EF4444" />
            <circle cx="0" cy="-3" r="1.7" fill="#DC2626" />
          </g>
        </g>
      );
    }

    // W11: San Sebastián Lighthouse Beacon Lantern + White Hydrangea
    if (w === 11) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="27" ry="15" fill="#E0F2FE" fillOpacity="0.26" className="animate-spark-flicker" />
          <g transform="translate(-5, -1)">
            <ellipse cx="0" cy="4" rx="8" ry="2.8" fill="#1E293B" />
            <path d="M -4.5 3 L -3 -10 L 3 -10 L 4.5 3 Z" fill="#F8FAFC" stroke="#3730A3" strokeWidth="1" />
            <rect x="-3.5" y="-14" width="7" height="4.5" rx="1.2" fill="#FEF08A" className="animate-spark-flicker" />
            <polygon points="-4.5,-14 4.5,-14 0,-18" fill="#E11D48" />
          </g>
          <g transform="translate(11, 0)">
            <path d="M -3.5 3.6 Q -4.2 -3.5 0 -5.5 Q 4.2 -3.5 3.5 3.6 Z" fill="#BAE6FD" />
            <circle cx="-1.5" cy="-9.5" r="2.8" fill="#FFFFFF" />
            <circle cx="2" cy="-9" r="2.6" fill="#E0F2FE" />
            <circle cx="0" cy="-11.5" r="2.4" fill="#FFFFFF" />
          </g>
        </g>
      );
    }

    // W12: Imperial Crown Candelabra + Golden Goblet & Orchids
    if (w === 12) {
      return (
        <g>
          <ellipse cx="-2" cy="-7" rx="30" ry="16" fill="#FDE047" fillOpacity="0.26" className="animate-spark-flicker" />
          <g transform="translate(-6, -2)">
            <ellipse cx="0" cy="4.2" rx="9" ry="3.2" fill="#92400E" />
            <ellipse cx="0" cy="2.8" rx="8.4" ry="2.8" fill="#FACC15" />
            <rect x="-1.6" y="-12" width="3.2" height="15" rx="1.4" fill="#F59E0B" />
            <path d="M 0 -5 Q -8.5 -5 -8.5 -11 M 0 -5 Q 8.5 -5 8.5 -11" fill="none" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="-10" y="-18" width="3" height="7" rx="1.2" fill="#FFFDF7" />
            <rect x="7" y="-18" width="3" height="7" rx="1.2" fill="#FFFDF7" />
            <rect x="-1.6" y="-21" width="3.2" height="9" rx="1.2" fill="#FFFDF7" />
            <g className="animate-spark-flicker">
              {[{ fx: -8.5, fy: -20 }, { fx: 0, fy: -23 }, { fx: 8.5, fy: -20 }].map((fl, i) => (
                <g key={i}>
                  <circle cx={fl.fx} cy={fl.fy} r="3.6" fill="#FDE047" fillOpacity="0.38" />
                  <path d={`M ${fl.fx} ${fl.fy + 1.8} C ${fl.fx - 1.7} ${fl.fy + 1.8} ${fl.fx - 1.5} ${fl.fy - 1} ${fl.fx} ${fl.fy - 2.6} C ${fl.fx + 1.5} ${fl.fy - 1} ${fl.fx + 1.7} ${fl.fy + 1.8} ${fl.fx} ${fl.fy + 1.8} Z`} fill="#F97316" />
                </g>
              ))}
            </g>
          </g>
          <g transform="translate(11, 0)">
            <ellipse cx="0" cy="4" rx="4.5" ry="2" fill="#B45309" />
            <path d="M -3.5 -3 L 3.5 -3 L 1.6 3.2 L -1.6 3.2 Z" fill="#FACC15" />
            <circle cx="-1" cy="-9.5" r="3" fill="#FFFDF7" />
            <circle cx="2.5" cy="-8" r="2.4" fill="#F5D0FE" />
            <circle cx="-1" cy="-9.5" r="1" fill="#F59E0B" />
          </g>
        </g>
      );
    }

    // Default / W8: Gran Gala Rooftop Turned Brass 3-Branch Candelabra + Crystal Blush Rose Vase
    return (
      <g>
        <ellipse cx="-2" cy="-7" rx="28" ry="15" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />
        <g transform="translate(-5, -2)">
          <ellipse cx="0" cy="4.2" rx="8.5" ry="3.2" fill="#92400E" />
          <ellipse cx="0" cy="2.8" rx="8" ry="2.8" fill="#F59E0B" />
          <ellipse cx="0" cy="2.4" rx="5.2" ry="1.8" fill="#FDE68A" />
          <rect x="-1.6" y="-11" width="3.2" height="14" rx="1.4" fill="#F59E0B" />
          <path d="M 0 -5 Q -8 -5 -8 -10" fill="none" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 0 -5 Q 8 -5 8 -10" fill="none" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" />
          <ellipse cx="-8" cy="-10" rx="3" ry="1.2" fill="#F59E0B" />
          <ellipse cx="8" cy="-10" rx="3" ry="1.2" fill="#F59E0B" />
          <ellipse cx="0" cy="-11.5" rx="3.2" ry="1.3" fill="#FBBF24" />
          <rect x="-9.6" y="-17.5" width="3.2" height="7.5" rx="1.2" fill="#FFFDF7" />
          <rect x="6.4" y="-17.5" width="3.2" height="7.5" rx="1.2" fill="#FFFDF7" />
          <rect x="-1.7" y="-20" width="3.4" height="8.5" rx="1.2" fill="#FFFDF7" />
          <g className="animate-spark-flicker">
            {[
              { fx: -8, fy: -19.5 },
              { fx: 0, fy: -22 },
              { fx: 8, fy: -19.5 },
            ].map((fl, fIdx) => (
              <g key={fIdx}>
                <circle cx={fl.fx} cy={fl.fy} r="3.6" fill="#FDE047" fillOpacity="0.35" />
                <path
                  d={`M ${fl.fx} ${fl.fy + 1.8} C ${fl.fx - 1.7} ${fl.fy + 1.8} ${fl.fx - 1.5} ${fl.fy - 1} ${fl.fx} ${fl.fy - 2.6} C ${fl.fx + 1.5} ${fl.fy - 1} ${fl.fx + 1.7} ${fl.fy + 1.8} ${fl.fx} ${fl.fy + 1.8} Z`}
                  fill="#F97316"
                />
                <circle cx={fl.fx} cy={fl.fy + 0.3} r="0.9" fill="#FFFBEB" />
              </g>
            ))}
          </g>
        </g>

        <g transform="translate(11, 0)">
          <ellipse cx="0" cy="4.2" rx="4.6" ry="2.1" fill="#0F766E" fillOpacity="0.58" />
          <path d="M -3.8 3.6 Q -4.6 -3.5 0 -5.8 Q 4.6 -3.5 3.8 3.6 Z" fill="#CCFBF1" fillOpacity="0.84" />
          <path d="M -2.4 1.6 L -2.8 -3" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="0" y1="-5" x2="-1" y2="-11.5" stroke="#15803D" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="0.8" y1="-5" x2="3.2" y2="-9.5" stroke="#16A34A" strokeWidth="1.3" strokeLinecap="round" />
          <ellipse cx="-2.6" cy="-7" rx="2.4" ry="1.2" transform="rotate(-30 -2.6 -7)" fill="#16A34A" />
          <circle cx="-1" cy="-12.2" r="3.2" fill="#BE123C" />
          <circle cx="-1.6" cy="-12.8" r="1.3" fill="#FDA4AF" />
          <circle cx="3.2" cy="-10" r="2.2" fill="#FB7185" />
        </g>
      </g>
    );
  };

  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      {isSettingUp ? (
        <rect
          x={-tw / 2 + 2}
          y={-th / 2 + 2}
          width={tw - 4}
          height={th - 4}
          rx={clothRx}
          fill="#FDE68A"
          fillOpacity="0.1"
          stroke="#FBBF24"
          strokeWidth="2.4"
          strokeDasharray="7 5"
        />
      ) : (
        <g>
          {/* Draped World-Themed Velvet/Damask Skirt Hanging Over Table Apron */}
          <rect
            x={-tw / 2 - 2}
            y={-th / 2 + 2}
            width={tw + 4}
            height={th + frontDepth - 1}
            rx={clothRx}
            fill={isDirty ? '#7F1D1D' : palette.skirtSide}
          />

          {/* Pleated Vertical Skirt Fold Highlights */}
          {Array.from({ length: scallopCount }).map((_, idx) => {
            const fx = -tw / 2 + 9 + idx * scallopStep;
            return (
              <g key={`pleat-${idx}`}>
                <rect
                  x={fx}
                  y={th / 2 - 4}
                  width={Math.max(4, scallopStep * 0.42)}
                  height={frontDepth + 2}
                  rx="2.5"
                  fill={palette.pleatHex}
                  fillOpacity="0.82"
                />
                <circle
                  cx={fx + scallopStep * 0.4}
                  cy={th / 2 + frontDepth - 1.5}
                  r="4.2"
                  fill={palette.trimGold}
                  fillOpacity="0.92"
                />
                <circle
                  cx={fx + scallopStep * 0.4}
                  cy={th / 2 + frontDepth - 3}
                  r="3.2"
                  fill={palette.scallopFill}
                />
              </g>
            );
          })}

          {/* Sumptuous Cloth Top Surface */}
          <rect
            x={-tw / 2 - 2}
            y={-th / 2 - 1}
            width={tw + 4}
            height={th + 2}
            rx={clothRx}
            fill={isDirty ? palette.skirtMain : palette.topMain}
          />
          <rect
            x={-tw / 2 + 2}
            y={-th / 2 + 2}
            width={tw - 4}
            height={th - 5}
            rx={Math.max(6, clothRx - 3)}
            fill={isDirty ? palette.topMain : palette.topInner}
            fillOpacity={isDirty ? 0.55 : 0.85}
          />

          {/* World Trim Perimeter Piping */}
          <rect
            x={-tw / 2 + 5}
            y={-th / 2 + 4}
            width={tw - 10}
            height={th - 9}
            rx={Math.max(5, clothRx - 5)}
            fill="none"
            stroke={palette.trimGold}
            strokeWidth="2.1"
            strokeOpacity="0.9"
          />
          <rect
            x={-tw / 2 + 9}
            y={-th / 2 + 7.5}
            width={tw - 18}
            height={th - 16}
            rx={Math.max(4, clothRx - 7.5)}
            fill="none"
            stroke={palette.trimAccent}
            strokeWidth="1.15"
            strokeOpacity="0.6"
            strokeDasharray="5 4"
          />

          {/* Corner Draped Tassels */}
          {[
            { cx: -tw / 2 + 4, cy: th / 2 + frontDepth - 2 },
            { cx: tw / 2 - 4, cy: th / 2 + frontDepth - 2 },
          ].map((tassel, idx) => (
            <g key={`tassel-${idx}`} transform={`translate(${tassel.cx}, ${tassel.cy})`}>
              <circle cx="0" cy="-3" r="2.6" fill={palette.trimAccent} />
              <path d="M -2.5 -1 L 2.5 -1 L 3.4 5.5 L -3.4 5.5 Z" fill={palette.tasselFill} />
            </g>
          ))}

          {/* Signature Center Runner Overhanging Front Apron */}
          <rect
            x="-17"
            y={-th / 2 + 2}
            width="34"
            height={th + frontDepth - 2}
            rx="4"
            fill={palette.runnerShadow}
          />
          <rect
            x="-17"
            y={-th / 2 - 1}
            width="34"
            height={th + frontDepth - 3}
            rx="4"
            fill={palette.runnerMain}
          />
          <polygon
            points={`-17,${th / 2 + frontDepth - 4} 17,${th / 2 + frontDepth - 4} 0,${th / 2 + frontDepth + 5}`}
            fill={palette.runnerMain}
          />
          <line x1="-13.5" y1={-th / 2 + 2} x2="-13.5" y2={th / 2 + frontDepth - 5} stroke={palette.runnerStripe} strokeWidth="1.4" strokeOpacity="0.72" />
          <line x1="13.5" y1={-th / 2 + 2} x2="13.5" y2={th / 2 + frontDepth - 5} stroke={palette.runnerStripe} strokeWidth="1.4" strokeOpacity="0.72" />
          <polygon points="0,-16 8,0 0,16 -8,0" fill="none" stroke={palette.runnerStripe} strokeWidth="1.15" strokeOpacity="0.5" />

          {/* World-Themed Glowing Centerpiece */}
          {renderWorldCenterpiece()}
        </g>
      )}
    </g>
  );
};
