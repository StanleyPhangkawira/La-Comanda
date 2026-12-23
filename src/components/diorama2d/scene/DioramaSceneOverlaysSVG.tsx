import React from 'react';
import {
  ActivePhoneCall,
  ChainActionType,
  CookingTicket,
  CustomerParty,
  QuizComboBurst,
  ServerTask,
  TableSlot,
} from '../../../types/game';
import {
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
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
} from '../dioramaPerspective';
import { useRoomProjection } from '../perspective/RoomProjectionContext';
import { DragState } from '../../floor/floorCoords';
import { PatienceHeartsBarSVG } from '../../floor/FloorSharedWidgetsSVGs';
import {
  DioramaServerActorState,
  DioramaStaticGeo,
} from './dioramaStationCoords';
import {
  DioramaDragGhostSVG,
  DioramaFloorRingsSVG,
  DioramaStylistTimerBadgesSVG,
} from './DioramaFloorRingsAndDragSVG';

export { DioramaFloorRingsSVG };

export interface DioramaSceneOverlaysSVGProps {
  staticGeo: DioramaStaticGeo;
  roomSize: DioramaRoomSize;
  isOpenAir?: boolean;
  hideHighFreqInScene?: boolean;
  hide2DCharacterDragGhosts?: boolean;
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
}

