import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { TableSlot } from '../../types/game';
import { getFloorRoomLayoutCoords } from '../floor/floorCoords';
import { computeFloorUpgradeVisualFlags } from '../floor/floorUpgradeVisualFlags';
import { useFloorDragController } from '../../hooks/useFloorDragController';
import {
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import { RoomProjectionProvider } from '../diorama2d/perspective/RoomProjectionContext';
import { isExperimentalWorldThemeId } from '../../engine/floorTopology';
import {
  useWorld1ThreeStage,
  World1LiveSceneSnapshot,
} from './useWorld1ThreeStage';
import { useWorld1LockedPanLoop } from './useWorld1LockedPanLoop';
import { useWorld1EditorDrag } from './useWorld1EditorDrag';
import { resolveEditorTargetAnchor3D } from './editor/editorDragSnapMath';
import { projectFloorAtHeight } from '../diorama2d/dioramaPerspective';
import { World1Hybrid3DFloorProps } from './Hybrid3DFloorProps';
import {
  buildDioramaServerActor,
  buildWorld1SceneSnapshot,
} from './world1SnapshotBuilder';
import { useWorld1StageProjection } from './useWorld1StageProjection';
import { World1HybridSvgOverlay } from './World1HybridSvgOverlay';
import {
  resolveFloorPropsWithShiftContext,
  useOptionalShiftContext,
} from '../../state/shift/useShiftSelectors';

export type { World1Hybrid3DFloorProps };

/**
 * Color-Faithful Hybrid 3D Diorama Stage (Worlds 1-12):
 * - Layer 1 (Three.js WebGL, NoToneMapping): Exact-color unlit room shell + sculpted 3D windows/sconces
 *   with soft additive glow, flat-bottomed COCINA hood, world-themed corner planters, door, Z-aligned 3D
 *   tables/chairs/dishes, pass counter, detailed workstations, outage-only electric arcs, and optional 3D people.
 * - Layer 2 (SVG Overlay driven by Three.js camera projection): Untouched 2D SVG people (when peopleMode='2D'),
 *   hitboxes, drag ghosts, patience hearts, menus, popups, and puffs.
 */
export const World1Hybrid3DFloor: React.FC<World1Hybrid3DFloorProps> = (rawProps) => {
  const shiftCtx = useOptionalShiftContext();
  const p = resolveFloorPropsWithShiftContext(rawProps, shiftCtx);
  const {
    worldNumber,
    levelNumber,
    slots,
    waitingQueue,
    selectedSlotIndex,
    selectedTrayId,
    isDrinkArmed,
    server,
    chef,
    passSlots,
    hasDrinkCooler,
    coolerReady,
    hasDessertStand,
    isDessertArmed,
    hasTapasStand,
    isTapasArmed,
    hasVinylPlayer,
    podiumActiveSec,
    vinylActiveSec,
    hasIndoorPatio,
    patioWeather,
    awningExtendedSec,
    awningCooldownSec,
    stylistAvailable,
    isStylistArmed,
    hasElectricityPanel,
    electricityOutage,
    hasPhoneOrders,
    activePhoneCall,
    packagingSlot,
    startingPeriodSec,
    floorDiff,
    isMobileLayout,
    floorSimStore,
    bonusThemeId,
    roomSize,
    customRoomLayout,
    roomLayoutRev,
    customizationExtra,
    customizationRev,
    forceStylizedTables,
    allowOrbitInspect,
    resetCameraSignal,
    showAllStations,
    peopleMode,
    tableEditorMode,
    onEditorSelectTarget,
    onEditorMoveTarget,
    onClickTable,
    onClickPassSlot,
    onPanelAnchorChange,
  } = p;
  const dioramaTheme = useMemo(
    () => (bonusThemeId ? getDioramaThemeById(bonusThemeId) : getDioramaThemeForWorld(worldNumber)),
    [bonusThemeId, worldNumber]
  );
  const roomCoords = useMemo(
    () => getFloorRoomLayoutCoords(roomSize, isMobileLayout, customRoomLayout),
    [roomSize, isMobileLayout, customRoomLayout, roomLayoutRev]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const suppressNextSvgClickRef = useRef(false);
  const isStartingPeriod = startingPeriodSec > 0;

  const [hoveredWaitingMember, setHoveredWaitingMember] = useState<{
    partyId: string;
    memberIdx: number;
  } | null>(null);

  const {
    stageSize,
    projectionRev,
    followServerMode,
    orbitCameraRef,
    projectorRef,
    updatePanelAnchorRef,
    handleOrbitCameraChange,
    clientToSvgCoords,
    clientToCanonCoords,
  } = useWorld1StageProjection({
    stageRef,
    svgRef,
    allowOrbitInspect,
    isMobileLayout,
    roomSize,
    customLayout: customRoomLayout,
    dioramaTheme,
    panelX: roomCoords.panelX,
    panelY: roomCoords.panelY,
    hasElectricityPanel,
    electricityOutage,
    onPanelAnchorChange,
  });

  const upgradeFlags = computeFloorUpgradeVisualFlags({
    isStartingPeriod,
    startingPeriodSec,
    slots,
    floorDiff: p.floorDiff,
    levelNumber,
    roomSize,
    hasPodium: p.hasPodium,
    hasVinylPlayer,
    hasTapasStand,
    hasElectricityPanel,
    hasPhoneOrders,
    stylistAvailable,
  });

  const editorDrag = useWorld1EditorDrag({
    tableEditorMode,
    allowOrbitInspect,
    roomSize,
    customLayout: customRoomLayout,
    slots: upgradeFlags.displaySlots,
    customizationExtra,
    editorToolMode: p.editorToolMode,
    activeBuildBrush: p.activeBuildBrush,
    projectorRef,
    clientToCanonCoords,
    clientToSvgCoords,
    onEditorSelectTarget,
    onEditorTargetTap: p.onEditorTargetTap,
    onEditorMoveTarget,
    onEditorTossTarget: p.onEditorTossTarget,
    onEditorStretchTable: p.onEditorStretchTable,
    onEditorFloorHover: p.onEditorFloorHover,
    onEditorFloorLeave: p.onEditorFloorLeave,
    onEditorBrushTapFloor: p.onEditorBrushTapFloor,
    onEditorBrushTapTarget: p.onEditorBrushTapTarget,
    onEditorPaintDeckUpdate: p.onEditorPaintDeckUpdate,
    onEditorDragGuidesChange: p.onEditorDragGuidesChange,
  });

  const packagingHit = useMemo(
    () => ({ x: roomCoords.packagingX, y: roomCoords.packagingY, halfW: 82, halfH: 56 }),
    [roomCoords.packagingX, roomCoords.packagingY]
  );
  const waitingHit = useMemo(
    () => ({ x: roomCoords.waitingX, slotY: roomCoords.waitingSlotY, halfW: 88, halfH: 48 }),
    [roomCoords.waitingX, roomCoords.waitingSlotY]
  );

  const dragCtrl = useFloorDragController({
    ...p,
    svgRef,
    suppressNextSvgClickRef,
    clientToFloorCoords: clientToCanonCoords,
    packagingHit,
    waitingHit,
    cancelDragWhen: electricityOutage || allowOrbitInspect || tableEditorMode,
    isStartingPeriod,
    hasPhoneOrders: showAllStations || hasPhoneOrders,
    hasDrinkCooler: showAllStations || hasDrinkCooler,
    hasDessertStand: showAllStations || hasDessertStand,
    hasTapasStand: showAllStations || hasTapasStand,
    stylistAvailable: showAllStations || stylistAvailable,
  });

  const dioramaServerActor = useMemo(() => buildDioramaServerActor(server), [server]);

  const liveSnapshot = buildWorld1SceneSnapshot({
    ...p,
    isStartingPeriod,
    waitingSlotY: roomCoords.waitingSlotY,
    activeDrag: dragCtrl.dragState,
    hoveredHit: dragCtrl.hoveredHit,
    upgradeFlags,
    hoveredWaitingMember,
    editorGhostOverride: p.editorGhostOverride,
    editorTactileFx: p.editorTactileFx,
    editorDragGuides: p.editorDragGuides,
  });

  const sceneSnapshotRef = useRef<World1LiveSceneSnapshot>(liveSnapshot);
  sceneSnapshotRef.current = liveSnapshot;

  const waitingSlotYKey = roomCoords.waitingSlotY.join(',');
  const stableWaitingSlotY = useMemo(() => roomCoords.waitingSlotY, [waitingSlotYKey]);

  const { applyLockedViewBox } = useWorld1ThreeStage({
    floorSimStore,
    worldNumber,
    bonusThemeId,
    roomSize,
    customRoomLayout,
    roomLayoutRev,
    customizationExtra,
    customizationRev,
    canvasMountRef,
    orbitCameraRef: orbitCameraRef as React.RefObject<THREE.PerspectiveCamera>,
    sceneSnapshotRef,
    stageSize,
    allowOrbitInspect,
    resetCameraSignal,
    isFloorUpgraded: upgradeFlags.isFloorUpgraded,
    isCarpetUpgraded: upgradeFlags.isCarpetUpgraded,
    isDecorUpgraded: upgradeFlags.isDecorUpgraded,
    waitingSlotY: stableWaitingSlotY,
    onOrbitCameraChange: handleOrbitCameraChange,
    onOrbitDragStateChange: p.onOrbitDragStateChange,
  });

  const viewBox = useWorld1LockedPanLoop({
    floorSimStore,
    stageRef,
    svgRef,
    projectorRef,
    dragStateRef: dragCtrl.dragStateRef,
    stageSize,
    followServerMode,
    allowOrbitInspect,
    roomSize,
    customLayout: customRoomLayout,
    roomLayoutRev,
    disablePan: tableEditorMode,
    serverX: server.x,
    serverY: server.y,
    hasElectricityPanel,
    electricityOutage,
    updatePanelAnchorRef,
    applyLockedViewBox,
  });

  const handleSelectTable = useCallback((slot: TableSlot) => onClickTable(slot.slotIndex), [onClickTable]);
  const handleClickPass = useCallback((passIdx: number) => onClickPassSlot?.(passIdx), [onClickPassSlot]);

  const expId = isExperimentalWorldThemeId(bonusThemeId) ? bonusThemeId : null;
  const effShape = customizationExtra?.roomShape ?? dioramaTheme.roomShape;
  const projectionEnv = useMemo(
    () => ({
      projector: projectorRef.current,
      projectorVersion: projectionRev,
      customLayout: customRoomLayout ?? null,
      customizationExtra: customizationExtra ?? null,
      topologyMeta: { roomShape: effShape, experimentalWorldId: expId },
    }),
    [projectionRev, customRoomLayout, customizationExtra, effShape, expId]
  );

  // Keep the diegetic Radial Petal Menu locked to its 3D target anchor as the camera orbits
  const onAnchorUpdateRef = useRef(p.onEditorAnchorScreenUpdate);
  onAnchorUpdateRef.current = p.onEditorAnchorScreenUpdate;
  const displaySlotsRef = useRef(upgradeFlags.displaySlots);
  displaySlotsRef.current = upgradeFlags.displaySlots;
  const lastAnchorScreenRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!tableEditorMode || !p.editorSelection) {
      lastAnchorScreenRef.current = null;
      return;
    }
    const onAnchorUpdate = onAnchorUpdateRef.current;
    const svgEl = svgRef.current;
    if (!onAnchorUpdate || !svgEl) return;
    const anchor3D = resolveEditorTargetAnchor3D(
      p.editorSelection,
      displaySlotsRef.current,
      customizationExtra ?? null,
      roomSize,
      customRoomLayout ?? null
    );
    if (!anchor3D) return;
    const svgPt = projectFloorAtHeight(
      anchor3D.canonX,
      anchor3D.canonY,
      anchor3D.height,
      roomSize,
      projectionEnv
    );
    const ctm = svgEl.getScreenCTM();
    if (!ctm) return;
    const screenX = svgPt.x * ctm.a + svgPt.y * ctm.c + ctm.e;
    const screenY = svgPt.x * ctm.b + svgPt.y * ctm.d + ctm.f;
    if (!Number.isFinite(screenX) || !Number.isFinite(screenY)) return;
    const prev = lastAnchorScreenRef.current;
    if (prev && Math.abs(prev.x - screenX) < 0.5 && Math.abs(prev.y - screenY) < 0.5) {
      return;
    }
    lastAnchorScreenRef.current = { x: screenX, y: screenY };
    onAnchorUpdate(screenX, screenY);
  }, [
    tableEditorMode,
    p.editorSelection,
    slots,
    projectionRev,
    roomLayoutRev,
    customizationRev,
    roomSize,
    customRoomLayout,
    customizationExtra,
    projectionEnv,
  ]);

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full touch-none select-none overflow-hidden"
      style={{ backgroundColor: dioramaTheme.exterior.backdropTop }}
    >
      <div
        ref={canvasMountRef}
        className={`absolute inset-0 w-full h-full ${
          allowOrbitInspect ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-none'
        }`}
      />
      <RoomProjectionProvider env={projectionEnv}>
        <World1HybridSvgOverlay
          {...p}
          svgRef={svgRef}
          viewBox={viewBox}
          isStartingPeriod={isStartingPeriod}
          dioramaTheme={dioramaTheme}
          projectionRev={projectionRev}
          customShape={customizationExtra?.roomShape ?? null}
          waitingSlotY={roomCoords.waitingSlotY}
          dioramaServerActor={dioramaServerActor}
          upgradeFlags={upgradeFlags}
          hoverSeatSparkles={dragCtrl.hoverSeatSparkles}
          wrongTableHints={dragCtrl.wrongTableHints}
          dragState={dragCtrl.dragState}
          dragStateRef={dragCtrl.dragStateRef}
          pendingDragRef={dragCtrl.pendingDragRef}
          suppressNextSvgClickRef={suppressNextSvgClickRef}
          hoveredHit={dragCtrl.hoveredHit}
          hoveredWaitingMember={hoveredWaitingMember}
          setHoveredWaitingMember={setHoveredWaitingMember}
          isDraggingEditorTarget={editorDrag.isDraggingEditorTarget}
          handleEditorPointerMove={editorDrag.handleSvgPointerMove}
          handleEditorPointerEnd={editorDrag.handleSvgPointerEnd}
          handleEditorPointerLeave={editorDrag.handleSvgPointerLeave}
          handleEditorFloorPointerDown={editorDrag.handleFloorPointerDown}
          handleEditorTargetPointerDown={editorDrag.handleTargetPointerDown}
          handleEditorStretchTableStart={editorDrag.handleStretchTableStart}
          editorToolMode={p.editorToolMode}
          activeBuildBrush={p.activeBuildBrush}
          hoveredTargetKey={p.hoveredTargetKey}
          onEditorHoverTarget={p.onEditorHoverTarget}
          handleDragMove={dragCtrl.handlePointerMoveEvent}
          handleDragEnd={dragCtrl.handlePointerEndEvent}
          startPartyPointerDown={dragCtrl.startPartyPointerDown}
          startTrayPointerDown={dragCtrl.startTrayPointerDown}
          startDrinkPointerDown={dragCtrl.startDrinkPointerDown}
          startDessertPointerDown={dragCtrl.startDessertPointerDown}
          startTapasPointerDown={dragCtrl.startTapasPointerDown}
          startStylistPointerDown={dragCtrl.startStylistPointerDown}
          onSelectTable={handleSelectTable}
          onClickPassSlot={handleClickPass}
          onClickCooler={p.onClickCoolerStation}
          onClickDessert={p.onClickDessertStation}
          onClickTapas={p.onClickTapasStation}
          onClickVinyl={p.onUseVinyl}
          onClickAwning={p.onUseAwning}
          onClickPodium={p.onUsePodium}
          onClickPackaging={p.onClickPackagingTable}
          onClickStylist={p.onToggleStylistArmed}
          onClickBreakerPanel={p.onClickElectricityPanel}
          clientToCanonCoords={clientToCanonCoords}
        />
      </RoomProjectionProvider>
    </div>
  );
};
