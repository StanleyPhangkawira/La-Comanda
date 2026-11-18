import React from 'react';
import { BistroColor, CustomerParty } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { WorldThemePalette } from '../../data/worldThemes';
import { VoxelCustomerSVG } from '../VoxelCustomerSVG';
import { getWaitingClusterOffsets } from './floorCoords';

/**
 * Geometric Suit Emblem paired with every Bistro Color:
 * CORAL (Red) = Heart, TEAL (Blue) = Diamond, GOLD (Yellow) = Star,
 * PLUM (Purple) = Club, GREEN (Green) = Four-Leaf Clover
 */
export const BistroSuitEmblemSVG: React.FC<{
  colorId: BistroColor;
  x?: number;
  y?: number;
  size?: number;
}> = ({ colorId, x = 0, y = 0, size = 1 }) => {
  const theme = BISTRO_COLOR_THEMES[colorId];
  return (
    <g transform={`translate(${x}, ${y}) scale(${size})`}>
      <circle cx="0" cy="1.5" r="10.2" fill={theme.darkHex} fillOpacity="0.4" />
      <circle cx="0" cy="0" r="10.2" fill="#FFFDF7" />
      <circle cx="0" cy="-1.2" r="8.4" fill="#FFFFFF" fillOpacity="0.65" />
      {colorId === 'CORAL' && (
        <path
          d="M 0 5.5 C -1 4.2 -5.8 0.5 -5.8 -2.5 C -5.8 -4.7 -4 -6.2 -2 -6.2 C -0.8 -6.2 -0.1 -5.4 0 -4.7 C 0.1 -5.4 0.8 -6.2 2 -6.2 C 4 -6.2 5.8 -4.7 5.8 -2.5 C 5.8 0.5 1 4.2 0 5.5 Z"
          fill={theme.clothHex}
        />
      )}
      {colorId === 'TEAL' && (
        <path d="M 0 -6.2 L 5.6 0 L 0 6.2 L -5.6 0 Z" fill={theme.clothHex} />
      )}
      {colorId === 'GOLD' && (
        <path
          d="M 0 -6.2 L 1.7 -2.1 L 6.1 -1.8 L 2.7 1.1 L 3.8 5.4 L 0 3 L -3.8 5.4 L -2.7 1.1 L -6.1 -1.8 L -1.7 -2.1 Z"
          fill={theme.clothHex}
        />
      )}
      {colorId === 'PLUM' && (
        <g fill={theme.clothHex}>
          <circle cx="0" cy="-3.2" r="2.7" />
          <circle cx="-2.8" cy="1.1" r="2.7" />
          <circle cx="2.8" cy="1.1" r="2.7" />
          <path d="M -1.5 2 L 1.5 2 L 2.4 5.8 L -2.4 5.8 Z" />
        </g>
      )}
      {colorId === 'GREEN' && (
        <g fill={theme.clothHex}>
          <circle cx="0" cy="-3.3" r="2.6" />
          <circle cx="-3.3" cy="0" r="2.6" />
          <circle cx="3.3" cy="0" r="2.6" />
          <circle cx="0" cy="3.1" r="2.4" />
          <path d="M -0.8 3.5 L 0.8 3.5 L 1.4 6.5 L -1.4 6.5 Z" />
        </g>
      )}
    </g>
  );
};

