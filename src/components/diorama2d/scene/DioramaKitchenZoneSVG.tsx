import React from 'react';
import {
  ChefWorkerState,
  CookingTicket,
  ServerDirection,
} from '../../../types/game';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { WorldThemePalette } from '../../../data/worldThemes';
import {
  DioramaRoomSize,
} from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import {
  ExtrudedCharacterWrapperSVG,
} from '../DioramaExtrudedEntitiesSVG';
import { DragState } from '../../floor/floorCoords';
import { ChefWorkerSVG } from '../../VoxelCustomerSVG';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { DioramaStaticGeo } from './dioramaStationCoords';
import { DioramaKitchenStandsSVG } from './DioramaKitchenStandsSVG';
import { DioramaKitchenAlcoveAndStoveSVG } from './DioramaKitchenAlcoveAndStoveSVG';

export interface DioramaKitchenZoneSVGProps {
  staticGeo: DioramaStaticGeo;
  roomSize: DioramaRoomSize;
  worldTheme: WorldThemePalette;
  chef?: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  selectedTrayId: string | null;
  dragState: DragState | null;
  electricityOutage: boolean;
  isStartingPeriod: boolean;
  aiScreenshotMode: boolean;
  hideActors: boolean;
  hideShadows: boolean;
  hide3DProps?: boolean;
  hideSvgPeople?: boolean;
  tableEditorMode: boolean;
  playtestMode: boolean;
  isBaseGameInteractive: boolean;
  showCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number;
  isDrinkArmed: boolean;
  showDessert: boolean;
  isDessertArmed: boolean;
  showTapas: boolean;
  isTapasArmed: boolean;
  didTapasUnlock: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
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
  worldTheme,
  chef,
  passSlots,
  selectedTrayId,
  dragState,
  electricityOutage,
  isStartingPeriod,
  aiScreenshotMode,
  hideActors,
  hideShadows,
  hide3DProps = false,
  hideSvgPeople = false,
  tableEditorMode,
  playtestMode,
  isBaseGameInteractive,
  showCooler,
  coolerReady,
  coolerCooldownProgress,
  isDrinkArmed,
  showDessert,
  isDessertArmed,
  showTapas,
  isTapasArmed,
  didTapasUnlock,
  onEditorTargetPointerDown,
  startTrayPointerDown,
  startDrinkPointerDown,
  startDessertPointerDown,
  startTapasPointerDown,
  onSelectWalkTarget,
  onClickPassSlot,
  onClickCooler,
  onClickDessert,
  onClickTapas,
}) => {
  const proj = useRoomProjection();
  const {
    coords,
    shiftWalkCoords,
    alcovePt,
    stovePt,
    bellPt,
    passSlotPts,
  } = staticGeo;

  const liveChefX = chef ? chef.x : coords.chefX;
  const liveChefY = chef ? chef.y : coords.chefY;
  const chefPt = proj.projectFloor(liveChefX, liveChefY, roomSize);

  const isChefCooking = !aiScreenshotMode && chef?.state === 'COOKING' && !electricityOutage;
  const chefCookProgress =
    isChefCooking && chef?.activeOrder
      ? Math.min(
          1,
          Math.max(
            0,
            1 -
              chef.activeOrder.remainingCookSec /
                Math.max(0.1, chef.activeOrder.totalCookSec)
          )
        )
      : 0;

  return (
    <g>
      <DioramaKitchenAlcoveAndStoveSVG
        alcovePt={alcovePt}
        stovePt={stovePt}
        passCenterX={coords.passSlotCenterX}
        passCenterY={(coords.passTopY + coords.passBotY) * 0.5}
        worldTheme={worldTheme}
        hide3DProps={hide3DProps}
        hideShadows={hideShadows}
        tableEditorMode={tableEditorMode}
        isChefCooking={isChefCooking}
        chefCookProgress={chefCookProgress}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
      />

      {/* Extruded 2.5D Trapezoidal Pass Counter (2D only) */}
      {!hide3DProps && (
        <>
          <g
            data-diorama-interactive="true"
            className={
              tableEditorMode
                ? 'cursor-grab active:cursor-grabbing'
                : !aiScreenshotMode && onSelectWalkTarget && !playtestMode && !isBaseGameInteractive
                ? 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => {
              if (tableEditorMode && onEditorTargetPointerDown) {
                onEditorTargetPointerDown(
                  e,
                  { kind: 'KITCHEN' },
                  coords.passSlotCenterX,
                  (coords.passTopY + coords.passBotY) * 0.5
                );
              }
            }}
            onClick={(e) => {
              if (tableEditorMode) {
                e.stopPropagation();
                return;
              }
              if (aiScreenshotMode || playtestMode || isBaseGameInteractive || !onSelectWalkTarget)
                return;
              e.stopPropagation();
              onSelectWalkTarget(shiftWalkCoords.passWalkX, shiftWalkCoords.passWalkY, 'right');
            }}
          >
            {!hideShadows && (
              <polygon points={staticGeo.passShadowCastPts} fill="url(#tealCastShadowGrad)" />
            )}
            <polygon points={staticGeo.passShadowPts} fill={worldTheme.passShadow} />
            <polygon points={staticGeo.passOuterPts} fill={worldTheme.passOuter} />
            <polygon points={staticGeo.passInnerPts} fill={worldTheme.passInner} />
            <polygon points={staticGeo.passAccentPts} fill={worldTheme.passAccent} />
          </g>

          <g
            transform={`translate(${bellPt.x.toFixed(1)}, ${bellPt.y.toFixed(1)}) scale(${(bellPt.scale * 1.12).toFixed(3)})`}
            pointerEvents={tableEditorMode ? 'none' : undefined}
          >
            {!aiScreenshotMode && (chef?.bellGlowSec ?? 0) > 0 && (
              <circle cx="0" cy="-2" r="22" fill="#FDE047" fillOpacity="0.45" />
            )}
            <ellipse cx="0" cy="4" rx="14" ry="5.5" fill="#8D4B28" />
            <path d="M -11 2 C -11 -9 11 -9 11 2 Z" fill="#F7BA55" />
            <circle cx="0" cy="-7" r="2.5" fill="#FFFDF7" />
          </g>
        </>
      )}

      {/* Pass Slots + Interactive Draggable Ready Trays */}
      {passSlotPts.map((sp, sIdx) => {
        const ticket = aiScreenshotMode ? null : (passSlots[sIdx] ?? null);
        const isTakeout = ticket?.targetType === 'PACKAGING' || ticket?.tableNumber === 0;
        const isBeingDragged =
          ticket !== null && dragState?.type === 'TRAY' && dragState.ticket.id === ticket.id;
        const isSelected = ticket !== null && selectedTrayId === ticket.id;

        return (
          <g
            key={`d-pass-${sIdx}`}
            transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)}) scale(${(sp.scale * 0.92).toFixed(3)})`}
            className={
              tableEditorMode
                ? 'cursor-grab active:cursor-grabbing'
                : !aiScreenshotMode && !isStartingPeriod && (ticket || onClickPassSlot)
                ? ticket && startTrayPointerDown
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-pointer'
                : undefined
            }
            onPointerDown={(e) => {
              if (tableEditorMode && onEditorTargetPointerDown) {
                onEditorTargetPointerDown(
                  e,
                  { kind: 'KITCHEN' },
                  coords.passSlotCenterX,
                  (coords.passTopY + coords.passBotY) * 0.5
                );
                return;
              }
              if (!aiScreenshotMode && ticket && startTrayPointerDown) {
                startTrayPointerDown(e, ticket);
              }
            }}
            onClick={(e) => {
              if (tableEditorMode) {
                e.stopPropagation();
                return;
              }
              if (aiScreenshotMode) return;
              e.stopPropagation();
              if (isStartingPeriod) return;
              if (onClickPassSlot) {
                onClickPassSlot(sIdx, ticket);
              }
            }}
          >
            {hide3DProps ? (
              <rect x="-48" y="-32" width="96" height="64" rx="14" fill="transparent" />
            ) : (
              <>
                <rect x="-46" y="-26" width="92" height="59" rx="12" fill={worldTheme.passShadow} />
                <rect x="-46" y="-30" width="92" height="57" rx="12" fill={worldTheme.passOuter} />
                <rect
                  x="-38"
                  y="-17"
                  width="76"
                  height="34"
                  rx="8"
                  fill={ticket && !isBeingDragged ? '#FEF3C7' : worldTheme.passShadow}
                  fillOpacity={ticket && !isBeingDragged ? 0.3 : 0.45}
                />
              </>
            )}
            {isSelected && !isBeingDragged && (
              <rect
                x="-49"
                y="-33"
                width="98"
                height="63"
                rx="14"
                fill="none"
                stroke="#FDE047"
                strokeWidth="4"
              />
            )}
            {ticket && !isBeingDragged && (
              <g className="animate-drink-pulse">
                {!hide3DProps && (
                  <>
                    <ellipse cx="0" cy="2" rx="34" ry="20" fill="#FDE047" fillOpacity="0.28" />
                    <ellipse cx="0" cy="4" rx="28" ry="15" fill="#94A3B8" />
                    <ellipse cx="0" cy="1" rx="27" ry="14" fill="#F8FAFC" />
                    <path d="M -18 1 C -18 -14 18 -14 18 1 Z" fill="#CBD5E1" />
                    <path d="M -15 -1 C -15 -11 15 -11 15 -1 Z" fill="#E2E8F0" />
                    <circle cx="0" cy="-12" r="3.4" fill="#F59E0B" />
                  </>
                )}
                <rect
                  x="-19"
                  y="-28"
                  width="38"
                  height="16"
                  rx="8"
                  fill={
                    isTakeout
                      ? '#0F766E'
                      : BISTRO_COLOR_THEMES[ticket.colorId]?.clothHex ?? '#2E856E'
                  }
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

      {/* Chef Worker */}
      {!hideActors && !hideSvgPeople && (
        <g
          transform={`translate(${chefPt.x.toFixed(1)}, ${chefPt.y.toFixed(1)}) scale(${chefPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <ExtrudedCharacterWrapperSVG
            projectedX={chefPt.x}
            shadowRadiusX={24}
            shadowY={28}
            blackoutBg={hideShadows}
          >
            <ChefWorkerSVG
              x={0}
              y={0}
              direction={chef?.direction ?? 'left'}
              isCooking={isChefCooking}
              isWalking={
                chef?.state === 'WALKING_TO_PASS' || chef?.state === 'WALKING_TO_STOVE'
              }
              carryingOrder={chef?.carryingOrder ?? null}
            />
          </ExtrudedCharacterWrapperSVG>
        </g>
      )}

      {/* Extruded Drink Cooler, Dessert Stand & Tapas Stand */}
      <DioramaKitchenStandsSVG
        staticGeo={staticGeo}
        roomSize={roomSize}
        worldTheme={worldTheme}
        hideShadows={hideShadows}
        hide3DProps={hide3DProps}
        tableEditorMode={tableEditorMode}
        isStartingPeriod={isStartingPeriod}
        aiScreenshotMode={aiScreenshotMode}
        showCooler={showCooler}
        coolerReady={coolerReady}
        coolerCooldownProgress={coolerCooldownProgress}
        isDrinkArmed={isDrinkArmed}
        showDessert={showDessert}
        isDessertArmed={isDessertArmed}
        showTapas={showTapas}
        isTapasArmed={isTapasArmed}
        didTapasUnlock={didTapasUnlock}
        onEditorTargetPointerDown={onEditorTargetPointerDown}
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
};

export const DioramaKitchenZoneSVG = React.memo(DioramaKitchenZoneSVGInner);
