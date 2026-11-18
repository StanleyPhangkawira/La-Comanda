import React from 'react';

/**
 * Detailed Chilled Sangria / Citrus Spritz Tumbler
 * (Cohesive lineless 2.5D style with coaster, ice facets, segmented citrus, mint & striped straw)
 */
export const ChilledDrinkSVG: React.FC<{ x: number; y: number; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <ellipse cx="2.5" cy="11.5" rx="11.5" ry="4.6" fill="url(#softFloorEllipseShadow)" />
    {/* Turned Walnut & Cork Coaster */}
    <ellipse cx="0" cy="10.6" rx="10" ry="3.8" fill="#7D3F20" />
    <ellipse cx="0" cy="9.2" rx="10" ry="3.5" fill="#C97544" />
    <ellipse cx="0" cy="9.0" rx="7.6" ry="2.4" fill="#E6A573" fillOpacity="0.45" />

    {/* Segmented Blood-Orange / Citrus Wheel on Rim */}
    <g transform="translate(-7.5, -7)">
      <circle cx="0" cy="0" r="5.2" fill="#EA580C" />
      <circle cx="0" cy="0" r="4.1" fill="#FEF3C7" />
      <path d="M 0 -3.5 L 1.6 -0.8 L -1.6 -0.8 Z" fill="#FB923C" />
      <path d="M 3.4 -0.4 L 0.9 1.6 L 1.2 -1.4 Z" fill="#F59E0B" />
      <path d="M -3.4 -0.4 L -1.2 -1.4 L -0.9 1.6 Z" fill="#F59E0B" />
      <path d="M 0 3.5 L -1.6 0.8 L 1.6 0.8 Z" fill="#FB923C" />
    </g>

    {/* Mint Sprig Behind Rim */}
    <g transform="translate(5.5, -9.5) rotate(-18)">
      <path d="M 0 3 Q -4 -2 0 -6 Q 4 -2 0 3 Z" fill="#16A34A" />
      <path d="M 0 2.5 L 0 -4.5" stroke="#BBF7D0" strokeWidth="0.9" strokeLinecap="round" />
    </g>

    {/* Striped Bistro Paper Straw */}
    <path
      d="M 1.8 -7.5 L 5 -18 L 10.5 -19"
      fill="none"
      stroke="#FFFDF7"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 2.5 -9.8 L 3.8 -14.2 M 6.2 -18.2 L 9.5 -18.8"
      fill="none"
      stroke="#E11D48"
      strokeWidth="3.2"
      strokeLinecap="round"
    />

    {/* Faceted Tumbler Base & Layered Spritz */}
    <path d="M -8.6 -7 L -6.5 9.2 Q 0 12.2 6.5 9.2 L 8.6 -7 Z" fill="#0E7490" />
    <path d="M -8 -7 L -6.1 8.4 Q 0 11.2 6.1 8.4 L 8 -7 Z" fill="#FB923C" />
    <path d="M -7.5 -1.5 L -6.1 8.4 Q 0 11.2 6.1 8.4 L 7.5 -1.5 Z" fill="#F43F5E" fillOpacity="0.88" />
    {/* Glass Facet Specular Highlight */}
    <polygon points="-5.8,-5 -3.4,-5 -2.8,7.8 -4.8,7.2" fill="#FFFFFF" fillOpacity="0.32" />
    {/* Translucent Ice Cubes */}
    <rect
      x="-4.6"
      y="-5.5"
      width="4.5"
      height="4.5"
      rx="1.2"
      transform="rotate(-14 -2.2 -3.2)"
      fill="#FFFDF7"
      fillOpacity="0.86"
    />
    <rect
      x="0.8"
      y="-5"
      width="4.2"
      height="4.2"
      rx="1.2"
      transform="rotate(15 2.8 -3)"
      fill="#E0F2FE"
      fillOpacity="0.86"
    />
    {/* Frosted Rim */}
    <ellipse cx="0" cy="-7" rx="8.8" ry="3.5" fill="#FFFDF7" />
    <ellipse cx="0" cy="-7" rx="7" ry="2.3" fill="#FDE68A" fillOpacity="0.72" />
  </g>
);

