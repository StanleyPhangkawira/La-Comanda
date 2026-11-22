import React from 'react';
import {
  ActivePhoneCall,
  ChainActionType,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  QuizComboBurst,
  ServerTask,
  TableSlot,
} from '../../../types/game';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { STYLIST_SETUP_SEC } from '../../../engine/floorSimHelpers';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../../../engine/floorTopology';
import { WORLD11_AWNING_CRANK_COORDS } from '../../../engine/worldMechanics';
import { getBarGroupCenterX } from '../../../engine/counterBarLogic';
import { FloatingTipPopup, SmokePuffParticle } from '../../../engine/floatingPopups';
import { HoverSeatSparkle, WrongTableHint } from '../../../hooks/dragFeedbackHelpers';
import { FloatingTipPopupLayerSVG, SmokePuffLayerSVG } from '../../FloatingTipPopupSVG';
import {
  HoverSeatSparklesLayerSVG,
  ServerHeadComboSVG,
  WrongTableHintsLayerSVG,
} from '../../FloorVisualEffectsSVG';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  projectFloor,
  projectFloorAtHeight,
} from '../dioramaPerspective';
import { DragState } from '../../floor/floorCoords';
import {
  PatienceHeartsBarSVG,
  WaitingPartyFrontClusterSVG,
} from '../../floor/FloorSharedWidgetsSVGs';
import { BistroStylistSVG } from '../../VoxelCustomerSVG';
import {
  ChilledDrinkSVG,
  DessertPlateSVG,
  TapasPlateSVG,
} from '../../WorldDecorSVGs';
import {
  DioramaFloatingPopup,
  DioramaServerActorState,
  DioramaSmokePuff,
  DioramaStaticGeo,
} from './dioramaStationCoords';

export interface DioramaFloorRingsSVGProps {
  roomSize: DioramaRoomSize;
  aiScreenshotMode: boolean;
  isBaseGameInteractive: boolean;
  server: DioramaServerActorState;
  floorTapRing: FloorTapRing | null;
}