export const PatienceHeartsBarSVG: React.FC<{
  x: number;
  y: number;
  hearts: number;
  compact?: boolean;
  calmFreezeSec?: number;
}> = ({ x, y, hearts, compact = false, calmFreezeSec = 0 }) => {
  const spacing = compact ? 13 : 15;
  const width = spacing * 5 + 12;
  const isCritical = hearts <= 1;
  const isChilled = calmFreezeSec > 0;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={-width / 2 + 1.5}
        y="-7.5"
        width={width}
        height="21"
        rx="10"
        fill="#24121D"
        fillOpacity="0.34"
      />
      <rect
        x={-width / 2}
        y="-10"
        width={width}
        height="20"
        rx="10"
        fill={isChilled ? '#0284C7' : isCritical ? '#9F1239' : '#563747'}
      />
      <rect
        x={-width / 2}
        y="-10"
        width={width}
        height="16.5"
        rx="9"
        fill={isChilled ? '#0EA5E9' : isCritical ? '#E11D48' : '#3F2534'}
      />
      {[0, 1, 2, 3, 4].map((idx) => {
        const filled = idx < hearts;
        const hx = -((4 * spacing) / 2) + idx * spacing;
        const scale = compact ? 0.52 : 0.6;
        return (
          <g key={idx} transform={`translate(${hx}, 0.5) scale(${scale})`}>
            <path
              d="M 0 8 C -1.5 6.5 -10 1 -10 -4.5 C -10 -8 -7 -10.5 -3.8 -10.5 C -1.7 -10.5 -0.4 -9.3 0 -8.2 C 0.4 -9.3 1.7 -10.5 3.8 -10.5 C 7 -10.5 10 -8 10 -4.5 C 10 1 1.5 6.5 0 8 Z"
              fill={filled ? (isChilled ? '#BAE6FD' : '#F43F5E') : '#24131D'}
            />
            {filled && (
              <path
                d="M -6.5 -4.5 C -6.5 -6.8 -4.5 -8.5 -2.6 -8.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
      {isChilled && (
        <g transform={`translate(${width / 2 + 12}, -1)`}>
          <rect x="-12" y="-9" width="24" height="17" rx="8.5" fill="#0369A1" />
          <rect x="-12" y="-10.5" width="24" height="17" rx="8.5" fill="#38BDF8" />
          <text
            x="0"
            y="1.5"
            textAnchor="middle"
            fill="#F0F9FF"
            fontSize="9.5"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            {Math.ceil(calmFreezeSec)}s
          </text>
        </g>
      )}
    </g>
  );
};

export const AngryParticlesGroup: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x}, ${y})`} pointerEvents="none">
    <g className="animate-angry-particle" style={{ animationDelay: '0s' }}>
      <circle cx="-36" cy="-20" r="4.5" fill="#F43F5E" />
      <circle cx="-31" cy="-23" r="3" fill="#FDA4AF" />
    </g>
    <g className="animate-angry-particle" style={{ animationDelay: '0.35s' }}>
      <circle cx="36" cy="-22" r="4.5" fill="#F43F5E" />
      <circle cx="41" cy="-25" r="3" fill="#FDA4AF" />
    </g>
  </g>
);

/**
 * Clean Lineless 2.5D Cushioned Booth Chair:
 * - Zero black outlines, no stick armrests, no dashed lines
 * - Extruded wood base, rich front depth lip, bright top cushion, sculpted backrest + angled floor shadow
 */
export const BoothChairSVG: React.FC<{
  x: number;
  y: number;
  side: 'left' | 'right';
  seatColor: BistroColor | null;
  seatStreak?: number;
  previewMatch?: boolean;
  isLeadSnap?: boolean;
  worldTheme: WorldThemePalette;
  isFurnitureUpgraded?: boolean;
}> = ({
  x,
  y,
  side,
  seatColor,
  seatStreak = 0,
  previewMatch = false,
  isLeadSnap = false,
  worldTheme,
  isFurnitureUpgraded = false,
}) => {
  const theme = seatColor ? BISTRO_COLOR_THEMES[seatColor] : null;
  const cushionTop = theme ? theme.clothHex : worldTheme.emptyChairTop;
  const cushionHighlight = theme ? theme.badgeBg : worldTheme.emptyChairHighlight;
  const cushionFront = theme ? theme.trimHex : worldTheme.emptyChairFront;
  const backShadow = theme ? theme.darkHex : worldTheme.emptyChairShadow;
  const showStreakBadge = Boolean(theme && seatStreak >= 2);
  const w = worldTheme.worldNumber;
  const isLeft = side === 'left';
  const dir = isLeft ? 1 : -1;

  const renderUpgradedLegs = () => {
    if (!isFurnitureUpgraded) {
      return (
        <>
          <rect x="-12" y="10" width="5" height="8" rx="2.2" fill={worldTheme.chairLeg} />
          <rect x="7" y="10" width="5" height="8" rx="2.2" fill={worldTheme.chairLeg} />
        </>
      );
    }
    // Mid-century splayed brass-ferrule legs (W6) & sleek coastal/harbor sled legs (W5, W11)
    if (w === 6) {
      return (
        <>
          <path d="M -10 10 L -14 18.5" stroke={worldTheme.chairLeg} strokeWidth="4" strokeLinecap="round" />
          <path d="M 10 10 L 14 18.5" stroke={worldTheme.chairLeg} strokeWidth="4" strokeLinecap="round" />
          <circle cx="-14" cy="18.5" r="2" fill="#FACC15" />
          <circle cx="14" cy="18.5" r="2" fill="#FACC15" />
        </>
      );
    }
    if (w === 11) {
      return (
        <>
          <path d="M -12 10 L -12 17 L 12 17 L 12 10" fill="none" stroke="#94A3B8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M -10 17 L 10 17" stroke="#E2E8F0" strokeWidth="1.2" strokeLinecap="round" />
        </>
      );
    }
    if (w === 8 || w === 12) {
      return (
        <>
          <rect x="-12.5" y="10" width="5.2" height="8.5" rx="2" fill={worldTheme.chairLeg} />
          <rect x="7.3" y="10" width="5.2" height="8.5" rx="2" fill={worldTheme.chairLeg} />
          <rect x="-13" y="15.5" width="6.2" height="3" rx="1.2" fill="#FACC15" />
          <rect x="6.8" y="15.5" width="6.2" height="3" rx="1.2" fill="#FACC15" />
        </>
      );
    }
    return (
      <>
        <rect x="-12.5" y="9.5" width="5.2" height="8.5" rx="2.2" fill={worldTheme.chairLeg} />
        <rect x="7.3" y="9.5" width="5.2" height="8.5" rx="2.2" fill={worldTheme.chairLeg} />
      </>
    );
  };

  const renderBackrest = () => {
    const bx = isLeft ? -22 : 10.5;
    const emblemX = isLeft ? -16.2 : 16.2;

    if (!isFurnitureUpgraded) {
      return (
        <g>
          <rect x={bx} y="-18" width="11.5" height="31" rx="5.5" fill={backShadow} />
          <rect x={bx} y="-21" width="11.5" height="29" rx="5.5" fill={cushionFront} />
          <rect x={isLeft ? -21 : 11.5} y="-21" width="9.5" height="22" rx="4.5" fill={cushionTop} />
          <rect x={isLeft ? -19 : 14} y="-19.5" width="5" height="3" rx="1.5" fill={cushionHighlight} fillOpacity="0.4" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-5.5} size={0.62} />}
        </g>
      );
    }

    // W1: Arched Bistro Spindle-Crest Backrest
    if (w === 1) {
      return (
        <g>
          <rect x={bx} y="-20" width="11.5" height="33" rx="5.5" fill={worldTheme.chairLeg} />
          <rect x={bx} y="-23" width="11.5" height="31" rx="5.5" fill={worldTheme.chairWood} />
          <circle cx={emblemX} cy="-23" r="5.5" fill={worldTheme.chairWood} />
          <rect x={isLeft ? -20.5 : 12} y="-19" width="8.5" height="19" rx="4" fill={cushionTop} />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-8.5} size={0.6} />}
        </g>
      );
    }

    // W2: Moorish Keyhole-Arch Wrought-Iron & Cushion Backrest
    if (w === 2) {
      return (
        <g>
          <path
            d={`M ${bx} 12 L ${bx} -16 C ${bx} -25 ${bx + 11.5} -25 ${bx + 11.5} -16 L ${bx + 11.5} 12 Z`}
            fill="#1E293B"
          />
          <rect x={isLeft ? -20.5 : 12} y="-19" width="8.5" height="22" rx="4.2" fill={cushionTop} />
          <circle cx={emblemX} cy="-21.5" r="2.3" fill="#FACC15" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-6} size={0.6} />}
        </g>
      );
    }

    // W3: Clockwork Rounded Walnut & Warm Brass Medallion Brasserie Chair
    if (w === 3) {
      return (
        <g>
          <rect x={bx} y="-17" width="11.5" height="30" rx="5.6" fill={worldTheme.chairLeg} />
          <rect x={bx} y="-20" width="11.5" height="28" rx="5.6" fill={worldTheme.chairWood} />
          <ellipse cx={emblemX} cy="-19" rx="6.8" ry="6.2" fill="#D97706" />
          <ellipse cx={emblemX} cy="-20" rx="5.8" ry="5.2" fill="#FBBF24" />
          <rect x={isLeft ? -20.5 : 12} y="-17" width="8.5" height="20" rx="4.2" fill={cushionTop} />
          <circle cx={emblemX} cy="-20" r="2.2" fill="#78350F" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-7.5} size={0.58} />}
        </g>
      );
    }

    // W4: Barcelona Modernisme Symmetric Scalloped-Arch Velvet Chair
    if (w === 4) {
      return (
        <g>
          <rect x={bx} y="-19" width="11.5" height="32" rx="5.8" fill={backShadow} />
          <circle cx={emblemX - 2.6} cy="-19.5" r="4.2" fill={backShadow} />
          <circle cx={emblemX + 2.6} cy="-19.5" r="4.2" fill={backShadow} />
          <circle cx={emblemX} cy="-22.2" r="4.5" fill={backShadow} />
          <rect x={bx} y="-20" width="11.5" height="28" rx="5.5" fill={cushionFront} />
          <rect x={isLeft ? -20.5 : 12} y="-19" width="8.5" height="22" rx="4.2" fill={cushionTop} />
          <circle cx={emblemX} cy="-22.2" r="2.3" fill="#F472B6" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-7.5} size={0.6} />}
        </g>
      );
    }

    // W5: Coastal Louvered Slatted Driftwood Chair
    if (w === 5) {
      return (
        <g>
          <rect x={bx} y="-22" width="11.5" height="35" rx="3.5" fill={worldTheme.chairLeg} />
          <rect x={bx} y="-24" width="11.5" height="33" rx="3.5" fill={worldTheme.chairWood} />
          <rect x={isLeft ? -20.5 : 12} y="-20" width="8.5" height="5" rx="2" fill={cushionTop} />
          <rect x={isLeft ? -20.5 : 12} y="-13" width="8.5" height="11" rx="2.5" fill={cushionTop} />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-7.5} size={0.58} />}
        </g>
      );
    }

    // W6: Mid-Century Curved Wraparound Shell Chair
    if (w === 6) {
      return (
        <g>
          <rect x={bx - 0.5} y="-14" width="12.5" height="26" rx="6" fill={worldTheme.chairWood} />
          <rect x={bx} y="-17" width="11.5" height="25" rx="5.8" fill={cushionFront} />
          <rect x={isLeft ? -21 : 11.5} y="-17" width="9.5" height="19" rx="4.8" fill={cushionTop} />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-7.5} size={0.6} />}
        </g>
      );
    }

    // W7: Conservatory Botanical Leaf-Scroll Iron Backrest
    if (w === 7) {
      return (
        <g>
          <rect x={bx} y="-19" width="11.5" height="32" rx="5.5" fill="#14532D" />
          <rect x={isLeft ? -20.5 : 12} y="-18" width="8.5" height="22" rx="4.2" fill={cushionTop} />
          <ellipse cx={emblemX} cy="-21.5" rx="4.2" ry="2.6" fill="#22C55E" />
          <circle cx={emblemX} cy="-22.2" r="1.4" fill="#FBCFE8" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-6.5} size={0.6} />}
        </g>
      );
    }

    // W8: Gran Gala Smooth Arched-Crown Tufted Baroque Chair
    if (w === 8) {
      return (
        <g>
          <rect x={bx} y="-20" width="11.5" height="33" rx="5.8" fill={backShadow} />
          <ellipse cx={emblemX} cy="-21.5" rx="6.4" ry="5.5" fill={backShadow} />
          <rect x={bx} y="-22" width="11.5" height="30" rx="5.5" fill={cushionFront} />
          <ellipse cx={emblemX} cy="-22.5" rx="5.4" ry="4.6" fill={cushionFront} />
          <rect x={isLeft ? -20.5 : 12} y="-21" width="8.5" height="21" rx="4.2" fill={cushionTop} />
          <circle cx={emblemX} cy="-25.2" r="2.4" fill="#FDE047" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-8.5} size={0.62} />}
        </g>
      );
    }

    // W9: Carved Cedar Mashrabiya-Notched Bazaar Chair
    if (w === 9) {
      return (
        <g>
          <polygon
            points={`${bx},12 ${bx},-19 ${emblemX},-26 ${bx + 11.5},-19 ${bx + 11.5},12`}
            fill="#7C2D12"
          />
          <rect x={isLeft ? -20.5 : 12} y="-18" width="8.5" height="22" rx="3" fill={cushionTop} />
          <polygon points={`${emblemX},-24.5 ${emblemX + 2.4},-22 ${emblemX},-19.5 ${emblemX - 2.4},-22`} fill="#FBBF24" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-6.5} size={0.6} />}
        </g>
      );
    }

    // W10: Alpine Timber Heart-Cutout Chalet Chair
    if (w === 10) {
      return (
        <g>
          <rect x={bx} y="-21" width="11.5" height="34" rx="3" fill={worldTheme.chairLeg} />
          <rect x={bx} y="-23" width="11.5" height="32" rx="3" fill={worldTheme.chairWood} />
          <rect x={isLeft ? -20.5 : 12} y="-18.5" width="8.5" height="20" rx="3" fill={cushionTop} />
          <circle cx={emblemX - 1.5} cy="-20.8" r="1.7" fill="#FFFDF7" />
          <circle cx={emblemX + 1.5} cy="-20.8" r="1.7" fill="#FFFDF7" />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-7.5} size={0.6} />}
        </g>
      );
    }

    // W11: San Sebastián Harbor Scalloped Shell Chair
    if (w === 11) {
      return (
        <g>
          <ellipse cx={emblemX} cy="-7" rx="6.8" ry="15.5" fill={backShadow} stroke="#CBD5E1" strokeWidth="1.5" />
          <ellipse cx={emblemX} cy="-8.5" rx="5.8" ry="14" fill={cushionFront} />
          <ellipse cx={emblemX} cy="-9.5" rx="4.6" ry="11.5" fill={cushionTop} />
          {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-9} size={0.58} />}
        </g>
      );
    }

    // W12: Imperial Crown-Crested Plaza Real Throne Chair
    return (
      <g>
        <path
          d={`M ${bx - 0.5} 12 L ${bx - 0.5} -22 L ${emblemX} -29 L ${bx + 12} -22 L ${bx + 12} 12 Z`}
          fill={backShadow}
          stroke="#FDE047"
          strokeWidth="1.4"
        />
        <rect x={isLeft ? -21 : 11.5} y="-21" width="9.5" height="23" rx="4" fill={cushionTop} />
        <polygon
          points={`${emblemX - 4},-22 ${emblemX - 2.5},-26.5 ${emblemX},-24.2 ${emblemX + 2.5},-26.5 ${emblemX + 4},-22`}
          fill="#FDE047"
        />
        {seatColor && <BistroSuitEmblemSVG colorId={seatColor} x={emblemX} y={-8.5} size={0.62} />}
      </g>
    );
  };

  return (
    <g transform={`translate(${x}, ${y}) scale(1.22)`}>
      {/* Long 45° Gradient Directional Floor Shadow */}
      <ellipse cx="14" cy="22" rx="26" ry="10.5" transform="rotate(24 14 22)" fill="url(#amberCastShadowGrad)" />
      <ellipse cx="4" cy="17" rx="19" ry="7.2" fill="url(#softFloorEllipseShadow)" />

      {/* Warm Match / Lead-Snap Floor Halo */}
      {(previewMatch || isLeadSnap) && (
        <g>
          <ellipse
            cx="0"
            cy="2"
            rx="27"
            ry="23"
            fill={previewMatch ? '#FDE047' : '#78C8BE'}
            fillOpacity={previewMatch ? 0.42 : 0.28}
          />
          {previewMatch && (
            <path
              d="M 0 -24 C -1 -25.2 -5.5 -28.5 -5.5 -31 C -5.5 -33 -3.8 -34.5 -1.8 -34.5 C -0.7 -34.5 -0.1 -33.8 0 -33 C 0.1 -33.8 0.7 -34.5 1.8 -34.5 C 3.8 -34.5 5.5 -33 5.5 -31 C 5.5 -28.5 1 -25.2 0 -24 Z"
              fill="#F7BA55"
            />
          )}
        </g>
      )}

      {renderUpgradedLegs()}

      {/* Sculpted Seat Base */}
      <rect
        x="-16"
        y="-2"
        width="32"
        height="15"
        rx={isFurnitureUpgraded && (w === 6 || w === 11) ? 9 : 6.5}
        fill={worldTheme.chairWood}
      />

      {/* Extruded Front Cushion Depth & Bright Lit Top Cushion */}
      <rect
        x="-15.5"
        y="-6"
        width="31"
        height="16.5"
        rx={isFurnitureUpgraded && (w === 6 || w === 11) ? 9.5 : 7}
        fill={cushionFront}
      />
      <rect
        x="-15.5"
        y="-11"
        width="31"
        height="15.5"
        rx={isFurnitureUpgraded && (w === 6 || w === 11) ? 9.5 : 7}
        fill={cushionTop}
      />
      <rect x="-11" y="-9.2" width="22" height="4.2" rx="2.1" fill={cushionHighlight} fillOpacity="0.34" />

      {/* Darker-shade Chair Color Streak Multiplier (x2..x4; never shown at 1) */}
      {showStreakBadge && theme && (
        <text
          x={isLeft ? 1.5 : -1.5}
          y="0.5"
          textAnchor="middle"
          fill={theme.darkHex}
          fontSize="11.5"
          fontWeight="900"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="-0.5"
        >
          x{Math.min(4, seatStreak)}
        </text>
      )}

      {renderBackrest()}
    </g>
  );
};

export const ServedDishSVG: React.FC<{
  x: number;
  y: number;
  dishSeed: number;
  eatProgress: number;
}> = ({ x, y, dishSeed, eatProgress }) => {
  const isDrink = dishSeed % 3 === 0;
  const clamped = Math.min(1, Math.max(0, eatProgress));
  const stage = clamped < 0.28 ? 0 : clamped < 0.62 ? 1 : clamped < 0.88 ? 2 : 3;
  const circumference = 2 * Math.PI * 14.5;
  const ringDashOffset = circumference * clamped;

  return (
    <g transform={`translate(${x}, ${y}) scale(1.18)`}>
      {/* Circular Consumption Halo */}
      <circle cx="0" cy="0" r="14.5" fill="none" stroke="#E5DAC8" strokeWidth="2.2" opacity="0.65" />
      <circle
        cx="0"
        cy="0"
        r="14.5"
        fill="none"
        stroke="#2E9E6B"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={ringDashOffset}
        transform="rotate(-90)"
      />

      {/* Angled Gradient Shadow + Lineless 2.5D Plate */}
      <ellipse cx="2.2" cy="3.2" rx="12.5" ry="9.2" fill="url(#softFloorEllipseShadow)" />
      <ellipse cx="0" cy="1.8" rx="11.5" ry="8.2" fill="#D5C8B2" />
      <ellipse cx="0" cy="0" rx="11.5" ry="8.2" fill="#FFFDF7" />
      <ellipse cx="0" cy="-0.4" rx="8.2" ry="5.6" fill="#F3EBDD" />

      {isDrink ? (
        <g>
          <circle cx="0" cy="0.6" r="5.5" fill="#C9B39C" />
          <circle cx="0" cy="-0.6" r="5.5" fill="#FFFDF7" />
          {stage === 0 && (
            <>
              <circle cx="0" cy="-0.9" r="4.3" fill="#6F4E37" />
              <circle cx="-0.8" cy="-1.5" r="2" fill="#E6CCB2" />
            </>
          )}
          {stage === 1 && (
            <>
              <circle cx="0" cy="-0.9" r="3.2" fill="#6F4E37" />
              <circle cx="0" cy="-1.1" r="1.2" fill="#D4A373" />
            </>
          )}
          {stage === 2 && <circle cx="0" cy="-0.6" r="1.8" fill="#6F4E37" opacity="0.7" />}
          {stage === 3 && <circle cx="0.5" cy="-0.6" r="1.1" fill="#A47148" opacity="0.45" />}
        </g>
      ) : (
        <g>
          {stage === 0 && (
            <>
              <ellipse cx="0" cy="0.5" rx="7" ry="4.8" fill="#C26D1F" />
              <ellipse cx="0" cy="-0.6" rx="7" ry="4.6" fill="#F29F3D" />
              <circle cx="-2.4" cy="-1.3" r="1.8" fill="#E04D2E" />
              <circle cx="2.6" cy="0.1" r="1.6" fill="#59A852" />
              <circle cx="0.2" cy="1.7" r="1.2" fill="#FDE68A" />
            </>
          )}
          {stage === 1 && (
            <>
              <path
                d="M -5.5 -2.5 Q 1 -5.5 6.2 -1 Q 5.5 3.5 -1 3.8 Q -3.5 1 -5.5 -2.5 Z"
                fill="#F29F3D"
              />
              <circle cx="2.2" cy="-0.5" r="1.5" fill="#59A852" />
              <circle cx="-3.5" cy="2" r="0.9" fill="#D97706" />
            </>
          )}
          {stage === 2 && (
            <>
              <ellipse cx="2.2" cy="0.5" rx="3.2" ry="2.2" fill="#F29F3D" />
              <circle cx="-2.5" cy="-1.5" r="1" fill="#E04D2E" opacity="0.6" />
              <circle cx="-1" cy="2.2" r="0.8" fill="#B45309" opacity="0.65" />
            </>
          )}
          {stage === 3 && (
            <>
              <circle cx="-2" cy="-1" r="0.9" fill="#B45309" opacity="0.55" />
              <circle cx="2.5" cy="1.2" r="0.8" fill="#9A3412" opacity="0.5" />
              <circle cx="0.5" cy="-1.8" r="0.7" fill="#59A852" opacity="0.55" />
              <line x1="-5" y1="3.5" x2="5" y2="-3.5" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
            </>
          )}
        </g>
      )}

      {stage <= 1 && (
        <g className="animate-steam-rise" opacity={stage === 0 ? 1 : 0.55}>
          <path d="M -3 -7 Q -5 -11 -2 -14" fill="none" stroke="#FFFDF7" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 3 -6 Q 5 -10 2 -13" fill="none" stroke="#FFFDF7" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

export const DirtyTableClutterSVG: React.FC<{
  isLarge: boolean;
  isCleaning?: boolean;
  cleanProgress?: number;
}> = ({ isLarge, isCleaning = false, cleanProgress = 0 }) => {
  const clutterOpacity = isCleaning ? Math.max(0.12, 1 - cleanProgress * 0.92) : 1;
  const clampedProgress = Math.max(0, Math.min(1, cleanProgress));

  return (
    <g>
      {/* Stacked Lineless Soiled Plates */}
      <g transform={`translate(${isLarge ? -18 : -13}, -7)`} opacity={clutterOpacity}>
        <ellipse cx="2" cy="3" rx="12.5" ry="8.8" fill="url(#softFloorEllipseShadow)" />
        <ellipse cx="0" cy="1" rx="11.5" ry="8" fill="#C7B69B" />
        <ellipse cx="0" cy="-0.5" rx="11.5" ry="7.8" fill="#E9DEC9" />
        <ellipse cx="2" cy="-2.8" rx="9.5" ry="6.2" fill="#C7B69B" />
        <ellipse cx="2" cy="-4.2" rx="9.5" ry="6.2" fill="#F4ECE0" />
        <circle cx="-2" cy="-4.8" r="2" fill="#B45309" opacity="0.72" />
        <circle cx="4" cy="-3.2" r="1.4" fill="#991B1B" opacity="0.55" />
      </g>
      {/* Tipped Napkin & Mug */}
      <g transform={`translate(${isLarge ? 18 : 13}, 7)`} opacity={clutterOpacity}>
        <rect x="-8" y="-6" width="15" height="11" rx="3" transform="rotate(16)" fill="#DFD1B8" />
        <ellipse cx="-11" cy="5" rx="5" ry="3.2" fill="#78350F" opacity="0.38" />
        <circle cx="8" cy="-7" r="4.6" fill="#D5C3A6" />
        <circle cx="8" cy="-8.5" r="4.6" fill="#FFFDF7" />
        <circle cx="8" cy="-8.5" r="2.2" fill="#6F4E37" opacity="0.55" />
      </g>

      {isCleaning ? (
        <g pointerEvents="none">
          {/* Active Soap Suds & Sparkles */}
          <g className="animate-clean-suds">
            <circle cx="-16" cy="-12" r="4.5" fill="#E0F2FE" />
            <circle cx="-10" cy="-15" r="3" fill="#BAE6FD" />
            <circle cx="15" cy="-11" r="4.2" fill="#E0F2FE" />
            <circle cx="19" cy="-6" r="2.6" fill="#7DD3FC" />
            <circle cx="-12" cy="4" r="3.2" fill="#FFFDF7" opacity="0.9" />
            <path d="M 18 -18 L 19.2 -15 L 22 -13.8 L 19.2 -12.6 L 18 -9.5 L 16.8 -12.6 L 14 -13.8 L 16.8 -15 Z" fill="#38BDF8" />
            <path d="M -20 -4 L -19 -2 L -17 -1 L -19 0 L -20 2 L -21 0 L -23 -1 L -21 -2 Z" fill="#FFFDF7" />
          </g>

          {/* Scrubbing Sponge Motion Across Tabletop */}
          <g transform="translate(0, -8)">
            <g className="animate-table-clean-scrub">
              <ellipse cx="0" cy="4.5" rx="11" ry="4.5" fill="#0284C7" opacity="0.28" />
              <rect x="-9" y="-5" width="18" height="10" rx="3.5" fill="#FACC15" />
              <rect x="-9" y="1.5" width="18" height="3.8" rx="1.6" fill="#2E9E6B" />
              <circle cx="-4" cy="-2" r="1.3" fill="#FEF08A" />
              <circle cx="3" cy="-1.5" r="1.5" fill="#FEF08A" />
              <circle cx="-7" cy="-5.5" r="3.4" fill="#E0F2FE" />
              <circle cx="7.5" cy="-4.5" r="2.8" fill="#BAE6FD" />
            </g>
          </g>

          {/* Tactile 2.5D Tabletop Cleaning Progress Bar */}
          <g transform="translate(0, 18)">
            <rect x="-36" y="-5" width="72" height="14" rx="7" fill="#143D33" />
            <rect x="-36" y="-7" width="72" height="13" rx="6.5" fill="#24131D" />
            <rect x="-33" y="-4" width="66" height="7" rx="3.5" fill="#3B2331" />
            <rect
              x="-33"
              y="-4"
              width={Math.max(7, clampedProgress * 66)}
              height="7"
              rx="3.5"
              fill="#38BDF8"
            />
            <rect
              x="-32"
              y="-3.2"
              width={Math.max(4, clampedProgress * 64)}
              height="2.4"
              rx="1.2"
              fill="#BAE6FD"
              opacity="0.85"
            />
          </g>
        </g>
      ) : (
        /* Two-Layer Animated Sponge Icon Bubble */
        <g transform="translate(0, -4)">
          <g className="animate-float-bubble">
            <circle cx="0" cy="2" r="15" fill="#0284C7" />
            <circle cx="0" cy="0" r="15" fill="#E0F2FE" />
            <rect x="-7.5" y="-4.5" width="15" height="9" rx="3" fill="#FACC15" />
            <rect x="-7.5" y="1" width="15" height="3.5" rx="1.5" fill="#2E9E6B" />
            <path d="M 9 -9 L 10 -6 L 13 -5 L 10 -4 L 9 -1 L 8 -4 L 5 -5 L 8 -6 Z" fill="#0EA5E9" />
          </g>
        </g>
      )}
    </g>
  );
};

/**
 * Front-facing waiting party rendered directly on the Host Stand rug (NO white box, NO color dots, NO text pill!)
 */
export const WaitingPartyFrontClusterSVG: React.FC<{
  party: CustomerParty;
  isAngry: boolean;
  hoveredMemberIdx?: number | null;
}> = ({ party, isAngry, hoveredMemberIdx = null }) => {
  const count = party.customers.length;
  const offsets = getWaitingClusterOffsets(count);

  const clusterScale =
    count === 1
      ? 1.24
      : count === 2
      ? 1.2
      : count === 3
      ? 1.15
      : count === 4
      ? 1.08
      : count === 5
      ? 1.0
      : 0.92;

  const isPartyHappy = Boolean(party.happyTimerSec && party.happyTimerSec > 0);

  return (
    <g>
      {party.customers.map((cust, cIdx) => {
        const pos = offsets[cIdx] || { dx: 0, dy: 0 };
        return (
          <VoxelCustomerSVG
            key={cust.id}
            x={pos.dx}
            y={pos.dy}
            variant={cust.avatarVariant}
            archetype={party.archetype}
            genderHint={cust.genderHint}
            facing="front"
            served={false}
            isCurrentTarget={false}
            seatIndex={cIdx + party.partyNumber}
            size="mini"
            scaleMult={clusterScale}
            isAngry={isAngry}
            isHappy={isPartyHappy}
            isHovered={!isPartyHappy && hoveredMemberIdx === cIdx}
            colorId={cust.colorId}
          />
        );
      })}
    </g>
  );
};
