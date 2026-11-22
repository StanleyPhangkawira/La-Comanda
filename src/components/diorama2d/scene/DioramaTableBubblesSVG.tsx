import React from 'react';
import { CustomerParty, TableSlot } from '../../../types/game';
import { TableSlotValidation } from '../../../utils/tableEditorLayout';
import { AngryParticlesGroup } from '../../floor/FloorSharedWidgetsSVGs';
import { CriticRosetteSVG, TapasPlateSVG } from '../../WorldDecorSVGs';

export interface DioramaTableBubblesSVGProps {
  slot: TableSlot;
  party: CustomerParty | null;
  th: number;
  hideActors: boolean;
  hide3DProps: boolean;
  topLocalX: number;
  topLocalY: number;
  tableEditorMode: boolean;
  editorStatus?: TableSlotValidation;
  isEditorSelected: boolean;
  isSelectedTable: boolean;
  isCookingOrReady: boolean;
  needsPreMealTapas: boolean;
  isCelebratingPayment: boolean;
  hasHeldTrayForThisTable: boolean;
  isAngry: boolean;
}

/**
 * Elevated tabletop status bubbles, badges, cravings, critic seal, and Room Editor tag.
 * Lifted to TABLE_TOP_Y in 3D mode (`hide3DProps=true`).
 */
