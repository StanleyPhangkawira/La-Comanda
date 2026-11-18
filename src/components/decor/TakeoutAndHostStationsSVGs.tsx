import React from 'react';
import { WorldThemePalette } from '../../data/worldThemes';
import { PackagingOrderState, PhoneCallStage } from '../../types/game';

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
      {hasPodium && podiumReady && !isUsing && (
        <rect
          x="-30"
          y="-25"
          width="60"
          height="50"
          rx="11"
          fill="#34D399"
          fillOpacity="0.12"
          stroke="#34D399"
          strokeWidth="2.4"
          className="animate-station-ready"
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
