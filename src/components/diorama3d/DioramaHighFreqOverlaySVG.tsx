import React from 'react';
import { QuizComboBurst } from '../../types/game';
import { PODIUM_RECHARGE_SEC } from '../../engine/floorSimHelpers';
import { getFloorElevationAt } from '../../engine/floorTopology';
import {
  computeStationCooldownProgress,
  FloorSimStore,
  useFloorSimFrame,
} from '../../state/floorSimStore';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { useRoomProjection } from '../diorama2d/perspective/RoomProjectionContext';
import {
  DioramaFloorRingsSVG,
  DioramaStylistTimerBadgesSVG,
} from '../diorama2d/scene/DioramaFloorRingsAndDragSVG';
import { Diorama3DStationStatusSVG } from '../diorama2d/scene/Diorama3DStationStatusSVG';
import { DioramaPatioWeatherOverlaySVG } from '../diorama2d/scene/DioramaPatioWeatherOverlaySVG';
import { DragState } from '../floor/floorCoords';
import { ServerHeadComboSVG } from '../FloorVisualEffectsSVG';
import { FloatingTipPopupLayerSVG, SmokePuffLayerSVG } from '../FloatingTipPopupSVG';
import { buildDioramaServerActor } from './world1SnapshotBuilder';

export interface DioramaHighFreqOverlaySVGProps {
  floorSimStore: FloorSimStore;
  roomSize: DioramaRoomSize;
  drinkCooldownSec: number;
  aiScreenshotMode: boolean;
  tableEditorMode: boolean;
  isBaseGameInteractive: boolean;
  showingPrevLayout: boolean;
  isStartingPeriod: boolean;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasVinylPlayer: boolean;
  hasPhoneOrders: boolean;
  isDrinkArmed: boolean;
  selectedTrayId: string | null;
  dragState: DragState | null;
  quizComboBurst: QuizComboBurst | null;
  onClickAwning?: () => void;
}

/**
 * Leaf 60fps SVG subscription layer reading `FloorSimStore` directly via `useFloorSimFrame`
 * so server motion, cooldown gauges, stylist timers, popups, and particles never trigger
 * parent React re-renders.
 */
export const DioramaHighFreqOverlaySVG: React.FC<DioramaHighFreqOverlaySVGProps> = ({
  floorSimStore,
  roomSize,
  drinkCooldownSec,
  aiScreenshotMode,
  tableEditorMode,
  isBaseGameInteractive,
  showingPrevLayout,
  isStartingPeriod,
  hasDrinkCooler,
  hasPodium,
  hasVinylPlayer,
  hasPhoneOrders,
  isDrinkArmed,
  selectedTrayId,
  dragState,
  quizComboBurst,
  onClickAwning,
}) => {
  const live = useFloorSimFrame(floorSimStore);
  const proj = useRoomProjection();
  const serverActor = buildDioramaServerActor(live.server);

  const serverElevY =
    typeof live.server.elevationY === 'number' && Number.isFinite(live.server.elevationY)
      ? live.server.elevationY
      : getFloorElevationAt(live.server.x, live.server.y, proj.buildTopologyContext(roomSize));
  const serverBasePt =
    serverElevY !== 0
      ? proj.projectFloorAtHeight(live.server.x, live.server.y, serverElevY, roomSize)
      : proj.projectFloor(live.server.x, live.server.y, roomSize);
  const serverHeadX = serverBasePt.x;
  const serverHeadY = serverBasePt.y - 76 * serverBasePt.scale;

  const coolerCooldownProgress = computeStationCooldownProgress(
    hasDrinkCooler,
    live.coolerReady,
    live.coolerCooldownSec,
    drinkCooldownSec
  );
  const podiumCooldownProgress = computeStationCooldownProgress(
    hasPodium,
    live.podiumReady,
    live.podiumCooldownSec,
    PODIUM_RECHARGE_SEC
  );

  const hasTakeoutTray = live.server.heldTrays.some((t) => t.targetType === 'PACKAGING');
  const isDraggingToGo =
    dragState?.type === 'TRAY' && dragState.ticket.targetType === 'PACKAGING';
  const isSelectedToGo =
    selectedTrayId !== null &&
    live.passSlots.some((t) => t && t.id === selectedTrayId && t.targetType === 'PACKAGING');
  const isValidPackagingTarget =
    !aiScreenshotMode && (hasTakeoutTray || isDraggingToGo || isSelectedToGo);

  const projectedPopups = live.floatingPopups.map((pop) => {
    const pp = proj.projectFloor(pop.x, pop.y, roomSize);
    return { ...pop, x: pp.x, y: pp.y };
  });
  const projectedPuffs = live.smokePuffs.map((puff) => {
    const pp = proj.projectFloor(puff.x, puff.y, roomSize);
    return { ...puff, x: pp.x, y: pp.y, scale: puff.scale * pp.scale };
  });

  return (
    <>
      <DioramaFloorRingsSVG
        roomSize={roomSize}
        aiScreenshotMode={aiScreenshotMode}
        isBaseGameInteractive={isBaseGameInteractive}
        server={serverActor}
        floorTapRing={live.floorTapRing}
      />

      {!aiScreenshotMode && !tableEditorMode && (
        <Diorama3DStationStatusSVG
          roomSize={roomSize}
          hasDrinkCooler={hasDrinkCooler}
          coolerReady={live.coolerReady}
          coolerCooldownProgress={coolerCooldownProgress}
          isDrinkArmed={isDrinkArmed}
          hasPodium={hasPodium}
          podiumReady={live.podiumReady}
          podiumCooldownProgress={podiumCooldownProgress}
          podiumActiveSec={live.podiumActiveSec}
          hasVinylPlayer={hasVinylPlayer}
          vinylUsesRemaining={live.vinylUsesRemaining}
          vinylActiveSec={live.vinylActiveSec}
          vinylCooldownSec={live.vinylCooldownSec}
          hasPhoneOrders={hasPhoneOrders}
          activePhoneCall={live.activePhoneCall}
          packagingSlot={live.packagingSlot}
          isValidPackagingTarget={isValidPackagingTarget}
          isDraggingDrink={dragState?.type === 'DRINK'}
        />
      )}

      {live.hasIndoorPatio && (
        <DioramaPatioWeatherOverlaySVG
          roomSize={roomSize}
          hasIndoorPatio={live.hasIndoorPatio}
          patioWeather={live.patioWeather}
          awningExtendedSec={live.awningExtendedSec}
          awningCooldownSec={live.awningCooldownSec}
          isStartingPeriod={isStartingPeriod}
          aiScreenshotMode={aiScreenshotMode}
          tableEditorMode={tableEditorMode}
          onClickAwning={onClickAwning}
        />
      )}

      {!aiScreenshotMode && (
        <ServerHeadComboSVG
          x={serverHeadX}
          y={serverHeadY}
          scale={serverBasePt.scale}
          actionChain={live.actionChain}
          quizComboBurst={quizComboBurst}
        />
      )}

      <DioramaStylistTimerBadgesSVG
        slots={live.slots}
        roomSize={roomSize}
        aiScreenshotMode={aiScreenshotMode}
        showingPrevLayout={showingPrevLayout}
      />

      {!aiScreenshotMode && !showingPrevLayout && projectedPuffs.length > 0 && (
        <SmokePuffLayerSVG puffs={projectedPuffs} />
      )}
      {!aiScreenshotMode && !showingPrevLayout && projectedPopups.length > 0 && (
        <FloatingTipPopupLayerSVG popups={projectedPopups} />
      )}
    </>
  );
};
