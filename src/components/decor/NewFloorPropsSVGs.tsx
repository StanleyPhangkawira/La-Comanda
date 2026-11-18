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
      <rect
        x="-46"
        y="-48"
        width="92"
        height="82"
        rx="20"
        fill="#FDE047"
        fillOpacity="0.28"
        stroke="#FDE047"
        strokeWidth="3.5"
        pointerEvents="none"
      />
    )}

    {isArmed && (
      <rect
        x="-46"
        y="-48"
        width="92"
        height="82"
        rx="20"
        fill="#EA580C"
        fillOpacity="0.25"
        stroke="#FB923C"
        strokeWidth="3.5"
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
        <rect
          x="-48"
          y="-34"
          width="96"
          height="64"
          rx="18"
          fill="#FDE047"
          fillOpacity="0.28"
          stroke="#FDE047"
          strokeWidth="3.5"
          pointerEvents="none"
        />
      )}

      {isReady && (
        <rect
          x="-43"
          y="-26"
          width="86"
          height="52"
          rx="13"
          fill="#34D399"
          fillOpacity="0.12"
          stroke="#34D399"
          strokeWidth="2.4"
          className="animate-station-ready"
          pointerEvents="none"
        />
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
}> = ({
  x,
  y,
  tw,
  th,
  frontDepth = 18,
  isDirty = false,
  isDecorated,
  setupTimerSec,
  setupTotalSec = 12,
}) => {
  if (!isDecorated && setupTimerSec <= 0) return null;

  const isSettingUp = setupTimerSec > 0;
  const setupProgress = isSettingUp
    ? Math.max(0, Math.min(1, 1 - setupTimerSec / Math.max(0.1, setupTotalSec)))
    : 1;
  const circumference = 2 * Math.PI * 16;

  // Compute subtle scallop drape positions along front table skirt
  const scallopCount = Math.max(5, Math.round(tw / 24));
  const scallopStep = (tw - 14) / scallopCount;

  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      {isSettingUp ? (
        <g>
          {/* Dashed Transformation Blueprint Perimeter */}
          <rect
            x={-tw / 2 + 2}
            y={-th / 2 + 2}
            width={tw - 4}
            height={th - 4}
            rx="16"
            fill="#FDE68A"
            fillOpacity="0.1"
            stroke="#FBBF24"
            strokeWidth="2.4"
            strokeDasharray="7 5"
          />
          <g transform="translate(0, -10)">
            <circle cx="0" cy="0" r="19" fill="#1E293B" fillOpacity="0.86" />
            <circle cx="0" cy="0" r="16" fill="none" stroke="#475569" strokeWidth="3.2" />
            <circle
              cx="0"
              cy="0"
              r="16"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - setupProgress)}
              transform="rotate(-90)"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fill="#FFFBEB"
              fontSize="11"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              {Math.ceil(setupTimerSec)}
            </text>
          </g>
        </g>
      ) : (
        <g>
          {/* Draped Burgundy-Crimson Velvet Skirt Hanging Over Table Apron */}
          <rect
            x={-tw / 2 - 2}
            y={-th / 2 + 2}
            width={tw + 4}
            height={th + frontDepth - 1}
            rx="16"
            fill={isDirty ? '#7F1D1D' : '#881337'}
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
                  fill="#9F1239"
                  fillOpacity="0.82"
                />
                {/* Scalloped Gold Valance Trim Loop */}
                <circle
                  cx={fx + scallopStep * 0.4}
                  cy={th / 2 + frontDepth - 1.5}
                  r="4.2"
                  fill="#FDE68A"
                  fillOpacity="0.92"
                />
                <circle
                  cx={fx + scallopStep * 0.4}
                  cy={th / 2 + frontDepth - 3}
                  r="3.2"
                  fill="#BE123C"
                />
              </g>
            );
          })}

          {/* Sumptuous Velvet Tablecloth Top Surface */}
          <rect
            x={-tw / 2 - 2}
            y={-th / 2 - 1}
            width={tw + 4}
            height={th + 2}
            rx="16"
            fill={isDirty ? '#9F1239' : '#BE123C'}
          />
          <rect
            x={-tw / 2 + 2}
            y={-th / 2 + 2}
            width={tw - 4}
            height={th - 5}
            rx="13"
            fill={isDirty ? '#BE123C' : '#E11D48'}
            fillOpacity={isDirty ? 0.55 : 0.85}
          />

          {/* Burnished Gold Brocade Perimeter Piping */}
          <rect
            x={-tw / 2 + 5}
            y={-th / 2 + 4}
            width={tw - 10}
            height={th - 9}
            rx="11"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="2.1"
            strokeOpacity="0.9"
          />
          <rect
            x={-tw / 2 + 9}
            y={-th / 2 + 7.5}
            width={tw - 18}
            height={th - 16}
            rx="8.5"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="1.1"
            strokeOpacity="0.55"
            strokeDasharray="5 4"
          />

          {/* Corner Gold Draped Tassels */}
          {[
            { cx: -tw / 2 + 2, cy: th / 2 + frontDepth - 2 },
            { cx: tw / 2 - 2, cy: th / 2 + frontDepth - 2 },
          ].map((tassel, idx) => (
            <g key={`tassel-${idx}`} transform={`translate(${tassel.cx}, ${tassel.cy})`}>
              <circle cx="0" cy="-3" r="2.6" fill="#F59E0B" />
              <path d="M -2.5 -1 L 2.5 -1 L 3.4 5.5 L -3.4 5.5 Z" fill="#FDE68A" />
            </g>
          ))}

          {/* Champagne Satin Center Runner Overhanging Front Apron */}
          <rect
            x="-17"
            y={-th / 2 + 2}
            width="34"
            height={th + frontDepth - 2}
            rx="4"
            fill="#EAE0CC"
          />
          <rect
            x="-17"
            y={-th / 2 - 1}
            width="34"
            height={th + frontDepth - 3}
            rx="4"
            fill="#FFFDF7"
          />
          <polygon
            points={`-17,${th / 2 + frontDepth - 4} 17,${th / 2 + frontDepth - 4} 0,${th / 2 + frontDepth + 5}`}
            fill="#FFFDF7"
          />
          {/* Gold Filigree Runner Trim */}
          <line x1="-13.5" y1={-th / 2 + 2} x2="-13.5" y2={th / 2 + frontDepth - 5} stroke="#F59E0B" strokeWidth="1.2" strokeOpacity="0.65" />
          <line x1="13.5" y1={-th / 2 + 2} x2="13.5" y2={th / 2 + frontDepth - 5} stroke="#F59E0B" strokeWidth="1.2" strokeOpacity="0.65" />
          <polygon points="0,-16 8,0 0,16 -8,0" fill="none" stroke="#F59E0B" strokeWidth="1.1" strokeOpacity="0.45" />

          {/* Warm Candlelight Glow Halo */}
          <ellipse cx="-2" cy="-7" rx="28" ry="15" fill="#FDE047" fillOpacity="0.22" className="animate-spark-flicker" />

          {/* Turned Brass 3-Branch Candelabra (Center-Left) */}
          <g transform="translate(-5, -2)">
            {/* Stepped Cast-Brass Pedestal Base */}
            <ellipse cx="0" cy="4.2" rx="8.5" ry="3.2" fill="#92400E" />
            <ellipse cx="0" cy="2.8" rx="8" ry="2.8" fill="#F59E0B" />
            <ellipse cx="0" cy="2.4" rx="5.2" ry="1.8" fill="#FDE68A" />
            {/* Central Stem & Curved Brass Scroll Arms */}
            <rect x="-1.6" y="-11" width="3.2" height="14" rx="1.4" fill="#F59E0B" />
            <path d="M 0 -5 Q -8 -5 -8 -10" fill="none" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M 0 -5 Q 8 -5 8 -10" fill="none" stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round" />
            {/* 3 Brass Candle Bobeche Cups */}
            <ellipse cx="-8" cy="-10" rx="3" ry="1.2" fill="#F59E0B" />
            <ellipse cx="8" cy="-10" rx="3" ry="1.2" fill="#F59E0B" />
            <ellipse cx="0" cy="-11.5" rx="3.2" ry="1.3" fill="#FBBF24" />
            {/* 3 Ivory Beeswax Tapers */}
            <rect x="-9.6" y="-17.5" width="3.2" height="7.5" rx="1.2" fill="#FFFDF7" />
            <rect x="6.4" y="-17.5" width="3.2" height="7.5" rx="1.2" fill="#FFFDF7" />
            <rect x="-1.7" y="-20" width="3.4" height="8.5" rx="1.2" fill="#FFFDF7" />
            {/* 3 Animated Flickering Flames */}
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

          {/* Crystal Bud Vase with Crimson & Blush Roses (Center-Right) */}
          <g transform="translate(11, 0)">
            <ellipse cx="0" cy="4.2" rx="4.6" ry="2.1" fill="#0F766E" fillOpacity="0.58" />
            <path d="M -3.8 3.6 Q -4.6 -3.5 0 -5.8 Q 4.6 -3.5 3.8 3.6 Z" fill="#CCFBF1" fillOpacity="0.84" />
            <path d="M -2.4 1.6 L -2.8 -3" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="0" y1="-5" x2="-1" y2="-11.5" stroke="#15803D" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="0.8" y1="-5" x2="3.2" y2="-9.5" stroke="#16A34A" strokeWidth="1.3" strokeLinecap="round" />
            {/* Emerald Leaves & Two Roses */}
            <ellipse cx="-2.6" cy="-7" rx="2.4" ry="1.2" transform="rotate(-30 -2.6 -7)" fill="#16A34A" />
            <circle cx="-1" cy="-12.2" r="3.2" fill="#BE123C" />
            <circle cx="-1.6" cy="-12.8" r="1.3" fill="#FDA4AF" />
            <circle cx="3.2" cy="-10" r="2.2" fill="#FB7185" />
          </g>
        </g>
      )}
    </g>
  );
};
