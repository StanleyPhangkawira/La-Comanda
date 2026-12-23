import React from 'react';
import { SmokePuffParticle } from '../engine/floatingPopups';

export interface SmokePuffLayerProps {
  puffs: SmokePuffParticle[];
}

export const PUFF_LOBES = [
  { angle: -2.55, dist: 24, r: 17, delay: 0 },
  { angle: -1.65, dist: 28, r: 20, delay: 0.02 },
  { angle: -0.7, dist: 24, r: 18, delay: 0.04 },
  { angle: 0.15, dist: 22, r: 15, delay: 0.03 },
  { angle: 2.35, dist: 22, r: 15, delay: 0.02 },
  { angle: 1.45, dist: 16, r: 14, delay: 0.05 },
] as const;

export const SmokePuffLayerSVG: React.FC<SmokePuffLayerProps> = React.memo(({ puffs }) => {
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
            transform={`translate(${puff.x.toFixed(1)}, ${(puff.y + liftY).toFixed(1)})`}
            opacity={opacity}
          >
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

            <circle cx="0" cy="2" r={Math.max(2, 23 * baseScale * (1 - t * 0.24))} fill="#D6D3D1" />
            <circle cx="0" cy="-1" r={Math.max(2, 21 * baseScale * (1 - t * 0.26))} fill="#FFFDF7" />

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
});
