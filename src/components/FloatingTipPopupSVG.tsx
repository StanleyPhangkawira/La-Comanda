import React from 'react';
import { BISTRO_COLOR_THEMES } from '../engine/tableProgression';
import { FloatingTipPopup } from '../engine/floatingPopups';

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
