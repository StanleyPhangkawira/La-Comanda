import React from 'react';
import { BISTRO_COLOR_THEMES } from '../engine/tableProgression';
import { FloatingTipPopup, SmokePuffParticle } from '../engine/floatingPopups';

interface FloatingTipPopupLayerProps {
  popups: FloatingTipPopup[];
}

function hashPopupSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 1000;
}

const SPARKLE_OFFSETS = [
  { dx: -38, dy: -22, delay: 0.0, size: 1.05 },
  { dx: 40, dy: -18, delay: 0.04, size: 0.95 },
  { dx: -24, dy: 16, delay: 0.08, size: 0.78 },
  { dx: 28, dy: 14, delay: 0.06, size: 0.82 },
];

const TIP_FONT_FAMILY = "'Fredoka', 'Plus Jakarta Sans', sans-serif";

interface FloatingNumberTextProps {
  label: string;
  x?: number;
  y?: number;
  fontSize: number;
  fill: string;
  outlineColor: string;
  shadowColor: string;
  outerHaloColor?: string;
  letterSpacing?: number;
}

const FloatingNumberText: React.FC<FloatingNumberTextProps> = ({
  label,
  x = 0,
  y = 10,
  fontSize,
  fill,
  outlineColor,
  shadowColor,
  outerHaloColor,
  letterSpacing = -0.4,
}) => (
  <g>
    {/* Soft 3D offset drop shadow */}
    <text
      x={x}
      y={y + 4.5}
      textAnchor="middle"
      fill={shadowColor}
      stroke={shadowColor}
      strokeWidth={Math.round(fontSize * 0.34)}
      strokeLinejoin="round"
      paintOrder="stroke"
      fontSize={fontSize}
      fontWeight="700"
      fontFamily={TIP_FONT_FAMILY}
      letterSpacing={letterSpacing}
      opacity="0.72"
    >
      {label}
    </text>

    {/* Optional outer crisp halo for high-contrast color themes */}
    {outerHaloColor && (
      <text
        x={x}
        y={y}
        textAnchor="middle"
        fill={outerHaloColor}
        stroke={outerHaloColor}
        strokeWidth={Math.round(fontSize * 0.34)}
        strokeLinejoin="round"
        paintOrder="stroke"
        fontSize={fontSize}
        fontWeight="700"
        fontFamily={TIP_FONT_FAMILY}
        letterSpacing={letterSpacing}
      >
        {label}
      </text>
    )}

    {/* Main bold floating numeral with crisp outline */}
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill={fill}
      stroke={outlineColor}
      strokeWidth={Math.round(fontSize * 0.22)}
      strokeLinejoin="round"
      paintOrder="stroke"
      fontSize={fontSize}
      fontWeight="700"
      fontFamily={TIP_FONT_FAMILY}
      letterSpacing={letterSpacing}
    >
      {label}
    </text>
  </g>
);

interface SparkleBurstProps {
  progress: number;
  primaryColor: string;
  secondaryColor: string;
  count?: number;
  spreadScale?: number;
}