export const DioramaTableBubblesSVG: React.FC<DioramaTableBubblesSVGProps> = ({
  slot,
  party,
  th,
  hideActors,
  hide3DProps,
  topLocalX,
  topLocalY,
  tableEditorMode,
  editorStatus,
  isEditorSelected,
  isSelectedTable,
  isCookingOrReady,
  needsPreMealTapas,
  isCelebratingPayment,
  hasHeldTrayForThisTable,
  isAngry,
}) => (
  <g
    transform={
      hide3DProps
        ? `translate(${topLocalX.toFixed(1)}, ${topLocalY.toFixed(1)})`
        : undefined
    }
  >
    {/* Table Editor Tabletop Badge */}
    {tableEditorMode && (
      <g pointerEvents="none">
        <rect
          x="-46"
          y="-15"
          width="92"
          height="30"
          rx="9"
          fill={
            editorStatus && !editorStatus.isValid
              ? '#881337'
              : isEditorSelected
              ? '#1E1118'
              : '#120D14'
          }
          fillOpacity="0.9"
          stroke={
            editorStatus && !editorStatus.isValid
              ? '#FB7185'
              : isEditorSelected
              ? '#FDE047'
              : '#34D399'
          }
          strokeWidth={isEditorSelected ? '2.6' : '1.8'}
        />
        <text
          x="0"
          y="4.5"
          textAnchor="middle"
          fill={
            editorStatus && !editorStatus.isValid
              ? '#FECDD3'
              : isEditorSelected
              ? '#FDE047'
              : '#FFFDF7'
          }
          fontSize="13.5"
          fontWeight="900"
          fontFamily="JetBrains Mono, monospace"
        >
          T{slot.tableNumber} · {slot.capacity}p
        </text>
      </g>
    )}

    {/* Subtle Icon-Only Micro-Emblems for Scenic Edge Seats & Locked-Color Plush Booths */}
    {!hideActors && !tableEditorMode && slot.isScenic && !party && (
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
    {!hideActors && !tableEditorMode && slot.colorLocked && (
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

    {/* Reading Menu Bubble */}
    {!hideActors && party?.phase === 'READING_MENU' && (
      <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -10)`} pointerEvents="none">
        <rect x="-20" y="-12" width="40" height="24" rx="10" fill="#B49B7A" />
        <rect x="-20" y="-14" width="40" height="24" rx="10" fill="#FFFDF7" />
        <rect x="-11" y="-8" width="10" height="12" rx="2" fill="#92400E" />
        <rect x="1" y="-8" width="10" height="12" rx="2" fill="#B45309" />
        <line x1="0" y1="-8" x2="0" y2="4" stroke="#FEF3C7" strokeWidth="1.5" />
      </g>
    )}

    {/* Ready to Order Bubble */}
    {!hideActors &&
      party?.phase === 'READY_TO_ORDER' &&
      party.orderStatus === 'WAITING_ORDER' && (
        <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -6)`}>
          <g className="animate-float-bubble">
            <rect
              x="-26"
              y="-14"
              width="52"
              height="32"
              rx="14"
              fill={isSelectedTable ? '#B45309' : '#D5C3A6'}
            />
            <path d="M -6 16 L 0 23 L 6 16 Z" fill={isSelectedTable ? '#B45309' : '#D5C3A6'} />
            <rect
              x="-26"
              y="-17"
              width="52"
              height="32"
              rx="14"
              fill={isSelectedTable ? '#F7BA55' : '#FFFDF7'}
            />
            <path d="M -6 14 L 0 21 L 6 14 Z" fill={isSelectedTable ? '#F7BA55' : '#FFFDF7'} />
            <path
              d="M -9 2 A 9 7.5 0 0 1 9 2 Z"
              fill={isSelectedTable ? '#2A1824' : '#2E856E'}
            />
            <circle cx="0" cy="-7" r="2.2" fill={isSelectedTable ? '#2A1824' : '#2E856E'} />
            <rect
              x="-11"
              y="3"
              width="22"
              height="2.6"
              rx="1.3"
              fill={isSelectedTable ? '#2A1824' : '#2E856E'}
            />
          </g>
        </g>
      )}

    {/* Cooking Status Indicator */}
    {!hideActors && isCookingOrReady && party?.orderStatus === 'COOKING' && (
      <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -4)`} pointerEvents="none">
        <rect x="-29" y="-12" width="58" height="30" rx="15" fill="#26141F" />
        <rect x="-29" y="-15" width="58" height="29" rx="15" fill="#4B303D" />
        <g transform="translate(-11, 2)">
          <rect x="-7" y="-5" width="14" height="9" rx="3" fill="#F7BA55" />
          <rect x="-9" y="-4" width="18" height="2" rx="1" fill="#FDE68A" />
          <path d="M -3 -8 Q -4 -11 -2 -13" fill="none" stroke="#FFFDF7" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 3 -8 Q 4 -11 2 -13" fill="none" stroke="#FFFDF7" strokeWidth="1.5" strokeLinecap="round" />
        </g>
        <circle cx="13" cy="0" r="10.5" fill="#F7BA55" />
        <circle cx="13" cy="-0.5" r="9.5" fill="#2A1824" />
        <text
          x="13"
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
    )}

    {/* Ready on Pass Indicator */}
    {!hideActors && isCookingOrReady && party?.orderStatus === 'READY_ON_PASS' && (
      <g transform={`translate(${needsPreMealTapas ? -27 : 0}, -6)`} pointerEvents="none">
        <g className="animate-float-bubble">
          <rect x="-31" y="-13" width="62" height="32" rx="16" fill="#166534" />
          <rect x="-31" y="-16" width="62" height="32" rx="16" fill="#34D399" />
          <g transform="translate(-12, 2)">
            <path d="M -9 3 A 9 7.5 0 0 1 9 3 Z" fill="#064E3B" />
            <circle cx="0" cy="-6" r="2" fill="#064E3B" />
            <rect x="-11" y="4" width="22" height="2.4" rx="1.2" fill="#064E3B" />
          </g>
          <circle cx="14" cy="0" r="11" fill="#FFFDF7" />
          <text
            x="14"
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
    )}

    {/* Dessert Craving Bubble */}
    {!hideActors && party?.phase === 'WAITING_DESSERT' && (
      <g transform="translate(0, -6)">
        <g className="animate-float-bubble">
          <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#BE185D" />
          <path d="M -6 16 L 0 23 L 6 16 Z" fill="#BE185D" />
          <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FDF2F8" />
          <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FDF2F8" />
          <path d="M -9 4 L -7 -4 L 7 -4 L 9 4 Z" fill="#F59E0B" />
          <ellipse cx="0" cy="-4" rx="7" ry="2.6" fill="#FDE68A" />
          <circle cx="0" cy="-6.5" r="2.8" fill="#E11D48" />
        </g>
      </g>
    )}

    {/* Pre-Meal Tapas Craving Bubble */}
    {!hideActors && needsPreMealTapas && (
      <g transform={`translate(${party?.phase === 'READY_TO_ORDER' ? 29 : 0}, -6)`}>
        <g className="animate-float-bubble">
          <rect x="-26" y="-14" width="52" height="32" rx="14" fill="#9A3412" />
          <path d="M -6 16 L 0 23 L 6 16 Z" fill="#9A3412" />
          <rect x="-26" y="-17" width="52" height="32" rx="14" fill="#FFF7ED" />
          <path d="M -6 14 L 0 21 L 6 14 Z" fill="#FFF7ED" />
          <TapasPlateSVG x={0} y={-2} scale={0.95} />
        </g>
      </g>
    )}

    {/* Tourist Photo Request Camera Bubble */}
    {!hideActors && party?.photoPending && (
      <g transform="translate(0, -38)">
        <g className="animate-float-bubble">
          <rect x="-18" y="-12" width="36" height="28" rx="14" fill="#0F766E" />
          <rect x="-18" y="-15" width="36" height="28" rx="14" fill="#14B8A6" />
          <rect x="-10" y="-6" width="20" height="13" rx="3.5" fill="#FFFDF7" />
          <rect x="-5" y="-9" width="8" height="3.5" rx="1.5" fill="#FFFDF7" />
          <circle cx="0" cy="0.5" r="4" fill="#0F766E" />
          <circle cx="6.5" cy="-3" r="1.3" fill="#FACC15" />
        </g>
      </g>
    )}

    {/* Food Critic Rosette Seal */}
    {!hideActors && party?.isCritic && !isCelebratingPayment && (
      <CriticRosetteSVG x={0} y={-44} scale={1.04} />
    )}

    {/* Held Tray Delivery Arrow Indicator */}
    {!hideActors && hasHeldTrayForThisTable && (
      <g transform={`translate(0, ${-th / 2 - 22})`} pointerEvents="none">
        <g className="animate-float-bubble">
          <ellipse cx="0" cy="4" rx="16" ry="7" fill="#B45309" />
          <ellipse cx="0" cy="1" rx="16" ry="7" fill="#FDE68A" />
          <path d="M -8 1 L 0 9 L 8 1 Z" fill="#F59E0B" />
        </g>
      </g>
    )}

    {/* Angry Particles */}
    {!hideActors && isAngry && !isCelebratingPayment && (
      <AngryParticlesGroup x={0} y={-th / 2 - 8} />
    )}
  </g>
);
