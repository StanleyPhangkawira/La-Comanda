import React from 'react';
import { BistroColor, CustomerParty } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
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

export const DirtyTableClutterSVG: React.FC<{
  isLarge: boolean;
  isCleaning?: boolean;
  cleanProgress?: number;
  hideClutter?: boolean;
}> = ({ isLarge, isCleaning = false, cleanProgress = 0, hideClutter = false }) => {
  const clampedProgress = Math.max(0, Math.min(1, cleanProgress));
  const clutterOpacity = hideClutter
    ? 0
    : isCleaning
    ? Math.max(0, 1 - clampedProgress * 1.12)
    : 1;
  const clutterScale = isCleaning ? Math.max(0.55, 1 - clampedProgress * 0.42) : 1;
  const barTrackW = 72;
  const barFillW = clampedProgress > 0.005 ? Math.max(4, clampedProgress * barTrackW) : 0;
  const barColor = clampedProgress > 0.72 ? '#34D399' : '#38BDF8';
  const barHighlight = clampedProgress > 0.72 ? '#A7F3D0' : '#BAE6FD';

  return (
    <g>
      {/* Stacked Lineless Soiled Plates */}
      {clutterOpacity > 0.02 && (
        <g
          transform={`translate(${isLarge ? -18 : -13}, -7) scale(${clutterScale.toFixed(3)})`}
          opacity={clutterOpacity}
        >
          <ellipse cx="2" cy="3" rx="12.5" ry="8.8" fill="url(#softFloorEllipseShadow)" />
          <ellipse cx="0" cy="1" rx="11.5" ry="8" fill="#C7B69B" />
          <ellipse cx="0" cy="-0.5" rx="11.5" ry="7.8" fill="#E9DEC9" />
          <ellipse cx="2" cy="-2.8" rx="9.5" ry="6.2" fill="#C7B69B" />
          <ellipse cx="2" cy="-4.2" rx="9.5" ry="6.2" fill="#F4ECE0" />
          <circle cx="-2" cy="-4.8" r="2" fill="#B45309" opacity="0.72" />
          <circle cx="4" cy="-3.2" r="1.4" fill="#991B1B" opacity="0.55" />
        </g>
      )}
      {/* Tipped Napkin & Mug */}
      {clutterOpacity > 0.02 && (
        <g
          transform={`translate(${isLarge ? 18 : 13}, 7) scale(${clutterScale.toFixed(3)})`}
          opacity={clutterOpacity}
        >
          <rect x="-8" y="-6" width="15" height="11" rx="3" transform="rotate(16)" fill="#DFD1B8" />
          <ellipse cx="-11" cy="5" rx="5" ry="3.2" fill="#78350F" opacity="0.38" />
          <circle cx="8" cy="-7" r="4.6" fill="#D5C3A6" />
          <circle cx="8" cy="-8.5" r="4.6" fill="#FFFDF7" />
          <circle cx="8" cy="-8.5" r="2.2" fill="#6F4E37" opacity="0.55" />
        </g>
      )}

      {isCleaning ? (
        <g pointerEvents="none">
          {/* Expanding Cleanliness Sheen Ring */}
          <ellipse
            cx="0"
            cy="-4"
            rx={16 + clampedProgress * 22}
            ry={9 + clampedProgress * 12}
            fill="#E0F2FE"
            fillOpacity={0.12 + clampedProgress * 0.16}
            stroke="#7DD3FC"
            strokeWidth="1.6"
            strokeOpacity={0.3 + clampedProgress * 0.4}
          />

          {/* Rising Effervescent Soap Bubbles */}
          <g className="animate-clean-bubble-a">
            <circle cx="-18" cy="-10" r="5" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1" />
            <circle cx="-19.5" cy="-11.5" r="1.5" fill="#FFFFFF" />
            <circle cx="16" cy="-12" r="4.4" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="0.9" />
            <circle cx="14.8" cy="-13.2" r="1.3" fill="#FFFFFF" />
          </g>
          <g className="animate-clean-bubble-b">
            <circle cx="-8" cy="-17" r="3.4" fill="#F0F9FF" stroke="#7DD3FC" strokeWidth="0.8" />
            <circle cx="21" cy="-5" r="3.2" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="0.8" />
            <circle cx="-14" cy="3" r="3.6" fill="#FFFDF7" stroke="#BAE6FD" strokeWidth="0.8" />
          </g>

          {/* Twinkling Clean Sparkles */}
          <g className="animate-clean-suds" opacity={0.65 + clampedProgress * 0.35}>
            <path
              d="M 20 -20 L 21.6 -16.2 L 25.4 -14.6 L 21.6 -13 L 20 -9.2 L 18.4 -13 L 14.6 -14.6 L 18.4 -16.2 Z"
              fill="#FEF08A"
              stroke="#FFFFFF"
              strokeWidth="0.7"
            />
            <path
              d="M -22 -6 L -20.8 -3.4 L -18.2 -2.2 L -20.8 -1 L -22 1.6 L -23.2 -1 L -25.8 -2.2 L -23.2 -3.4 Z"
              fill="#FFFFFF"
            />
            {clampedProgress > 0.45 && (
              <path
                d="M 2 -24 L 3.3 -21 L 6.3 -19.7 L 3.3 -18.4 L 2 -15.4 L 0.7 -18.4 L -2.3 -19.7 L 0.7 -21 Z"
                fill="#A7F3D0"
                stroke="#FFFFFF"
                strokeWidth="0.6"
              />
            )}
          </g>

          {/* Lively Figure-8 Buffing Sponge Motion */}
          <g transform="translate(0, -8)">
            <g className="animate-table-clean-scrub">
              <ellipse cx="0" cy="5" rx="12.5" ry="5" fill="#0284C7" opacity="0.26" />
              <rect x="-10" y="-5.5" width="20" height="11" rx="4" fill="#FACC15" stroke="#CA8A04" strokeWidth="1" />
              <rect x="-10" y="1.5" width="20" height="4.2" rx="1.8" fill="#2E9E6B" />
              <circle cx="-4.5" cy="-2.2" r="1.4" fill="#FEF08A" />
              <circle cx="3.5" cy="-1.6" r="1.6" fill="#FEF08A" />
              <circle cx="0" cy="-3.4" r="1.1" fill="#FEF08A" />
              <circle cx="-8.5" cy="-6" r="4" fill="#E0F2FE" />
              <circle cx="8.5" cy="-5" r="3.4" fill="#BAE6FD" />
              <circle cx="1.5" cy="-7.2" r="2.6" fill="#FFFFFF" opacity="0.92" />
            </g>
          </g>

          {/* Tactile 2.5D Tabletop Cleaning Progress Bar */}
          <g transform="translate(0, 20)">
            <rect x="-39" y="-5.5" width="78" height="15" rx="7.5" fill="#143D33" />
            <rect x="-39" y="-8" width="78" height="14.5" rx="7.25" fill="#24131D" />
            <rect x="-36" y="-5" width={barTrackW} height="8.5" rx="4.25" fill="#3B2331" />
            {barFillW > 0 && (
              <>
                <rect
                  x="-36"
                  y="-5"
                  width={barFillW}
                  height="8.5"
                  rx="4.25"
                  fill={barColor}
                />
                <rect
                  x="-35"
                  y="-4"
                  width={Math.max(2, barFillW - 2)}
                  height="2.8"
                  rx="1.4"
                  fill={barHighlight}
                  opacity="0.9"
                />
                {clampedProgress < 0.99 && (
                  <circle
                    cx={-36 + barFillW - 2}
                    cy="-0.75"
                    r="3.2"
                    fill="#FFFFFF"
                    opacity="0.85"
                  />
                )}
              </>
            )}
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

  const clusterScale = count >= 5 ? 1.14 : 1.2;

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
            size="normal"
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
