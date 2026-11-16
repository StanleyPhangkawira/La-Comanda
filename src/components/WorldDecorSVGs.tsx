import React from 'react';
import { WorldThemePalette } from '../data/worldThemes';
import { PackagingOrderState, PhoneCallStage } from '../types/game';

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

/**
 * 8 World-Specific Architectural Dining Floors (Distinct Base & Lv 7+ Upgraded Designs)
 * Eliminates mandatory uniform checkerboards; introduces hardwood planks, hexes, flagstones,
 * diamond marble, herringbone parquet, terrazzo, and centerpiece dining carpets.
 */
export const DiningFloorArtSVG: React.FC<{
  worldTheme: WorldThemePalette;
  isFloorUpgraded: boolean;
  perspectiveTiles: Array<{ points: string; alt: boolean }>;
  highlightUpgrade?: boolean;
}> = ({ worldTheme, isFloorUpgraded, perspectiveTiles, highlightUpgrade = false }) => {
  const w = worldTheme.worldNumber;

  const renderBaseOrUpgraded = () => {
    // WORLD 1: Terracotta Morning Café
    if (w === 1) {
      if (!isFloorUpgraded) {
        return (
          <g>
            {perspectiveTiles.map((tile, tIdx) => (
              <polygon
                key={`dt-${tIdx}`}
                points={tile.points}
                fill={tile.alt ? worldTheme.floorTileA : worldTheme.floorTileB}
              />
            ))}
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w1-diamond-floor" width="76" height="56" patternUnits="userSpaceOnUse">
              <rect width="76" height="56" fill="#FBC04E" />
              <polygon points="38,0 76,28 38,56 0,28" fill="#EE9A2E" />
              <polygon
                points="38,6 68,28 38,50 8,28"
                fill="none"
                stroke="#FFF7D6"
                strokeOpacity="0.28"
                strokeWidth="1.4"
              />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w1-diamond-floor)" />
          {/* Grand Central Braided Jute & Terracotta Bistro Medallion Rug */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="6" cy="10" rx="290" ry="194" fill="#3B1506" fillOpacity="0.18" />
            <ellipse cx="0" cy="0" rx="288" ry="192" fill="#E8D8C0" />
            <ellipse
              cx="0"
              cy="0"
              rx="276"
              ry="182"
              fill="none"
              stroke="#B86214"
              strokeOpacity="0.45"
              strokeWidth="4"
              strokeDasharray="10 6"
            />
            <ellipse cx="0" cy="0" rx="254" ry="166" fill="#8C4853" />
            <ellipse
              cx="0"
              cy="0"
              rx="236"
              ry="152"
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.45"
              strokeWidth="2.5"
            />
            <ellipse cx="0" cy="0" rx="92" ry="60" fill="#7A3E48" />
            <ellipse
              cx="0"
              cy="0"
              rx="82"
              ry="52"
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.5"
              strokeWidth="2"
              strokeDasharray="6 5"
            />
            <circle cx="0" cy="0" r="18" fill="#F7BA55" fillOpacity="0.4" />
          </g>
        </g>
      );
    }

    // WORLD 2: Patio Andaluz Courtyard
    if (w === 2) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w2-sandstone-base" width="112" height="60" patternUnits="userSpaceOnUse">
                <rect width="112" height="60" fill="#F3DCBE" />
                <rect x="2" y="2" width="52" height="26" rx="3" fill="#E59F71" fillOpacity="0.72" />
                <rect x="58" y="2" width="52" height="26" rx="3" fill="#ECBC96" fillOpacity="0.88" />
                <rect x="-26" y="32" width="52" height="26" rx="3" fill="#ECBC96" fillOpacity="0.88" />
                <rect x="30" y="32" width="52" height="26" rx="3" fill="#E59F71" fillOpacity="0.65" />
                <rect x="86" y="32" width="52" height="26" rx="3" fill="#E59F71" fillOpacity="0.72" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w2-sandstone-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w2-azulejo-courtyard" width="84" height="68" patternUnits="userSpaceOnUse">
              <rect width="84" height="68" fill="#F6E6D0" />
              <g transform="translate(42, 34)">
                <rect x="-14" y="-14" width="28" height="28" rx="2" fill="#2563EB" fillOpacity="0.45" />
                <rect
                  x="-14"
                  y="-14"
                  width="28"
                  height="28"
                  rx="2"
                  transform="rotate(45)"
                  fill="#1D4ED8"
                  fillOpacity="0.42"
                />
                <circle cx="0" cy="0" r="6.5" fill="#FEF3C7" />
                <circle cx="0" cy="0" r="2.8" fill="#F59E0B" />
              </g>
              <path d="M 0 0 L 84 0 M 0 0 L 0 68" stroke="#93C5FD" strokeOpacity="0.42" strokeWidth="1.6" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w2-azulejo-courtyard)" />
          {/* Courtyard Recessed Mosaic Center Carpet Frame */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <rect x="-295" y="-195" width="590" height="390" rx="32" fill="#1E3A8A" fillOpacity="0.2" />
            <rect x="-290" y="-190" width="580" height="380" rx="28" fill="#2563EB" />
            <rect
              x="-274"
              y="-174"
              width="548"
              height="348"
              rx="20"
              fill="#E59F71"
              stroke="#FEF3C7"
              strokeWidth="4"
            />
            <rect
              x="-256"
              y="-156"
              width="512"
              height="312"
              rx="14"
              fill="#F6E6D0"
              fillOpacity="0.72"
            />
            <g fill="#2563EB" fillOpacity="0.32">
              <rect x="-26" y="-26" width="52" height="52" />
              <rect x="-26" y="-26" width="52" height="52" transform="rotate(45)" />
            </g>
          </g>
        </g>
      );
    }

    // WORLD 3: Madrid Clockwork Brasserie
    if (w === 3) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w3-oak-planks" width="160" height="60" patternUnits="userSpaceOnUse">
                <rect width="160" height="60" fill="#D59553" />
                <rect x="0" y="1" width="108" height="27" fill="#C88644" />
                <rect x="110" y="1" width="48" height="27" fill="#DDA464" />
                <rect x="0" y="31" width="58" height="27" fill="#DDA464" />
                <rect x="60" y="31" width="98" height="27" fill="#BF7C3C" />
                <line x1="0" y1="29" x2="160" y2="29" stroke="#854D27" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="0" y1="59" x2="160" y2="59" stroke="#854D27" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="109" y1="0" x2="109" y2="29" stroke="#854D27" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="59" y1="29" x2="59" y2="59" stroke="#854D27" strokeOpacity="0.42" strokeWidth="2" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w3-oak-planks)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w3-chevron-parquet" width="84" height="64" patternUnits="userSpaceOnUse">
              <rect width="84" height="64" fill="#D99A58" />
              <polygon points="0,0 42,20 42,40 0,20" fill="#C27D3A" />
              <polygon points="42,20 84,0 84,20 42,40" fill="#E5AF72" />
              <polygon points="0,32 42,52 42,72 0,52" fill="#B97535" />
              <polygon points="42,52 84,32 84,52 42,72" fill="#DFAA6D" />
              <line x1="42" y1="0" x2="42" y2="64" stroke="#78350F" strokeOpacity="0.35" strokeWidth="1.6" />
              <circle cx="42" cy="20" r="1.8" fill="#FCD34D" fillOpacity="0.65" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w3-chevron-parquet)" />
          {/* Grand Parisian Octagonal-Corner Crimson & Gold Bistro Carpet */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <polygon
              points="-270,-185 270,-185 305,-150 305,150 270,185 -270,185 -305,150 -305,-150"
              fill="#3B1506"
              fillOpacity="0.24"
              transform="translate(5, 7)"
            />
            <polygon
              points="-270,-185 270,-185 305,-150 305,150 270,185 -270,185 -305,150 -305,-150"
              fill="#6B1D2B"
            />
            <polygon
              points="-258,-173 258,-173 291,-140 291,140 258,173 -258,173 -291,140 -291,-140"
              fill="#991B1B"
              stroke="#FCD34D"
              strokeOpacity="0.6"
              strokeWidth="2.4"
            />
            <polygon
              points="-242,-157 242,-157 273,-126 273,126 242,157 -242,157 -273,126 -273,-126"
              fill="none"
              stroke="#FCD34D"
              strokeOpacity="0.35"
              strokeWidth="1.4"
              strokeDasharray="8 6"
            />
            <circle cx="0" cy="0" r="46" fill="#7F1D1D" stroke="#FCD34D" strokeOpacity="0.45" strokeWidth="2" />
            <path d="M -30 0 L 30 0 M 0 -30 L 0 30" stroke="#FCD34D" strokeOpacity="0.4" strokeWidth="1.6" />
          </g>
        </g>
      );
    }

    // WORLD 4: Barcelona Market Velvet
    if (w === 4) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w4-hex-base" width="76" height="66" patternUnits="userSpaceOnUse">
                <rect width="76" height="66" fill="#FCE4D8" />
                <polygon
                  points="19,2 36,12 36,30 19,40 2,30 2,12"
                  fill="#F2B8B5"
                  stroke="#FFF9FB"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                />
                <polygon
                  points="57,2 74,12 74,30 57,40 40,30 40,12"
                  fill="#E89B9E"
                  fillOpacity="0.68"
                  stroke="#FFF9FB"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                />
                <polygon
                  points="38,35 55,45 55,63 38,73 21,63 21,45"
                  fill="#F7CBC7"
                  stroke="#FFF9FB"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w4-hex-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w4-scallop-fan" width="72" height="54" patternUnits="userSpaceOnUse">
              <rect width="72" height="54" fill="#FCE4D8" />
              <path d="M 0 54 A 36 27 0 0 1 72 54 Z" fill="#F2B8B5" stroke="#FFF9FB" strokeWidth="2.4" />
              <path d="M 10 54 A 26 19 0 0 1 62 54 Z" fill="#E89B9E" fillOpacity="0.55" />
              <path d="M -36 27 A 36 27 0 0 1 36 27 Z" fill="#F7CBC7" stroke="#FFF9FB" strokeWidth="2.4" />
              <path d="M 36 27 A 36 27 0 0 1 108 27 Z" fill="#F7CBC7" stroke="#FFF9FB" strokeWidth="2.4" />
              <circle cx="36" cy="40" r="2.8" fill="#FDE047" fillOpacity="0.7" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w4-scallop-fan)" />
          {/* Plush Circular Scalloped Orchid-Gold Velvet Center Rug */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="6" cy="9" rx="276" ry="188" fill="#500724" fillOpacity="0.2" />
            <ellipse cx="0" cy="0" rx="274" ry="186" fill="#B45309" />
            <ellipse cx="0" cy="0" rx="260" ry="174" fill="#D97706" />
            <ellipse
              cx="0"
              cy="0"
              rx="244"
              ry="162"
              fill="none"
              stroke="#FEF9C3"
              strokeOpacity="0.55"
              strokeWidth="4"
              strokeDasharray="6 8"
            />
            <ellipse cx="0" cy="0" rx="188" ry="122" fill="#9D174D" fillOpacity="0.88" />
            <ellipse
              cx="0"
              cy="0"
              rx="172"
              ry="110"
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.48"
              strokeWidth="2"
            />
          </g>
        </g>
      );
    }

    // WORLD 5: Coastal Cantina Express
    if (w === 5) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w5-driftwood-base" width="120" height="140" patternUnits="userSpaceOnUse">
                <rect width="120" height="140" fill="#E5CFAA" />
                <rect x="1" y="0" width="38" height="92" fill="#EAD6B4" />
                <rect x="41" y="0" width="38" height="58" fill="#D9BF96" />
                <rect x="81" y="0" width="38" height="118" fill="#F0DFC2" />
                <rect x="1" y="94" width="38" height="46" fill="#DEC49A" />
                <rect x="41" y="60" width="38" height="80" fill="#EAD6B4" />
                <line x1="40" y1="0" x2="40" y2="140" stroke="#9A7D56" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="80" y1="0" x2="80" y2="140" stroke="#9A7D56" strokeOpacity="0.42" strokeWidth="2" />
                <line x1="120" y1="0" x2="120" y2="140" stroke="#9A7D56" strokeOpacity="0.42" strokeWidth="2" />
                <circle cx="8" cy="14" r="1.5" fill="#7C5E3C" fillOpacity="0.45" />
                <circle cx="32" cy="14" r="1.5" fill="#7C5E3C" fillOpacity="0.45" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w5-driftwood-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern
              id="w5-deck-upgrade"
              width="120"
              height="52"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-14)"
            >
              <rect width="120" height="52" fill="#E5CFAA" />
              <rect x="0" y="2" width="120" height="22" fill="#F3E4CA" />
              <rect x="0" y="28" width="120" height="22" fill="#D8BE95" />
              <line x1="0" y1="26" x2="120" y2="26" stroke="#9A7D56" strokeOpacity="0.52" strokeWidth="1.8" />
              <line x1="56" y1="0" x2="56" y2="26" stroke="#9A7D56" strokeOpacity="0.45" strokeWidth="1.8" />
              <line x1="104" y1="26" x2="104" y2="52" stroke="#9A7D56" strokeOpacity="0.45" strokeWidth="1.8" />
              <circle cx="62" cy="13" r="1.6" fill="#0E7490" fillOpacity="0.45" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w5-deck-upgrade)" />
          {/* Grand Woven Coastal Striped Dhurrie Rug in Center */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <rect x="-276" y="-176" width="560" height="360" rx="22" fill="#0F1E2E" fillOpacity="0.18" />
            <rect x="-280" y="-180" width="560" height="360" rx="22" fill="#FFFBEB" />
            <rect x="-266" y="-166" width="532" height="332" rx="16" fill="#0E7490" />
            {[-120, -60, 0, 60, 120].map((sy, idx) => (
              <rect
                key={idx}
                x="-266"
                y={sy - 14}
                width="532"
                height="28"
                fill={idx % 2 === 0 ? '#E11D48' : '#F3E4CA'}
                fillOpacity={idx % 2 === 0 ? 0.72 : 0.45}
              />
            ))}
            <circle cx="0" cy="0" r="44" fill="#FFFBEB" fillOpacity="0.88" />
            <path d="M 0 -30 L 8 -8 L 30 0 L 8 8 L 0 30 L -8 8 L -30 0 L -8 -8 Z" fill="#0E7490" />
          </g>
        </g>
      );
    }

    // WORLD 6: Downtown Studio & Tapas
    if (w === 6) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w6-concrete-base" width="152" height="100" patternUnits="userSpaceOnUse">
                <rect width="152" height="100" fill="#D9C5B2" />
                <rect x="2" y="2" width="72" height="46" fill="#E2D2C1" />
                <rect x="78" y="2" width="72" height="46" fill="#D3BEB0" />
                <rect x="-34" y="52" width="72" height="46" fill="#D3BEB0" />
                <rect x="42" y="52" width="72" height="46" fill="#E4D5C5" />
                <rect x="118" y="52" width="72" height="46" fill="#D9C5B2" />
                <line x1="0" y1="50" x2="152" y2="50" stroke="#9E8775" strokeOpacity="0.35" strokeWidth="1.6" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w6-concrete-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w6-terrazzo-up" width="108" height="82" patternUnits="userSpaceOnUse">
              <rect width="108" height="82" fill="#E4D4C3" />
              <line x1="0" y1="0" x2="108" y2="0" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.8" />
              <line x1="0" y1="0" x2="0" y2="82" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.8" />
              <polygon points="18,14 28,18 22,26" fill="#0F766E" fillOpacity="0.52" />
              <polygon points="60,22 72,18 67,31" fill="#3F3F46" fillOpacity="0.46" />
              <polygon points="82,52 94,56 85,64" fill="#4F46E5" fillOpacity="0.42" />
              <polygon points="32,58 42,50 45,64" fill="#D97706" fillOpacity="0.48" />
              <circle cx="50" cy="46" r="2.6" fill="#14B8A6" fillOpacity="0.5" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w6-terrazzo-up)" />
          {/* Organic Mid-Century Modernist Kidney Studio Carpet */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <path
              d="M -255 -95 C -275 -175 -135 -195 0 -175 C 145 -155 290 -180 285 -65 C 280 50 265 180 120 185 C -25 190 -90 140 -195 160 C -285 178 -235 -15 -255 -95 Z"
              fill="#19161D"
              fillOpacity="0.2"
              transform="translate(6, 8)"
            />
            <path
              d="M -255 -95 C -275 -175 -135 -195 0 -175 C 145 -155 290 -180 285 -65 C 280 50 265 180 120 185 C -25 190 -90 140 -195 160 C -285 178 -235 -15 -255 -95 Z"
              fill="#0F766E"
            />
            <ellipse cx="-85" cy="-40" rx="115" ry="74" fill="#14B8A6" fillOpacity="0.6" />
            <circle cx="120" cy="35" r="78" fill="#E4D4C3" fillOpacity="0.42" />
            <rect x="-40" y="-12" width="190" height="22" rx="11" fill="#FDE68A" fillOpacity="0.48" />
          </g>
        </g>
      );
    }

    // WORLD 7: Botanical Invernadero
    if (w === 7) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w7-flagstone-base" width="108" height="80" patternUnits="userSpaceOnUse">
                <rect width="108" height="80" fill="#B8C59B" />
                <path d="M 4 8 L 48 4 L 52 38 L 6 42 Z" fill="#F3F4E4" />
                <path d="M 56 5 L 103 10 L 99 45 L 56 38 Z" fill="#DCE2C8" />
                <path d="M 8 46 L 64 43 L 68 76 L 4 74 Z" fill="#DCE2C8" />
                <path d="M 72 48 L 104 50 L 102 77 L 73 75 Z" fill="#F3F4E4" />
                <ellipse cx="52" cy="41" rx="3.4" ry="2" fill="#4D7C0F" fillOpacity="0.45" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w7-flagstone-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w7-basketweave-up" width="80" height="80" patternUnits="userSpaceOnUse">
              <rect width="80" height="80" fill="#A6B889" />
              <rect x="2" y="2" width="36" height="17" rx="2" fill="#F3F4E4" />
              <rect x="2" y="21" width="36" height="17" rx="2" fill="#E3E9D2" />
              <rect x="42" y="2" width="17" height="36" rx="2" fill="#CED8B6" />
              <rect x="61" y="2" width="17" height="36" rx="2" fill="#F3F4E4" />
              <rect x="2" y="42" width="17" height="36" rx="2" fill="#CED8B6" />
              <rect x="21" y="42" width="17" height="36" rx="2" fill="#F3F4E4" />
              <rect x="42" y="42" width="36" height="17" rx="2" fill="#F3F4E4" />
              <rect x="42" y="61" width="36" height="17" rx="2" fill="#E3E9D2" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w7-basketweave-up)" />
          {/* Grand Oval Botanical Tapestry Carpet */}
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="6" cy="9" rx="294" ry="196" fill="#132018" fillOpacity="0.2" />
            <ellipse cx="0" cy="0" rx="292" ry="194" fill="#881337" />
            <ellipse cx="0" cy="0" rx="276" ry="180" fill="#BE185D" />
            <ellipse
              cx="0"
              cy="0"
              rx="258"
              ry="166"
              fill="none"
              stroke="#FCE7F3"
              strokeOpacity="0.58"
              strokeWidth="3"
              strokeDasharray="12 6"
            />
            <ellipse cx="0" cy="0" rx="188" ry="120" fill="#FCE7F3" fillOpacity="0.16" />
            <g fill="#FBCFE8" fillOpacity="0.34">
              <path d="M 0 -46 C 20 -24 20 0 0 0 C -20 0 -20 -24 0 -46 Z" />
              <path d="M 46 0 C 24 20 0 20 0 0 C 0 -20 24 -20 46 0 Z" />
              <path d="M 0 46 C -20 24 -20 0 0 0 C 20 0 20 24 0 46 Z" />
              <path d="M -46 0 C -24 -20 0 -20 0 0 C 0 20 -24 20 -46 0 Z" />
            </g>
          </g>
        </g>
      );
    }

    // WORLD 9: Amber Night-Market Plaza
    if (w === 9) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w9-cobble-base" width="84" height="64" patternUnits="userSpaceOnUse">
                <rect width="84" height="64" fill="#B5844E" />
                <rect x="2" y="2" width="38" height="28" rx="6" fill="#F2D8B3" />
                <rect x="44" y="2" width="38" height="28" rx="6" fill="#C79B63" />
                <rect x="20" y="34" width="42" height="28" rx="6" fill="#F2D8B3" />
                <rect x="-18" y="34" width="34" height="28" rx="6" fill="#C79B63" />
                <rect x="66" y="34" width="34" height="28" rx="6" fill="#C79B63" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w9-cobble-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w9-lantern-up" width="84" height="64" patternUnits="userSpaceOnUse">
              <rect width="84" height="64" fill="#A6743D" />
              <polygon points="42,2 82,32 42,62 2,32" fill="#F2D8B3" />
              <circle cx="42" cy="32" r="8" fill="#EA580C" fillOpacity="0.24" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w9-lantern-up)" />
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="6" cy="9" rx="292" ry="194" fill="#19130D" fillOpacity="0.22" />
            <ellipse cx="0" cy="0" rx="290" ry="192" fill="#7C2D12" />
            <ellipse cx="0" cy="0" rx="272" ry="178" fill="#C2410C" />
            <ellipse cx="0" cy="0" rx="250" ry="162" fill="none" stroke="#FDE68A" strokeOpacity="0.58" strokeWidth="3" strokeDasharray="10 6" />
            <circle cx="0" cy="0" r="34" fill="#F59E0B" fillOpacity="0.32" />
          </g>
        </g>
      );
    }

    // WORLD 10: Sierra Timber Chalet
    if (w === 10) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w10-plank-base" width="120" height="48" patternUnits="userSpaceOnUse">
                <rect width="120" height="48" fill="#9A6C42" />
                <rect x="1" y="1" width="118" height="22" rx="2" fill="#DFB992" />
                <rect x="1" y="25" width="58" height="22" rx="2" fill="#C89D72" />
                <rect x="61" y="25" width="58" height="22" rx="2" fill="#DFB992" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w10-plank-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w10-parquet-up" width="80" height="80" patternUnits="userSpaceOnUse">
              <rect width="80" height="80" fill="#B08256" />
              <rect x="2" y="2" width="36" height="36" fill="#DFB992" />
              <rect x="42" y="42" width="36" height="36" fill="#DFB992" />
              <path d="M 4 20 L 36 20 M 44 60 L 76 60" stroke="#785535" strokeOpacity="0.2" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w10-parquet-up)" />
          <g transform="translate(670, 405)" pointerEvents="none">
            <rect x="-284" y="-184" width="568" height="368" rx="28" fill="#064E3B" />
            <rect x="-268" y="-168" width="536" height="336" rx="20" fill="#047857" stroke="#FEF3C7" strokeOpacity="0.6" strokeWidth="3" />
            <ellipse cx="0" cy="0" rx="88" ry="56" fill="#10B981" fillOpacity="0.28" />
          </g>
        </g>
      );
    }

    // WORLD 11: San Sebastián Harbor Terrace
    if (w === 11) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w11-terrazzo-base" width="76" height="76" patternUnits="userSpaceOnUse">
                <rect width="76" height="76" fill="#BCCCD8" />
                <rect x="2" y="2" width="72" height="72" rx="6" fill="#F1F6FA" />
                <polygon points="38,14 62,38 38,62 14,38" fill="#D9E4EC" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w11-terrazzo-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w11-compass-up" width="88" height="88" patternUnits="userSpaceOnUse">
              <rect width="88" height="88" fill="#D9E4EC" />
              <polygon points="44,4 84,44 44,84 4,44" fill="#F1F6FA" stroke="#93C5FD" strokeWidth="1.2" />
              <circle cx="44" cy="44" r="5" fill="#3B82F6" fillOpacity="0.25" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w11-compass-up)" />
          <g transform="translate(670, 405)" pointerEvents="none">
            <ellipse cx="0" cy="0" rx="288" ry="188" fill="#312E81" />
            <ellipse cx="0" cy="0" rx="270" ry="174" fill="#4338CA" />
            <ellipse cx="0" cy="0" rx="250" ry="158" fill="none" stroke="#E0E7FF" strokeOpacity="0.65" strokeWidth="3" strokeDasharray="12 6" />
          </g>
        </g>
      );
    }

    // WORLD 12: Gran Plaza Real Salón (and World 8 fallback)
    if (w === 12) {
      if (!isFloorUpgraded) {
        return (
          <g>
            <defs>
              <pattern id="w12-plaza-base" width="88" height="68" patternUnits="userSpaceOnUse">
                <rect width="88" height="68" fill="#FFF8EB" />
                <polygon points="44,0 88,34 44,68 0,34" fill="#DAC6A4" />
                <circle cx="44" cy="34" r="4" fill="#C026D3" fillOpacity="0.18" />
              </pattern>
            </defs>
            <rect x="0" y="70" width="1200" height="740" fill="url(#w12-plaza-base)" />
          </g>
        );
      }
      return (
        <g>
          <defs>
            <pattern id="w12-imperial-up" width="88" height="68" patternUnits="userSpaceOnUse">
              <rect width="88" height="68" fill="#FFF8EB" />
              <polygon points="44,2 86,34 44,66 2,34" fill="#DAC6A4" stroke="#FACC15" strokeOpacity="0.55" strokeWidth="1.6" />
              <path d="M 44 21 L 47 31 L 57 34 L 47 37 L 44 47 L 41 37 L 31 34 L 41 31 Z" fill="#A21CAF" fillOpacity="0.35" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w12-imperial-up)" />
          <g transform="translate(670, 405)" pointerEvents="none">
            <rect x="-300" y="-195" width="600" height="390" rx="26" fill="#701A75" />
            <rect x="-284" y="-179" width="568" height="358" rx="18" fill="#A21CAF" stroke="#FEF08A" strokeOpacity="0.78" strokeWidth="3.5" />
            <path d="M 0 -54 L 14 -14 L 54 0 L 14 14 L 0 54 L -14 14 L -54 0 L -14 -14 Z" fill="#FEF08A" fillOpacity="0.4" />
          </g>
        </g>
      );
    }

    // WORLD 8: Gran Gala Rooftop Bistro
    if (!isFloorUpgraded) {
      return (
        <g>
          <defs>
            <pattern id="w8-marble-base" width="88" height="68" patternUnits="userSpaceOnUse">
              <rect width="88" height="68" fill="#F7EBD5" />
              <polygon points="44,0 88,34 44,68 0,34" fill="#DBC39B" />
              <path d="M 18 26 L 34 38 M 54 22 L 70 30" stroke="#FFFDF7" strokeOpacity="0.4" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect x="0" y="70" width="1200" height="740" fill="url(#w8-marble-base)" />
        </g>
      );
    }

    return (
      <g>
        <defs>
          <pattern id="w8-gala-up" width="88" height="68" patternUnits="userSpaceOnUse">
            <rect width="88" height="68" fill="#F7EBD5" />
            <polygon
              points="44,2 86,34 44,66 2,34"
              fill="#D4B88C"
              stroke="#FACC15"
              strokeOpacity="0.48"
              strokeWidth="1.6"
            />
            <path
              d="M 44 21 L 47 31 L 57 34 L 47 37 L 44 47 L 41 37 L 31 34 L 41 31 Z"
              fill="#F59E0B"
              fillOpacity="0.52"
            />
            <circle cx="44" cy="34" r="2.4" fill="#FEF08A" />
          </pattern>
        </defs>
        <rect x="0" y="70" width="1200" height="740" fill="url(#w8-gala-up)" />
        {/* Grand Royal Gala Crimson & Bullion Banquet Center Carpet */}
        <g transform="translate(670, 405)" pointerEvents="none">
          <rect x="-296" y="-190" width="600" height="390" rx="26" fill="#120C1C" fillOpacity="0.25" />
          <rect x="-300" y="-195" width="600" height="390" rx="26" fill="#7F1D1D" />
          <rect
            x="-284"
            y="-179"
            width="568"
            height="358"
            rx="18"
            fill="#B91C1C"
            stroke="#FDE047"
            strokeOpacity="0.72"
            strokeWidth="3.5"
          />
          <rect
            x="-266"
            y="-161"
            width="532"
            height="322"
            rx="12"
            fill="none"
            stroke="#FDE047"
            strokeOpacity="0.4"
            strokeWidth="1.6"
            strokeDasharray="10 6"
          />
          <path
            d="M 0 -52 L 13 -13 L 52 0 L 13 13 L 0 52 L -13 13 L -52 0 L -13 -13 Z"
            fill="#FDE047"
            fillOpacity="0.34"
          />
        </g>
      </g>
    );
  };

  return (
    <g>
      {renderBaseOrUpgraded()}
      {/* N-1 -> N Starting Diff Golden Perimeter Flash When Floor Upgrades on Lv 7 */}
      {highlightUpgrade && (
        <g pointerEvents="none">
          <polygon
            points="41,78 1138,78 1151,794 20,794"
            fill="#FDE047"
            fillOpacity="0.12"
            stroke="#FDE047"
            strokeWidth="6"
          />
          <ellipse
            cx="670"
            cy="405"
            rx="295"
            ry="198"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="4.5"
            strokeDasharray="14 8"
          />
        </g>
      )}
    </g>
  );
};

