import React from 'react';
import { CustomerParty, TableSlot } from '../../../types/game';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { AngryParticlesGroup } from '../../floor/FloorSharedWidgetsSVGs';
import { CUSTOM_UI_ART } from '../../../utils/customGameAssets';

export interface DioramaTableBubblesSVGProps {
  slot: TableSlot;
  party: CustomerParty | null;
  th: number;
  topLocalX: number;
  topLocalY: number;
  isSelectedTable: boolean;
  isInspectedEmpty?: boolean;
  isCookingOrReady: boolean;
  needsPreMealTapas: boolean;
  isCelebratingPayment: boolean;
  hasHeldTrayForThisTable: boolean;
  isAngry: boolean;
  isMobileLayout?: boolean;
}

/**
 * Elevated tabletop status bubble, badges, and critic seal lifted to TABLE_TOP_Y.
 * Enforces a strict single-bubble-per-table priority so one request must finish
 * before another bubble appears on the same table.
 */
export const DioramaTableBubblesSVG: React.FC<DioramaTableBubblesSVGProps> = ({
  slot,
  party,
  th,
  topLocalX,
  topLocalY,
  isSelectedTable,
  isInspectedEmpty = false,
  isCookingOrReady,
  needsPreMealTapas,
  isCelebratingPayment,
  hasHeldTrayForThisTable,
  isAngry,
  isMobileLayout = false,
}) => {
  const renderPrimaryBubble = (): React.ReactNode => {
    if (!party && isInspectedEmpty && !slot.isLocked) {
      const activeColor = slot.seatColors.find((c) => Boolean(c)) ?? null;
      const theme = activeColor ? BISTRO_COLOR_THEMES[activeColor] : null;
      const topFill = theme?.clothHex ?? '#F7BA55';
      const lipFill = theme?.trimHex ?? '#B45309';
      const seatCount = slot.capacity ?? 1;
      return (
        <g transform="translate(0, -10)" pointerEvents="none">
          <g className="animate-float-bubble">
            <rect x="-24" y="-14" width="48" height="30" rx="14" fill={lipFill} />
            <path d="M -6 14 L 0 21 L 6 14 Z" fill={lipFill} />
            <rect
              x="-24"
              y="-17"
              width="48"
              height="30"
              rx="14"
              fill={topFill}
              stroke="#2A1824"
              strokeWidth="2"
            />
            <path
              d="M -6 11 L 0 18 L 6 11 Z"
              fill={topFill}
              stroke="#2A1824"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <rect x="-22" y="-15" width="44" height="26" rx="12" fill={topFill} />
            {seatCount >= 2 && (
              <text
                x="0"
                y="3.5"
                textAnchor="middle"
                fill="#FFFDF7"
                stroke="#2A1824"
                strokeWidth="3"
                paintOrder="stroke"
                fontSize="16"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {seatCount}
              </text>
            )}
          </g>
        </g>
      );
    }

    if (!party || isCelebratingPayment) return null;

    if (party.phase === 'WAITING_DESSERT') {
      return (
        <g transform="translate(0, -6)">
          <g className="animate-float-bubble">
            <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#BE185D" />
            <path d="M -6 16 L 0 23 L 6 16 Z" fill="#BE185D" />
            <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FDF2F8" />
            <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FDF2F8" />
            <image href={CUSTOM_UI_ART.bubbleDessert} x="-15" y="-16" width="30" height="30" />
          </g>
        </g>
      );
    }

    const tapasTapPriority =
      needsPreMealTapas &&
      (party.phase === 'READING_MENU' || party.orderStatus === 'COOKING');
    if (tapasTapPriority) {
      return (
        <g transform="translate(0, -6)">
          <g className="animate-float-bubble">
            <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#9A3412" />
            <path d="M -6 16 L 0 23 L 6 16 Z" fill="#9A3412" />
            <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FFF7ED" />
            <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FFF7ED" />
            <image href={CUSTOM_UI_ART.bubbleTapas} x="-16" y="-16" width="32" height="32" />
          </g>
        </g>
      );
    }

    if (party.photoPending) {
      return (
        <g transform="translate(0, -6)">
          <g className="animate-float-bubble">
            <rect x="-24" y="-14" width="48" height="30" rx="14" fill="#0F766E" />
            <path d="M -6 14 L 0 21 L 6 14 Z" fill="#0F766E" />
            <rect x="-24" y="-17" width="48" height="30" rx="14" fill="#CCFBF1" />
            <path d="M -6 11 L 0 18 L 6 11 Z" fill="#CCFBF1" />
            <image href={CUSTOM_UI_ART.bubbleCamera} x="-14" y="-16" width="28" height="28" />
          </g>
        </g>
      );
    }

    if (isCookingOrReady && party.orderStatus === 'READY_ON_PASS') {
      return (
        <g transform="translate(0, -6)" pointerEvents="none">
          <g className="animate-float-bubble">
            <rect x="-32" y="-13" width="64" height="32" rx="16" fill="#166534" />
            <rect x="-32" y="-16" width="64" height="32" rx="16" fill="#34D399" />
            <image href={CUSTOM_UI_ART.bubbleCloche} x="-27" y="-14" width="28" height="28" />
            <circle cx="15" cy="0" r="11" fill="#FFFDF7" />
            <text
              x="15"
              y="4.2"
              textAnchor="middle"
              fill="#064E3B"
              fontSize="13"
              fontWeight="800"
              fontFamily="JetBrains Mono, monospace"
            >
              {slot.tableNumber}
            </text>
          </g>
        </g>
      );
    }

    if (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'WAITING_ORDER') {
      return (
        <g transform="translate(0, -6)">
          <g className="animate-float-bubble">
            <rect
              x="-26"
              y="-14"
              width="52"
              height="32"
              rx="14"
              fill={isSelectedTable ? '#B45309' : '#D5C3A6'}
            />
            <path
              d="M -6 16 L 0 23 L 6 16 Z"
              fill={isSelectedTable ? '#B45309' : '#D5C3A6'}
            />
            <rect
              x="-26"
              y="-17"
              width="52"
              height="32"
              rx="14"
              fill={isSelectedTable ? '#F7BA55' : '#FFFDF7'}
            />
            <path
              d="M -6 14 L 0 21 L 6 14 Z"
              fill={isSelectedTable ? '#F7BA55' : '#FFFDF7'}
            />
            <image href={CUSTOM_UI_ART.bubbleCloche} x="-15" y="-16" width="30" height="30" />
          </g>
        </g>
      );
    }

    if (needsPreMealTapas) {
      return (
        <g transform="translate(0, -6)">
          <g className="animate-float-bubble">
            <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#9A3412" />
            <path d="M -6 16 L 0 23 L 6 16 Z" fill="#9A3412" />
            <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FFF7ED" />
            <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FFF7ED" />
            <image href={CUSTOM_UI_ART.bubbleTapas} x="-16" y="-16" width="32" height="32" />
          </g>
        </g>
      );
    }

    if (isCookingOrReady && party.orderStatus === 'COOKING') {
      return (
        <g transform="translate(0, -4)" pointerEvents="none">
          <rect x="-31" y="-12" width="62" height="30" rx="15" fill="#26141F" />
          <rect x="-31" y="-15" width="62" height="29" rx="15" fill="#4B303D" />
          <image href={CUSTOM_UI_ART.bubbleCooking} x="-26" y="-15" width="28" height="28" />
          <circle cx="14" cy="0" r="10.5" fill="#F7BA55" />
          <circle cx="14" cy="-0.5" r="9.5" fill="#2A1824" />
          <text
            x="14"
            y="4"
            textAnchor="middle"
            fill="#FDE68A"
            fontSize="12.5"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            {slot.tableNumber}
          </text>
        </g>
      );
    }

    if (party.phase === 'READING_MENU') {
      return (
        <g transform="translate(0, -10)" pointerEvents="none">
          <rect x="-22" y="-12" width="44" height="26" rx="11" fill="#B49B7A" />
          <rect x="-22" y="-14" width="44" height="26" rx="11" fill="#FFFDF7" />
          <image href={CUSTOM_UI_ART.bubbleMenu} x="-13" y="-13" width="26" height="26" />
        </g>
      );
    }

    return null;
  };

  return (
    <g transform={`translate(${topLocalX.toFixed(1)}, ${topLocalY.toFixed(1)})`}>
      {/* Subtle Icon-Only Micro-Emblems for Scenic Edge Seats & Locked-Color Plush Booths */}
      {slot.isScenic && !party && (
        <g transform={`translate(0, ${-th / 2 + 12})`} pointerEvents="none" opacity="0.92">
          <circle cx="0" cy="0" r="11" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="4.5" fill="#F59E0B" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-6.6"
              x2="0"
              y2="-8.6"
              stroke="#D97706"
              strokeWidth="1.6"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      )}
      {slot.colorLocked && (
        <g transform={`translate(0, ${th / 2 - 12})`} pointerEvents="none" opacity="0.94">
          <circle cx="0" cy="0" r="10.5" fill="#23132B" stroke="#FACC15" strokeWidth="2" />
          <path
            d="M -3.4 -1.2 L -3.4 -3.6 A 3.4 3.4 0 0 1 3.4 -3.6 L 3.4 -1.2"
            fill="none"
            stroke="#FDE047"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <rect x="-5" y="-1.2" width="10" height="7" rx="2" fill="#FACC15" />
        </g>
      )}

      {/* Single Primary Status Bubble (approx. 1/2 to 1/3 of table width on mobile) */}
      <g transform={isMobileLayout ? 'translate(0, -8) scale(1.05)' : undefined}>
        {renderPrimaryBubble()}
      </g>

      {/* Hand-Painted Food Critic Wax Rosette Seal */}
      {party?.isCritic && !isCelebratingPayment && (
        <g
          transform={isMobileLayout ? 'translate(0, -48) scale(1.05)' : 'translate(0, -48)'}
          pointerEvents="none"
        >
          <image href={CUSTOM_UI_ART.bubbleCritic} x="-19" y="-19" width="38" height="38" />
        </g>
      )}

      {/* Held Tray Delivery Arrow Indicator */}
      {hasHeldTrayForThisTable && (
        <g
          transform={
            isMobileLayout
              ? `translate(0, ${-th / 2 - 24}) scale(1.1)`
              : `translate(0, ${-th / 2 - 22})`
          }
          pointerEvents="none"
        >
          <g className="animate-float-bubble">
            <ellipse cx="0" cy="4" rx="16" ry="7" fill="#B45309" />
            <ellipse cx="0" cy="1" rx="16" ry="7" fill="#FDE68A" />
            <path d="M -8 1 L 0 9 L 8 1 Z" fill="#F59E0B" />
          </g>
        </g>
      )}

      {/* Angry Particles */}
      {isAngry && !isCelebratingPayment && (
        <AngryParticlesGroup x={0} y={-th / 2 - 8} />
      )}
    </g>
  );
};
