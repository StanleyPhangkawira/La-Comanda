import React from 'react';
import { CookingTicket, ServerDirection } from '../../../types/game';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { DioramaRoomSize } from '../dioramaPerspective';
import { DragState } from '../../floor/floorCoords';
import { DioramaStaticGeo } from './dioramaStationCoords';
import { DioramaKitchenStandsSVG } from './DioramaKitchenStandsSVG';

export interface DioramaKitchenZoneSVGProps {
  staticGeo: DioramaStaticGeo;
  roomSize: DioramaRoomSize;
  hideHighFreqInScene?: boolean;
  passSlots: Array<CookingTicket | null>;
  selectedTrayId: string | null;
  dragState: DragState | null;
  isStartingPeriod: boolean;
  showCooler: boolean;
  coolerReady: boolean;
  isDrinkArmed: boolean;
  showDessert: boolean;
  isDessertArmed: boolean;
  showTapas: boolean;
  isTapasArmed: boolean;
  startTrayPointerDown?: (e: React.PointerEvent, ticket: CookingTicket) => void;
  startDrinkPointerDown?: (e: React.PointerEvent) => void;
  startDessertPointerDown?: (e: React.PointerEvent) => void;
  startTapasPointerDown?: (e: React.PointerEvent) => void;
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
  onClickPassSlot?: (passIdx: number, ticket: CookingTicket | null) => void;
  onClickCooler?: () => void;
  onClickDessert?: () => void;
  onClickTapas?: () => void;
}

const DioramaKitchenZoneSVGInner: React.FC<DioramaKitchenZoneSVGProps> = ({
  staticGeo,
  roomSize,
  hideHighFreqInScene = false,
  passSlots,
  selectedTrayId,
  dragState,
  isStartingPeriod,
  showCooler,
  coolerReady,
  isDrinkArmed,
  showDessert,
  isDessertArmed,
  showTapas,
  isTapasArmed,
  startTrayPointerDown,
  startDrinkPointerDown,
  startDessertPointerDown,
  startTapasPointerDown,
  onSelectWalkTarget,
  onClickPassSlot,
  onClickCooler,
  onClickDessert,
  onClickTapas,
}) => (
  <g>
    {/* Pass Slots + Interactive Draggable Ready Trays */}
    {staticGeo.passSlotPts.map((sp, sIdx) => {
      const ticket = passSlots[sIdx] ?? null;
      const isTakeout = ticket?.targetType === 'PACKAGING' || ticket?.tableNumber === 0;
      const isBeingDragged =
        ticket !== null && dragState?.type === 'TRAY' && dragState.ticket.id === ticket.id;
      const isSelected = ticket !== null && selectedTrayId === ticket.id;

      return (
        <g
          key={`d-pass-${sIdx}`}
          transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)}) scale(${(sp.scale * 0.92).toFixed(3)})`}
          className={
            !isStartingPeriod && (ticket || onClickPassSlot)
              ? ticket && startTrayPointerDown
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-pointer'
              : undefined
          }
          onPointerDown={(e) => {
            if (ticket && startTrayPointerDown) startTrayPointerDown(e, ticket);
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (isStartingPeriod) return;
            onClickPassSlot?.(sIdx, ticket);
          }}
        >
          <rect x="-48" y="-32" width="96" height="64" rx="14" fill="transparent" />
          {!hideHighFreqInScene && ticket && !isBeingDragged && (
            <g pointerEvents="none">
              <rect
                x="-49"
                y="-33"
                width="98"
                height="64"
                rx="15"
                fill={
                  isSelected
                    ? '#FDE047'
                    : isTakeout
                    ? '#0F766E'
                    : BISTRO_COLOR_THEMES[ticket.colorId]?.clothHex ?? '#2E856E'
                }
                fillOpacity={isSelected ? 0.24 : 0.14}
                className="animate-pass-outline-breath"
              />
              <rect
                x="-49"
                y="-33"
                width="98"
                height="64"
                rx="15"
                fill="none"
                stroke={isSelected ? '#FFFBEB' : '#FDE047'}
                strokeWidth={isSelected ? 4.5 : 3.6}
                strokeDasharray={isSelected ? undefined : '11 7'}
                strokeLinecap="round"
                className={isSelected ? 'animate-pass-outline-selected' : 'animate-pass-outline-dash'}
              />
            </g>
          )}
          {ticket && !isBeingDragged && (
            <g className="animate-drink-pulse">
              <rect
                x="-19"
                y="-28"
                width="38"
                height="16"
                rx="8"
                fill={isTakeout ? '#0F766E' : BISTRO_COLOR_THEMES[ticket.colorId]?.clothHex ?? '#2E856E'}
              />
              <text
                x="0"
                y="-16.5"
                textAnchor="middle"
                fill="#FFFDF7"
                fontSize="10.5"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {isTakeout ? 'TO' : `T${ticket.tableNumber}`}
              </text>
            </g>
          )}
        </g>
      );
    })}

    <DioramaKitchenStandsSVG
      staticGeo={staticGeo}
      roomSize={roomSize}
      isStartingPeriod={isStartingPeriod}
      showCooler={showCooler}
      coolerReady={coolerReady}
      isDrinkArmed={isDrinkArmed}
      showDessert={showDessert}
      isDessertArmed={isDessertArmed}
      showTapas={showTapas}
      isTapasArmed={isTapasArmed}
      startDrinkPointerDown={startDrinkPointerDown}
      startDessertPointerDown={startDessertPointerDown}
      startTapasPointerDown={startTapasPointerDown}
      onSelectWalkTarget={onSelectWalkTarget}
      onClickCooler={onClickCooler}
      onClickDessert={onClickDessert}
      onClickTapas={onClickTapas}
    />
  </g>
);

export const DioramaKitchenZoneSVG = React.memo(DioramaKitchenZoneSVGInner);