export const DioramaSceneOverlaysSVG: React.FC<DioramaSceneOverlaysSVGProps> = React.memo(({
  staticGeo,
  roomSize,
  isOpenAir = false,
  hideHighFreqInScene = false,
  hide2DCharacterDragGhosts = false,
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
}) => {
  const proj = useRoomProjection();
  const { coords, phoneHeartsPt } = staticGeo;

  const allQueuedTasks: ServerTask[] = [
    ...(server.activeTask ? [server.activeTask] : []),
    ...(server.taskQueue ?? []),
  ].filter((t) => t.type !== 'MOVE_TO' && t.type !== 'WALK_STATION');

  const needsTopoCtx = !hideHighFreqInScene || allQueuedTasks.length > 0;
  const topoCtx = needsTopoCtx ? proj.buildTopologyContext(roomSize) : undefined;

  let serverHeadX = 0;
  let serverHeadY = 0;
  let serverBaseScale = 1;
  if (!hideHighFreqInScene) {
    const serverElevY =
      typeof server.elevationY === 'number' && Number.isFinite(server.elevationY)
        ? server.elevationY
        : getFloorElevationAt(server.x, server.y, topoCtx);
    const serverBasePt =
      serverElevY !== 0
        ? proj.projectFloorAtHeight(server.x, server.y, serverElevY, roomSize)
        : proj.projectFloor(server.x, server.y, roomSize);
    const serverHeadPt = hide2DCharacterDragGhosts
      ? proj.projectFloorAtHeight(server.x, server.y, serverElevY + 158, roomSize)
      : null;
    serverHeadX = serverHeadPt ? serverHeadPt.x : serverBasePt.x;
    serverHeadY = serverHeadPt ? serverHeadPt.y : serverBasePt.y - 76 * serverBasePt.scale;
    serverBaseScale = serverBasePt.scale;
  }

  const projectedHoverSparkles =
    hoverSeatSparkles.length > 0
      ? hoverSeatSparkles.map((sp) => {
          const pp = proj.projectFloorAtHeight(
            sp.x,
            sp.y,
            (sp.elevationY ?? 0) + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y * 0.55,
            roomSize
          );
          return { ...sp, px: pp.x, py: pp.y, pScale: pp.scale };
        })
      : [];
  const projectedWrongHints =
    wrongTableHints.length > 0
      ? wrongTableHints.map((hint) => {
          const pp = proj.projectFloorAtHeight(
            hint.x,
            hint.y,
            (hint.elevationY ?? 0) + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y,
            roomSize
          );
          return { ...hint, px: pp.x, py: pp.y, pScale: pp.scale };
        })
      : [];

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
            elevY:
              DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y +
              resolveTableSurfaceElevationY(sl, topoCtx),
          }
        : { x: server.x, y: server.y, elevY: 0 };
    }
    if (t.type === 'PICKUP_TRAY') {
      const actualIdx = passSlots.findIndex((s) => s && s.id === t.ticketId);
      const slotY = coords.passSlotYs[actualIdx >= 0 ? actualIdx : t.passSlotIndex] ?? 390;
      return { x: coords.passLeftX - 18, y: slotY + 12, elevY: DIORAMA_3D_ELEVATIONS.PASS_TRAY_Y };
    }
    if (t.type === 'USE_PODIUM') return { x: coords.podiumX, y: coords.podiumY - 22, elevY: DIORAMA_3D_ELEVATIONS.PODIUM_TOP_Y };
    if (t.type === 'USE_VINYL') return { x: coords.vinylX, y: coords.vinylY - 26, elevY: DIORAMA_3D_ELEVATIONS.VINYL_TOP_Y };
    if (t.type === 'FIX_ELECTRICITY') {
      return {
        x: coords.panelX - 18,
        y: coords.panelY - 34,
        elevY: isOpenAir ? DIORAMA_3D_ELEVATIONS.BREAKER_OPEN_AIR_Y : DIORAMA_3D_ELEVATIONS.BREAKER_INDOOR_Y,
      };
    }
    if (t.type === 'ANSWER_PHONE') return { x: coords.phoneX, y: coords.phoneY - 32, elevY: DIORAMA_3D_ELEVATIONS.PHONE_TOP_Y };
    if (t.type === 'SERVE_PACKAGING') return { x: coords.packagingX, y: coords.packagingY - 32, elevY: DIORAMA_3D_ELEVATIONS.PACKAGING_TOP_Y };
    if (t.type === 'MOVE_TO') return { x: t.x, y: t.y, elevY: t.targetElevationY ?? 0 };
    if (t.type === 'USE_AWNING') return { x: WORLD11_AWNING_CRANK_COORDS.x, y: WORLD11_AWNING_CRANK_COORDS.y, elevY: 54 };
    if (t.type === 'WALK_STATION') return { x: server.x, y: server.y, elevY: 0 };
    const qIdx = waitingQueue.findIndex((p) => p.id === t.partyId);
    return { x: coords.waitingX + 46, y: waitingSlotY[qIdx >= 0 ? qIdx : 0] ?? coords.waitingSlotY[0], elevY: 0 };
  };

  const projectedBasePopups: FloatingTipPopup[] =
    !hideHighFreqInScene && !showingPrevLayout && baseFloatingPopups.length > 0
      ? baseFloatingPopups.map((pop) => {
          const pp = proj.projectFloor(pop.x, pop.y, roomSize);
          return { ...pop, x: pp.x, y: pp.y };
        })
      : [];
  const projectedBasePuffs: SmokePuffParticle[] =
    !hideHighFreqInScene && !showingPrevLayout && baseSmokePuffs.length > 0
      ? baseSmokePuffs.map((puff) => {
          const pp = proj.projectFloor(puff.x, puff.y, roomSize);
          return { ...puff, x: pp.x, y: pp.y, scale: puff.scale * pp.scale };
        })
      : [];

  return (
    <>
      {showPhone && activePhoneCall && (
        <g
          transform={`translate(${phoneHeartsPt.x.toFixed(1)}, ${phoneHeartsPt.y.toFixed(1)}) scale(${phoneHeartsPt.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <PatienceHeartsBarSVG x={0} y={0} hearts={activePhoneCall.hearts} compact />
        </g>
      )}

      {allQueuedTasks.length > 0 && (
        <g pointerEvents="none">
          {allQueuedTasks.map((task, idx) => {
            const coord = getTaskTickCoord(task);
            const tp = proj.projectFloorAtHeight(coord.x, coord.y, coord.elevY, roomSize);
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

      {!hideHighFreqInScene && (
        <ServerHeadComboSVG
          x={serverHeadX}
          y={serverHeadY}
          scale={serverBaseScale}
          actionChain={actionChain ?? { type: null, count: 0, visibleSec: 0 }}
          quizComboBurst={quizComboBurst}
        />
      )}
      <HoverSeatSparklesLayerSVG sparkles={projectedHoverSparkles} />
      <WrongTableHintsLayerSVG hints={projectedWrongHints} />

      <DioramaDragGhostSVG
        roomSize={roomSize}
        aiScreenshotMode={false}
        dragState={dragState}
        hide2DCharacterDragGhosts={hide2DCharacterDragGhosts}
      />

      {!hideHighFreqInScene && (
        <DioramaStylistTimerBadgesSVG
          slots={slots}
          roomSize={roomSize}
          aiScreenshotMode={false}
          showingPrevLayout={showingPrevLayout}
        />
      )}

      {!hideHighFreqInScene && !showingPrevLayout && projectedBasePuffs.length > 0 && (
        <SmokePuffLayerSVG puffs={projectedBasePuffs} />
      )}
      {!hideHighFreqInScene && !showingPrevLayout && projectedBasePopups.length > 0 && (
        <FloatingTipPopupLayerSVG popups={projectedBasePopups} />
      )}
    </>
  );
});