export const DioramaFloorRingsSVG: React.FC<DioramaFloorRingsSVGProps> = ({
  roomSize,
  aiScreenshotMode,
  isBaseGameInteractive,
  server,
  floorTapRing,
}) => {
  const serverWalkTargetPt =
    !aiScreenshotMode &&
    !isBaseGameInteractive &&
    server.isMoving &&
    server.targetX !== null &&
    server.targetY !== null
      ? projectFloor(server.targetX, server.targetY, roomSize)
      : null;

  return (
    <>
      {serverWalkTargetPt && (
        <g
          transform={`translate(${serverWalkTargetPt.x.toFixed(1)}, ${serverWalkTargetPt.y.toFixed(1)}) scale(${serverWalkTargetPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <ellipse
            cx="0"
            cy="8"
            rx="24"
            ry="11"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
          <circle cx="0" cy="8" r="5" fill="#38BDF8" fillOpacity="0.65" />
        </g>
      )}

      {!aiScreenshotMode &&
        floorTapRing &&
        floorTapRing.elapsedSec < floorTapRing.durationSec &&
        (() => {
          const prog = Math.min(
            1,
            Math.max(0, floorTapRing.elapsedSec / Math.max(0.05, floorTapRing.durationSec))
          );
          const ease = 1 - Math.pow(1 - prog, 2);
          const outerRx = 12 + ease * 26;
          const outerRy = 7 + ease * 14;
          const outerOpacity = Math.max(0, (1 - prog) * 0.72);
          const innerOpacity = Math.max(0, (1 - prog) * 0.45);
          const ringPt = projectFloor(floorTapRing.x, floorTapRing.y + 24, roomSize);
          return (
            <g
              transform={`translate(${ringPt.x.toFixed(1)}, ${ringPt.y.toFixed(1)}) scale(${ringPt.scale.toFixed(3)})`}
              pointerEvents="none"
            >
              <ellipse
                cx="0"
                cy="0"
                rx={10 + ease * 8}
                ry={5.5 + ease * 4}
                fill="#78C8BE"
                fillOpacity={innerOpacity}
              />
              <ellipse
                cx="0"
                cy="0"
                rx={outerRx}
                ry={outerRy}
                fill="none"
                stroke="#FFFDF7"
                strokeWidth={Math.max(1.2, 3 * (1 - prog))}
                strokeOpacity={outerOpacity}
              />
            </g>
          );
        })()}
    </>
  );
};

export interface DioramaSceneOverlaysSVGProps {
  staticGeo: DioramaStaticGeo;
  roomSize: DioramaRoomSize;
  isOpenAir?: boolean;
  hide3DProps?: boolean;
  aiScreenshotMode: boolean;
  showingPrevLayout: boolean;
  showPhone: boolean;
  activePhoneCall: ActivePhoneCall | null;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  passSlots: Array<CookingTicket | null>;
  server: DioramaServerActorState;
  actionChain?: { type: ChainActionType | null; count: number; visibleSec: number };
  quizComboBurst?: QuizComboBurst | null;
  hoverSeatSparkles?: HoverSeatSparkle[];
  wrongTableHints?: WrongTableHint[];
  dragState: DragState | null;
  baseFloatingPopups: FloatingTipPopup[];
  baseSmokePuffs: SmokePuffParticle[];
  floatingPopups: DioramaFloatingPopup[];
  smokePuffs: DioramaSmokePuff[];
}

export const DioramaSceneOverlaysSVG: React.FC<DioramaSceneOverlaysSVGProps> = ({
  staticGeo,
  roomSize,
  isOpenAir = false,
  hide3DProps = false,
  aiScreenshotMode,
  showingPrevLayout,
  showPhone,
  activePhoneCall,
  slots,
  waitingQueue,
  waitingSlotY,
  passSlots,
  server,
  actionChain,
  quizComboBurst = null,
  hoverSeatSparkles = [],
  wrongTableHints = [],
  dragState,
  baseFloatingPopups,
  baseSmokePuffs,
  floatingPopups,
  smokePuffs,
}) => {
  const { coords, phoneHeartsPt } = staticGeo;
  const serverElevY = hide3DProps
    ? getFloorElevationAt(server.x, server.y, buildFloorTopologyContext(roomSize))
    : 0;
  const serverBasePt =
    serverElevY !== 0
      ? projectFloorAtHeight(server.x, server.y, serverElevY, roomSize)
      : projectFloor(server.x, server.y, roomSize);
  const serverHeadX = serverBasePt.x;
  const serverHeadY = serverBasePt.y - 76 * serverBasePt.scale;
  const projectedHoverSparkles = hoverSeatSparkles.map((sp) => {
    const pp = hide3DProps
      ? projectFloorAtHeight(sp.x, sp.y, DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y * 0.55, roomSize)
      : projectFloor(sp.x, sp.y, roomSize);
    return { ...sp, px: pp.x, py: pp.y, pScale: pp.scale };
  });
  const projectedWrongHints = wrongTableHints.map((hint) => {
    const pp = hide3DProps
      ? projectFloorAtHeight(hint.x, hint.y, DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y, roomSize)
      : projectFloor(hint.x, hint.y, roomSize);
    return { ...hint, px: pp.x, py: pp.y, pScale: pp.scale };
  });

  const allQueuedTasks: ServerTask[] = [
    ...(server.activeTask ? [server.activeTask] : []),
    ...(server.taskQueue ?? []),
  ].filter((t) => t.type !== 'MOVE_TO' && t.type !== 'WALK_STATION');

  const getTaskTickCoord = (t: ServerTask): { x: number; y: number; elevY: number } => {
    if (
      t.type === 'ORDER' ||
      t.type === 'PHOTO' ||
      t.type === 'SERVE_TRAY' ||
      t.type === 'BUS' ||
      t.type === 'DRINK_TABLE' ||
      t.type === 'SERVE_DESSERT' ||
      t.type === 'SERVE_TAPAS'
    ) {
      const sl = slots[t.slotIndex];
      return sl
        ? {
            x: getBarGroupCenterX(sl),
            y:
              sl.y -
              (sl.tableVariant === 'COUNTER_BAR'
                ? 56
                : sl.capacity === 6
                ? 80
                : sl.capacity === 4
                ? 72
                : 52),
            elevY: DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y,
          }
        : { x: server.x, y: server.y, elevY: 0 };
    }
    if (t.type === 'PICKUP_TRAY') {
      const actualIdx = passSlots.findIndex((s) => s && s.id === t.ticketId);
      const slotY = coords.passSlotYs[actualIdx >= 0 ? actualIdx : t.passSlotIndex] ?? 390;
      return {
        x: coords.passLeftX - 18,
        y: slotY + 12,
        elevY: DIORAMA_3D_ELEVATIONS.PASS_TRAY_Y,
      };
    }
    if (t.type === 'USE_PODIUM') {
      return { x: coords.podiumX, y: coords.podiumY - 22, elevY: DIORAMA_3D_ELEVATIONS.PODIUM_TOP_Y };
    }
    if (t.type === 'USE_VINYL') {
      return { x: coords.vinylX, y: coords.vinylY - 26, elevY: DIORAMA_3D_ELEVATIONS.VINYL_TOP_Y };
    }
    if (t.type === 'FIX_ELECTRICITY') {
      return {
        x: coords.panelX - 18,
        y: coords.panelY - 34,
        elevY: isOpenAir
          ? DIORAMA_3D_ELEVATIONS.BREAKER_OPEN_AIR_Y
          : DIORAMA_3D_ELEVATIONS.BREAKER_INDOOR_Y,
      };
    }
    if (t.type === 'ANSWER_PHONE') {
      return { x: coords.phoneX, y: coords.phoneY - 32, elevY: DIORAMA_3D_ELEVATIONS.PHONE_TOP_Y };
    }
    if (t.type === 'SERVE_PACKAGING') {
      return {
        x: coords.packagingX,
        y: coords.packagingY - 32,
        elevY: DIORAMA_3D_ELEVATIONS.PACKAGING_TOP_Y,
      };
    }
    if (t.type === 'MOVE_TO') return { x: t.x, y: t.y, elevY: 0 };
    if (t.type === 'USE_AWNING') {
      return {
        x: WORLD11_AWNING_CRANK_COORDS.x,
        y: WORLD11_AWNING_CRANK_COORDS.y,
        elevY: 54,
      };
    }
    if (t.type === 'WALK_STATION') return { x: server.x, y: server.y, elevY: 0 };
    const qIdx = waitingQueue.findIndex((p) => p.id === t.partyId);
    return {
      x: coords.waitingX + 46,
      y: waitingSlotY[qIdx >= 0 ? qIdx : 0] ?? coords.waitingSlotY[0],
      elevY: 0,
    };
  };

  const projectedBasePopups: FloatingTipPopup[] = baseFloatingPopups.map((pop) => {
    const pp = projectFloor(pop.x, pop.y, roomSize);
    return { ...pop, x: pp.x, y: pp.y };
  });
  const projectedBasePuffs: SmokePuffParticle[] = baseSmokePuffs.map((puff) => {
    const pp = projectFloor(puff.x, puff.y, roomSize);
    return { ...puff, x: pp.x, y: pp.y, scale: puff.scale * pp.scale };
  });

  const dragGhostPt =
    !aiScreenshotMode && dragState ? projectFloor(dragState.svgX, dragState.svgY, roomSize) : null;

  return (
    <>
      {/* 4b. PHONE CALLER PATIENCE HEARTS BAR */}
      {!aiScreenshotMode && showPhone && activePhoneCall && (
        <g
          transform={`translate(${phoneHeartsPt.x.toFixed(1)}, ${phoneHeartsPt.y.toFixed(1)}) scale(${phoneHeartsPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <PatienceHeartsBarSVG x={0} y={0} hearts={activePhoneCall.hearts} compact />
        </g>
      )}

      {/* 4c. QUEUED SERVER TASK CHECKMARKS */}
      {!aiScreenshotMode && allQueuedTasks.length > 0 && (
        <g pointerEvents="none">
          {allQueuedTasks.map((task, idx) => {
            const coord = getTaskTickCoord(task);
            const tp = projectFloorAtHeight(coord.x, coord.y, coord.elevY, roomSize);
            const isActive = idx === 0;
            return (
              <g
                key={`tick-${idx}`}
                transform={`translate(${tp.x.toFixed(1)}, ${tp.y.toFixed(1)}) scale(${tp.scale.toFixed(3)})`}
              >
                <circle cx="0" cy="2" r="12" fill={isActive ? '#166534' : '#B45309'} />
                <circle cx="0" cy="0" r="12" fill={isActive ? '#34D399' : '#F7BA55'} />
                <path
                  d="M -4.5 0 L -1.2 3.4 L 5 -3.6"
                  fill="none"
                  stroke={isActive ? '#FFFFFF' : '#2A1824'}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
        </g>
      )}

      {/* 6b. ANIMATED SERVER-HEAD COMBO & ACTION CHAIN VISUALS + DRAG HOVER/DROP FEEDBACK */}
      {!aiScreenshotMode && (
        <>
          <ServerHeadComboSVG
            x={serverHeadX}
            y={serverHeadY}
            scale={serverBasePt.scale}
            actionChain={actionChain ?? { type: null, count: 0, visibleSec: 0 }}
            quizComboBurst={quizComboBurst}
          />
          <HoverSeatSparklesLayerSVG sparkles={projectedHoverSparkles} />
          <WrongTableHintsLayerSVG hints={projectedWrongHints} />
        </>
      )}

      {/* 6c. DRAGGED ITEM GHOST LAYER */}
      {dragState && dragGhostPt && (
        <g
          transform={`translate(${dragGhostPt.x.toFixed(1)}, ${dragGhostPt.y.toFixed(1)}) scale(${dragGhostPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          {dragState.type === 'PARTY' && dragState.hoveredTableIdx === null && (
            <WaitingPartyFrontClusterSVG
              party={dragState.party}
              isAngry={dragState.party.hearts <= 1}
            />
          )}
          {dragState.type === 'DRINK' && <ChilledDrinkSVG x={0} y={0} scale={1.35} />}
          {dragState.type === 'DESSERT' && <DessertPlateSVG x={0} y={0} scale={1.45} />}
          {dragState.type === 'TAPAS' && <TapasPlateSVG x={0} y={0} scale={1.45} />}
          {dragState.type === 'STYLIST' && (
            <BistroStylistSVG x={0} y={0} scale={1.26} facing="down" isDragging />
          )}
          {dragState.type === 'TRAY' && (
            <g>
              <ellipse
                cx="0"
                cy="2.5"
                rx="22"
                ry="14"
                fill={
                  dragState.ticket.targetType === 'PACKAGING'
                    ? '#0F766E'
                    : BISTRO_COLOR_THEMES[dragState.ticket.colorId].trimHex
                }
              />
              <ellipse cx="0" cy="0" rx="22" ry="14" fill="#FFFDF7" />
              <text
                x="0"
                y="4.5"
                textAnchor="middle"
                fill="#2A1824"
                fontSize="13"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {dragState.ticket.targetType === 'PACKAGING' ||
                dragState.ticket.tableNumber === 0
                  ? 'TO'
                  : dragState.ticket.tableNumber}
              </text>
            </g>
          )}
        </g>
      )}

      {/* 6d. STYLIST 12-SECOND DECORATING TIMER RING BADGES */}
      {!aiScreenshotMode &&
        !showingPrevLayout &&
        slots.map((slot) => {
          const setupTimerSec = slot.decorSetupTimerSec ?? 0;
          if (setupTimerSec <= 0) return null;
          const progress = Math.max(0, Math.min(1, 1 - setupTimerSec / STYLIST_SETUP_SEC));
          const ringR = 17;
          const ringCirc = 2 * Math.PI * ringR;
          const tp = projectFloorAtHeight(
            slot.x,
            slot.y - 16,
            DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y,
            roomSize
          );
          return (
            <g
              key={`stylist-timer-${slot.slotIndex}`}
              transform={`translate(${tp.x.toFixed(1)}, ${tp.y.toFixed(1)}) scale(${tp.scale.toFixed(3)})`}
              pointerEvents="none"
            >
              <circle cx="0" cy="2" r="21" fill="#0F0914" fillOpacity="0.45" />
              <circle
                cx="0"
                cy="0"
                r="20"
                fill="#2A1824"
                fillOpacity="0.94"
                stroke="#78350F"
                strokeWidth="1.6"
              />
              <circle cx="0" cy="0" r={ringR} fill="none" stroke="#451A03" strokeWidth="4" />
              <circle
                cx="0"
                cy="0"
                r={ringR}
                fill="none"
                stroke="#FACC15"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringCirc * (1 - progress)}
                transform="rotate(-90)"
              />
              <g transform="translate(0, 1)">
                <path
                  d="M -8 5 L 8 5 L 6 8.2 Q 0 10 -6 8.2 Z"
                  fill="#F43F5E"
                  stroke="#FDE68A"
                  strokeWidth="0.9"
                />
                <rect x="-2.4" y="-3.8" width="4.8" height="8.6" rx="1.4" fill="#FFFBEB" />
                <rect x="-2.4" y="-3.8" width="4.8" height="2.4" rx="1" fill="#FEF3C7" />
                <g className="animate-spark-flicker">
                  <path
                    d="M 0 -5.2 C -2.1 -5.2 -2.1 -9.2 0 -11.2 C 2.1 -9.2 2.1 -5.2 0 -5.2 Z"
                    fill="#F97316"
                  />
                  <circle cx="0" cy="-7.3" r="1.2" fill="#FEF9C3" />
                </g>
                <polygon
                  points="8.5,-9.5 9.3,-7.6 11.2,-7.3 9.7,-6 10.2,-4.1 8.5,-5.2 6.8,-4.1 7.3,-6 5.8,-7.3 7.7,-7.6"
                  fill="#FDE047"
                />
              </g>
            </g>
          );
        })}

      {/* 7. BASE-GAME & LEGACY SMOKE PUFFS + FLOATING POPUPS */}
      {!aiScreenshotMode && !showingPrevLayout && projectedBasePuffs.length > 0 && (
        <SmokePuffLayerSVG puffs={projectedBasePuffs} />
      )}
      {!aiScreenshotMode && !showingPrevLayout && projectedBasePopups.length > 0 && (
        <FloatingTipPopupLayerSVG popups={projectedBasePopups} />
      )}

      {!aiScreenshotMode &&
        smokePuffs.map((puff) => {
          const t = Math.min(1, puff.ageSec / Math.max(0.1, puff.durationSec));
          const pp = projectFloor(puff.x, puff.y, roomSize);
          const r = (14 + t * 22) * pp.scale;
          return (
            <g
              key={puff.id}
              transform={`translate(${pp.x.toFixed(1)}, ${(pp.y - t * 28).toFixed(1)})`}
              opacity={Math.max(0, 1 - t)}
              pointerEvents="none"
            >
              <circle cx={-r * 0.45} cy="0" r={r * 0.6} fill="#FFFDF7" />
              <circle cx={r * 0.45} cy={-r * 0.2} r={r * 0.55} fill="#FDE68A" />
              <circle cx="0" cy={-r * 0.4} r={r * 0.7} fill="#FFFFFF" />
            </g>
          );
        })}

      {!aiScreenshotMode &&
        floatingPopups.map((pop) => {
          const t = Math.min(1, pop.ageSec / Math.max(0.1, pop.durationSec));
          const pp = projectFloor(pop.x, pop.y, roomSize);
          const riseY = pp.y - 36 * pp.scale - t * 48;
          const opacity = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
          return (
            <g
              key={pop.id}
              transform={`translate(${pp.x.toFixed(1)}, ${riseY.toFixed(1)})`}
              opacity={opacity}
              pointerEvents="none"
            >
              <text
                x="0"
                y="2"
                textAnchor="middle"
                fill="#1E1118"
                fillOpacity="0.65"
                fontSize="20"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {pop.text}
              </text>
              <text
                x="0"
                y="0"
                textAnchor="middle"
                fill={pop.color}
                fontSize="20"
                fontWeight="900"
                fontFamily="JetBrains Mono, monospace"
              >
                {pop.text}
              </text>
            </g>
          );
        })}
    </>
  );
};
