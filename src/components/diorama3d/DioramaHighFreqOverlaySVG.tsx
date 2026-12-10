import React, { useEffect, useRef } from 'react';
import { InLevelUpgradeAction, QuizComboBurst, TableSlot } from '../../types/game';
import { BUS_CLEAN_SECONDS, PODIUM_RECHARGE_SEC } from '../../engine/floorSimHelpers';
import {
  createInitialInLevelUpgrades,
  getStationCooldownMultiplier,
} from '../../engine/inLevelUpgrades';
import { getBusCleanDurationForSlot } from '../../engine/worldMechanics';
import { getBarSpanCenterOffsetX, isCounterBarCompanion } from '../../engine/counterBarLogic';
import { getFloorElevationAt, resolveTableSurfaceElevationY } from '../../engine/floorTopology';
import { DIORAMA_3D_ELEVATIONS } from '../diorama2d/dioramaPerspective';
import { DirtyTableClutterSVG } from '../floor/FloorSharedWidgetsSVGs';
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
import { DioramaUpgradeOverlaysSVG } from '../diorama2d/scene/DioramaUpgradeOverlaysSVG';
import { DragState } from '../floor/floorCoords';
import { ServerHeadComboSVG } from '../FloorVisualEffectsSVG';
import { FloatingTipPopupLayerSVG, SmokePuffLayerSVG } from '../FloatingTipPopupSVG';
import { buildDioramaServerActor } from './world1SnapshotBuilder';
import type { TipCoinSpawnEventDetail } from '../TipCoinFlightOverlay';

