import React, { useEffect, useRef } from 'react';
import { InLevelUpgradeAction, QuizComboBurst, TableSlot } from '../../types/game';
import { BUS_CLEAN_SECONDS } from '../../engine/floorSimHelpers';
import { createInitialInLevelUpgrades } from '../../engine/inLevelUpgrades';
import { getBusCleanDurationForSlot } from '../../engine/worldMechanics';
import { getBarSpanCenterOffsetX, isCounterBarCompanion } from '../../engine/counterBarLogic';
import { getFloorElevationAt, resolveTableSurfaceElevationY } from '../../engine/floorTopology';
import { DIORAMA_3D_ELEVATIONS, DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { DirtyTableClutterSVG } from '../floor/FloorSharedWidgetsSVGs';
import { FloorSimStore, useFloorSimDiscrete } from '../../state/floorSimStore';
import {
  shallowEqualRecord,
  useFloorSimAdaptiveSelector,
} from '../../state/useFloorSimSelector';
import { useRoomProjection } from '../diorama2d/perspective/RoomProjectionContext';
import { DioramaFloorRingsSVG } from '../diorama2d/scene/DioramaFloorRingsAndDragSVG';
import { DioramaStationTimersLeafSVG } from '../diorama2d/scene/DioramaStationTimersLeafSVG';
import { DioramaUpgradeOverlaysSVG } from '../diorama2d/scene/DioramaUpgradeOverlaysSVG';
import { DragState } from '../floor/floorCoords';
import { ServerHeadComboSVG } from '../FloorVisualEffectsSVG';
import { DioramaImperativePopupsAndPuffsSVG } from '../FloatingTipPopupImperativeSVG';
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

const DEFAULT_IN_LEVEL_UPGRADES = createInitialInLevelUpgrades(1, false);

const DioramaDiscreteUpgradeOverlaySVG: React.FC<{
  floorSimStore: FloorSimStore;
  roomSize: DioramaRoomSize;
  levelNumber: number;
  isCustomSession: boolean;
  forceAllUpgrades: boolean;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasVinylPlayer: boolean;
  isStartingPeriod: boolean;
  onPurchaseInLevelUpgrade?: (action: InLevelUpgradeAction) => void;
  onSelectTable?: (slot: TableSlot) => void;
}> = React.memo(({
  floorSimStore,
  roomSize,
  levelNumber,
  isCustomSession,
  forceAllUpgrades,
  hasDrinkCooler,
  hasPodium,
  hasVinylPlayer,
  isStartingPeriod,
  onPurchaseInLevelUpgrade,
  onSelectTable,
}) => {
  const discrete = useFloorSimDiscrete(floorSimStore);
  const upgrades = discrete.inLevelUpgrades ?? DEFAULT_IN_LEVEL_UPGRADES;

  return (
    <DioramaUpgradeOverlaysSVG
      roomSize={roomSize}
      levelNumber={levelNumber}
      isCustomSession={isCustomSession}
      forceAllUpgrades={forceAllUpgrades}
      shiftCash={discrete.shiftCash ?? 0}
      slots={discrete.slots}
      upgrades={upgrades}
      hasDrinkCooler={hasDrinkCooler}
      hasPodium={hasPodium}
      hasVinylPlayer={hasVinylPlayer}
      isStartingPeriod={isStartingPeriod}
      onPurchaseUpgrade={onPurchaseInLevelUpgrade}
      onSelectTable={onSelectTable}
    />
  );
});

/**
 * Leaf 1: Dispatches 3D tip-coin flights on popup/chain spawns using zero-layout
 * `proj.svgToClientCoords` (0 `svg.getScreenCTM()` calls, 0 SVG rendering).
 */
const DioramaTipCoinDispatcher: React.FC<{
  floorSimStore: FloorSimStore;
  roomSize: DioramaRoomSize;
  use3DCharacters: boolean;
  disabled: boolean;
}> = React.memo(({ floorSimStore, roomSize, use3DCharacters, disabled }) => {
  const proj = useRoomProjection();
  const seenTipPopupsRef = useRef<Set<string>>(new Set());
  const lastActionChainKeyRef = useRef<string>('');

  const eventSig = useFloorSimAdaptiveSelector(
    floorSimStore,
    (s) => ({
      popupCount: s.floatingPopups.length,
      lastPopupId: s.floatingPopups[s.floatingPopups.length - 1]?.id ?? '',
      chainType: s.actionChain.type,
      chainCount: s.actionChain.count,
      chainVisible: s.actionChain.visibleSec > 0,
    }),
    (prev, next) =>
      prev.floatingPopups.length !== next.floatingPopups.length ||
      prev.floatingPopups[prev.floatingPopups.length - 1]?.id !==
        next.floatingPopups[next.floatingPopups.length - 1]?.id ||
      prev.actionChain.count !== next.actionChain.count ||
      prev.actionChain.type !== next.actionChain.type
        ? 0
        : Number.POSITIVE_INFINITY,
    shallowEqualRecord
  );

  useEffect(() => {
    if (disabled) return;
    const live = floorSimStore.getState();

    if (live.floatingPopups.length > 0) {
      const unseen = live.floatingPopups.filter(
        (p) =>
          (p.variant === 'CHECKOUT' || p.variant === 'SEAT_MATCH') &&
          !seenTipPopupsRef.current.has(p.id)
      );
      for (let batchIdx = 0; batchIdx < unseen.length; batchIdx++) {
        const pop = unseen[batchIdx];
        seenTipPopupsRef.current.add(pop.id);
        if (seenTipPopupsRef.current.size > 160) {
          seenTipPopupsRef.current.clear();
          seenTipPopupsRef.current.add(pop.id);
        }
        const pp = proj.projectFloor(pop.x, pop.y, roomSize);
        const clientPt = proj.svgToClientCoords(pp.x, pp.y);
        if (!clientPt) continue;
        const detail: TipCoinSpawnEventDetail = {
          id: pop.id,
          x: clientPt.x,
          y: clientPt.y,
          coins: unseen.length > 1 ? 3 : pop.variant === 'CHECKOUT' ? 5 : 3,
          initialDelaySec: batchIdx * 0.16,
        };
        window.dispatchEvent(new CustomEvent('la-comanda-tip-spawn', { detail }));
      }
    }

    const { type, count, visibleSec } = live.actionChain;
    if (!type || count < 2 || visibleSec <= 0) {
      lastActionChainKeyRef.current = '';
      return;
    }
    const chainKey = `${type}_${count}`;
    if (lastActionChainKeyRef.current === chainKey) return;
    lastActionChainKeyRef.current = chainKey;
    const elevY =
      typeof live.server.elevationY === 'number' && Number.isFinite(live.server.elevationY)
        ? live.server.elevationY
        : getFloorElevationAt(live.server.x, live.server.y, proj.buildTopologyContext(roomSize));
    const headPt = use3DCharacters
      ? proj.projectFloorAtHeight(live.server.x, live.server.y, elevY + 158, roomSize)
      : proj.projectFloorAtHeight(live.server.x, live.server.y, elevY + 76, roomSize);
    const clientPt = proj.svgToClientCoords(headPt.x, headPt.y);
    if (!clientPt) return;
    const detail: TipCoinSpawnEventDetail = {
      id: `chain_${chainKey}_${Date.now()}`,
      x: clientPt.x,
      y: clientPt.y,
      coins: Math.min(4, Math.max(2, count)),
    };
    window.dispatchEvent(new CustomEvent('la-comanda-tip-spawn', { detail }));
  }, [eventSig, disabled, floorSimStore, proj, roomSize, use3DCharacters]);

  return null;
});

/**
 * Leaf 3: Floor tap ring, active table scrubbing progress, and server head combo badge.
 * Subscribes at ~30Hz ONLY while one of these 3 transient animations is active (0Hz idle).
 */
const DioramaFloorRingsAndCleanLeafSVG: React.FC<{
  floorSimStore: FloorSimStore;
  roomSize: DioramaRoomSize;
  aiScreenshotMode: boolean;
  tableEditorMode: boolean;
  use3DCharacters: boolean;
  isBaseGameInteractive: boolean;
  showingPrevLayout: boolean;
  quizComboBurst: QuizComboBurst | null;
}> = React.memo(({
  floorSimStore,
  roomSize,
  aiScreenshotMode,
  tableEditorMode,
  use3DCharacters,
  isBaseGameInteractive,
  showingPrevLayout,
  quizComboBurst,
}) => {
  const proj = useRoomProjection();
  const hasQuizBurstRef = useRef(Boolean(quizComboBurst));
  hasQuizBurstRef.current = Boolean(quizComboBurst);

  const live = useFloorSimAdaptiveSelector(
    floorSimStore,
    (s) => {
      const activeTask = s.server.activeTask;
      const isBusCleaning =
        !aiScreenshotMode &&
        !tableEditorMode &&
        !showingPrevLayout &&
        activeTask?.type === 'BUS' &&
        (s.server.taskWaitSec ?? 0) > 0;
      const showCombo = !aiScreenshotMode && (s.actionChain.visibleSec > 0 || hasQuizBurstRef.current);
      const hasRing = !aiScreenshotMode && s.floorTapRing !== null;
      if (!isBusCleaning && !showCombo && !hasRing) return IDLE_RINGS_SLICE;
      return {
        floorTapRing: s.floorTapRing,
        ringElapsed: s.floorTapRing ? Math.round(s.floorTapRing.elapsedSec * 30) : -1,
        actionChain: s.actionChain,
        actionChainVis: Math.round(s.actionChain.visibleSec * 30),
        serverX: Math.round(s.server.x * 2),
        serverY: Math.round(s.server.y * 2),
        serverElev: s.server.elevationY ?? 0,
        server: s.server,
        cleanSlot:
          isBusCleaning && activeTask?.type === 'BUS'
            ? s.slots[activeTask.slotIndex] ?? null
            : null,
        cleanWait: isBusCleaning ? Math.round((s.server.taskWaitSec ?? 0) * 30) : -1,
      };
    },
    (prev, next) => {
      if (Boolean(prev.floorTapRing) !== Boolean(next.floorTapRing)) return 0;
      if (
        hasQuizBurstRef.current ||
        next.floorTapRing !== null ||
        next.actionChain.visibleSec > 0 ||
        (next.server.activeTask?.type === 'BUS' && (next.server.taskWaitSec ?? 0) > 0)
      ) {
        return 32;
      }
      return Number.POSITIVE_INFINITY;
    },
    shallowEqualRecord
  );

  if (live === IDLE_RINGS_SLICE) return null;

  const serverActor = buildDioramaServerActor(live.server);
  const showServerHeadCombo =
    !aiScreenshotMode && (live.actionChain.visibleSec > 0 || quizComboBurst !== null);

  let serverHeadX = 0;
  let serverHeadY = 0;
  let serverHeadScale = 1;
  if (showServerHeadCombo) {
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
    serverHeadX = serverHeadPt ? serverHeadPt.x : serverBasePt.x;
    serverHeadY = serverHeadPt ? serverHeadPt.y : serverBasePt.y - 76 * serverBasePt.scale;
    serverHeadScale = serverBasePt.scale;
  }

  let activeCleaningOverlay: {
    slotIndex: number;
    x: number;
    y: number;
    scale: number;
    isLarge: boolean;
    progress: number;
  } | null = null;
  const cleanSlot = live.cleanSlot;
  if (cleanSlot && cleanSlot.state === 'DIRTY' && !isCounterBarCompanion(cleanSlot)) {
    const busDurationSec = Math.max(0.1, getBusCleanDurationForSlot(cleanSlot, BUS_CLEAN_SECONDS));
    const progress = Math.max(0, Math.min(1, 1 - (live.server.taskWaitSec ?? 0) / busDurationSec));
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

  return (
    <g>
      <DioramaFloorRingsSVG
        roomSize={roomSize}
        aiScreenshotMode={aiScreenshotMode}
        isBaseGameInteractive={isBaseGameInteractive}
        server={serverActor}
        floorTapRing={live.floorTapRing}
      />

      {showServerHeadCombo && (
        <ServerHeadComboSVG
          x={serverHeadX}
          y={serverHeadY}
          scale={serverHeadScale}
          actionChain={live.actionChain}
          quizComboBurst={quizComboBurst}
        />
      )}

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
    </g>
  );
});

const IDLE_RINGS_SLICE = {
  floorTapRing: null,
  ringElapsed: -1,
  actionChain: { type: null, count: 0, visibleSec: 0 },
  actionChainVis: 0,
  serverX: 0,
  serverY: 0,
  serverElev: 0,
  server: null as unknown as ReturnType<FloorSimStore['getState']>['server'],
  cleanSlot: null as TableSlot | null,
  cleanWait: -1,
};

/**
 * Fully decoupled high-frequency SVG overlay composed of independent zero-idle leaves:
 * 1. Tip-coin dispatcher (discrete popup/chain spawns, 0 `getScreenCTM()` calls)
 * 2. Station/patio/stylist cooldown bars (~12Hz only while ticking, 0Hz idle)
 * 3. Floor tap rings / cleaning / combo (~30Hz only while active, 0Hz idle)
 * 4. Floating tip popups & smoke puffs (60–120fps imperative rAF, 0Hz React during flight)
 * 5. Upgrade & lock hang-tags (strictly discrete store updates)
 */
export const DioramaHighFreqOverlaySVG: React.FC<DioramaHighFreqOverlaySVGProps> = React.memo(
  (props) => {
    const {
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
    } = props;

    return (
      <>
        <DioramaTipCoinDispatcher
          floorSimStore={floorSimStore}
          roomSize={roomSize}
          use3DCharacters={use3DCharacters}
          disabled={aiScreenshotMode || tableEditorMode}
        />

        <DioramaFloorRingsAndCleanLeafSVG
          floorSimStore={floorSimStore}
          roomSize={roomSize}
          aiScreenshotMode={aiScreenshotMode}
          tableEditorMode={tableEditorMode}
          use3DCharacters={use3DCharacters}
          isBaseGameInteractive={isBaseGameInteractive}
          showingPrevLayout={showingPrevLayout}
          quizComboBurst={quizComboBurst}
        />

        <DioramaStationTimersLeafSVG
          floorSimStore={floorSimStore}
          roomSize={roomSize}
          drinkCooldownSec={drinkCooldownSec}
          aiScreenshotMode={aiScreenshotMode}
          tableEditorMode={tableEditorMode}
          showingPrevLayout={showingPrevLayout}
          isStartingPeriod={isStartingPeriod}
          hasDrinkCooler={hasDrinkCooler}
          hasPodium={hasPodium}
          hasVinylPlayer={hasVinylPlayer}
          hasPhoneOrders={hasPhoneOrders}
          isDrinkArmed={isDrinkArmed}
          selectedTrayId={selectedTrayId}
          dragState={dragState}
          onClickAwning={onClickAwning}
        />

        <DioramaImperativePopupsAndPuffsSVG
          floorSimStore={floorSimStore}
          roomSize={roomSize}
          hidden={aiScreenshotMode || showingPrevLayout}
        />

        {!aiScreenshotMode && !tableEditorMode && !showingPrevLayout && (
          <DioramaDiscreteUpgradeOverlaySVG
            floorSimStore={floorSimStore}
            roomSize={roomSize}
            levelNumber={levelNumber}
            isCustomSession={isCustomSession}
            forceAllUpgrades={forceAllUpgrades}
            hasDrinkCooler={hasDrinkCooler}
            hasPodium={hasPodium}
            hasVinylPlayer={hasVinylPlayer}
            isStartingPeriod={isStartingPeriod}
            onPurchaseInLevelUpgrade={onPurchaseInLevelUpgrade}
            onSelectTable={onSelectTable}
          />
        )}
      </>
    );
  }
);
