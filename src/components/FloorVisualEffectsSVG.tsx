import React from 'react';
import { ChainActionType } from '../types/game';
import { HoverSeatSparkle, WrongTableHint } from '../hooks/dragFeedbackHelpers';

/**
 * Big noticeable concentric expanding & fading soundwave circles radiating from a ringing phone.
 */
export const PhoneRingPulseSVG: React.FC<{
  x?: number;
  y?: number;
  scale?: number;
}> = ({ x = 0, y = 0, scale = 1 }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`} pointerEvents="none">
    <circle
      cx="0"
      cy="0"
      r="44"
      fill="#FB7185"
      fillOpacity="0.16"
      stroke="#F43F5E"
      strokeWidth="5.5"
      className="animate-phone-radar-a"
    />
    <circle
      cx="0"
      cy="0"
      r="44"
      fill="none"
      stroke="#FDE047"
      strokeWidth="4.8"
      className="animate-phone-radar-b"
    />
    <circle
      cx="0"
      cy="0"
      r="44"
      fill="none"
      stroke="#FB7185"
      strokeWidth="4.2"
      className="animate-phone-radar-c"
    />
  </g>
);

/**
 * Animated combo & action-chain visual badge floating directly above the server's head.
 */
export const ServerHeadComboSVG: React.FC<{
  x: number;
  y: number;
  scale?: number;
  actionChain: { type: ChainActionType | null; count: number; visibleSec: number };
  quizComboBurst?: { count: number; id: number; active: boolean } | null;
}> = ({ x, y, scale = 1, actionChain, quizComboBurst }) => {
  const showChain = Boolean(actionChain.type && actionChain.count >= 2 && actionChain.visibleSec > 0);
  const showQuizCombo = Boolean(quizComboBurst && quizComboBurst.active && quizComboBurst.count >= 2);
  if (!showChain && !showQuizCombo) return null;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale.toFixed(3)})`} pointerEvents="none">
      {/* Quiz Streak Combo Pop (e.g. ★ ×3!) */}
      {showQuizCombo && quizComboBurst && (
        <g
          key={`qcombo-${quizComboBurst.id}`}
          transform={`translate(0, ${showChain ? -42 : 0})`}
          className="animate-combo-head-pop"
        >
          {/* Radiant golden sparkle burst around combo pill */}
          <polygon
            points="-44,-14 -41,-8 -35,-7 -40,-3 -38,3 -44,0 -50,3 -48,-3 -53,-7 -47,-8"
            fill="#FDE047"
          />
          <polygon
            points="44,-14 47,-8 53,-7 48,-3 50,3 44,0 38,3 40,-3 35,-7 41,-8"
            fill="#FDE047"
          />
          <rect x="-42" y="-15" width="84" height="32" rx="16" fill="#9A3412" />
          <rect x="-42" y="-19" width="84" height="32" rx="16" fill="#F59E0B" />
          <rect
            x="-39"
            y="-16"
            width="78"
            height="26"
            rx="13"
            fill="none"
            stroke="#FEF3C7"
            strokeWidth="2"
            strokeOpacity="0.85"
          />
          <path
            transform="translate(-21, -3) scale(1.1)"
            d="M 0 -7 L 2 -2 L 7 -1.8 L 3 1.5 L 4.3 6.5 L 0 3.7 L -4.3 6.5 L -3 1.5 L -7 -1.8 L -2 -2 Z"
            fill="#FFFBEB"
          />
          <text
            x="9"
            y="4"
            textAnchor="middle"
            fill="#2A1824"
            fontSize="19"
            fontWeight="900"
            fontFamily="JetBrains Mono, monospace"
          >
            ×{quizComboBurst.count}
          </text>
        </g>
      )}

      {/* Action Chain Combo Pop — compact floating gold money text matching all currency popups */}
      {showChain && (
        <g
          key={`achain-${actionChain.type}-${actionChain.count}`}
          className="animate-combo-head-pop"
          style={{ opacity: Math.min(1, actionChain.visibleSec / 0.4) }}
        >
          {actionChain.type === 'ORDER' && (
            <g transform="translate(-38, -2) scale(0.84)">
              <rect x="-7.5" y="-9.5" width="15" height="19" rx="3" fill="#2A1824" />
              <rect x="-6" y="-8" width="12" height="16" rx="2.2" fill="#FFFDF7" />
              <rect x="-3.5" y="-3.5" width="7" height="1.8" rx="0.9" fill="#8D4B28" />
              <rect x="-3.5" y="1" width="7" height="1.8" rx="0.9" fill="#8D4B28" />
            </g>
          )}
          {actionChain.type === 'SERVE' && (
            <g transform="translate(-38, 0) scale(0.84)">
              <path d="M -8 2 A 8 6.5 0 0 1 8 2 Z" fill="#34D399" stroke="#14532D" strokeWidth="2.4" paintOrder="stroke" />
              <circle cx="0" cy="-6" r="1.8" fill="#34D399" stroke="#14532D" strokeWidth="2" paintOrder="stroke" />
              <rect x="-10" y="3" width="20" height="2.4" rx="1.2" fill="#34D399" stroke="#14532D" strokeWidth="2.2" paintOrder="stroke" />
            </g>
          )}
          {actionChain.type === 'BUS' && (
            <g transform="translate(-38, -2) scale(0.84)">
              <rect x="-7" y="-4.5" width="14" height="9" rx="2.5" fill="#FACC15" stroke="#4A2511" strokeWidth="2.2" paintOrder="stroke" />
              <rect x="-7" y="1" width="14" height="3.5" rx="1.4" fill="#16A34A" />
            </g>
          )}
          <text
            x="9"
            y="6"
            textAnchor="middle"
            fill="#1A0D0A"
            stroke="#1A0D0A"
            strokeWidth="5.5"
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize="16"
            fontWeight="700"
            fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
            opacity="0.72"
          >
            ×{actionChain.count} +${Math.floor((30 * actionChain.count) / 6)}
          </text>
          <text
            x="9"
            y="3"
            textAnchor="middle"
            fill="#FFE885"
            stroke="#4A2511"
            strokeWidth="4"
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize="16"
            fontWeight="700"
            fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
          >
            ×{actionChain.count} +${Math.floor((30 * actionChain.count) / 6)}
          </text>
        </g>
      )}
    </g>
  );
};