/**
 * Detailed Berry Tartlet / Flan Dessert Plate
 */
export const DessertPlateSVG: React.FC<{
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
          <circle cx="0" cy="0" r="14.5" fill="none" stroke="#FBCFE8" strokeWidth="2.2" opacity="0.65" />
          <circle
            cx="0"
            cy="0"
            r="14.5"
            fill="none"
            stroke="#EC4899"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={ringDashOffset}
            transform="rotate(-90)"
          />
        </>
      )}
      <ellipse cx="2" cy="4.2" rx="12.5" ry="7.2" fill="url(#softFloorEllipseShadow)" />
      {/* Scalloped Porcelain Dessert Saucer */}
      <ellipse cx="0" cy="2.1" rx="12.2" ry="6.8" fill="#D5C3A6" />
      <ellipse cx="0" cy="0" rx="12.2" ry="6.8" fill="#FFFDF7" />
      <ellipse cx="0" cy="-0.3" rx="9" ry="4.8" fill="#FCE7F3" fillOpacity="0.55" />

      {/* Layered Golden Pastry Tart / Strawberry Crema */}
      <path d="M -7.4 0.5 L -5.8 -6.6 L 5.8 -6.6 L 7.4 0.5 Q 0 3.5 -7.4 0.5 Z" fill="#D97706" />
      <path d="M -6.6 -0.2 L -5.4 -6.4 L 5.4 -6.4 L 6.6 -0.2 Q 0 2.4 -6.6 -0.2 Z" fill="#F59E0B" />
      {/* Custard & Cream Crown */}
      <ellipse cx="0" cy="-6.6" rx="5.8" ry="2.5" fill="#FFFDF7" />
      <path d="M -5.8 -6.2 Q 0 -3.2 5.8 -6.2 L 5 -4.2 Q 0 -1.6 -5 -4.2 Z" fill="#FDE68A" />
      {/* Glazed Strawberry + Mint Leaf + Powdered Sugar */}
      <path d="M 0 -5.4 C -2.8 -5.4 -3.2 -9 0 -10.8 C 3.2 -9 2.8 -5.4 0 -5.4 Z" fill="#E11D48" />
      <ellipse cx="-0.9" cy="-8.5" rx="0.9" ry="1.3" fill="#FDA4AF" fillOpacity="0.7" />
      <path d="M 1.5 -8.5 Q 5.2 -10.5 6.2 -7.2 Q 3.2 -6.5 1.5 -8.5 Z" fill="#16A34A" />
    </g>
  );
};

/**
 * Gold Michelin-style Rosette Ribbon Seal for Food Critic
 */
export const CriticRosetteSVG: React.FC<{ x?: number; y?: number; scale?: number }> = ({
  x = 0,
  y = 0,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`} pointerEvents="none">
    {/* Twin Pleated Crimson Ribbon Tails */}
    <path d="M -5 5 L -8.5 18 L -3.5 14.5 L 0 18.5 L 0 6 Z" fill="#9F1239" />
    <path d="M 5 5 L 8.5 18 L 3.5 14.5 L 0 18.5 L 0 6 Z" fill="#E11D48" />
    {/* Soft Drop Lip */}
    <circle cx="0" cy="2.2" r="12.4" fill="#78350F" />
    {/* Outer Scalloped Gold Seal */}
    <circle cx="0" cy="0" r="12.2" fill="#F59E0B" />
    <circle cx="0" cy="-0.4" r="10.4" fill="#FACC15" />
    {/* Inner Maroon Enamel Ring */}
    <circle cx="0" cy="-0.4" r="7.8" fill="#881337" />
    {/* Center 5-Point Critic Star */}
    <path
      d="M 0 -6.4 L 1.7 -2.1 L 6.3 -1.8 L 2.7 1 L 3.8 5.4 L 0 2.9 L -3.8 5.4 L -2.7 1 L -6.3 -1.8 L -1.7 -2.1 Z"
      fill="#FEF08A"
    />
  </g>
);
