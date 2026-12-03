import React from 'react';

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