export interface DioramaHighFreqOverlaySVGProps {
  floorSimStore: FloorSimStore;
  roomSize: DioramaRoomSize;
  drinkCooldownSec: number;
  levelNumber?: number;
  isCustomSession?: boolean;
  forceAllUpgrades?: boolean;
  onPurchaseInLevelUpgrade?: (action: InLevelUpgradeAction) => void;
  onSelectTable?: (slot: TableSlot) => void;
  aiScreenshotMode: boolean;
  tableEditorMode: boolean;
  use3DCharacters?: boolean;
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
export const DioramaHighFreqOverlaySVG: React.FC<DioramaHighFreqOverlaySVGProps> = React.memo(({
  floorSimStore,
  roomSize,
  drinkCooldownSec,
  levelNumber = 1,
  isCustomSession = false,
  forceAllUpgrades = false,
  onPurchaseInLevelUpgrade,
  onSelectTable,
  aiScreenshotMode,
  tableEditorMode,
  use3DCharacters = false,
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
  const anchorGroupRef = useRef<SVGGElement | null>(null);
  const seenTipPopupsRef = useRef<Set<string>>(new Set());
  const lastActionChainKeyRef = useRef<string>('');
  const serverActor = buildDioramaServerActor(live.server);
  const upgrades = live.inLevelUpgrades ?? createInitialInLevelUpgrades(1, false);

  useEffect(() => {
    if (aiScreenshotMode || tableEditorMode || live.floatingPopups.length === 0) return;
    const unseen = live.floatingPopups.filter(
      (p) =>
        (p.variant === 'CHECKOUT' || p.variant === 'SEAT_MATCH') &&
        !seenTipPopupsRef.current.has(p.id)
    );
    if (unseen.length === 0) return;
    const svg = anchorGroupRef.current?.ownerSVGElement;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;

    for (let batchIdx = 0; batchIdx < unseen.length; batchIdx++) {
      const pop = unseen[batchIdx];
      seenTipPopupsRef.current.add(pop.id);
      if (seenTipPopupsRef.current.size > 160) {
        seenTipPopupsRef.current.clear();
        seenTipPopupsRef.current.add(pop.id);
      }
      const pp = proj.projectFloor(pop.x, pop.y, roomSize);
      const pt = svg.createSVGPoint();
      pt.x = pp.x;
      pt.y = pp.y;
      const screenPt = pt.matrixTransform(ctm);
      const detail: TipCoinSpawnEventDetail = {
        id: pop.id,
        x: screenPt.x,
        y: screenPt.y,
        coins: unseen.length > 1 ? 3 : pop.variant === 'CHECKOUT' ? 5 : 3,
        initialDelaySec: batchIdx * 0.16,
      };
      window.dispatchEvent(new CustomEvent('la-comanda-tip-spawn', { detail }));
    }
  }, [live.floatingPopups, aiScreenshotMode, tableEditorMode, proj, roomSize]);

  const serverElevY =
    typeof live.server.elevationY === 'number' && Number.isFinite(live.server.elevationY)
      ? live.server.elevationY
      : getFloorElevationAt(live.server.x, live.server.y, proj.buildTopologyContext(roomSize));
  const serverBasePt =
    serverElevY !== 0
      ? proj.projectFloorAtHeight(live.server.x, live.server.y, serverElevY, roomSize)
      : proj.projectFloor(live.server.x, live.server.y, roomSize);
  const serverHeadPt = use3DCharacters
    ? proj.projectFloorAtHeight(live.server.x, live.server.y, serverElevY + 158, roomSize)
    : null;
  const serverHeadX = serverHeadPt ? serverHeadPt.x : serverBasePt.x;
  const serverHeadY = serverHeadPt ? serverHeadPt.y : serverBasePt.y - 76 * serverBasePt.scale;

  useEffect(() => {
    if (aiScreenshotMode || tableEditorMode) return;
    const { type, count, visibleSec } = live.actionChain;
    if (!type || count < 2 || visibleSec <= 0) {
      lastActionChainKeyRef.current = '';
      return;
    }
    const chainKey = `${type}_${count}`;
    if (lastActionChainKeyRef.current === chainKey) return;
    const svg = anchorGroupRef.current?.ownerSVGElement;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    lastActionChainKeyRef.current = chainKey;
    const pt = svg.createSVGPoint();
    pt.x = serverHeadX;
    pt.y = serverHeadY;
    const screenPt = pt.matrixTransform(ctm);
    const detail: TipCoinSpawnEventDetail = {
      id: `chain_${chainKey}_${Date.now()}`,
      x: screenPt.x,
      y: screenPt.y,
      coins: Math.min(4, Math.max(2, count)),
    };
    window.dispatchEvent(new CustomEvent('la-comanda-tip-spawn', { detail }));
  }, [
    live.actionChain.type,
    live.actionChain.count,
    live.actionChain.visibleSec,
    serverHeadX,
    serverHeadY,
    aiScreenshotMode,
    tableEditorMode,
  ]);

  const effCoolerMax =
    drinkCooldownSec * getStationCooldownMultiplier(upgrades.coolerCdTier);
  const effPodiumMax =
    PODIUM_RECHARGE_SEC * getStationCooldownMultiplier(upgrades.podiumCdTier);
  const coolerCooldownProgress = computeStationCooldownProgress(
    hasDrinkCooler,
    live.coolerReady,
    live.coolerCooldownSec,
    effCoolerMax
  );
  const podiumCooldownProgress = computeStationCooldownProgress(
    hasPodium,
    live.podiumReady,
    live.podiumCooldownSec,
    effPodiumMax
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

  // Live 60fps table cleaning progress bar & scrubbing animation
  let activeCleaningOverlay: {
    slotIndex: number;
    x: number;
    y: number;
    scale: number;
    isLarge: boolean;
    progress: number;
  } | null = null;
  if (
    !aiScreenshotMode &&
    !tableEditorMode &&
    !showingPrevLayout &&
    live.server.activeTask?.type === 'BUS' &&
    (live.server.taskWaitSec ?? 0) > 0
  ) {
    const cleanSlot = live.slots[live.server.activeTask.slotIndex];
    if (cleanSlot && cleanSlot.state === 'DIRTY' && !isCounterBarCompanion(cleanSlot)) {
      const busDurationSec = Math.max(0.1, getBusCleanDurationForSlot(cleanSlot, BUS_CLEAN_SECONDS));
      const progress = Math.max(0, Math.min(1, 1 - live.server.taskWaitSec / busDurationSec));
      const isCounterBar = cleanSlot.tableVariant === 'COUNTER_BAR';
      const barOffsetX = isCounterBar ? getBarSpanCenterOffsetX(cleanSlot.barSpan ?? 1) : 0;
      const floorElevY = resolveTableSurfaceElevationY(cleanSlot, proj.buildTopologyContext(roomSize));
      const topPt = proj.projectFloorAtHeight(
        cleanSlot.x + barOffsetX,
        isCounterBar ? cleanSlot.y - 24 : cleanSlot.y,
        floorElevY + DIORAMA_3D_ELEVATIONS.TABLE_TOP_Y,
        roomSize
      );
      activeCleaningOverlay = {
        slotIndex: cleanSlot.slotIndex,
        x: topPt.x,
        y: topPt.y,
        scale: topPt.scale,
        isLarge: cleanSlot.capacity >= 4,
        progress,
      };
    }
  }

  return (
    <g ref={anchorGroupRef}>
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

      {activeCleaningOverlay && (
        <g
          key={`live-clean-${activeCleaningOverlay.slotIndex}`}
          transform={`translate(${activeCleaningOverlay.x.toFixed(1)}, ${activeCleaningOverlay.y.toFixed(1)}) scale(${activeCleaningOverlay.scale.toFixed(3)})`}
          pointerEvents="none"
        >
          <DirtyTableClutterSVG
            isLarge={activeCleaningOverlay.isLarge}
            isCleaning={true}
            cleanProgress={activeCleaningOverlay.progress}
          />
        </g>
      )}

      {!aiScreenshotMode && !showingPrevLayout && projectedPuffs.length > 0 && (
        <SmokePuffLayerSVG puffs={projectedPuffs} />
      )}
      {!aiScreenshotMode && !showingPrevLayout && projectedPopups.length > 0 && (
        <FloatingTipPopupLayerSVG popups={projectedPopups} />
      )}
      {!aiScreenshotMode && !tableEditorMode && !showingPrevLayout && (
        <DioramaUpgradeOverlaysSVG
          roomSize={roomSize}
          levelNumber={levelNumber}
          isCustomSession={isCustomSession}
          forceAllUpgrades={forceAllUpgrades}
          shiftCash={live.shiftCash ?? 0}
          slots={live.slots}
          upgrades={upgrades}
          hasDrinkCooler={hasDrinkCooler}
          hasPodium={hasPodium}
          hasVinylPlayer={hasVinylPlayer}
          isStartingPeriod={isStartingPeriod}
          onPurchaseUpgrade={onPurchaseInLevelUpgrade}
          onSelectTable={onSelectTable}
        />
      )}
    </g>
  );
});
