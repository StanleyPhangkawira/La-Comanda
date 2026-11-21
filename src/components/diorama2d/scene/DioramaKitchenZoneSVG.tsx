import React from 'react';
import {
  ChefWorkerState,
  CookingTicket,
  ServerDirection,
} from '../../../types/game';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { WorldThemePalette } from '../../../data/worldThemes';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  projectFloor,
  projectFloorAtHeight,
  ptsToSvgPathD,
  sampleProjectedRoundedRectPts,
} from '../dioramaPerspective';
import {
  ExtrudedCharacterWrapperSVG,
  ExtrudedStationPlinthSVG,
} from '../DioramaExtrudedEntitiesSVG';
import { DragState } from '../../floor/floorCoords';
import { ChefWorkerSVG } from '../../VoxelCustomerSVG';
import {
  ChilledDrinkSVG,
  DessertPlateSVG,
  TapasStandSVG,
} from '../../WorldDecorSVGs';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { DioramaStaticGeo } from './dioramaStationCoords';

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
  const {
    coords,
    shiftWalkCoords,
    alcovePt,
    stovePt,
    bellPt,
    coolerPt,
    dessertPt,
    tapasPt,
    passSlotPts,
  } = staticGeo;

  const liveChefX = chef ? chef.x : coords.chefX;
  const liveChefY = chef ? chef.y : coords.chefY;
  const chefPt = projectFloor(liveChefX, liveChefY, roomSize);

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
      {!hide3DProps && (
        <g
          transform={`translate(${alcovePt.x.toFixed(1)}, ${alcovePt.y.toFixed(1)}) scale(${alcovePt.scale.toFixed(3)})`}
          data-diorama-interactive={tableEditorMode ? 'true' : undefined}
          className={tableEditorMode ? 'cursor-grab active:cursor-grabbing' : undefined}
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
            if (tableEditorMode) e.stopPropagation();
          }}
        >
          {!hideShadows && (
            <rect x="-106" y="-36" width="212" height="86" rx="16" fill="url(#tealCastShadowGrad)" />
          )}
          <rect x="-112" y="-44" width="224" height="86" rx="16" fill={worldTheme.alcoveOuter} />
          <rect x="-104" y="-36" width="208" height="66" rx="12" fill={worldTheme.alcoveInner} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={-100 + i * 33}
              y="-36"
              width="33"
              height="14"
              rx="4"
              fill={i % 2 === 0 ? worldTheme.awningA : worldTheme.awningB}
            />
          ))}
        </g>
      )}

      <g
        transform={`translate(${stovePt.x.toFixed(1)}, ${stovePt.y.toFixed(1)}) scale(${stovePt.scale.toFixed(3)})`}
        data-diorama-interactive={tableEditorMode ? 'true' : undefined}
        className={tableEditorMode ? 'cursor-grab active:cursor-grabbing' : undefined}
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
          if (tableEditorMode) e.stopPropagation();
        }}
      >
        {!hide3DProps && (
          <>
            {!hideShadows && (
              <rect x="-32" y="-24" width="64" height="58" rx="12" fill="url(#tealCastShadowGrad)" />
            )}
            <rect x="-32" y="-24" width="62" height="54" rx="12" fill="#1E141C" />
            <rect x="-32" y="-30" width="62" height="46" rx="12" fill="#33202D" />
            <circle cx="0" cy="-8" r="20" fill="#1E141C" />
            <circle
              cx="0"
              cy="-8"
              r="14.5"
              fill="none"
              stroke={isChefCooking ? '#F97316' : '#4B3646'}
              strokeWidth={isChefCooking ? '3.5' : '2'}
            />
            <rect x="-25" y="-10.2" width="13" height="4.4" rx="2" fill="#9E512B" />
            <circle cx="0" cy="-6" r="13" fill="#1E293B" />
            <circle cx="0" cy="-8.5" r="13" fill="#475569" />
            <circle
              cx="0"
              cy="-8.5"
              r="9.6"
              fill={isChefCooking ? '#F59E0B' : '#334155'}
            />
          </>
        )}
        {isChefCooking && (
          <g>
            <circle
              cx="0"
              cy="-8.5"
              r="17"
              fill="none"
              stroke="#FDE047"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 17}
              strokeDashoffset={2 * Math.PI * 17 * (1 - chefCookProgress)}
              transform="rotate(-90 0 -8.5)"
            />
            <g className="animate-steam-rise">
              <path
                d="M -5 -18 Q -8 -26 -3 -32"
                fill="none"
                stroke="#FFFDF7"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M 4 -19 Q 7 -27 2 -33"
                fill="none"
                stroke="#FEF08A"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          </g>
        )}
      </g>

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

      {/* Extruded Drink Cooler */}
      {showCooler && (
        <g
          transform={`translate(${coolerPt.x.toFixed(1)}, ${coolerPt.y.toFixed(1)}) scale(${coolerPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={
            tableEditorMode
              ? 'cursor-grab active:cursor-grabbing'
              : !aiScreenshotMode &&
                !isStartingPeriod &&
                (startDrinkPointerDown || onClickCooler || onSelectWalkTarget)
              ? startDrinkPointerDown && coolerReady
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-pointer'
              : undefined
          }
          onPointerDown={(e) => {
            if (tableEditorMode && onEditorTargetPointerDown) {
              onEditorTargetPointerDown(
                e,
                { kind: 'STATION', stationId: 'cooler' },
                coords.coolerX,
                coords.coolerY
              );
              return;
            }
            if (!aiScreenshotMode && startDrinkPointerDown) {
              startDrinkPointerDown(e);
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
            if (startDrinkPointerDown) return;
            if (onClickCooler) {
              onClickCooler();
            } else if (onSelectWalkTarget) {
              onSelectWalkTarget(shiftWalkCoords.coolerWalkX, shiftWalkCoords.coolerWalkY, 'right');
            }
          }}
        >
          {hide3DProps ? (
            <>
              <rect x="-52" y="-50" width="104" height="104" rx="20" fill="transparent" />
              {!aiScreenshotMode && isDrinkArmed && (() => {
                const invS = 1 / Math.max(0.05, coolerPt.scale);
                const pts = sampleProjectedRoundedRectPts(
                  -53,
                  -51,
                  106,
                  102,
                  20,
                  (lx, ly) => {
                    const pt = projectFloorAtHeight(
                      coords.coolerX + lx,
                      coords.coolerY + ly,
                      DIORAMA_3D_ELEVATIONS.COOLER_TOP_Y,
                      roomSize
                    );
                    return [(pt.x - coolerPt.x) * invS, (pt.y - coolerPt.y) * invS];
                  }
                );
                return (
                  <path
                    d={ptsToSvgPathD(pts)}
                    fill="#38BDF8"
                    fillOpacity="0.16"
                    stroke="#38BDF8"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                  />
                );
              })()}
            </>
          ) : (
            <ExtrudedStationPlinthSVG
              width={96}
              height={94}
              rx={18}
              projectedX={coolerPt.x}
              sideColor={worldTheme.passShadow}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={7}
              blackoutBg={hideShadows}
            >
              {!aiScreenshotMode && (coolerReady || isDrinkArmed) && (
                <g pointerEvents="none" className="animate-station-ready">
                  <ellipse cx="0" cy="4" rx="64" ry="56" fill="url(#stationGoldenOuterGrad)" />
                  <ellipse cx="0" cy="2" rx="52" ry="44" fill="url(#stationGoldenGlowGrad)" />
                </g>
              )}
              {!aiScreenshotMode && isDrinkArmed && (
                <rect
                  x="-54"
                  y="-53"
                  width="108"
                  height="108"
                  rx="22"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="4.5"
                />
              )}
              <rect x="-48" y="-42" width="96" height="96" rx="18" fill={worldTheme.passShadow} />
              <rect x="-48" y="-47" width="96" height="94" rx="18" fill={worldTheme.passOuter} />
              <rect x="-40" y="-44" width="80" height="5" rx="2.5" fill="#FFFDF7" fillOpacity="0.3" />
              <rect x="-40" y="-42" width="80" height="12" rx="6" fill="#FFFDF7" />
              <rect
                x="-32"
                y="-39"
                width="64"
                height="6"
                rx="3"
                fill={worldTheme.passAccent}
                fillOpacity="0.55"
              />
              <rect x="-40" y="-26" width="80" height="44" rx="10" fill={worldTheme.alcoveOuter} />
              <rect x="-36" y="-22" width="72" height="36" rx="7" fill="#173842" />
              {[
                { bx: -24, color: '#FB7185', neck: '#FFE4E6' },
                { bx: -8, color: '#F59E0B', neck: '#FEF3C7' },
                { bx: 8, color: '#34D399', neck: '#D1FAE5' },
                { bx: 24, color: '#38BDF8', neck: '#E0F2FE' },
              ].map((b, bi) => (
                <g key={bi} transform={`translate(${b.bx}, -11)`}>
                  <rect x="-5.2" y="-5" width="10.4" height="15" rx="3.4" fill={b.color} />
                  <rect x="-2.4" y="-9.5" width="4.8" height="5" rx="1.5" fill={b.neck} />
                  <rect x="-3" y="-11" width="6" height="2" rx="1" fill="#F7BA55" />
                </g>
              ))}
              <rect x="37" y="-14" width="4" height="18" rx="2" fill="#FDE68A" />
              <rect x="-36" y="23" width="72" height="7" rx="3.5" fill="#8C6248" fillOpacity="0.65" />
              <rect
                x="-34.5"
                y="24.4"
                width={
                  aiScreenshotMode
                    ? 69
                    : Math.max(4, (Math.min(100, Math.max(0, coolerCooldownProgress)) / 100) * 69)
                }
                height="4.2"
                rx="2.1"
                fill={coolerReady || aiScreenshotMode ? '#34D399' : '#38BDF8'}
              />
              {!aiScreenshotMode && coolerReady && (
                <g className="animate-drink-pulse">
                  <ChilledDrinkSVG x={0} y={42} scale={1.06} />
                </g>
              )}
            </ExtrudedStationPlinthSVG>
          )}
        </g>
      )}

      {/* Extruded Dessert Stand */}
      {showDessert && (
        <g
          transform={`translate(${dessertPt.x.toFixed(1)}, ${dessertPt.y.toFixed(1)}) scale(${dessertPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={
            tableEditorMode
              ? 'cursor-grab active:cursor-grabbing'
              : !aiScreenshotMode &&
                !isStartingPeriod &&
                (startDessertPointerDown || onClickDessert || onSelectWalkTarget)
              ? startDessertPointerDown
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-pointer'
              : undefined
          }
          onPointerDown={(e) => {
            if (tableEditorMode && onEditorTargetPointerDown) {
              onEditorTargetPointerDown(
                e,
                { kind: 'STATION', stationId: 'dessert' },
                coords.dessertX,
                coords.dessertY
              );
              return;
            }
            if (!aiScreenshotMode && startDessertPointerDown) {
              startDessertPointerDown(e);
            }
          }}
          onClick={(e) => {
            if (tableEditorMode) {
              e.stopPropagation();
              return;
            }
            if (aiScreenshotMode) return;
            e.stopPropagation();
            if (isStartingPeriod || startDessertPointerDown) return;
            if (onClickDessert) {
              onClickDessert();
            } else if (onSelectWalkTarget) {
              onSelectWalkTarget(shiftWalkCoords.dessertWalkX, shiftWalkCoords.dessertWalkY, 'right');
            }
          }}
        >
          {hide3DProps ? (
            <>
              <rect x="-40" y="-36" width="80" height="70" rx="14" fill="transparent" />
              {!aiScreenshotMode && isDessertArmed && (
                <ellipse
                  cx="0"
                  cy="-2"
                  rx="42"
                  ry="26"
                  fill="#F472B6"
                  fillOpacity="0.3"
                  stroke="#F472B6"
                  strokeWidth="3.5"
                />
              )}
            </>
          ) : (
            <ExtrudedStationPlinthSVG
              width={64}
              height={26}
              rx={10}
              projectedX={dessertPt.x}
              sideColor={worldTheme.chairLeg}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={14}
              blackoutBg={hideShadows}
            >
              {!aiScreenshotMode && isDessertArmed && (
                <ellipse
                  cx="0"
                  cy="-2"
                  rx="42"
                  ry="26"
                  fill="#F472B6"
                  fillOpacity="0.3"
                  stroke="#F472B6"
                  strokeWidth="3.5"
                />
              )}
              <rect x="-32" y="2" width="64" height="24" rx="10" fill={worldTheme.tableSide} />
              <rect x="-32" y="-3" width="64" height="22" rx="10" fill={worldTheme.tableTop} />
              <ellipse cx="0" cy="-4" rx="25" ry="10.5" fill="#D5C3A6" />
              <ellipse cx="0" cy="-7" rx="25" ry="10.5" fill="#FFFDF7" />
              <rect x="-4" y="-12" width="8" height="6" rx="2" fill="#D97706" />
              <ellipse cx="0" cy="-12" rx="18" ry="7.2" fill="#F7BA55" />
              <g className={aiScreenshotMode ? undefined : 'animate-drink-pulse'}>
                <DessertPlateSVG x={0} y={-16} scale={1.12} />
              </g>
              <path d="M -18 -11 A 18 20 0 0 1 18 -11" fill="#E0F2FE" fillOpacity="0.32" />
              <circle cx="0" cy="-32" r="3.4" fill="#FACC15" />
            </ExtrudedStationPlinthSVG>
          )}
        </g>
      )}

      {/* Extruded Tapas Stand */}
      {showTapas && (
        <g
          transform={`translate(${tapasPt.x.toFixed(1)}, ${tapasPt.y.toFixed(1)}) scale(${tapasPt.scale.toFixed(3)})`}
          data-diorama-interactive="true"
          className={
            tableEditorMode
              ? 'cursor-grab active:cursor-grabbing'
              : !aiScreenshotMode &&
                !isStartingPeriod &&
                (startTapasPointerDown || onClickTapas || onSelectWalkTarget)
              ? startTapasPointerDown
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-pointer'
              : undefined
          }
          onPointerDown={(e) => {
            if (tableEditorMode && onEditorTargetPointerDown) {
              onEditorTargetPointerDown(
                e,
                { kind: 'STATION', stationId: 'tapas' },
                coords.tapasX,
                coords.tapasY
              );
              return;
            }
            if (!aiScreenshotMode && startTapasPointerDown) {
              startTapasPointerDown(e);
            }
          }}
          onClick={(e) => {
            if (tableEditorMode) {
              e.stopPropagation();
              return;
            }
            if (aiScreenshotMode) return;
            e.stopPropagation();
            if (isStartingPeriod || startTapasPointerDown) return;
            if (onClickTapas) {
              onClickTapas();
            } else if (onSelectWalkTarget) {
              onSelectWalkTarget(shiftWalkCoords.tapasWalkX, shiftWalkCoords.tapasWalkY, 'right');
            }
          }}
        >
          {hide3DProps ? (
            <>
              <rect x="-40" y="-32" width="80" height="66" rx="14" fill="transparent" />
              {!aiScreenshotMode && isTapasArmed && (
                <ellipse
                  cx="0"
                  cy="0"
                  rx="42"
                  ry="26"
                  fill="#FB923C"
                  fillOpacity="0.3"
                  stroke="#FB923C"
                  strokeWidth="3.5"
                />
              )}
            </>
          ) : (
            <ExtrudedStationPlinthSVG
              width={66}
              height={30}
              rx={10}
              projectedX={tapasPt.x}
              sideColor={worldTheme.chairLeg}
              shadowColor="url(#tealCastShadowGrad)"
              offsetY={12}
              blackoutBg={hideShadows}
            >
              <TapasStandSVG
                x={0}
                y={0}
                worldTheme={worldTheme}
                hasTapas={true}
                isArmed={!aiScreenshotMode && isTapasArmed}
                highlightUnlock={!aiScreenshotMode && didTapasUnlock}
              />
            </ExtrudedStationPlinthSVG>
          )}
        </g>
      )}
    </g>
  );
};

export const DioramaKitchenZoneSVG = React.memo(DioramaKitchenZoneSVGInner);