const SparkleBurst: React.FC<SparkleBurstProps> = ({
  progress,
  primaryColor,
  secondaryColor,
  count = 4,
  spreadScale = 1,
}) => {
  if (progress > 0.62) return null;
  return (
    <g>
      {SPARKLE_OFFSETS.slice(0, count).map((sp, idx) => {
        const localT = Math.max(0, Math.min(1, (progress - sp.delay) / 0.5));
        if (localT <= 0 || localT >= 1) return null;
        const easeOut = 1 - Math.pow(1 - localT, 3);
        const starScale = sp.size * Math.sin(localT * Math.PI) * 1.15;
        const sx = sp.dx * spreadScale * (0.45 + easeOut * 0.78);
        const sy = sp.dy * spreadScale * (0.45 + easeOut * 0.72) - easeOut * 10;
        const rot = (idx % 2 === 0 ? 1 : -1) * localT * 52;
        return (
          <g
            key={idx}
            transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${starScale.toFixed(2)})`}
            opacity={Math.max(0, 1 - Math.pow(localT, 1.8))}
          >
            <path
              d="M 0 -8.5 L 2.2 -2.2 L 8.5 0 L 2.2 2.2 L 0 8.5 L -2.2 2.2 L -8.5 0 L -2.2 -2.2 Z"
              fill={idx % 2 === 0 ? primaryColor : secondaryColor}
              stroke="#FFFFFF"
              strokeWidth="0.9"
            />
          </g>
        );
      })}
    </g>
  );
};

export const FloatingTipPopupLayerSVG: React.FC<FloatingTipPopupLayerProps> = ({ popups }) => {
  if (popups.length === 0) return null;

  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id="tip-grad-checkout" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D1FAE5" />
          <stop offset="48%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="tip-grad-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA9A35" />
        </linearGradient>
        <linearGradient id="tip-grad-heart" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE4E6" />
          <stop offset="48%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="tip-grad-alert" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FECDD3" />
          <stop offset="45%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
      </defs>

      {popups.map((popup) => {
        const progress = Math.min(1, Math.max(0, popup.elapsedSec / Math.max(0.1, popup.durationSec)));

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

        const seed = hashPopupSeed(popup.id);
        const seedSign = seed % 2 === 0 ? 1 : -1;
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);

        // Smooth buoyant rise with gentle organic drift (or shake for alerts)
        const riseY = -64 * easeOutQuart;
        const driftX =
          popup.variant === 'ALERT'
            ? Math.sin(progress * Math.PI * 12) * Math.max(0, 1 - progress / 0.34) * 7
            : Math.sin(progress * Math.PI * 1.8) * 6.5 * seedSign;

        // Elastic arcade pop-in with squash-and-stretch settling into a gentle float
        let scaleX = 1;
        let scaleY = 1;
        if (progress < 0.13) {
          const p = progress / 0.13;
          const ease = 1 - Math.pow(1 - p, 3);
          scaleX = 0.42 + ease * 0.84;
          scaleY = 0.56 + ease * 0.74;
        } else if (progress < 0.28) {
          const p = (progress - 0.13) / 0.15;
          const rebound = Math.sin(p * Math.PI);
          scaleX = 1.26 - p * 0.26 + rebound * 0.04;
          scaleY = 1.3 - p * 0.3 - rebound * 0.06;
        } else if (progress < 0.7) {
          const p = (progress - 0.28) / 0.42;
          const gentle = 1 + p * 0.04;
          scaleX = gentle;
          scaleY = gentle;
        } else {
          const p = (progress - 0.7) / 0.3;
          const lift = 1.04 + p * 0.09;
          scaleX = lift;
          scaleY = lift;
        }

        // Playful pop tilt that settles upright
        const rotDeg =
          popup.variant === 'ALERT'
            ? Math.sin(progress * Math.PI * 10) * Math.max(0, 1 - progress / 0.34) * 6
            : seedSign *
              (progress < 0.24
                ? (1 - progress / 0.24) * 7.5
                : Math.sin((progress - 0.24) * Math.PI * 1.35) * 2.2);

        // Crisp hold then graceful fade out
        let opacity = 1;
        if (progress < 0.06) {
          opacity = progress / 0.06;
        } else if (progress > 0.68) {
          opacity = Math.max(0, 1 - Math.pow((progress - 0.68) / 0.32, 1.55));
        }

        const x = popup.x + driftX;
        const y = popup.y + riseY;
        const groupTransform = `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rotDeg.toFixed(2)}) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;

        if (popup.variant === 'SEAT_MATCH') {
          const theme = popup.colorId ? BISTRO_COLOR_THEMES[popup.colorId] : BISTRO_COLOR_THEMES.GOLD;
          return (
            <g key={popup.id} transform={groupTransform} opacity={opacity}>
              <SparkleBurst
                progress={progress}
                primaryColor="#FEF08A"
                secondaryColor={theme.clothHex}
                count={3}
                spreadScale={1.05}
              />
              <FloatingNumberText
                label={popup.label}
                y={10}
                fontSize={32}
                fill={theme.clothHex}
                outlineColor="#FFFDF7"
                outerHaloColor={theme.darkHex}
                shadowColor={theme.darkHex}
              />
            </g>
          );
        }

        if (popup.variant === 'CHECKOUT') {
          return (
            <g key={popup.id} transform={groupTransform} opacity={opacity}>
              <SparkleBurst
                progress={progress}
                primaryColor="#FEF08A"
                secondaryColor="#6EE7B7"
                count={4}
                spreadScale={1.15}
              />
              <FloatingNumberText
                label={popup.label}
                y={11}
                fontSize={36}
                fill="url(#tip-grad-checkout)"
                outlineColor="#064E3B"
                shadowColor="#052E16"
                letterSpacing={-0.6}
              />
            </g>
          );
        }

        if (popup.variant === 'ALERT') {
          return (
            <g key={popup.id} transform={groupTransform} opacity={opacity}>
              <FloatingNumberText
                label={popup.label}
                y={10}
                fontSize={32}
                fill="url(#tip-grad-alert)"
                outlineColor="#881337"
                shadowColor="#4C0519"
              />
            </g>
          );
        }

        // 'BADGE' variant (table question bonuses, heart restores, vinyl, bus bonus, etc.)
        const tone = popup.tone ?? 'green';
        const fillUrl =
          tone === 'heart'
            ? 'url(#tip-grad-heart)'
            : tone === 'gold'
            ? 'url(#tip-grad-gold)'
            : 'url(#tip-grad-checkout)';
        const outlineColor =
          tone === 'heart' ? '#881337' : tone === 'gold' ? '#78350F' : '#064E3B';
        const shadowColor =
          tone === 'heart' ? '#4C0519' : tone === 'gold' ? '#451A03' : '#052E16';
        const hasIcon = popup.icon && popup.icon !== 'none';
        const fontSize = popup.icon === 'coin' ? 32 : 30;
        const estTextW = Math.max(24, popup.label.length * (fontSize * 0.56));
        const iconOffsetX = hasIcon ? -(estTextW / 2 + 15) : 0;
        const textOffsetX = hasIcon ? 14 : 0;

        return (
          <g key={popup.id} transform={groupTransform} opacity={opacity}>
            {tone !== 'heart' && (
              <SparkleBurst
                progress={progress}
                primaryColor={tone === 'gold' ? '#FEF08A' : '#A7F3D0'}
                secondaryColor="#FFFDF7"
                count={3}
                spreadScale={0.95}
              />
            )}

            {popup.icon === 'heart' && (
              <g transform={`translate(${iconOffsetX.toFixed(1)}, 0) scale(1.22)`}>
                <path
                  transform="translate(0, 3)"
                  d="M 0 8 C -1.5 6.5 -10 1 -10 -4.5 C -10 -8 -7 -10.5 -3.8 -10.5 C -1.7 -10.5 -0.4 -9.3 0 -8.2 C 0.4 -9.3 1.7 -10.5 3.8 -10.5 C 7 -10.5 10 -8 10 -4.5 C 10 1 1.5 6.5 0 8 Z"
                  fill="#4C0519"
                  stroke="#4C0519"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                  opacity="0.7"
                />
                <path
                  d="M 0 8 C -1.5 6.5 -10 1 -10 -4.5 C -10 -8 -7 -10.5 -3.8 -10.5 C -1.7 -10.5 -0.4 -9.3 0 -8.2 C 0.4 -9.3 1.7 -10.5 3.8 -10.5 C 7 -10.5 10 -8 10 -4.5 C 10 1 1.5 6.5 0 8 Z"
                  fill="#FB7185"
                  stroke="#881337"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <ellipse cx="-3.6" cy="-5.2" rx="2.3" ry="1.4" transform="rotate(-25 -3.6 -5.2)" fill="#FFE4E6" opacity="0.85" />
              </g>
            )}

            {popup.icon === 'coin' && (
              <g transform={`translate(${iconOffsetX.toFixed(1)}, 0) scale(1.22)`}>
                <circle cx="0" cy="3" r="10.2" fill="#451A03" opacity="0.7" />
                <circle cx="0" cy="0.5" r="10" fill="#B45309" stroke="#78350F" strokeWidth="2.2" />
                <circle cx="0" cy="-1.2" r="9.4" fill="#FDE047" stroke="#92400E" strokeWidth="1.8" />
                <circle cx="0" cy="-1.2" r="6.2" fill="none" stroke="#D97706" strokeWidth="1.4" opacity="0.7" />
                <ellipse cx="-2.8" cy="-4.4" rx="2.4" ry="1.3" transform="rotate(-28 -2.8 -4.4)" fill="#FFFBEB" opacity="0.9" />
              </g>
            )}

            {popup.icon === 'star' && (
              <g transform={`translate(${iconOffsetX.toFixed(1)}, -1) scale(1.42)`}>
                <path
                  transform="translate(0, 2.4)"
                  d="M 0 -7.5 L 2.2 -2.2 L 7.8 -1.8 L 3.4 1.8 L 4.8 7.2 L 0 4.2 L -4.8 7.2 L -3.4 1.8 L -7.8 -1.8 L -2.2 -2.2 Z"
                  fill="#451A03"
                  stroke="#451A03"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                  opacity="0.7"
                />
                <path
                  d="M 0 -7.5 L 2.2 -2.2 L 7.8 -1.8 L 3.4 1.8 L 4.8 7.2 L 0 4.2 L -4.8 7.2 L -3.4 1.8 L -7.8 -1.8 L -2.2 -2.2 Z"
                  fill="#FEF08A"
                  stroke="#92400E"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </g>
            )}

            <FloatingNumberText
              label={popup.label}
              x={textOffsetX}
              y={10}
              fontSize={fontSize}
              fill={fillUrl}
              outlineColor={outlineColor}
              shadowColor={shadowColor}
            />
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