/**
 * Small crisp 4-point sparkle burst played when hovering a dragged customer over a matching chair.
 */
export const HoverSeatSparklesLayerSVG: React.FC<{
  sparkles: Array<HoverSeatSparkle & { px: number; py: number; pScale: number }>;
}> = ({ sparkles }) => {
  if (sparkles.length === 0) return null;
  return (
    <g pointerEvents="none">
      {sparkles.map((sp) => (
        <g
          key={sp.id}
          transform={`translate(${sp.px.toFixed(1)}, ${sp.py.toFixed(1)}) scale(${sp.pScale.toFixed(3)})`}
        >
          <g className="animate-seat-hover-sparkle">
            <circle cx="0" cy="0" r="16" fill={sp.colorHex} fillOpacity="0.26" />
            <path
              d="M 0 -14 L 3.2 -3.2 L 14 0 L 3.2 3.2 L 0 14 L -3.2 3.2 L -14 0 L -3.2 -3.2 Z"
              fill="#FFFBEB"
              stroke={sp.colorHex}
              strokeWidth="1.6"
            />
            <circle cx="-13" cy="-11" r="3.2" fill="#FDE047" />
            <circle cx="14" cy="-9" r="2.6" fill={sp.colorHex} />
            <circle cx="10" cy="12" r="2.4" fill="#FFFDF7" />
            <circle cx="-11" cy="10" r="2.2" fill="#34D399" />
          </g>
        </g>
      ))}
    </g>
  );
};

/**
 * Subtle visual-only feedback badge (red shake + X or capacity icon) when dropping a party onto an invalid table.
 */
export const WrongTableHintsLayerSVG: React.FC<{
  hints: Array<WrongTableHint & { px: number; py: number; pScale: number }>;
}> = ({ hints }) => {
  if (hints.length === 0) return null;
  return (
    <g pointerEvents="none">
      {hints.map((hint) => (
        <g
          key={hint.id}
          transform={`translate(${hint.px.toFixed(1)}, ${(hint.py - 28 * hint.pScale).toFixed(1)}) scale(${hint.pScale.toFixed(3)})`}
        >
          <g className="animate-wrong-table-pop">
            <rect
              x={hint.reason === 'CAPACITY' ? -36 : -22}
              y="-18"
              width={hint.reason === 'CAPACITY' ? 72 : 44}
              height="36"
              rx="18"
              fill="#881337"
            />
            <rect
              x={hint.reason === 'CAPACITY' ? -36 : -22}
              y="-21"
              width={hint.reason === 'CAPACITY' ? 72 : 44}
              height="36"
              rx="18"
              fill="#F43F5E"
              stroke="#FFE4E6"
              strokeWidth="2.2"
            />
            {hint.reason === 'CAPACITY' ? (
              <g transform="translate(0, -3)">
                <path
                  d="M -21 -6 L -11 4 M -11 -6 L -21 4"
                  fill="none"
                  stroke="#FFFDF7"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <text
                  x="12"
                  y="5"
                  textAnchor="middle"
                  fill="#FFFDF7"
                  fontSize="14.5"
                  fontWeight="900"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {hint.partySize}/{hint.tableCapacity}
                </text>
              </g>
            ) : (
              <path
                d="M -7 -10 L 7 4 M 7 -10 L -7 4"
                fill="none"
                stroke="#FFFDF7"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
            )}
          </g>
        </g>
      ))}
    </g>
  );
};
