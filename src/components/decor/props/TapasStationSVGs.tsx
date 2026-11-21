import React from 'react';
import { WorldThemePalette } from '../../../data/worldThemes';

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
    onClick={
      onClick
        ? (e) => {
            if (!hasTapas) return;
            e.stopPropagation();
            onClick();
          }
        : undefined
    }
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
