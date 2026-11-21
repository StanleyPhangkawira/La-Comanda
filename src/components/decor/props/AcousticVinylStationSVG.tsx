import React from 'react';
import { WorldThemePalette } from '../../../data/worldThemes';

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
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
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
