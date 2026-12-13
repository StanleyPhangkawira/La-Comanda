import React, { useId } from 'react';

export type WorkstationUpgradeKind = 'CHEF' | 'COOLER' | 'PODIUM' | 'VINYL';

export const GreenUpgradeArrow: React.FC<{ x?: number; y?: number; scale?: number }> = ({
  x = 0,
  y = 0,
  scale = 1,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale.toFixed(3)})`}>
      <defs>
        <linearGradient id={`upArrGrad_${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D9F99D" />
          <stop offset="45%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>
      <g className="animate-drink-pulse">
        <path
          d="M 0 -22 L 16 -5 L 8 -5 L 8 12 L -8 12 L -8 -5 L -16 -5 Z"
          fill="#4ADE80"
          opacity="0.34"
        />
        <path
          d="M 0 -18.5 L 13.5 -4.5 L 6.2 -4.5 L 6.2 9.5 L -6.2 9.5 L -6.2 -4.5 L -13.5 -4.5 Z"
          fill={`url(#upArrGrad_${uid})`}
          stroke="#14532D"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M 0 -15 L 9 -6 L 4 -6 L 4 6.5 L -1.5 6.5 L -1.5 -6 L -8.5 -6 Z"
          fill="#ECFCCB"
          opacity="0.52"
        />
      </g>
    </g>
  );
};