/**
 * 8 World-Specific Host Carpets — Custom Non-Rectangular Shapes, Textures & Lv 3+ Upgrades!
 * Shapes stay neatly in x: 10..214, y: 82..736 so bottom entrance door stays unobstructed.
 */
export const HostCarpetArtSVG: React.FC<{
  worldTheme: WorldThemePalette;
  isCarpetUpgraded: boolean;
  highlightUpgrade?: boolean;
}> = ({ worldTheme, isCarpetUpgraded, highlightUpgrade = false }) => {
  const w = worldTheme.worldNumber;
  const slotCenters = [184, 280, 376, 472, 568, 664];

  // Pick custom silhouette path per world (border path + inner path)
  const renderCarpetByWorld = () => {
    // WORLD 1: Rounded Stadium-Pill Kilim Runner with Pinched Waist Notches & Corner Tassels
    if (w === 1) {
      const outerPath =
        'M 64 88 L 160 88 Q 204 88 206 132 L 204 242 Q 192 256 204 270 L 202 370 Q 190 384 202 398 L 200 498 Q 188 512 200 526 L 198 688 Q 196 728 154 728 L 58 728 Q 16 728 16 688 L 20 526 Q 32 512 20 498 L 22 398 Q 34 384 22 370 L 24 270 Q 36 256 24 242 L 22 132 Q 24 88 64 88 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-1">
              <path d={outerPath} />
            </clipPath>
          </defs>
          <path d={outerPath} fill="#2B1106" fillOpacity="0.22" transform="translate(4, 5)" />
          <path d={outerPath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-1)">
            <rect x="26" y="96" width="172" height="624" rx="34" fill={worldTheme.carpetOuter} />
            <rect x="34" y="104" width="156" height="608" rx="28" fill={worldTheme.carpetInner} />
            {/* Woven herringbone weft stripes */}
            {Array.from({ length: 34 }, (_, i) => (
              <line
                key={i}
                x1="28"
                y1={108 + i * 18}
                x2="196"
                y2={116 + i * 18}
                stroke="#FFFDF7"
                strokeOpacity="0.06"
                strokeWidth="2"
              />
            ))}
            {isCarpetUpgraded && (
              <g>
                <rect
                  x="40"
                  y="110"
                  width="144"
                  height="596"
                  rx="24"
                  fill="none"
                  stroke="#FDE68A"
                  strokeOpacity="0.48"
                  strokeWidth="2.8"
                  strokeDasharray="10 5"
                />
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`}>
                    <polygon points="0,-24 28,0 0,24 -28,0" fill="#F7BA55" fillOpacity="0.22" />
                    <polygon points="0,-12 14,0 0,12 -14,0" fill="#FDE68A" fillOpacity="0.28" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {/* Braided Corner Tassels */}
          {[
            { tx: 34, ty: 94 },
            { tx: 192, ty: 94 },
            { tx: 28, ty: 722 },
            { tx: 186, ty: 722 },
          ].map((t, idx) => (
            <g key={idx} transform={`translate(${t.tx}, ${t.ty})`}>
              <circle cx="0" cy="0" r="5" fill={worldTheme.carpetFringe} />
              <circle cx="0" cy="0" r="2.2" fill={worldTheme.carpetBorder} />
            </g>
          ))}
          {highlightUpgrade && (
            <path d={outerPath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 2: Scalloped Moorish Arch-Lobe Runner
    if (w === 2) {
      const lobePath =
        'M 112 80 Q 170 86 196 122 Q 214 164 202 204 Q 214 252 198 292 Q 214 342 198 386 Q 214 436 198 480 Q 214 530 198 574 Q 210 624 192 674 Q 168 722 112 730 Q 56 722 32 674 Q 14 624 26 574 Q 10 530 26 480 Q 10 436 26 386 Q 10 342 26 292 Q 10 252 22 204 Q 10 164 28 122 Q 54 86 112 80 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-2">
              <path d={lobePath} />
            </clipPath>
          </defs>
          <path d={lobePath} fill="#0F172A" fillOpacity="0.24" transform="translate(4, 5)" />
          <path d={lobePath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-2)">
            <path d={lobePath} transform="translate(112, 405) scale(0.92, 0.96) translate(-112, -405)" fill={worldTheme.carpetOuter} />
            <path d={lobePath} transform="translate(112, 405) scale(0.84, 0.92) translate(-112, -405)" fill={worldTheme.carpetInner} />
            {isCarpetUpgraded && (
              <g>
                <path
                  d={lobePath}
                  transform="translate(112, 405) scale(0.86, 0.93) translate(-112, -405)"
                  fill="none"
                  stroke="#FEF3C7"
                  strokeOpacity="0.58"
                  strokeWidth="3"
                />
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`} fill="#FEF3C7" fillOpacity="0.26">
                    <rect x="-15" y="-15" width="30" height="30" />
                    <rect x="-15" y="-15" width="30" height="30" transform="rotate(45)" />
                    <circle cx="0" cy="0" r="6" fill="#F59E0B" fillOpacity="0.45" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {highlightUpgrade && (
            <path d={lobePath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 3: Stepped Art-Deco Octagonal Velvet Runner + Brass Stair Rods
    if (w === 3) {
      const octPath =
        'M 48 86 L 176 86 L 204 114 L 204 236 L 194 246 L 194 268 L 204 278 L 204 366 L 194 376 L 194 398 L 204 408 L 204 496 L 194 506 L 194 528 L 204 538 L 200 698 L 172 728 L 44 728 L 16 698 L 18 538 L 28 528 L 28 506 L 18 496 L 18 408 L 28 398 L 28 376 L 18 366 L 18 278 L 28 268 L 28 246 L 18 236 L 20 114 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-3">
              <path d={octPath} />
            </clipPath>
          </defs>
          <path d={octPath} fill="#140A05" fillOpacity="0.26" transform="translate(4, 5)" />
          <path d={octPath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-3)">
            <rect x="25" y="94" width="174" height="626" fill={worldTheme.carpetOuter} />
            <rect x="33" y="102" width="158" height="610" fill={worldTheme.carpetInner} />
            {/* Plush Velvet Sheen Vertical Bands */}
            <rect x="52" y="100" width="22" height="616" fill="#FFFFFF" fillOpacity="0.06" />
            <rect x="148" y="100" width="18" height="616" fill="#000000" fillOpacity="0.08" />
            {isCarpetUpgraded && (
              <g>
                <rect
                  x="39"
                  y="108"
                  width="146"
                  height="598"
                  fill="none"
                  stroke="#FCD34D"
                  strokeOpacity="0.54"
                  strokeWidth="2.4"
                />
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`} stroke="#FCD34D" strokeOpacity="0.38" fill="none">
                    <circle cx="0" cy="0" r="18" strokeWidth="1.8" />
                    <path d="M -18 0 L 18 0 M 0 -18 L 0 18 M -13 -13 L 13 13 M -13 13 L 13 -13" strokeWidth="1.2" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {/* Gleaming Brass Stair-Rod Divider Bars */}
          {[232, 328, 424, 520, 616].map((ry) => (
            <g key={ry} transform={`translate(112, ${ry})`}>
              <rect x="-86" y="-2.5" width="172" height="5" rx="2.5" fill="#B45309" />
              <rect x="-86" y="-3.5" width="172" height="3.6" rx="1.8" fill="#FDE047" />
              <circle cx="-86" cy="-1.5" r="4" fill="#FCD34D" />
              <circle cx="86" cy="-1.5" r="4" fill="#FCD34D" />
            </g>
          ))}
          {highlightUpgrade && (
            <path d={octPath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 4: Linked Petal-Cloud Organic Curvy Velvet Runner
    if (w === 4) {
      const cloudPath =
        'M 112 84 C 175 84 206 112 204 166 C 202 214 186 238 186 258 C 186 278 206 300 204 334 C 202 368 186 382 186 398 C 186 414 206 436 204 470 C 202 504 186 518 186 534 C 186 550 206 574 202 622 C 198 686 172 728 112 728 C 52 728 24 686 20 622 C 16 574 36 550 36 534 C 36 518 20 504 18 470 C 16 436 36 414 36 398 C 36 382 20 368 18 334 C 16 300 36 278 36 258 C 36 238 20 214 18 166 C 16 112 49 84 112 84 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-4">
              <path d={cloudPath} />
            </clipPath>
          </defs>
          <path d={cloudPath} fill="#271226" fillOpacity="0.24" transform="translate(4, 5)" />
          <path d={cloudPath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-4)">
            <path d={cloudPath} transform="translate(112, 406) scale(0.92, 0.96) translate(-112, -406)" fill={worldTheme.carpetOuter} />
            <path d={cloudPath} transform="translate(112, 406) scale(0.84, 0.92) translate(-112, -406)" fill={worldTheme.carpetInner} />
            {isCarpetUpgraded && (
              <g>
                <path
                  d={cloudPath}
                  transform="translate(112, 406) scale(0.85, 0.93) translate(-112, -406)"
                  fill="none"
                  stroke="#FEF9C3"
                  strokeOpacity="0.52"
                  strokeWidth="2.8"
                  strokeDasharray="6 6"
                />
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`} fill="#FFF9FB" fillOpacity="0.28">
                    <circle cx="0" cy="-10" r="7" />
                    <circle cx="10" cy="0" r="7" />
                    <circle cx="0" cy="10" r="7" />
                    <circle cx="-10" cy="0" r="7" />
                    <circle cx="0" cy="0" r="4.5" fill="#FDE047" fillOpacity="0.52" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {highlightUpgrade && (
            <path d={cloudPath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 5: Coiled Hemp-Rope Oval Coastal Mat
    if (w === 5) {
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-5">
              <rect x="22" y="92" width="180" height="630" rx="88" />
            </clipPath>
          </defs>
          {/* Soft Shadow */}
          <rect x="20" y="90" width="192" height="644" rx="94" fill="#0F1E2E" fillOpacity="0.22" />
          {/* Coiled Rope Outer Rim */}
          <rect x="14" y="84" width="196" height="646" rx="96" fill="#D5BA90" />
          <rect
            x="17"
            y="87"
            width="190"
            height="640"
            rx="93"
            fill="none"
            stroke="#9A7D56"
            strokeWidth="6"
            strokeDasharray="9 5"
          />
          <g clipPath="url(#carpetClip-5)">
            <rect x="22" y="92" width="180" height="630" rx="88" fill={worldTheme.carpetOuter} />
            <rect x="30" y="100" width="164" height="614" rx="80" fill={worldTheme.carpetInner} />
            {/* Horizontal Woven Reed-Mat Ribs */}
            {Array.from({ length: 42 }, (_, i) => (
              <line
                key={i}
                x1="24"
                y1={104 + i * 15}
                x2="200"
                y2={104 + i * 15}
                stroke="#FFFBEB"
                strokeOpacity="0.08"
                strokeWidth="2"
              />
            ))}
            {isCarpetUpgraded && (
              <g>
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(112, ${cy})`}>
                    <rect x="-82" y="-12" width="164" height="6" fill="#FFFBEB" fillOpacity="0.32" />
                    <rect x="-82" y="6" width="164" height="6" fill="#FFFBEB" fillOpacity="0.32" />
                    <path
                      d="M -38 0 Q -18 -9 0 0 T 38 0"
                      fill="none"
                      stroke="#FFFBEB"
                      strokeOpacity="0.45"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>
            )}
          </g>
          {highlightUpgrade && (
            <rect
              x="14"
              y="84"
              width="196"
              height="646"
              rx="96"
              fill="none"
              stroke="#FDE047"
              strokeWidth="5"
            />
          )}
        </g>
      );
    }

    // WORLD 6: Asymmetric Chamfered Modernist Bouclé Runner (No Fringe!)
    if (w === 6) {
      const modPath = 'M 24 88 L 166 88 L 204 126 L 204 726 L 56 726 L 18 688 L 18 94 Z';
      return (
        <g>
          <defs>
            <clipPath id="carpetClip-6">
              <path d={modPath} />
            </clipPath>
          </defs>
          <path d={modPath} fill="#19161D" fillOpacity="0.24" transform="translate(4, 5)" />
          <path d={modPath} fill={worldTheme.carpetBorder} />
          <g clipPath="url(#carpetClip-6)">
            <rect x="18" y="88" width="186" height="638" fill={worldTheme.carpetOuter} />
            <rect x="26" y="96" width="152" height="622" fill={worldTheme.carpetInner} />
            {/* Bold Modernist Architectural Side Racing Stripe */}
            <rect x="178" y="88" width="16" height="638" fill="#99F6E4" fillOpacity="0.48" />
            {/* Diagonal Bouclé Twill Texture */}
            {Array.from({ length: 28 }, (_, i) => (
              <line
                key={i}
                x1="18"
                y1={100 + i * 24}
                x2="204"
                y2={70 + i * 24}
                stroke="#FFFFFF"
                strokeOpacity="0.06"
                strokeWidth="3"
              />
            ))}
            {isCarpetUpgraded && (
              <g>
                {slotCenters.map((cy, i) => (
                  <g key={i} transform={`translate(106, ${cy})`}>
                    <circle cx="-18" cy="0" r="14" fill="#FDE68A" fillOpacity="0.24" />
                    <rect x="4" y="-8" width="44" height="16" rx="8" fill="#115E59" fillOpacity="0.45" />
                  </g>
                ))}
              </g>
            )}
          </g>
          {highlightUpgrade && (
            <path d={modPath} fill="none" stroke="#FDE047" strokeWidth="5" />
          )}
        </g>
      );
    }

    // WORLD 7: Overlapping Botanical Stepping-Medallion Carpet (Zero Rectangle!)
    if (w === 7) {
      const discs = [118, 184, 280, 376, 472, 568, 664];
      return (
        <g>
          {/* Soft Drop Shadow Under All Overlapping Discs */}
          <g fill="#132018" fillOpacity="0.22" transform="translate(4, 5)">
            <rect x="86" y="114" width="56" height="556" rx="28" />
            {discs.map((cy, i) => (
              <ellipse key={`sh-${i}`} cx="112" cy={cy} rx={i === 0 ? 74 : 90} ry={i === 0 ? 40 : 48} />
            ))}
          </g>
          {/* Outer Rose-Moss Border Layer */}
          <g fill={worldTheme.carpetBorder}>
            <rect x="88" y="114" width="48" height="554" rx="24" />
            {discs.map((cy, i) => (
              <ellipse key={`bd-${i}`} cx="112" cy={cy} rx={i === 0 ? 74 : 90} ry={i === 0 ? 40 : 48} />
            ))}
          </g>
          {/* Plush Outer & Inner Tufted Discs */}
          <g fill={worldTheme.carpetOuter}>
            <rect x="94" y="120" width="36" height="542" rx="18" />
            {discs.map((cy, i) => (
              <ellipse key={`out-${i}`} cx="112" cy={cy} rx={i === 0 ? 66 : 82} ry={i === 0 ? 34 : 42} />
            ))}
          </g>
          <g fill={worldTheme.carpetInner}>
            {discs.map((cy, i) => (
              <ellipse key={`in-${i}`} cx="112" cy={cy} rx={i === 0 ? 56 : 72} ry={i === 0 ? 27 : 35} />
            ))}
          </g>
          {isCarpetUpgraded && (
            <g pointerEvents="none">
              {discs.map((cy, i) => (
                <g key={`mot-${i}`} transform={`translate(112, ${cy})`}>
                  <ellipse
                    cx="0"
                    cy="0"
                    rx={i === 0 ? 50 : 66}
                    ry={i === 0 ? 23 : 31}
                    fill="none"
                    stroke="#FCE7F3"
                    strokeOpacity="0.54"
                    strokeWidth="2.2"
                    strokeDasharray="7 5"
                  />
                  {i >= 1 && (
                    <g fill="#FCE7F3" fillOpacity="0.28">
                      <path d="M 0 -14 C 6 -7 6 0 0 0 C -6 0 -6 -7 0 -14 Z" />
                      <path d="M 14 0 C 7 6 0 6 0 0 C 0 -6 7 -6 14 0 Z" />
                      <path d="M 0 14 C -6 7 -6 0 0 0 C 6 0 6 7 0 14 Z" />
                      <path d="M -14 0 C -7 -6 0 -6 0 0 C 0 6 -7 6 -14 0 Z" />
                    </g>
                  )}
                </g>
              ))}
            </g>
          )}
          {highlightUpgrade && (
            <g fill="none" stroke="#FDE047" strokeWidth="4.5">
              {discs.map((cy, i) => (
                <ellipse key={`hl-${i}`} cx="112" cy={cy} rx={i === 0 ? 74 : 90} ry={i === 0 ? 40 : 48} />
              ))}
            </g>
          )}
        </g>
      );
    }

    // WORLD 9: Lantern-Arch Terracotta Runner
    if (w === 9) {
      const w9Path =
        'M 36 86 L 188 86 Q 208 130 198 190 Q 210 260 198 330 Q 210 405 198 480 Q 210 555 198 625 Q 208 690 186 728 L 38 728 Q 16 690 26 625 Q 14 555 26 480 Q 14 405 26 330 Q 14 260 26 190 Q 16 130 36 86 Z';
      return (
        <g>
          <path d={w9Path} fill="#19130D" fillOpacity="0.24" transform="translate(4, 5)" />
          <path d={w9Path} fill={worldTheme.carpetBorder} />
          <path d={w9Path} transform="translate(112, 407) scale(0.92, 0.97) translate(-112, -407)" fill={worldTheme.carpetOuter} />
          <path d={w9Path} transform="translate(112, 407) scale(0.84, 0.94) translate(-112, -407)" fill={worldTheme.carpetInner} />
          {isCarpetUpgraded && slotCenters.map((cy, i) => (
            <circle key={i} cx="112" cy={cy} r="14" fill="none" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="2.4" />
          ))}
          {highlightUpgrade && <path d={w9Path} fill="none" stroke="#FDE047" strokeWidth="5" />}
        </g>
      );
    }

    // WORLD 10: Sierra Pine Chevron Runner
    if (w === 10) {
      return (
        <g>
          <rect x="20" y="88" width="184" height="638" rx="18" fill="#121B1A" fillOpacity="0.24" transform="translate(4, 5)" />
          <rect x="20" y="88" width="184" height="638" rx="18" fill={worldTheme.carpetBorder} />
          <rect x="28" y="96" width="168" height="622" rx="14" fill={worldTheme.carpetOuter} />
          <rect x="36" y="104" width="152" height="606" rx="10" fill={worldTheme.carpetInner} />
          {isCarpetUpgraded && slotCenters.map((cy, i) => (
            <polygon key={i} points={`112,${cy - 18} 136,${cy} 112,${cy + 18} 88,${cy}`} fill="#FEF3C7" fillOpacity="0.26" />
          ))}
          {highlightUpgrade && <rect x="20" y="88" width="184" height="638" rx="18" fill="none" stroke="#FDE047" strokeWidth="5" />}
        </g>
      );
    }

    // WORLD 11: Harbor Wave Runner
    if (w === 11) {
      return (
        <g>
          <rect x="20" y="88" width="184" height="638" rx="88" fill="#0D1726" fillOpacity="0.24" transform="translate(4, 5)" />
          <rect x="20" y="88" width="184" height="638" rx="88" fill={worldTheme.carpetBorder} />
          <rect x="28" y="96" width="168" height="622" rx="80" fill={worldTheme.carpetOuter} />
          <rect x="36" y="104" width="152" height="606" rx="72" fill={worldTheme.carpetInner} />
          {isCarpetUpgraded && slotCenters.map((cy, i) => (
            <path key={i} d={`M 54 ${cy} Q 83 ${cy - 10} 112 ${cy} T 170 ${cy}`} fill="none" stroke="#E0E7FF" strokeOpacity="0.55" strokeWidth="2.8" />
          ))}
          {highlightUpgrade && <rect x="20" y="88" width="184" height="638" rx="88" fill="none" stroke="#FDE047" strokeWidth="5" />}
        </g>
      );
    }

    // WORLD 8 & 12: Baroque Royal Gala Scroll Carpet with Gold Corner Finials
    const galaPath =
      'M 12 82 Q 112 96 212 82 Q 198 124 202 220 L 200 598 Q 198 692 210 732 Q 112 716 12 732 Q 24 692 24 598 L 24 220 Q 26 124 12 82 Z';
    return (
      <g>
        <defs>
          <clipPath id="carpetClip-8">
            <path d={galaPath} />
          </clipPath>
        </defs>
        <path d={galaPath} fill="#120C1C" fillOpacity="0.26" transform="translate(4, 5)" />
        <path d={galaPath} fill={worldTheme.carpetBorder} />
        <g clipPath="url(#carpetClip-8)">
          <path d={galaPath} transform="translate(112, 407) scale(0.92, 0.97) translate(-112, -407)" fill={worldTheme.carpetOuter} />
          <path d={galaPath} transform="translate(112, 407) scale(0.84, 0.94) translate(-112, -407)" fill={worldTheme.carpetInner} />
          {/* Royal Silk Diagonal Sheen */}
          <rect x="48" y="90" width="28" height="634" fill="#FFFFFF" fillOpacity="0.06" />
          <rect x="148" y="90" width="20" height="634" fill="#000000" fillOpacity="0.08" />
          {isCarpetUpgraded && (
            <g>
              <path
                d={galaPath}
                transform="translate(112, 407) scale(0.85, 0.945) translate(-112, -407)"
                fill="none"
                stroke="#FDE047"
                strokeOpacity="0.68"
                strokeWidth="3"
              />
              {slotCenters.map((cy, i) => (
                <g key={i} transform={`translate(112, ${cy})`} fill="#FDE047" fillOpacity="0.38">
                  <path d="M 0 -18 L 4.5 -4.5 L 18 0 L 4.5 4.5 L 0 18 L -4.5 4.5 L -18 0 L -4.5 -4.5 Z" />
                  <circle cx="0" cy="0" r="3.5" fill="#FFFBEB" fillOpacity="0.65" />
                </g>
              ))}
            </g>
          )}
        </g>
        {/* Brass Gala Corner Stanchion Orbs */}
        {[
          { gx: 14, gy: 84 },
          { gx: 210, gy: 84 },
          { gx: 14, gy: 730 },
          { gx: 208, gy: 730 },
        ].map((gPt, idx) => (
          <g key={idx} transform={`translate(${gPt.gx}, ${gPt.gy})`}>
            <circle cx="0" cy="0" r="6" fill="#B45309" />
            <circle cx="-0.6" cy="-0.8" r="5" fill="#FACC15" />
          </g>
        ))}
        {highlightUpgrade && (
          <path d={galaPath} fill="none" stroke="#FDE047" strokeWidth="5" />
        )}
      </g>
    );
  };

  return <g pointerEvents="none">{renderCarpetByWorld()}</g>;
};

/**
 * 8 World-Specific Back Wall Windows (+ Lv 5+ Upgraded Architectural Details)
 */
export const WorldWindowArtSVG: React.FC<{
  wx: number;
  worldTheme: WorldThemePalette;
  isDecorUpgraded: boolean;
  highlightUpgrade?: boolean;
}> = ({ wx, worldTheme, isDecorUpgraded, highlightUpgrade = false }) => {
  const style = worldTheme.windowStyle;

  if (style === 'porthole') {
    return (
      <g>
        {highlightUpgrade && (
          <rect
            x={wx + 18}
            y="10"
            width="134"
            height="58"
            rx="24"
            fill="#FDE047"
            fillOpacity="0.22"
            stroke="#FDE047"
            strokeWidth="3"
          />
        )}
        {[wx + 48, wx + 122].map((cx, pIdx) => (
          <g key={pIdx}>
            {/* Thick Brass & Oak Maritime Porthole Rim */}
            <circle cx={cx} cy="39" r="24" fill={worldTheme.windowFrame} />
            <circle cx={cx} cy="38" r="22" fill={worldTheme.shutterDark} />
            <circle cx={cx} cy="38" r="17.5" fill="url(#windowSkyGrad)" />
            {/* Sea Horizon + Specular Glass Glint */}
            <path d={`M ${cx - 17} 41 Q ${cx} 38 ${cx + 17} 41 A 17.5 17.5 0 0 1 ${cx - 17} 41 Z`} fill="#0284C7" fillOpacity="0.38" />
            <polygon points={`${cx - 10},24 ${cx - 2},24 ${cx - 12},48 ${cx - 16},44`} fill="#FFFFFF" fillOpacity="0.38" />
            {/* Brass Cross Mullion & Rim Rivets */}
            <rect x={cx - 1.8} y="20.5" width="3.6" height="35" fill={worldTheme.shutterLight} />
            <rect x={cx - 17.5} y="36.2" width="35" height="3.6" fill={worldTheme.shutterLight} />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={deg}
                  cx={cx + Math.cos(rad) * 20}
                  cy={38 + Math.sin(rad) * 20}
                  r="1.4"
                  fill="#FDE68A"
                />
              );
            })}
          </g>
        ))}
        {/* Lv 5+ Decorative Coastal Rope Swag & Brass Lantern Between Portholes */}
        {isDecorUpgraded && (
          <g>
            <path
              d={`M ${wx + 24} 58 Q ${wx + 85} 68 ${wx + 146} 58`}
              fill="none"
              stroke="#E5CFAA"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <rect x={wx + 80} y="24" width="10" height="16" rx="3" fill="#F59E0B" />
            <rect x={wx + 82} y="27" width="6" height="10" rx="1.5" fill="#FEF08A" />
          </g>
        )}
      </g>
    );
  }

  const rxFrame =
    style === 'arched' || style === 'greenhouse' ? 22 : style === 'loft' ? 3 : 10;
  const rxGlass =
    style === 'arched' || style === 'greenhouse' ? 18 : style === 'loft' ? 2 : 6;

  return (
    <g>
      {highlightUpgrade && (
        <rect
          x={wx - 16}
          y="9"
          width="202"
          height="58"
          rx={rxFrame + 4}
          fill="#FDE047"
          fillOpacity="0.22"
          stroke="#FDE047"
          strokeWidth="3"
        />
      )}
      {/* Carved Wood / Iron Shutters */}
      <rect x={wx - 13} y="18" width="13" height="44" rx="4" fill={worldTheme.shutterDark} />
      <rect x={wx - 13} y="18" width="13" height="36" rx="4" fill={worldTheme.shutterLight} />
      <rect x={wx - 10} y="24" width="7" height="3" rx="1.5" fill={worldTheme.shutterDark} fillOpacity="0.4" />
      <rect x={wx - 10} y="32" width="7" height="3" rx="1.5" fill={worldTheme.shutterDark} fillOpacity="0.4" />

      <rect x={wx + 170} y="18" width="13" height="44" rx="4" fill={worldTheme.shutterDark} />
      <rect x={wx + 170} y="18" width="13" height="36" rx="4" fill={worldTheme.shutterLight} />
      <rect x={wx + 173} y="24" width="7" height="3" rx="1.5" fill={worldTheme.shutterDark} fillOpacity="0.4" />
      <rect x={wx + 173} y="32" width="7" height="3" rx="1.5" fill={worldTheme.shutterDark} fillOpacity="0.4" />

      {/* Outer Frame */}
      <rect x={wx} y="14" width="170" height="48" rx={rxFrame} fill={worldTheme.windowFrame} />
      {/* Sky Glass */}
      <rect x={wx + 6} y="19" width="158" height="34" rx={rxGlass} fill="url(#windowSkyGrad)" />

      {/* World-Specific Glass Interior Detail */}
      {style === 'starry' && (
        <g fill="#FEF08A">
          <circle cx={wx + 28} cy="28" r="1.8" />
          <circle cx={wx + 64} cy="25" r="1.4" />
          <circle cx={wx + 115} cy="31" r="1.9" />
          <circle cx={wx + 146} cy="27" r="1.5" />
          <path d={`M ${wx + 44} 33 A 6 6 0 1 0 ${wx + 52} 41 A 4.8 4.8 0 1 1 ${wx + 44} 33 Z`} fill="#FDE68A" />
        </g>
      )}
      {style === 'stained' && (
        <g fillOpacity="0.52">
          <rect x={wx + 8} y="20" width="34" height="32" fill="#F472B6" />
          <rect x={wx + 128} y="20" width="34" height="32" fill="#C084FC" />
          <circle cx={wx + 85} cy="36" r="13" fill="#FDE047" />
          <circle cx={wx + 85} cy="36" r="6" fill="#FB7185" />
        </g>
      )}
      {style === 'clockwork' && (
        <g stroke="#B45309" strokeWidth="2" fill="none" opacity="0.6">
          <circle cx={wx + 42} cy="36" r="11" />
          <circle cx={wx + 42} cy="36" r="4" />
          <circle cx={wx + 128} cy="36" r="11" />
          <circle cx={wx + 128} cy="36" r="4" />
        </g>
      )}
      {style === 'greenhouse' && (
        <g stroke="#14532D" strokeOpacity="0.45" strokeWidth="1.6" fill="none">
          <path d={`M ${wx + 32} 53 L ${wx + 32} 19 M ${wx + 58} 53 L ${wx + 58} 19 M ${wx + 112} 53 L ${wx + 112} 19 M ${wx + 138} 53 L ${wx + 138} 19`} />
        </g>
      )}

      {/* Sunlit Diagonal Glass Sheen */}
      <polygon
        points={`${wx + 14},22 ${wx + 48},22 ${wx + 32},50 ${wx + 8},50`}
        fill="#FFFFFF"
        fillOpacity="0.32"
      />
      <polygon
        points={`${wx + 56},22 ${wx + 72},22 ${wx + 56},50 ${wx + 40},50`}
        fill="#FFFFFF"
        fillOpacity="0.18"
      />

      {/* Center Mullion & Loft Transom Grid */}
      <rect x={wx + 82} y="19" width="6" height="34" fill={worldTheme.windowFrame} />
      {style === 'loft' && (
        <>
          <rect x={wx + 42} y="19" width="4" height="34" fill={worldTheme.windowFrame} />
          <rect x={wx + 124} y="19" width="4" height="34" fill={worldTheme.windowFrame} />
          <rect x={wx + 6} y="34" width="158" height="4" fill={worldTheme.windowFrame} />
        </>
      )}

      {/* Lv 5+ World-Specific Architectural Window Upgrade */}
      {isDecorUpgraded && (
        <g>
          {/* Decorative Brass Finial / Canopy Rail Above Window */}
          <rect x={wx - 4} y="11" width="178" height="5" rx="2.5" fill={worldTheme.passAccent} />
          {/* World-Distinct Balcony / Arch / Drape Ornament */}
          {style === 'arched' || style === 'café' ? (
            <g stroke={worldTheme.windowFrame} strokeWidth="2" fill="none">
              <line x1={wx + 12} y1="45" x2={wx + 158} y2="45" />
              {[24, 42, 60, 78, 96, 114, 132, 148].map((bx) => (
                <line key={bx} x1={wx + bx} y1="45" x2={wx + bx} y2="54" />
              ))}
            </g>
          ) : style === 'starry' ? (
            <g>
              <path d={`M ${wx + 6} 19 Q ${wx + 45} 31 ${wx + 85} 19 Q ${wx + 125} 31 ${wx + 164} 19 L ${wx + 164} 16 L ${wx + 6} 16 Z`} fill="#7F1D1D" />
              <circle cx={wx + 85} cy="23" r="3.5" fill="#FDE047" />
            </g>
          ) : (
            <g>
              <path d={`M ${wx + 18} 54 Q ${wx + 24} 64 ${wx + 32} 66`} fill="none" stroke={worldTheme.leafMid} strokeWidth="2.4" strokeLinecap="round" />
              <path d={`M ${wx + 152} 54 Q ${wx + 146} 64 ${wx + 138} 66`} fill="none" stroke={worldTheme.leafMid} strokeWidth="2.4" strokeLinecap="round" />
              <circle cx={wx + 32} cy="66" r="2.8" fill={worldTheme.berryA} />
              <circle cx={wx + 138} cy="66" r="2.8" fill={worldTheme.berryB} />
            </g>
          )}
        </g>
      )}

      {/* Detailed Window Flower Box with Blossoms & Leaves */}
      <rect x={wx + 12} y="50" width="146" height="12" rx="4" fill={worldTheme.flowerBoxDark} />
      <rect x={wx + 12} y="48" width="146" height="7" rx="3" fill={worldTheme.flowerBoxLight} />
      {[32, 58, 85, 112, 138].map((fx, fIdx) => (
        <g key={fIdx} transform={`translate(${wx + fx}, 48)`}>
          <path d="M -6 0 Q -8 -7 0 -5 Q 8 -7 6 0 Z" fill={fIdx % 2 === 0 ? worldTheme.leafDark : worldTheme.leafMid} />
          <path d="M -4 -1 Q 0 -9 4 -1 Z" fill={worldTheme.leafLight} />
          <circle cx="0" cy="-5.2" r="2.6" fill={fIdx % 2 === 0 ? worldTheme.berryA : worldTheme.berryB} />
          <circle cx="0" cy="-5.2" r="1" fill="#FFFDF7" />
        </g>
      ))}
    </g>
  );
};

/**
 * Handcrafted Multi-Layered Botanical Planters for all 8 Worlds (+ Lv 5+ Ornate Pots & Extra Blooms)
 */
export const WorldPlanterArtSVG: React.FC<{
  x: number;
  y: number;
  worldTheme: WorldThemePalette;
  isDecorUpgraded: boolean;
  highlightUpgrade?: boolean;
}> = ({ x, y, worldTheme, isDecorUpgraded, highlightUpgrade = false }) => {
  const style = worldTheme.plantStyle;

  return (
    <g transform={`translate(${x}, ${y}) scale(2.44)`} pointerEvents="none">
      {/* Golden Starting-Diff Highlight Aura When Decor Upgrades on Lv 5 */}
      {highlightUpgrade && (
        <ellipse
          cx="0"
          cy="1"
          rx="16.5"
          ry="19"
          fill="#FDE047"
          fillOpacity="0.28"
          stroke="#FDE047"
          strokeWidth="1.6"
        />
      )}
      {/* Directional 45° Warm Cast Shadow */}
      <ellipse
        cx="9"
        cy="21"
        rx="18.5"
        ry="7.6"
        transform="rotate(24 9 21)"
        fill="url(#amberCastShadowGrad)"
      />
      <ellipse cx="2" cy="18" rx="14.5" ry="5.6" fill="url(#softFloorEllipseShadow)" />

      {/* World-Crafted Planter Pot (Bonsai uses shallow ceramic tray; others use sculpted pots) */}
      {style === 'bonsai' ? (
        <g>
          <rect x="-12" y="13" width="4" height="4" rx="1.2" fill={worldTheme.potDark} />
          <rect x="8" y="13" width="4" height="4" rx="1.2" fill={worldTheme.potDark} />
          <path d="M -14 5 L -12 14 Q 0 16.5 12 14 L 14 5 Z" fill={worldTheme.potDark} />
          <rect x="-15" y="2" width="30" height="4.5" rx="2" fill={worldTheme.potRim} />
          <ellipse cx="0" cy="2" rx="12" ry="2.2" fill="#422618" />
          {isDecorUpgraded && (
            <rect x="-10" y="7.5" width="20" height="2" rx="1" fill="#FDE047" fillOpacity="0.65" />
          )}
        </g>
      ) : (
        <g>
          {/* Tapered Pot Body + Vertical Rib Shading */}
          <path d="M -9.2 4 L -7.4 17 Q 0 20.2 7.4 17 L 9.2 4 Z" fill={worldTheme.potDark} />
          <path d="M -5.5 4.5 L -4.4 17.5 L -1 18.2 L -1.5 4.5 Z" fill="#FFFFFF" fillOpacity="0.14" />
          {/* Rim Collar + Soil */}
          <rect x="-10.8" y="0" width="21.6" height="5.5" rx="2.6" fill={worldTheme.potRim} />
          <rect x="-8.5" y="0.9" width="10" height="1.5" rx="0.7" fill="#FFFFFF" fillOpacity="0.28" />
          <ellipse cx="0" cy="0" rx="8.6" ry="2.8" fill="#422618" />
          {/* Lv 5+ Glazed Decorative Ceramic Band + Foot Ring */}
          {isDecorUpgraded && (
            <>
              <path d="M -8.4 9.5 Q 0 11.8 8.4 9.5 L 8.1 12.2 Q 0 14.5 -8.1 12.2 Z" fill={worldTheme.carpetFringe} fillOpacity="0.72" />
              <ellipse cx="0" cy="18.2" rx="7.2" ry="2.2" fill={worldTheme.potRim} />
            </>
          )}
        </g>
      )}

      {/* World 1: Lush Layered Laurel & Rose Shrub (No stacked circles!) */}
      {style === 'bush' && (
        <g>
          {/* Back Leaf Sprigs */}
          <path d="M -4 0 Q -14 -7 -11 -14 Q -4 -11 0 -2 Z" fill={worldTheme.leafDark} />
          <path d="M 4 0 Q 14 -7 11 -14 Q 4 -11 0 -2 Z" fill={worldTheme.leafDark} />
          {/* Mid Heart-Shaped Foliage Clusters */}
          <path d="M 0 1 C -11 -1 -12 -13 -4 -14 C -2 -18 2 -18 4 -14 C 12 -13 11 -1 0 1 Z" fill={worldTheme.leafMid} />
          {/* Lit Canopy Leaves + Veins */}
          <path d="M 0 -2 Q -8 -10 -4 -17 Q 0 -13 0 -2 Z" fill={worldTheme.leafLight} />
          <path d="M 0 -2 Q 8 -10 4 -17 Q 0 -13 0 -2 Z" fill={worldTheme.leafLight} />
          <path d="M -5 -4 Q -9 -9 -6 -12" stroke="#BBF7D0" strokeOpacity="0.45" strokeWidth="0.9" fill="none" />
          {/* Multi-Petal Blossoms */}
          {[
            { bx: -5.5, by: -8, c: worldTheme.berryA },
            { bx: 5, by: -10, c: worldTheme.berryB },
            { bx: 0.5, by: -4.5, c: worldTheme.berryA },
          ].map((fl, i) => (
            <g key={i} transform={`translate(${fl.bx}, ${fl.by})`}>
              <circle cx="-1.2" cy="-0.8" r="1.4" fill={fl.c} />
              <circle cx="1.2" cy="-0.8" r="1.4" fill={fl.c} />
              <circle cx="0" cy="1.1" r="1.4" fill={fl.c} />
              <circle cx="0" cy="0" r="0.9" fill="#FFFDF7" />
            </g>
          ))}
          {isDecorUpgraded && (
            <g>
              <path d="M -8 2 Q -12 8 -9 13" fill="none" stroke={worldTheme.leafDark} strokeWidth="1.4" strokeLinecap="round" />
              <path d="M 8 2 Q 12 8 9 13" fill="none" stroke={worldTheme.leafDark} strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="0" cy="-16.5" r="2.1" fill={worldTheme.berryB} />
              <circle cx="0" cy="-16.5" r="0.8" fill="#FFFDF7" />
            </g>
          )}
        </g>
      )}

      {/* World 2: Andaluz Gnarled Olive Tree */}
      {style === 'olive' && (
        <g>
          {/* Gnarled Forked Trunk */}
          <path d="M -2.2 1 Q -2.5 -5 0 -9 Q 2.5 -5 2.2 1 Z" fill="#6D4C41" />
          <path d="M 0 -6 L -6 -11 M 0 -7 L 6 -11" stroke="#6D4C41" strokeWidth="2.2" strokeLinecap="round" />
          {/* Silvery-Green Pointed Olive Leaf Sprigs */}
          {[-7, -3.5, 0, 3.5, 7].map((lx, idx) => (
            <g key={idx} transform={`translate(${lx}, ${-12 - (idx % 2 === 1 ? 3 : 0)}) rotate(${lx * 5})`}>
              <path d="M 0 3 Q -3.6 -2 0 -7.5 Q 3.6 -2 0 3 Z" fill={idx % 2 === 0 ? worldTheme.leafDark : worldTheme.leafMid} />
              <path d="M 0 2 Q 1.6 -2 0 -6.5 Q -1.2 -2 0 2 Z" fill={worldTheme.leafLight} fillOpacity="0.65" />
            </g>
          ))}
          {/* Golden Olives */}
          <ellipse cx="-4.5" cy="-9" rx="1.5" ry="2" fill={worldTheme.berryA} />
          <ellipse cx="4.8" cy="-10" rx="1.5" ry="2" fill={worldTheme.berryB} />
          {isDecorUpgraded && (
            <>
              <ellipse cx="0" cy="-15" rx="1.6" ry="2" fill={worldTheme.berryA} />
              <path d="M -8 2 Q -10 8 -7 12" fill="none" stroke={worldTheme.leafMid} strokeWidth="1.3" />
            </>
          )}
        </g>
      )}

      {/* World 3: Sculpted Spiral Versailles Topiary */}
      {style === 'topiary' && (
        <g>
          <rect x="-1.6" y="-17" width="3.2" height="18" rx="1.2" fill="#5D3A24" />
          {/* Sculpted Spiral Tier Cones */}
          <path d="M -8.5 -3 Q 0 -10 8.5 -3 Q 5 -0.5 -5 -0.5 Z" fill={worldTheme.leafDark} />
          <path d="M -6.8 -8.5 Q 0 -15.5 6.8 -8.5 Q 4 -6 -4 -6 Z" fill={worldTheme.leafMid} />
          <path d="M -4.8 -14 Q 0 -22 4.8 -14 Q 2.5 -11.5 -2.5 -11.5 Z" fill={worldTheme.leafLight} />
          <circle cx="0" cy="-21.5" r="1.8" fill={worldTheme.berryA} />
          {isDecorUpgraded && (
            <g fill={worldTheme.berryB}>
              <circle cx="-4.5" cy="-4" r="1.2" />
              <circle cx="4.2" cy="-9.5" r="1.2" />
              <circle cx="-2.2" cy="-15" r="1.1" />
            </g>
          )}
        </g>
      )}

      {/* World 4: Catalan Branched Citrus Tree with Oranges & Blossoms */}
      {style === 'citrus' && (
        <g>
          <path d="M -2 1 L -1.4 -9 L 1.4 -9 L 2 1 Z" fill="#6D2849" />
          <path d="M 0 -7 L -5.5 -11 M 0 -7 L 5.5 -11" stroke="#6D2849" strokeWidth="2" strokeLinecap="round" />
          {/* Sculpted Citrus Leaf Crown */}
          <path d="M -9.5 -7 Q -12 -14 -4 -15 Q 0 -20 4 -15 Q 12 -14 9.5 -7 Q 4 -4 -4 -4 Z" fill={worldTheme.leafDark} />
          <path d="M -7 -9 Q -8 -15 0 -17 Q 8 -15 7 -9 Q 2 -6 -2 -6 Z" fill={worldTheme.leafMid} />
          <path d="M -4 -12 Q 0 -17 4 -12 Q 0 -9 -4 -12 Z" fill={worldTheme.leafLight} />
          {/* Ripe Oranges with Leaf Stem */}
          <circle cx="-4.8" cy="-9.5" r="2.3" fill={worldTheme.berryA} />
          <circle cx="-5.4" cy="-10.2" r="0.7" fill="#FFFDF7" fillOpacity="0.6" />
          <circle cx="4.8" cy="-9.2" r="2.2" fill={worldTheme.berryB} />
          <circle cx="0.2" cy="-14" r="2.1" fill={worldTheme.berryA} />
          {isDecorUpgraded && (
            <g fill="#FFFDF7">
              <circle cx="-1.5" cy="-7.5" r="1.3" />
              <circle cx="3" cy="-13.5" r="1.2" />
              <circle cx="-6" cy="-13" r="1.1" />
            </g>
          )}
        </g>
      )}

      {/* World 5: Coastal Feathered Frond Palm */}
      {style === 'palm' && (
        <g>
          {/* Segmented Curved Trunk */}
          <path d="M -2 1 Q -1 -5 0.5 -11" fill="none" stroke="#854D27" strokeWidth="3.2" strokeLinecap="round" />
          {/* Arched Feathered Palm Fronds */}
          <path d="M 0 -10 Q -10 -15 -14 -5 Q -8 -10 0 -8 Z" fill={worldTheme.leafDark} />
          <path d="M 0 -10 Q 10 -15 14 -5 Q 8 -10 0 -8 Z" fill={worldTheme.leafDark} />
          <path d="M 0 -10 Q -9 -20 -12 -13 Q -6 -14 0 -10 Z" fill={worldTheme.leafMid} />
          <path d="M 0 -10 Q 9 -20 12 -13 Q 6 -14 0 -10 Z" fill={worldTheme.leafMid} />
          <path d="M 0 -10 Q -4 -22 0 -22 Q 4 -22 0 -10 Z" fill={worldTheme.leafLight} />
          {/* Coconuts */}
          <circle cx="-1.8" cy="-8.5" r="1.8" fill="#5D3A24" />
          <circle cx="1.8" cy="-8.5" r="1.8" fill="#78350F" />
          {isDecorUpgraded && (
            <>
              <circle cx="0" cy="-6.8" r="1.8" fill="#854D27" />
              <circle cx="-4" cy="-13.5" r="1.4" fill={worldTheme.berryA} />
              <circle cx="4.5" cy="-13" r="1.4" fill={worldTheme.berryB} />
            </>
          )}
        </g>
      )}

      {/* World 6: Split-Leaf Fenestrated Monstera */}
      {style === 'monstera' && (
        <g>
          {/* Slender Stems */}
          <path d="M 0 1 Q -4 -5 -6 -10 M 0 1 Q 4 -5 6 -10 M 0 1 L 0 -14" stroke={worldTheme.leafDark} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          {/* Left Fenestrated Leaf */}
          <path d="M -6 -5 C -12 -7 -13 -13 -6 -15 C -2 -13 -1 -7 -6 -5 Z" fill={worldTheme.leafDark} />
          <line x1="-10.5" y1="-10.5" x2="-7" y2="-10" stroke={worldTheme.potRim} strokeWidth="1.1" />
          {/* Right Fenestrated Leaf */}
          <path d="M 6 -5 C 12 -7 13 -13 6 -15 C 2 -13 1 -7 6 -5 Z" fill={worldTheme.leafMid} />
          <line x1="10.5" y1="-10.5" x2="7" y2="-10" stroke={worldTheme.potRim} strokeWidth="1.1" />
          {/* Center Top Leaf with Rib & Fenestrations */}
          <path d="M 0 -7 C -8 -10 -8 -19 0 -21 C 8 -19 8 -10 0 -7 Z" fill={worldTheme.leafLight} />
          <line x1="0" y1="-8.5" x2="0" y2="-19" stroke="#DCFCE7" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="-5" y1="-14" x2="-1.5" y2="-13" stroke={worldTheme.leafDark} strokeWidth="1.2" strokeLinecap="round" />
          <line x1="5" y1="-14" x2="1.5" y2="-13" stroke={worldTheme.leafDark} strokeWidth="1.2" strokeLinecap="round" />
          {isDecorUpgraded && (
            <>
              <circle cx="0" cy="-11" r="1.8" fill={worldTheme.berryA} />
              <circle cx="-5.5" cy="-12" r="1.4" fill={worldTheme.berryB} />
            </>
          )}
        </g>
      )}

      {/* World 7: Botanical Hibiscus with Trumpet Blossoms */}
      {style === 'hibiscus' && (
        <g>
          <path d="M -5 0 Q -12 -8 -8 -15 Q -2 -10 0 -1 Z" fill={worldTheme.leafDark} />
          <path d="M 5 0 Q 12 -8 8 -15 Q 2 -10 0 -1 Z" fill={worldTheme.leafMid} />
          <path d="M 0 -1 Q -6 -13 0 -19 Q 6 -13 0 -1 Z" fill={worldTheme.leafLight} />
          {/* Detailed 5-Petal Hibiscus Trumpet Flowers with Golden Stamen */}
          {[
            { fx: -5.5, fy: -11.5, c: worldTheme.berryA },
            { fx: 5.5, fy: -10.5, c: worldTheme.berryB },
            ...(isDecorUpgraded ? [{ fx: 0, fy: -17, c: worldTheme.berryA }] : []),
          ].map((fl, i) => (
            <g key={i} transform={`translate(${fl.fx}, ${fl.fy})`}>
              <circle cx="-2" cy="-1.5" r="2.1" fill={fl.c} />
              <circle cx="2" cy="-1.5" r="2.1" fill={fl.c} />
              <circle cx="-2.2" cy="1.4" r="2" fill={fl.c} />
              <circle cx="2.2" cy="1.4" r="2" fill={fl.c} />
              <circle cx="0" cy="2.3" r="2" fill={fl.c} />
              <circle cx="0" cy="0" r="1.3" fill="#9F1239" />
              <line x1="0" y1="0" x2="2.2" y2="-2.4" stroke="#FDE047" strokeWidth="1.1" strokeLinecap="round" />
              <circle cx="2.4" cy="-2.6" r="0.8" fill="#FEF08A" />
            </g>
          ))}
        </g>
      )}

      {/* World 8: Gala Sculpted Cloud Bonsai */}
      {style === 'bonsai' && (
        <g>
          {/* S-Curved Gnarled Bonsai Trunk & Nebari Roots */}
          <path
            d="M -2 3 C -5 -3 5 -7 1.5 -14"
            fill="none"
            stroke="#5D3A24"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path d="M -2 -4 L -8 -7 M 1 -8 L 7.5 -10" stroke="#5D3A24" strokeWidth="2.1" strokeLinecap="round" />
          {/* Layered Botanical Needle Clouds */}
          <path d="M -13 -6 Q -13 -11 -7 -11 Q -1 -11 -2 -6 Z" fill={worldTheme.leafDark} />
          <path d="M 1 -9 Q 2 -14 8 -14 Q 13 -14 12 -9 Z" fill={worldTheme.leafMid} />
          <path d="M -6 -13 Q -5 -19 2 -19 Q 8 -19 7 -13 Z" fill={worldTheme.leafLight} />
          <path d="M -3 -15.5 Q 1.5 -18.5 5 -15.5" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1" fill="none" />
          {/* Golden Lantern Buds / Sakura */}
          <circle cx="-8" cy="-8.5" r="1.5" fill={worldTheme.berryA} />
          <circle cx="8" cy="-11.5" r="1.5" fill={worldTheme.berryB} />
          {isDecorUpgraded && (
            <>
              <circle cx="1.5" cy="-16.5" r="1.7" fill={worldTheme.berryA} />
              <circle cx="-3" cy="-15" r="1.2" fill="#FEF08A" />
            </>
          )}
        </g>
      )}
    </g>
  );
};

/**
 * Stately 2.5D Host Maître d' Lectern (NO yellow circle, crystal-clear active glow & bell ripples)
 */
export const HostLecternSVG: React.FC<{
  x: number;
  y: number;
  worldTheme: WorldThemePalette;
  hasPodium: boolean;
  podiumReady: boolean;
  podiumCooldownProgress: number;
  podiumActiveSec: number;
  onUsePodium?: () => void;
  highlightUnlock?: boolean;
}> = ({
  x,
  y,
  worldTheme,
  hasPodium,
  podiumReady,
  podiumCooldownProgress,
  podiumActiveSec,
  onUsePodium,
  highlightUnlock = false,
}) => {
  const isUsing = podiumActiveSec > 0;
  const activeRemainingPct = isUsing ? Math.max(0, Math.min(1, podiumActiveSec / 7)) : 0;

  return (
    <g
      transform={`translate(${x}, ${y}) scale(1.06)`}
      onClick={(e) => {
        e.stopPropagation();
        if (hasPodium) onUsePodium?.();
      }}
      className={hasPodium ? 'cursor-pointer' : ''}
    >
      {highlightUnlock && (
        <ellipse
          cx="0"
          cy="2"
          rx="44"
          ry="30"
          fill="#FDE047"
          fillOpacity="0.28"
          stroke="#FDE047"
          strokeWidth="3"
          pointerEvents="none"
        />
      )}
      {/* Active Acoustic Bell Waves & Golden Aura When Podium Is Running (7s) */}
      {hasPodium && isUsing && (
        <g pointerEvents="none">
          <ellipse
            cx="0"
            cy="2"
            rx="46"
            ry="28"
            fill="#F43F5E"
            fillOpacity="0.18"
            className="animate-drink-pulse"
          />
          <ellipse
            cx="0"
            cy="2"
            rx="56"
            ry="34"
            fill="none"
            stroke="#FDA4AF"
            strokeWidth="2.4"
            strokeOpacity="0.7"
            className="animate-spark-flicker"
          />
          <ellipse
            cx="0"
            cy="2"
            rx="66"
            ry="40"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="1.8"
            strokeOpacity="0.45"
          />
        </g>
      )}

      {/* Soft Cast Floor Shadow */}
      <ellipse cx="6" cy="20" rx="34" ry="12" fill="url(#softFloorEllipseShadow)" />

      {/* Stepped Wood Plinth Base & Brass Footrest Rail */}
      <rect x="-28" y="8" width="56" height="14" rx="5" fill={worldTheme.tableSide} />
      <rect x="-25" y="16" width="50" height="3.2" rx="1.6" fill="#F7BA55" />

      {/* Carved Lectern Cabinet Body & Fluted Front Panel */}
      <rect x="-24" y="-12" width="48" height="26" rx="6" fill={worldTheme.tableSide} />
      <rect x="-24" y="-16" width="48" height="26" rx="6" fill={worldTheme.carpetBorder} />
      <rect x="-18" y="-2" width="36" height="10" rx="3" fill={worldTheme.tableTop} fillOpacity="0.45" />
      {[-12, -4, 4, 12].map((fx) => (
        <rect key={fx} x={fx - 1} y="0" width="2" height="6" rx="1" fill="#FFFDF7" fillOpacity="0.18" />
      ))}

      {/* Angled Desktop Slab with Brass Corner Trim */}
      <rect x="-27" y="-22" width="54" height="19" rx="5" fill={worldTheme.tableTop} />
      <rect x="-27" y="-22" width="54" height="4" rx="2" fill="#FFFDF7" fillOpacity="0.22" />

      {/* Open Reservation Ledger + Red Bookmark + Brass Inkwell & Quill */}
      <g transform="translate(-4, -14)">
        <rect x="-17" y="-7" width="32" height="15" rx="3" fill="#5D3A24" />
        <rect x="-15" y="-6" width="13.5" height="12.5" rx="1.8" fill="#FFFDF7" />
        <rect x="0.5" y="-6" width="13.5" height="12.5" rx="1.8" fill="#F7EFE2" />
        {/* Ledger Lines */}
        <rect x="-12.5" y="-3" width="8.5" height="1.5" rx="0.7" fill="#C7B69B" />
        <rect x="-12.5" y="0" width="7" height="1.5" rx="0.7" fill="#C7B69B" />
        <rect x="-12.5" y="3" width="8.5" height="1.5" rx="0.7" fill="#C7B69B" />
        <rect x="3" y="-3" width="8.5" height="1.5" rx="0.7" fill="#C7B69B" />
        <rect x="3" y="0" width="6.5" height="1.5" rx="0.7" fill="#C7B69B" />
        {/* Crimson Silk Bookmark Ribbon */}
        <path d="M -1 6 L -1 12 L 1 10 L 3 12 L 3 6 Z" fill="#E11D48" />
      </g>

      {/* Brass Reception Bell + Feather Quill on Top-Right */}
      <g transform="translate(18, -17)">
        <ellipse cx="0" cy="4" rx="6.5" ry="2.6" fill="#92400E" />
        <path
          d="M -5.2 3 A 5.2 4.8 0 0 1 5.2 3 Z"
          fill={isUsing ? '#FB7185' : podiumReady ? '#FDE047' : '#CBD5E1'}
        />
        <circle cx="0" cy="-2.2" r="1.4" fill="#FFFDF7" />
      </g>
      <path d="M 16 -20 Q 22 -30 26 -29 Q 22 -24 17 -19 Z" fill="#FFFDF7" />

      {/* Warm Glowing Host Lamp (Top-Left Corner) */}
      <g transform="translate(-21, -24)">
        <rect x="-1.5" y="-4" width="3" height="7" rx="1" fill="#F7BA55" />
        <path d="M -5.5 -4 L 5.5 -4 L 3.8 -10 L -3.8 -10 Z" fill="#FDE68A" />
        <circle cx="0" cy="-3" r={isUsing ? 7 : 4.5} fill="#FEF08A" fillOpacity={isUsing ? 0.55 : 0.3} />
      </g>

      {/* Clean Lineless Recessed Progress Bar + Active Countdown Callout */}
      {hasPodium && (
        <g transform="translate(0, 2)">
          <rect x="-20" y="0" width="40" height="5.5" rx="2.75" fill="#2A1824" fillOpacity="0.65" />
          <rect
            x="-18.8"
            y="1.1"
            width={
              isUsing
                ? Math.max(4, activeRemainingPct * 37.6)
                : podiumReady
                ? 37.6
                : Math.max(4, (podiumCooldownProgress / 100) * 37.6)
            }
            height="3.3"
            rx="1.65"
            fill={isUsing ? '#FB7185' : podiumReady ? '#34D399' : '#F7BA55'}
          />
        </g>
      )}

      {/* Unmistakable Floating Musical Heart & Timer Pill During 7s Active Usage */}
      {hasPodium && isUsing && (
        <g transform="translate(0, -34)" pointerEvents="none">
          <g className="animate-float-bubble">
            <rect x="-26" y="-12" width="52" height="22" rx="11" fill="#9F1239" />
            <rect x="-26" y="-14" width="52" height="22" rx="11" fill="#F43F5E" />
            <path
              transform="translate(-12, -3) scale(0.55)"
              d="M 0 8 C -1.5 6.5 -10 1 -10 -4.5 C -10 -8 -7 -10.5 -3.8 -10.5 C -1.7 -10.5 -0.4 -9.3 0 -8.2 C 0.4 -9.3 1.7 -10.5 3.8 -10.5 C 7 -10.5 10 -8 10 -4.5 C 10 1 1.5 6.5 0 8 Z"
              fill="#FFFDF7"
            />
            <text
              x="9"
              y="1"
              textAnchor="middle"
              fill="#FFFDF7"
              fontSize="12"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              {Math.ceil(podiumActiveSec)}s
            </text>
          </g>
        </g>
      )}
    </g>
  );
};

/**
 * Bottom-Left Bistro Double Entrance Door & Brass-Chained OPEN / CLOSED Sign
 */
export const BistroEntranceDoorSVG: React.FC<{
  worldTheme: WorldThemePalette;
  hasMoreCustomers: boolean;
}> = ({ worldTheme, hasMoreCustomers }) => (
  <g transform="translate(106, 774)">
    {/* Welcome Threshold Mat & Brass Sill */}
    <polygon points="-76,-22 76,-22 86,28 -86,28" fill={worldTheme.wainscoting} />
    <polygon points="-66,-16 66,-16 74,20 -74,20" fill={worldTheme.doorWood} />
    {/* Carved Double Door Panels */}
    <rect x="-60" y="-12" width="57" height="28" rx="4" fill={worldTheme.tableTop} />
    <rect x="3" y="-12" width="57" height="28" rx="4" fill={worldTheme.tableTop} />
    {/* Beveled Glass Panes */}
    <rect x="-52" y="-8" width="41" height="16" rx="3" fill={worldTheme.doorGlass} fillOpacity="0.82" />
    <rect x="11" y="-8" width="41" height="16" rx="3" fill={worldTheme.doorGlass} fillOpacity="0.82" />
    <polygon points="-48,-7 -34,-7 -42,7 -50,7" fill="#FFFFFF" fillOpacity="0.45" />
    <polygon points="15,-7 29,-7 21,7 13,7" fill="#FFFFFF" fillOpacity="0.45" />
    {/* Twin Brass Push Handles */}
    <rect x="-8" y="-4" width="3.5" height="12" rx="1.7" fill="#FDE68A" />
    <rect x="4.5" y="-4" width="3.5" height="12" rx="1.7" fill="#FDE68A" />

    {/* Hanging Double-Chained Wooden OPEN / CLOSED Sign */}
    <g transform="translate(0, -18)">
      <line x1="-18" y1="2" x2="0" y2="-10" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="18" y1="2" x2="0" y2="-10" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="0" cy="-10" r="3" fill="#F7BA55" />
      {/* Extruded Depth Lip + Vivid Plaque */}
      <rect x="-34" y="2" width="68" height="26" rx="7" fill={hasMoreCustomers ? '#14532D' : '#881337'} />
      <rect x="-34" y="-1" width="68" height="25" rx="7" fill={hasMoreCustomers ? '#16A34A' : '#E11D48'} />
      <rect x="-30" y="2" width="60" height="19" rx="4.5" fill="none" stroke="#FFFDF7" strokeOpacity="0.45" strokeWidth="1.4" />
      <text
        x="0"
        y="15.5"
        textAnchor="middle"
        fill="#FFFDF7"
        fontSize="12.5"
        fontWeight="900"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="0.8"
      >
        {hasMoreCustomers ? 'OPEN' : 'CLOSED'}
      </text>
    </g>
  </g>
);

/**
 * Vintage Lineless 2.5D Bistro Rotary Telephone & Order Counter (Campaign Shift 7+)
 */
export const PhoneStationSVG: React.FC<{
  x: number;
  y: number;
  worldTheme: WorldThemePalette;
  stage: PhoneCallStage | null;
  highlightUnlock?: boolean;
  onClick?: () => void;
}> = ({ x, y, worldTheme, stage, highlightUnlock = false, onClick }) => {
  const isRinging = stage === 'RINGING';
  const isOnLine = stage === 'ANSWERED';
  const isCooking = stage === 'COOKING';
  const isReady = stage === 'READY_ON_PASS';
  const isInteractive = isRinging || isOnLine;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="cursor-pointer"
    >
      {/* Directional 45° Cast Floor Shadow */}
      <ellipse cx="8" cy="24" rx="48" ry="15" fill="url(#amberCastShadowGrad)" pointerEvents="none" />
      <ellipse cx="3" cy="20" rx="44" ry="13" fill="url(#softFloorEllipseShadow)" pointerEvents="none" />

      {/* Starting-Period Unlock Highlight Aura (Shift 7 only) */}
      {highlightUnlock && (
        <rect
          x="-54"
          y="-32"
          width="108"
          height="62"
          rx="20"
          fill="#FDE047"
          fillOpacity="0.28"
          stroke="#FDE047"
          strokeWidth="3.5"
          pointerEvents="none"
        />
      )}

      {/* Ringing / Active Floor Halo */}
      {isRinging && (
        <rect
          x="-54"
          y="-32"
          width="108"
          height="62"
          rx="20"
          fill="#F43F5E"
          fillOpacity="0.24"
          stroke="#FB7185"
          strokeWidth="3.2"
          className="animate-drink-pulse"
          pointerEvents="none"
        />
      )}
      {isOnLine && (
        <rect
          x="-54"
          y="-32"
          width="108"
          height="62"
          rx="20"
          fill="#38BDF8"
          fillOpacity="0.22"
          stroke="#7DD3FC"
          strokeWidth="2.8"
          pointerEvents="none"
        />
      )}

      {/* Walnut Desk Side Depth + Bevelled Tabletop */}
      <rect x="-46" y="-14" width="92" height="40" rx="12" fill={worldTheme.tableSide} />
      <rect x="-46" y="-22" width="92" height="38" rx="12" fill={worldTheme.tableTop} />
      <rect x="-40" y="-20" width="80" height="4" rx="2" fill="#FFFDF7" fillOpacity="0.24" />
      {/* Brass Front Foot Trim */}
      <rect x="-36" y="20" width="72" height="3.2" rx="1.6" fill="#F7BA55" fillOpacity="0.85" />
      {/* Recessed Velvet Desk Blotter */}
      <rect x="-38" y="-15" width="76" height="26" rx="7" fill={worldTheme.clothShadow} fillOpacity="0.55" />
      <rect x="-36" y="-15" width="72" height="23" rx="6" fill="#3D2432" fillOpacity="0.82" />

      {/* Right-Side Order Notepad & Wooden Bistro Pencil */}
      <g transform="translate(21, -4) rotate(5)">
        <rect x="-12" y="-10" width="24" height="22" rx="3" fill="#BEA986" />
        <rect x="-12" y="-12" width="24" height="21" rx="3" fill="#FFFDF7" />
        <rect x="-12" y="-12" width="24" height="4.5" rx="2" fill="#9E472D" />
        <rect x="-8" y="-4" width="16" height="1.8" rx="0.9" fill="#CBD5E1" />
        <rect x="-8" y="0.5" width="13" height="1.8" rx="0.9" fill="#CBD5E1" />
        <rect x="-8" y="5" width="15" height="1.8" rx="0.9" fill="#CBD5E1" />
        {/* Brass Clip & Striped Pencil */}
        <rect x="-5" y="-13.5" width="10" height="3" rx="1.4" fill="#F7BA55" />
        <g transform="translate(15, 0) rotate(-18)">
          <rect x="-1.6" y="-11" width="3.2" height="18" rx="1" fill="#F59E0B" />
          <rect x="-1.6" y="-11" width="3.2" height="3" rx="1" fill="#FB7185" />
          <polygon points="-1.6,7 1.6,7 0,10.5" fill="#FDE68A" />
        </g>
      </g>

      {/* Vintage 2.5D Bakelite Rotary Bistro Telephone (Left-Center) */}
      <g transform="translate(-14, -11)">
        {/* Coiled Handset Cord */}
        <path
          d="M -18 4 C -26 4 -26 -2 -20 -4 C -26 -6 -25 -12 -18 -13 C -23 -15 -22 -20 -15 -20"
          fill="none"
          stroke="#2A1824"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Animated Phone Rig (Jitters when RINGING) */}
        <g className={isRinging ? 'animate-phone-ring' : ''}>
          {/* Extruded Bakelite Housing Base */}
          <rect x="-20" y="-4" width="40" height="22" rx="7" fill="#2A1824" />
          <rect x="-20" y="-8" width="40" height="21" rx="7" fill="#5A2A3E" />
          {/* Sloped Upper Console Face */}
          <polygon points="-17,-8 17,-8 20,7 -20,7" fill="#7D3E58" />
          <rect x="-14" y="-12" width="28" height="10" rx="4" fill="#693349" />
          <rect x="-11" y="-11" width="22" height="2.4" rx="1.2" fill="#FFFDF7" fillOpacity="0.22" />

          {/* Twin Brass Bell Domes + Striker Hammer */}
          <g transform="translate(0, -14)">
            <ellipse cx="-11" cy="2" rx="6.2" ry="4.6" fill="#B45309" />
            <ellipse cx="-11" cy="0.5" rx="6" ry="4.4" fill="#F7BA55" />
            <ellipse cx="-12.2" cy="-0.8" rx="2.4" ry="1.3" fill="#FFFBEB" fillOpacity="0.65" />

            <ellipse cx="11" cy="2" rx="6.2" ry="4.6" fill="#B45309" />
            <ellipse cx="11" cy="0.5" rx="6" ry="4.4" fill="#F7BA55" />
            <ellipse cx="9.8" cy="-0.8" rx="2.4" ry="1.3" fill="#FFFBEB" fillOpacity="0.65" />

            <rect x="-1.2" y="-2" width="2.4" height="5" rx="1" fill="#CBD5E1" />
            <circle cx="0" cy="-2.6" r="2.2" fill="#FDE68A" />
          </g>

          {/* Rotary Dial Bezel + Finger Holes */}
          <g transform="translate(0, 1.5)">
            <circle cx="0" cy="1.2" r="8.6" fill="#2A1824" />
            <circle cx="0" cy="0" r="8.4" fill="#F7BA55" />
            <circle cx="0" cy="0" r="6.4" fill="#FFFDF7" />
            <circle cx="0" cy="0" r="2.6" fill="#693349" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={deg}
                  cx={Math.cos(rad) * 4.5}
                  cy={Math.sin(rad) * 4.5}
                  r="1.05"
                  fill="#3D2432"
                />
              );
            })}
            {/* Brass Finger Stop */}
            <path d="M 4 3.5 L 7.5 6" stroke="#B45309" strokeWidth="1.7" strokeLinecap="round" />
          </g>

          {/* Brass Cradle Forks */}
          <rect x="-11" y="-17" width="3.5" height="6" rx="1.4" fill="#F7BA55" />
          <rect x="7.5" y="-17" width="3.5" height="6" rx="1.4" fill="#F7BA55" />

          {/* Handset Receiver (Lifts slightly when answering/on line) */}
          <g transform={isOnLine ? 'translate(0, -5) rotate(-8)' : 'translate(0, 0)'}>
            <rect x="-18" y="-21" width="36" height="6.5" rx="3.2" fill="#24121D" />
            <rect x="-18" y="-23" width="36" height="6" rx="3" fill="#462232" />
            <rect x="-21" y="-22" width="9" height="8" rx="3.8" fill="#321723" />
            <rect x="-21" y="-24" width="9" height="6.8" rx="3.4" fill="#5A2A3E" />
            <rect x="12" y="-22" width="9" height="8" rx="3.8" fill="#321723" />
            <rect x="12" y="-24" width="9" height="6.8" rx="3.4" fill="#5A2A3E" />
            <rect x="-12" y="-22" width="24" height="1.8" rx="0.9" fill="#FFFDF7" fillOpacity="0.24" />
          </g>
        </g>

        {/* Status Indicator Lamp on Front Corner */}
        <circle cx="-13" cy="6" r="2.8" fill="#1E141C" />
        <circle
          cx="-13"
          cy="5.6"
          r="2"
          fill={
            isRinging
              ? '#F43F5E'
              : isOnLine || isCooking
              ? '#F7BA55'
              : isReady
              ? '#34D399'
              : '#64748B'
          }
        />

        {/* Expanding Acoustic Soundwaves When Ringing */}
        {isRinging && (
          <g transform="translate(0, -18)" className="animate-ring-waves" pointerEvents="none">
            <path d="M -20 -6 Q -27 0 -20 6" fill="none" stroke="#FB7185" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M -26 -10 Q -35 0 -26 10" fill="none" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M 20 -6 Q 27 0 20 6" fill="none" stroke="#FB7185" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M 26 -10 Q 35 0 26 10" fill="none" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
      </g>

      {/* Wordless Floating Call / Status Bubbles */}
      {isRinging && (
        <g transform="translate(0, -54)" pointerEvents="none">
          <g className="animate-float-bubble">
            <rect x="-25" y="-14" width="50" height="30" rx="14" fill="#9F1239" />
            <path d="M -6 14 L 0 21 L 6 14 Z" fill="#9F1239" />
            <rect x="-25" y="-17" width="50" height="30" rx="14" fill="#FFFDF7" />
            <path d="M -6 11 L 0 18 L 6 11 Z" fill="#FFFDF7" />
            {/* Crisp Phone Receiver Icon */}
            <path
              d="M -7 -7 C -9 -5 -8 1 -3 5 C 1 9 7 10 9 8 L 6 4 L 3 5 C 1 4 -2 1 -3 -1 L -2 -4 Z"
              fill="#E11D48"
              transform="translate(-1, -2)"
            />
            <circle cx="9" cy="-6" r="2.4" fill="#F59E0B" />
          </g>
        </g>
      )}

      {isCooking && (
        <g transform="translate(0, -48)" pointerEvents="none">
          <rect x="-28" y="-12" width="56" height="26" rx="13" fill="#26141F" />
          <rect x="-28" y="-15" width="56" height="26" rx="13" fill="#4B303D" />
          <g transform="translate(-11, -1)">
            <rect x="-6.5" y="-4.5" width="13" height="8" rx="2.5" fill="#F7BA55" />
            <rect x="-8.5" y="-3.5" width="17" height="2" rx="1" fill="#FDE68A" />
          </g>
          <circle cx="12" cy="-2" r="9.5" fill="#14B8A6" />
          <text
            x="12"
            y="1.5"
            textAnchor="middle"
            fill="#FFFDF7"
            fontSize="9.5"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            TO
          </text>
        </g>
      )}

      {isReady && (
        <g transform="translate(0, -50)" pointerEvents="none">
          <g className="animate-float-bubble">
            <rect x="-30" y="-12" width="60" height="28" rx="14" fill="#166534" />
            <rect x="-30" y="-15" width="60" height="28" rx="14" fill="#34D399" />
            <rect x="-18" y="-7" width="15" height="12" rx="3" fill="#064E3B" />
            <path d="M -14 -7 A 3.5 3.5 0 0 1 -7 -7" fill="none" stroke="#064E3B" strokeWidth="2" />
            <text
              x="12"
              y="3"
              textAnchor="middle"
              fill="#064E3B"
              fontSize="11"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              TO
            </text>
          </g>
        </g>
      )}
    </g>
  );
};

/**
 * Lineless 2.5D Butcher-Block Packaging Counter & Animated Kraft Box Wrapping Station
 */
export const PackagingTableSVG: React.FC<{
  x: number;
  y: number;
  worldTheme: WorldThemePalette;
  packagingSlot: PackagingOrderState | null;
  isValidTarget?: boolean;
  isHoveredTarget?: boolean;
  highlightUnlock?: boolean;
  onClick?: () => void;
}> = ({
  x,
  y,
  worldTheme,
  packagingSlot,
  isValidTarget = false,
  isHoveredTarget = false,
  highlightUnlock = false,
  onClick,
}) => {
  const progress = packagingSlot
    ? Math.min(1, Math.max(0, 1 - packagingSlot.timerSec / Math.max(0.1, packagingSlot.totalSec)))
    : 0;

  // Multi-stage box wrap interpolation (0..0.35 fill -> 0.35..0.65 close flaps -> 0.65..0.85 seal & ribbon -> 0.85..1 slide out bottom window)
  const flapFold = Math.min(1, Math.max(0, (progress - 0.15) / 0.4));
  const twineProgress = Math.min(1, Math.max(0, (progress - 0.42) / 0.25));
  const sealScale = progress >= 0.65 ? Math.min(1.12, ((progress - 0.65) / 0.16) * 1.12) : 0;
  const slideOutY = progress >= 0.82 ? ((progress - 0.82) / 0.18) * 58 : 0;
  const slideOpacity = progress >= 0.9 ? Math.max(0, 1 - (progress - 0.9) / 0.1) : 1;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="cursor-pointer"
    >
      {/* Subtle Golden Sill Light Hinting at Lower Pickup Window Below Packaging Table */}
      <ellipse
        cx="0"
        cy="34"
        rx="58"
        ry="10"
        fill="#FEF08A"
        fillOpacity="0.22"
        pointerEvents="none"
      />
      <rect
        x="-42"
        y="30"
        width="84"
        height="4.5"
        rx="2.2"
        fill="#FDE68A"
        fillOpacity="0.52"
        pointerEvents="none"
      />

      {/* Directional 45° Cast Floor Shadow */}
      <ellipse cx="10" cy="24" rx="64" ry="17" fill="url(#amberCastShadowGrad)" pointerEvents="none" />
      <ellipse cx="3" cy="20" rx="58" ry="14" fill="url(#softFloorEllipseShadow)" pointerEvents="none" />

      {/* Starting-Period Unlock Highlight Aura (Shift 7 only) */}
      {highlightUnlock && (
        <rect
          x="-68"
          y="-32"
          width="136"
          height="64"
          rx="20"
          fill="#FDE047"
          fillOpacity="0.28"
          stroke="#FDE047"
          strokeWidth="3.5"
          pointerEvents="none"
        />
      )}

      {/* Target Highlight Halo When TO-GO Tray Held / Dragged / Selected */}
      {isValidTarget && (
        <rect
          x="-68"
          y="-32"
          width="136"
          height="64"
          rx="20"
          fill={isHoveredTarget ? '#F7BA55' : '#34D399'}
          fillOpacity={isHoveredTarget ? 0.34 : 0.2}
          stroke={isHoveredTarget ? '#FDE68A' : '#34D399'}
          strokeWidth={isHoveredTarget ? 4 : 2.8}
          strokeDasharray={isHoveredTarget ? 'none' : '8 5'}
          pointerEvents="none"
        />
      )}

      {/* Walnut Cabinet Body & Thick Maple Butcher-Block Top */}
      <rect x="-60" y="-12" width="120" height="40" rx="13" fill={worldTheme.tableSide} />
      <rect x="-60" y="-22" width="120" height="38" rx="13" fill={worldTheme.tableTop} />
      {/* Raised Warm Cream Butcher-Block Slab */}
      <rect x="-54" y="-20" width="108" height="30" rx="9" fill="#D5B890" />
      <rect x="-54" y="-23" width="108" height="29" rx="9" fill="#F2DEC0" />
      <rect x="-46" y="-21.5" width="92" height="3.2" rx="1.6" fill="#FFFBEB" fillOpacity="0.55" />
      {/* Subtle Slatted Wood Grain Lines */}
      <line x1="-46" y1="-13" x2="46" y2="-13" stroke="#DFC49D" strokeWidth="1.2" />
      <line x1="-46" y1="-4" x2="46" y2="-4" stroke="#DFC49D" strokeWidth="1.2" />

      {/* Left Prop Cluster: Stack of Flat Kraft Takeout Boxes & Baker's Twine Spool */}
      <g transform="translate(-40, -10)">
        <rect x="-10" y="-6" width="20" height="15" rx="2.5" fill="#B87A3D" />
        <rect x="-10" y="-8.5" width="20" height="14" rx="2.5" fill="#D99B58" />
        <rect x="-9" y="-11" width="18" height="13" rx="2.5" fill="#EAC18D" />
        {/* Spool of Cream & Crimson Baker's Twine */}
        <g transform="translate(3, 8)">
          <ellipse cx="0" cy="3.5" rx="5.5" ry="2.5" fill="#8D4B28" />
          <rect x="-4.5" y="-3" width="9" height="6.5" rx="2" fill="#FFFDF7" />
          <line x1="-4.5" y1="-0.5" x2="4.5" y2="-0.5" stroke="#E11D48" strokeWidth="1.2" />
          <ellipse cx="0" cy="-3.5" rx="5.5" ry="2.2" fill="#C97544" />
        </g>
      </g>

      {/* Right Prop Cluster: Teal Metal Tape Dispenser & Bistro Stamp Pad */}
      <g transform="translate(41, -10)">
        <rect x="-8" y="-3" width="17" height="12" rx="3.5" fill="#17473B" />
        <rect x="-8" y="-5.5" width="17" height="11" rx="3.5" fill="#2E856E" />
        <circle cx="-1" cy="-5" r="5" fill="#FDE68A" />
        <circle cx="-1" cy="-5" r="2.2" fill="#2E856E" />
        <polygon points="5,-5 9,-5 9,1 6,1" fill="#CBD5E1" />
        {/* Crimson Bistro Ink Stamp Pad */}
        <g transform="translate(0, 10)">
          <rect x="-7" y="-2" width="14" height="6" rx="2" fill="#4B303D" />
          <rect x="-5.5" y="-3" width="11" height="4.5" rx="1.4" fill="#E11D48" />
        </g>
      </g>

      {/* Center Butcher-Paper Wrapping Mat */}
      <rect x="-24" y="-19" width="48" height="24" rx="5" fill="#FFFDF7" />
      <rect x="-21" y="-16" width="42" height="18" rx="3.5" fill="#F7EFE2" />

      {/* Target Helper Arrow When Server Should Deliver TO-GO Tray */}
      {isValidTarget && !packagingSlot && (
        <g transform="translate(0, -38)" pointerEvents="none">
          <g className="animate-float-bubble">
            <ellipse cx="0" cy="4" rx="16" ry="7" fill="#0F766E" />
            <ellipse cx="0" cy="1" rx="16" ry="7" fill="#5EEAD4" />
            <path d="M -8 1 L 0 9 L 8 1 Z" fill="#14B8A6" />
          </g>
        </g>
      )}

      {/* Multi-Stage Animated Takeout Box Packaging & Window Exit */}
      {packagingSlot && (
        <g transform={`translate(0, ${-8 + slideOutY})`} opacity={slideOpacity} pointerEvents="none">
          {/* Box Floor Shadow */}
          <ellipse cx="2" cy="11" rx="18" ry="6.5" fill="#24121D" fillOpacity="0.24" />

          {/* Open / Folding Kraft Box Base */}
          <rect x="-15" y="-6" width="30" height="17" rx="4" fill="#9A5D2A" />
          <rect x="-15" y="-10" width="30" height="16" rx="4" fill="#D99B58" />
          <rect x="-12" y="-8" width="24" height="11" rx="2.5" fill="#F5D3A1" />

          {/* Cooked Dish Settling Inside Box Before Flaps Close */}
          {flapFold < 0.85 && (
            <g opacity={1 - flapFold * 0.85}>
              <ellipse cx="0" cy="-2.5" rx="8.5" ry="4.5" fill="#E9973E" />
              <circle cx="-3" cy="-3.5" r="2" fill="#D94E4E" />
              <circle cx="3" cy="-2" r="1.8" fill="#6AA84F" />
              <circle cx="0" cy="-4.2" r="1.4" fill="#FDE68A" />
            </g>
          )}

          {/* Left & Right Folding Flaps */}
          <rect
            x={-15 + flapFold * 1}
            y="-10"
            width={flapFold < 0.5 ? 7 : 15}
            height="16"
            rx="3"
            fill="#E3AA6B"
            opacity={flapFold > 0.05 ? 1 : 0}
          />
          <rect
            x={15 - (flapFold < 0.5 ? 7 : 15)}
            y="-10"
            width={flapFold < 0.5 ? 7 : 15}
            height="16"
            rx="3"
            fill="#EAC18D"
            opacity={flapFold > 0.05 ? 1 : 0}
          />

          {/* Closed Lid Seam & Top Specular Edge */}
          {flapFold >= 0.85 && (
            <g>
              <rect x="-15" y="-11" width="30" height="16" rx="4" fill="#EBBF86" />
              <line x1="-13" y1="-3" x2="13" y2="-3" stroke="#BA7D3E" strokeWidth="1.4" />
            </g>
          )}

          {/* Baker's Twine Cross-Ribbon Wrapping */}
          {twineProgress > 0 && (
            <g>
              <rect
                x="-15"
                y="-4.5"
                width={30 * twineProgress}
                height="2.8"
                rx="1.2"
                fill="#FFFDF7"
              />
              <rect
                x="-1.4"
                y="-11"
                width="2.8"
                height={16 * twineProgress}
                rx="1.2"
                fill="#FFFDF7"
              />
            </g>
          )}

          {/* Carry Handle & Crimson-Gold Bistro Seal Pop */}
          {sealScale > 0 && (
            <g transform={`translate(0, -3) scale(${sealScale})`}>
              <path
                d="M -6 -8 A 6 5.5 0 0 1 6 -8"
                fill="none"
                stroke="#9A5D2A"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="0" cy="0.8" r="5" fill="#9F1239" />
              <circle cx="0" cy="0" r="5" fill="#E11D48" />
              <circle cx="0" cy="0" r="2.2" fill="#FDE68A" />
            </g>
          )}

          {/* Progress Ring Indicator */}
          {progress < 0.84 && (
            <g transform="translate(0, -24)">
              <rect x="-18" y="-3" width="36" height="6" rx="3" fill="#2A1824" />
              <rect
                x="-16.5"
                y="-1.8"
                width={Math.max(4, progress * 33)}
                height="3.6"
                rx="1.8"
                fill="#34D399"
              />
            </g>
          )}
        </g>
      )}
    </g>
  );
};

