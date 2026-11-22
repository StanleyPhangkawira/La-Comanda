import React from 'react';
import { BISTRO_COLOR_THEMES } from '../engine/tableProgression';
import { FloatingTipPopup, SmokePuffParticle } from '../engine/floatingPopups';

interface FloatingTipPopupLayerProps {
  popups: FloatingTipPopup[];
}

export const FloatingTipPopupLayerSVG: React.FC<FloatingTipPopupLayerProps> = ({ popups }) => {
  if (popups.length === 0) return null;

  return (
    <g pointerEvents="none">
      {popups.map((popup) => {
        const progress = Math.min(1, Math.max(0, popup.elapsedSec / Math.max(0.1, popup.durationSec)));
        const easeOutCubic = 1 - Math.pow(1 - progress, 3);
        const riseY = -44 * easeOutCubic;

        let scale = 1;
        if (progress < 0.12) {
          const p = progress / 0.12;
          scale = 0.82 + p * 0.25;
        } else if (progress < 0.28) {
          const p = (progress - 0.12) / 0.16;
          scale = 1.07 - p * 0.07;
        }

        let opacity = 1;
        if (progress < 0.08) {
          opacity = progress / 0.08;
        } else if (progress > 0.62) {
          opacity = Math.max(0, 1 - (progress - 0.62) / 0.38);
        }

        const x = popup.x;
        const y = popup.y + riseY;

        if (popup.variant === 'CLEAN_SPARKLE') {
          const t = progress;
          const easeOut = 1 - Math.pow(1 - t, 3);
          const spOpacity = t < 0.14 ? t / 0.14 : Math.max(0, 1 - Math.pow((t - 0.14) / 0.86, 1.6));
          const stars = [
            { dx: -32, dy: -6, s: 1.15, color: '#FEF08A', delay: 0 },
            { dx: 30, dy: -10, s: 1.08, color: '#A7F3D0', delay: 0.05 },
            { dx: 0, dy: -22, s: 1.32, color: '#FFFBEB', delay: 0.02 },
            { dx: -18, dy: 12, s: 0.88, color: '#6EE7B7', delay: 0.08 },
            { dx: 20, dy: 10, s: 0.92, color: '#FDE047', delay: 0.06 },
            { dx: -44, dy: -18, s: 0.72, color: '#FFFDF7', delay: 0.1 },
            { dx: 42, dy: -20, s: 0.76, color: '#FEF08A', delay: 0.12 },
          ];
          return (
            <g
              key={popup.id}
              transform={`translate(${popup.x}, ${popup.y - 16 * easeOut})`}
              opacity={spOpacity}
            >
              {/* Soft clean sheen ring expanding gently over tabletop */}
              <ellipse
                cx="0"
                cy="0"
                rx={28 + easeOut * 34}
                ry={16 + easeOut * 18}
                fill="none"
                stroke="#A7F3D0"
                strokeWidth={Math.max(1.2, 3.8 * (1 - t))}
                strokeOpacity={Math.max(0, 0.72 * (1 - t))}
              />
              {stars.map((st, idx) => {
                const lt = Math.max(0, Math.min(1, (t - st.delay) / Math.max(0.2, 1 - st.delay)));
                const pulse = Math.sin(lt * Math.PI);
                const starScale = st.s * (0.4 + pulse * 0.95);
                const sx = st.dx * (0.62 + easeOut * 0.56);
                const sy = st.dy - easeOut * (16 + (idx % 3) * 7);
                const rot = (idx % 2 === 0 ? 1 : -1) * lt * 32;
                return (
                  <g
                    key={idx}
                    transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${starScale.toFixed(2)})`}
                  >
                    <path
                      d="M 0 -10 L 2.4 -2.4 L 10 0 L 2.4 2.4 L 0 10 L -2.4 2.4 L -10 0 L -2.4 -2.4 Z"
                      fill={st.color}
                      stroke="#FFFFFF"
                      strokeWidth="0.9"
                    />
                  </g>
                );
              })}
            </g>
          );
        }

        if (popup.variant === 'SEAT_MATCH') {
          const theme = popup.colorId ? BISTRO_COLOR_THEMES[popup.colorId] : BISTRO_COLOR_THEMES.GOLD;
          const pillW = Math.max(96, popup.label.length * 12 + 22);
          return (
            <g
              key={popup.id}
              transform={`translate(${x}, ${y}) scale(${scale})`}
              opacity={opacity}
            >
              <rect x={-pillW / 2} y="-14" width={pillW} height="32" rx="16" fill={theme.darkHex} />
              <rect x={-pillW / 2} y="-17" width={pillW} height="32" rx="16" fill="#FFFDF7" />
              <text
                x="0"
                y="5.5"
                textAnchor="middle"
                fill={theme.clothHex}
                fontSize="19"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {popup.label}
              </text>
            </g>
          );
        }

        if (popup.variant === 'CHECKOUT') {
          const pillW = Math.max(84, popup.label.length * 13 + 22);
          return (
            <g
              key={popup.id}
              transform={`translate(${x}, ${y}) scale(${scale})`}
              opacity={opacity}
            >
              <rect x={-pillW / 2} y="-14" width={pillW} height="34" rx="17" fill="#166534" />
              <rect x={-pillW / 2} y="-17" width={pillW} height="34" rx="17" fill="#34D399" />
              <text
                x="0"
                y="6"
                textAnchor="middle"
                fill="#052E16"
                fontSize="20"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {popup.label}
              </text>
            </g>
          );
        }

        if (popup.variant === 'ALERT') {
          const pillW = Math.max(54, popup.label.length * 14 + 28);
          return (
            <g
              key={popup.id}
              transform={`translate(${x}, ${y}) scale(${scale})`}
              opacity={opacity}
            >
              <rect x={-pillW / 2} y="-14" width={pillW} height="32" rx="16" fill="#881337" />
              <rect x={-pillW / 2} y="-17" width={pillW} height="32" rx="16" fill="#F43F5E" />
              <text
                x="0"
                y="5"
                textAnchor="middle"
                fill="#FFFDF7"
                fontSize="18"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {popup.label}
              </text>
            </g>
          );
        }

        // 'BADGE' variant (table question stars, heart restores, bus bonus, etc.)
        const tone = popup.tone ?? 'green';
        const shadowFill =
          tone === 'heart' ? '#9F1239' : tone === 'gold' ? '#B45309' : '#166534';
        const bodyFill =
          tone === 'heart' ? '#F43F5E' : tone === 'gold' ? '#F7BA55' : '#34D399';
        const textFill = tone === 'heart' ? '#FFFFFF' : '#2A1824';
        const hasIcon = popup.icon && popup.icon !== 'none';
        const pillW = Math.max(hasIcon ? 104 : 84, popup.label.length * 13 + (hasIcon ? 50 : 28));

        return (
          <g
            key={popup.id}
            transform={`translate(${x}, ${y}) scale(${scale})`}
            opacity={opacity}
          >
            <rect x={-pillW / 2} y="-15" width={pillW} height="36" rx="18" fill={shadowFill} />
            <rect x={-pillW / 2} y="-19" width={pillW} height="36" rx="18" fill={bodyFill} />
            {popup.icon === 'heart' && (
              <path
                transform={`translate(${-pillW / 2 + 26}, -1) scale(0.82)`}
                d="M 0 8 C -1.5 6.5 -10 1 -10 -4.5 C -10 -8 -7 -10.5 -3.8 -10.5 C -1.7 -10.5 -0.4 -9.3 0 -8.2 C 0.4 -9.3 1.7 -10.5 3.8 -10.5 C 7 -10.5 10 -8 10 -4.5 C 10 1 1.5 6.5 0 8 Z"
                fill="#FFFDF7"
              />
            )}
            {popup.icon === 'coin' && (
              <g transform={`translate(${-pillW / 2 + 26}, 0)`}>
                <circle cx="0" cy="0" r="8.5" fill="#D97706" />
                <circle cx="0" cy="-1.5" r="8.5" fill="#FEF08A" />
              </g>
            )}
            {popup.icon === 'star' && (
              <path
                transform={`translate(${-pillW / 2 + 26}, -2) scale(1.2)`}
                d="M 0 -7 L 2 -2 L 7 -1.8 L 3 1.5 L 4.3 6.5 L 0 3.7 L -4.3 6.5 L -3 1.5 L -7 -1.8 L -2 -2 Z"
                fill="#FFFDF7"
              />
            )}
            <text
              x={hasIcon ? 12 : 0}
              y="5.5"
              textAnchor="middle"
              fill={textFill}
              fontSize="18"
              fontWeight="900"
              fontFamily="JetBrains Mono, monospace"
            >
              {popup.label}
            </text>
          </g>
        );
      })}
    </g>
  );
};

interface SmokePuffLayerProps {
  puffs: SmokePuffParticle[];
}

const PUFF_LOBES = [
  { angle: -2.55, dist: 24, r: 17, delay: 0 },
  { angle: -1.65, dist: 28, r: 20, delay: 0.02 },
  { angle: -0.7, dist: 24, r: 18, delay: 0.04 },
  { angle: 0.15, dist: 22, r: 15, delay: 0.03 },
  { angle: 2.35, dist: 22, r: 15, delay: 0.02 },
  { angle: 1.45, dist: 16, r: 14, delay: 0.05 },
];

export const SmokePuffLayerSVG: React.FC<SmokePuffLayerProps> = ({ puffs }) => {
  if (puffs.length === 0) return null;

  return (
    <g pointerEvents="none">
      {puffs.map((puff) => {
        const t = Math.min(1, Math.max(0, puff.elapsedSec / Math.max(0.1, puff.durationSec)));
        const easeOut = 1 - Math.pow(1 - t, 3);
        const opacity = t < 0.1 ? t / 0.1 : Math.max(0, 1 - Math.pow((t - 0.1) / 0.9, 1.5));
        const baseScale = puff.scale * (0.62 + easeOut * 0.8);
        const liftY = -24 * easeOut;

        return (
          <g
            key={puff.id}
            transform={`translate(${puff.x}, ${puff.y + liftY})`}
            opacity={opacity}
          >
            {/* Outer warm-slate cloud rim for depth */}
            {PUFF_LOBES.map((lobe, idx) => {
              const localT = Math.max(0, t - lobe.delay);
              const spread = lobe.dist * (0.34 + easeOut * 1.02);
              const lx = Math.cos(lobe.angle) * spread;
              const ly = Math.sin(lobe.angle) * spread - localT * 10;
              const lr = lobe.r * baseScale * (1 - localT * 0.22);
              return (
                <g key={idx}>
                  <circle cx={lx} cy={ly + 2} r={Math.max(1, lr)} fill="#CBD5E1" fillOpacity="0.9" />
                  <circle cx={lx} cy={ly} r={Math.max(1, lr * 0.92)} fill="#F8FAFC" />
                </g>
              );
            })}

            {/* Core plump cloud center */}
            <circle cx="0" cy="2" r={Math.max(2, 23 * baseScale * (1 - t * 0.24))} fill="#D6D3D1" />
            <circle cx="0" cy="-1" r={Math.max(2, 21 * baseScale * (1 - t * 0.26))} fill="#FFFDF7" />

            {/* Cartoon swirl wisps & little star pop */}
            <path
              d="M -18 -14 Q -24 -22 -14 -28"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity={Math.max(0, 1 - t * 1.4)}
            />
            <path
              d="M 18 -12 Q 25 -20 15 -27"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity={Math.max(0, 1 - t * 1.4)}
            />
            {t < 0.45 && (
              <circle
                cx={14 * (0.4 + easeOut)}
                cy={-26 - easeOut * 16}
                r={3.5 * (1 - t / 0.45)}
                fill="#FDE68A"
              />
            )}
          </g>
        );
      })}
    </g>
  );
};