const WorkstationIconGlyph: React.FC<{
  kind: WorkstationUpgradeKind;
  color: string;
}> = ({ kind, color }) => {
  if (kind === 'CHEF') {
    return (
      <path
        d="M 2 -9.5 L -5.5 -0.5 L -0.2 -0.5 L -2.2 8.5 L 6.5 -1.5 L 1.2 -1.5 Z"
        fill={color}
      />
    );
  }
  if (kind === 'COOLER') {
    return (
      <g stroke={color} strokeWidth="2.1" strokeLinecap="round" fill="none">
        <line x1="0" y1="-8.5" x2="0" y2="8.5" />
        <line x1="-7.4" y1="-4.2" x2="7.4" y2="4.2" />
        <line x1="-7.4" y1="4.2" x2="7.4" y2="-4.2" />
        <circle cx="0" cy="0" r="2" fill={color} stroke="none" />
      </g>
    );
  }
  if (kind === 'PODIUM') {
    return (
      <path
        d="M 0 -8.5 L 2.5 -2.8 L 8.6 -2.2 L 4 1.9 L 5.3 7.9 L 0 4.8 L -5.3 7.9 L -4 1.9 L -8.6 -2.2 L -2.5 -2.8 Z"
        fill={color}
      />
    );
  }
  return (
    <g fill={color}>
      <circle cx="-3.5" cy="4.8" r="3" />
      <circle cx="4.5" cy="3.2" r="3" />
      <path
        d="M -1.2 4.8 V -6.8 L 6.8 -8.2 V 3.2"
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
};

export interface WorkstationUpgradeBubbleProps {
  kind: WorkstationUpgradeKind;
  x: number;
  y: number;
  scale: number;
  tier: number;
  maxTier: number;
  cost: number;
  affordable: boolean;
  effectLabel: string;
  isOpen: boolean;
  onToggleOpen: (kind: WorkstationUpgradeKind) => void;
  onPurchase: () => void;
}

type PopoverPlacement = 'top' | 'bottom' | 'left' | 'right';

function resolvePopoverPlacement(x: number, y: number): {
  dir: PopoverPlacement;
  cardCenterX: number;
  cardCenterY: number;
  pointerPath: string;
} {
  // Top-right corner (Chef Stove near Cash/Jar/Pause HUD on mobile) -> open left & lower
  if (y < 320 && x > 920) {
    return {
      dir: 'left',
      cardCenterX: -144,
      cardCenterY: 22,
      pointerPath: 'M -37 -10 L -23 0 L -37 10 Z',
    };
  }
  // Top-left corner (Host Podium near OPEN/ANGRY/Objective HUD) -> open right & lower
  if (y < 320 && x < 460) {
    return {
      dir: 'right',
      cardCenterX: 144,
      cardCenterY: 22,
      pointerPath: 'M 37 -10 L 23 0 L 37 10 Z',
    };
  }
  // Top-center stations -> open downward clear of top HUD
  if (y < 290) {
    return {
      dir: 'bottom',
      cardCenterX: 0,
      cardCenterY: 82,
      pointerPath: 'M -10 30 L 0 18 L 10 30 Z',
    };
  }
  // Near right edge (e.g., Cooler) -> open left
  if (x > 1130) {
    return {
      dir: 'left',
      cardCenterX: -144,
      cardCenterY: 0,
      pointerPath: 'M -37 -10 L -23 0 L -37 10 Z',
    };
  }
  // Near left edge -> open right
  if (x < 250) {
    return {
      dir: 'right',
      cardCenterX: 144,
      cardCenterY: 0,
      pointerPath: 'M 37 -10 L 23 0 L 37 10 Z',
    };
  }
  // Default -> open upward above bubble
  return {
    dir: 'top',
    cardCenterX: 0,
    cardCenterY: -84,
    pointerPath: 'M -10 -30 L 0 -19 L 10 -30 Z',
  };
}

/**
 * Unified icon-first workstation upgrade speech bubble (table-bubble parity):
 * starts as a compact icon bubble (warm gold + green arrow if affordable, greyed out
 * but still clickable if not), opening a smartly positioned inline tier-bar + buy popover.
 */
export const WorkstationUpgradeBubbleSVG: React.FC<WorkstationUpgradeBubbleProps> = ({
  kind,
  x,
  y,
  scale,
  tier,
  maxTier,
  cost,
  affordable,
  effectLabel,
  isOpen,
  onToggleOpen,
  onPurchase,
}) => {
  const segGap = 5;
  const barWidth = 128;
  const segCount = Math.max(1, maxTier);
  const segW = (barWidth - segGap * (segCount - 1)) / segCount;
  const placement = resolvePopoverPlacement(x, y);
  const popoverScale = Math.max(1.12, 1.08 / Math.max(0.68, scale));

  const topFill = affordable ? '#F7BA55' : '#D6D3D1';
  const lipFill = affordable ? '#B45309' : '#78716C';
  const iconFill = affordable ? '#2A1824' : '#57534E';

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale.toFixed(3)})`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Collapsed Icon Trigger Bubble */}
      <g
        className="cursor-pointer"
        opacity={affordable ? 1 : 0.88}
        onClick={(e) => {
          e.stopPropagation();
          onToggleOpen(kind);
        }}
      >
        {!isOpen && affordable && <GreenUpgradeArrow y={-36} scale={0.96} />}
        <g className={!isOpen ? (affordable ? 'animate-float-bubble' : 'animate-bubble-idle-breathe') : undefined}>
          <rect x="-21" y="-14" width="42" height="32" rx="14" fill={lipFill} />
          <path d="M -6 16 L 0 23 L 6 16 Z" fill={lipFill} />
          <rect x="-21" y="-17" width="42" height="32" rx="14" fill={topFill} />
          <path d="M -6 13 L 0 20 L 6 13 Z" fill={topFill} />
          <g transform="translate(0, -1)">
            <WorkstationIconGlyph kind={kind} color={iconFill} />
          </g>
        </g>
      </g>

      {/* Expanded Details Popover — Smart Overlap-Free Cozy Double-Framed Plum/Cream Slab */}
      {isOpen && (
        <g transform={`scale(${popoverScale.toFixed(3)})`}>
          <path d={placement.pointerPath} fill="#2A1824" />
          <g transform={`translate(${placement.cardCenterX}, ${placement.cardCenterY})`}>
            {/* Outer Dark Plum 3D Bevel Frame */}
            <rect
              x="-108"
              y="-53"
              width="216"
              height="106"
              rx="20"
              fill="#160A11"
              transform="translate(0, 5)"
            />
            <rect
              x="-108"
              y="-53"
              width="216"
              height="106"
              rx="20"
              fill="#2A1824"
              stroke="#5A394C"
              strokeWidth="1.8"
            />
            {/* Inner Warm Cream Card */}
            <rect
              x="-102"
              y="-47"
              width="204"
              height="94"
              rx="15"
              fill="#FFF8EB"
              stroke="#F3E2C6"
              strokeWidth="1.4"
            />

            {/* Header Row: Golden Circular Icon Medallion + Effect Boost */}
            <circle
              cx="-74"
              cy="-24"
              r="14"
              fill={affordable ? '#FEF08A' : '#E5E7EB'}
              stroke={affordable ? '#D97706' : '#9CA3AF'}
              strokeWidth="1.8"
            />
            <g transform="translate(-74, -24) scale(1.05)">
              <WorkstationIconGlyph kind={kind} color={affordable ? '#9A3412' : '#6B7280'} />
            </g>
            <text
              x="16"
              y="-18"
              textAnchor="middle"
              fill="#2A1824"
              fontSize="15.5"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              {effectLabel}
            </text>

            {/* Plum-Framed Segmented Level Progress Bar */}
            <g transform={`translate(${(-barWidth * 0.5).toFixed(1)}, -2)`}>
              {Array.from({ length: segCount }, (_, idx) => {
                const segX = idx * (segW + segGap);
                const isOwned = idx < tier;
                const isNext = idx === tier;
                const segFill = isOwned
                  ? '#F59E0B'
                  : isNext
                  ? affordable
                    ? '#4ADE80'
                    : '#D6D3D1'
                  : '#3B2330';
                return (
                  <rect
                    key={idx}
                    x={segX}
                    y="0"
                    width={segW}
                    height="9.5"
                    rx="4.75"
                    fill={segFill}
                    stroke="#2A1824"
                    strokeWidth="1.4"
                  />
                );
              })}
            </g>

            {/* Chunky 3D-Beveled Purchase Pill Button */}
            <g
              className={affordable ? 'cursor-pointer' : 'cursor-default'}
              onClick={(e) => {
                e.stopPropagation();
                if (!affordable) return;
                onPurchase();
              }}
            >
              <rect
                x="-64"
                y="15"
                width="128"
                height="25"
                rx="12.5"
                fill={affordable ? '#17473B' : '#78716C'}
                transform="translate(0, 3)"
              />
              <rect
                x="-64"
                y="15"
                width="128"
                height="25"
                rx="12.5"
                fill={affordable ? '#2E856E' : '#D6D3D1'}
                stroke={affordable ? '#39A086' : '#A8A29E'}
                strokeWidth="1.6"
              />
              <text
                x="0"
                y="32"
                textAnchor="middle"
                fill={affordable ? '#FFFDF7' : '#57534E'}
                fontSize="15"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {`$${cost}`}
              </text>
            </g>
          </g>
        </g>
      )}
    </g>
  );
};
