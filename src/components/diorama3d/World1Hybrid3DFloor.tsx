import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TableSlot } from '../../types/game';
import { getFloorRoomLayoutCoords } from '../floor/floorCoords';
import { computeFloorUpgradeVisualFlags } from '../floor/floorUpgradeVisualFlags';
import { hasWorld2CourtyardLoftForLevel } from '../../engine/world2CourtyardLoft';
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
import { useUnifiedObjectHandleDrag } from './editor/useUnifiedObjectHandleDrag';
import { useWorld1EditorAnchorSync } from './useWorld1EditorAnchorSync';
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
export const World1Hybrid3DFloor: React.FC<World1Hybrid3DFloorProps> = React.memo((rawProps) => {
  const shiftCtx = useOptionalShiftContext();
  const p = resolveFloorPropsWithShiftContext(rawProps, shiftCtx);
  const {
    worldNumber,
    levelNumber,
    slots,
    server,
    hasDrinkCooler,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer,
    stylistAvailable,
    hasElectricityPanel,
    electricityOutage,
    hasPhoneOrders,
    startingPeriodSec,
    isMobileLayout,
    floorSimStore,
    bonusThemeId,
    roomSize,
    customRoomLayout,
    roomLayoutRev,
    customizationExtra,
    customizationRev,
    allowOrbitInspect,
    resetCameraSignal,
    showAllStations,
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

  // Ref-backed waiting hover avoids re-rendering the entire 3D/SVG tree on mouseover
  const hoveredWaitingMemberRef = useRef<{ partyId: string; memberIdx: number } | null>(null);
  const setHoveredWaitingMember = useCallback<
    React.Dispatch<React.SetStateAction<{ partyId: string; memberIdx: number } | null>>
  >((next) => {
    const res = typeof next === 'function' ? next(hoveredWaitingMemberRef.current) : next;
    const prev = hoveredWaitingMemberRef.current;
    if (prev === res || (prev && res && prev.partyId === res.partyId && prev.memberIdx === res.memberIdx)) return;
    hoveredWaitingMemberRef.current = res;
    if (sceneSnapshotRef.current) sceneSnapshotRef.current.hoveredWaitingMember = res;
  }, []);

  const {
    stageSize,
    keyboardLockedHeight,
    projectionRev,
    followServerMode,
    orbitCameraRef,
    projectorRef,
    updatePanelAnchorRef,
    handleOrbitCameraChange,
    clientToSvgCoords,
    svgToClientCoords,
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

  const upgradeFlags = useMemo(
    () =>
      computeFloorUpgradeVisualFlags({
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
      }),
    [
      isStartingPeriod,
      startingPeriodSec,
      slots,
      p.floorDiff,
      levelNumber,
      roomSize,
      p.hasPodium,
      hasVinylPlayer,
      hasTapasStand,
      hasElectricityPanel,
      hasPhoneOrders,
      stylistAvailable,
    ]
  );

  const pickEditorTargetRef = useRef<
    ((clientX: number, clientY: number) => ReturnType<ReturnType<typeof useWorld1ThreeStage>['pickEditorTargetAtClient']>) | null
  >(null);
  const raycastSurfaceRef = useRef<
    ((clientX: number, clientY: number, snapGrid: boolean, gameplayMode?: boolean) => ReturnType<ReturnType<typeof useWorld1ThreeStage>['raycastSurfaceAtClient']>) | null
  >(null);
  const raycastGameplaySurfaceAtClient = useCallback(
    (clientX: number, clientY: number) => raycastSurfaceRef.current?.(clientX, clientY, false, true) ?? null,
    []
  );
  const clientToDragFloorCoords = useCallback(
    (clientX: number, clientY: number) => {
      const hit = raycastSurfaceRef.current?.(clientX, clientY, false, true);
      if (hit) return { x: hit.canonX, y: hit.canonY, elevationY: hit.elevationY };
      const c = clientToCanonCoords(clientX, clientY);
      return { x: c.x, y: c.y, elevationY: 0 };
    },
    [clientToCanonCoords]
  );
  const raycastWallRef = useRef<
    ((clientX: number, clientY: number) => ReturnType<ReturnType<typeof useWorld1ThreeStage>['raycastWallAtClient']>) | null
  >(null);
  const raycastPlaneRef = useRef<
    ((clientX: number, clientY: number, elevationY: number) => ReturnType<ReturnType<typeof useWorld1ThreeStage>['raycastPlaneAtClient']>) | null
  >(null);
  const getActiveCameraAndRectRef = useRef<
    (() => { camera: THREE.Camera; rect: DOMRect } | null) | null
  >(null);

  const unifiedHandleDrag = useUnifiedObjectHandleDrag({
    tableEditorMode: Boolean(tableEditorMode),
    roomSize,
    worldNumber,
    bonusThemeId,
    isDecorUpgraded: upgradeFlags.isDecorUpgraded,
    isExperimental: dioramaTheme.kind === 'EXPERIMENTAL',
    customLayout: customRoomLayout,
    slots: upgradeFlags.displaySlots,
    extra: customizationExtra ?? null,
    snapGrid: Boolean(p.editorSnapGrid),
    interactionStore: p.editorInteractionStore,
    getActiveCameraAndRectRef,
    onEditorUpdateDeckGeom: p.onEditorUpdateDeckGeom,
    onEditorStretchTable: p.onEditorStretchTable,
    onEditorUpdatePropTransform: p.onEditorUpdatePropTransform,
    onEditorUpdateStaircase: p.onEditorUpdateStaircase,
    onEditorDragUndoGroupChange: p.onEditorDragUndoGroupChange,
  });

  const editorDrag = useWorld1EditorDrag({
    tableEditorMode,
    allowOrbitInspect,
    worldNumber,
    bonusThemeId,
    isDecorUpgraded: upgradeFlags.isDecorUpgraded,
    isExperimental: dioramaTheme.kind === 'EXPERIMENTAL',
    roomSize,
    customLayout: customRoomLayout,
    slots: upgradeFlags.displaySlots,
    customizationExtra,
    editorSnapGrid: Boolean(p.editorSnapGrid),
    editorToolMode: p.editorToolMode,
    activeBuildBrush: p.activeBuildBrush,
    editorInteractionStore: p.editorInteractionStore,
    projectorRef,
    getActiveCameraAndRectRef,
    pickEditorTargetAtClientRef: pickEditorTargetRef,
    raycastSurfaceAtClientRef: raycastSurfaceRef,
    raycastWallAtClientRef: raycastWallRef,
    raycastPlaneAtClientRef: raycastPlaneRef,
    clientToCanonCoords,
    clientToSvgCoords,
    onStartUnifiedHandleDrag: unifiedHandleDrag.startHandleDrag,
    onEditorUpdateDeckGeom: p.onEditorUpdateDeckGeom,
    onEditorSelectTarget,
    onEditorTargetTap: p.onEditorTargetTap,
    onEditorTargetContextMenu: p.onEditorTargetContextMenu,
    editorSelection: p.editorSelection,
    onEditorHoverTarget: p.onEditorHoverTarget,
    onEditorMoveTarget,
    onEditorTossTarget: p.onEditorTossTarget,
    onEditorStretchTable: p.onEditorStretchTable,
    onEditorFloorHover: p.onEditorFloorHover,
    onEditorFloorLeave: p.onEditorFloorLeave,
    onEditorBrushTapFloor: p.onEditorBrushTapFloor,
    onEditorBrushTapTarget: p.onEditorBrushTapTarget,
    onEditorPaintDeckUpdate: p.onEditorPaintDeckUpdate,
    onEditorLiveDeckStart: p.onEditorLiveDeckStart,
    onEditorLiveDeckResize: p.onEditorLiveDeckResize,
    onEditorSculptRoomCell: p.onEditorSculptRoomCell,
    onEditorDragGuidesChange: p.onEditorDragGuidesChange,
    onEditorDragUndoGroupChange: p.onEditorDragUndoGroupChange,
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
    clientToFloorCoords: clientToDragFloorCoords,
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

  const hideLoftForOldStartingFlash =
    upgradeFlags.isOldStartingPhase &&
    !tableEditorMode &&
    hasWorld2CourtyardLoftForLevel(levelNumber) &&
    !hasWorld2CourtyardLoftForLevel(upgradeFlags.displayedLevelNumber);
  const displayedCustomizationExtra = hideLoftForOldStartingFlash
    ? null
    : customizationExtra ?? null;
  const displayedCustomizationRev =
    (customizationRev ?? 0) * 2 + (displayedCustomizationExtra ? 1 : 0);

  const liveSnapshot = buildWorld1SceneSnapshot({
    ...p,
    customizationExtra: displayedCustomizationExtra,
    isStartingPeriod,
    waitingSlotY: roomCoords.waitingSlotY,
    activeDrag: dragCtrl.dragState,
    hoveredHit: dragCtrl.hoveredHit,
    upgradeFlags,
    hoveredWaitingMember: hoveredWaitingMemberRef.current,
    editorGhostOverride: p.editorGhostOverride,
    editorTactileFx: p.editorTactileFx,
    editorDragGuides: p.editorDragGuides,
  });

  const sceneSnapshotRef = useRef<World1LiveSceneSnapshot>(liveSnapshot);
  sceneSnapshotRef.current = liveSnapshot;

  const waitingSlotYKey = roomCoords.waitingSlotY.join(',');
  const stableWaitingSlotY = useMemo(() => roomCoords.waitingSlotY, [waitingSlotYKey]);

  const {
    applyLockedViewBox,
    pickEditorTargetAtClient,
    raycastSurfaceAtClient,
    raycastWallAtClient,
    raycastPlaneAtClient,
    getActiveCameraAndRect,
  } = useWorld1ThreeStage({
      floorSimStore,
      editorInteractionStore: p.editorInteractionStore,
      worldNumber,
      bonusThemeId,
      roomSize,
      customRoomLayout,
      roomLayoutRev,
      customizationExtra: displayedCustomizationExtra,
      customizationRev: displayedCustomizationRev,
      canvasMountRef,
      orbitCameraRef: orbitCameraRef as React.RefObject<THREE.PerspectiveCamera>,
      sceneSnapshotRef,
      stageSize,
      allowOrbitInspect,
      tableEditorMode,
      stylizedPbrPrototype: Boolean(p.stylizedPbrPrototype),
      experimentalWorldMode: p.experimentalWorldMode ?? true,
      workerOutfitId: p.workerOutfitId ?? 'classic',
      resetCameraSignal,
      isFloorUpgraded: upgradeFlags.isFloorUpgraded,
      isCarpetUpgraded: upgradeFlags.isCarpetUpgraded,
      isDecorUpgraded: upgradeFlags.isDecorUpgraded,
      waitingSlotY: stableWaitingSlotY,
      onOrbitCameraChange: handleOrbitCameraChange,
      onOrbitDragStateChange: p.onOrbitDragStateChange,
      onRequestEnableOrbit: p.onRequestEnableOrbit,
    });
  pickEditorTargetRef.current = pickEditorTargetAtClient;
  raycastSurfaceRef.current = raycastSurfaceAtClient;
  raycastWallRef.current = raycastWallAtClient;
  raycastPlaneRef.current = raycastPlaneAtClient;
  getActiveCameraAndRectRef.current = getActiveCameraAndRect;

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

  const editorCbsRef = useRef(p);
  editorCbsRef.current = p;

  const expId = isExperimentalWorldThemeId(bonusThemeId) ? bonusThemeId : null;
  const effShape = customizationExtra?.roomShape ?? dioramaTheme.roomShape;
  const projectionEnv = useMemo(
    () => ({
      projector: projectorRef.current,
      projectorVersion: projectionRev,
      customLayout: customRoomLayout ?? null,
      customizationExtra: customizationExtra ?? null,
      topologyMeta: { roomShape: effShape, experimentalWorldId: expId },
      svgToClientCoords,
      raycastPlaneAtClient: (cx: number, cy: number, ey: number) =>
        raycastPlaneRef.current?.(cx, cy, ey) ?? null,
      onUpdatePropTransform: (...args: Parameters<NonNullable<World1Hybrid3DFloorProps['onEditorUpdatePropTransform']>>) =>
        editorCbsRef.current.onEditorUpdatePropTransform?.(...args),
      onUpdateStaircase: (...args: Parameters<NonNullable<World1Hybrid3DFloorProps['onEditorUpdateStaircase']>>) =>
        editorCbsRef.current.onEditorUpdateStaircase?.(...args),
      onDragUndoGroupChange: (active: boolean) =>
        editorCbsRef.current.onEditorDragUndoGroupChange?.(active),
    }),
    [projectionRev, customRoomLayout, customizationExtra, effShape, expId, svgToClientCoords]
  );

  useWorld1EditorAnchorSync({
    tableEditorMode,
    editorSelection: p.editorSelection,
    slots,
    displaySlots: upgradeFlags.displaySlots,
    svgRef,
    roomSize,
    customRoomLayout,
    customizationExtra,
    projectionEnv,
    projectionRev,
    roomLayoutRev,
    customizationRev,
    onEditorAnchorScreenUpdate: p.onEditorAnchorScreenUpdate,
  });

  const use3DCharacters =
    p.peopleMode === '3D' ||
    (Boolean(p.stylizedPbrPrototype) && !bonusThemeId);

  return (
    <div
      ref={stageRef}
      onContextMenu={(e) => {
        if (tableEditorMode) {
          e.preventDefault();
          editorDrag.handleContextMenu(e);
        }
      }}
      className="relative w-full h-full touch-none select-none overflow-hidden"
      style={{ backgroundColor: dioramaTheme.exterior.backdropTop }}
    >
      <div
        className="absolute inset-x-0 top-0 w-full overflow-hidden"
        style={{ height: keyboardLockedHeight ? `${keyboardLockedHeight}px` : '100%' }}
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
          use3DCharacters={use3DCharacters}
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
          hoveredWaitingMember={hoveredWaitingMemberRef.current}
          setHoveredWaitingMember={setHoveredWaitingMember}
          isDraggingEditorTarget={editorDrag.isDraggingEditorTarget}
          handleEditorPointerMove={editorDrag.handleSvgPointerMove}
          handleEditorPointerEnd={editorDrag.handleSvgPointerEnd}
          handleEditorPointerLeave={editorDrag.handleSvgPointerLeave}
          handleEditorFloorPointerDown={editorDrag.handleFloorPointerDown}
          consumeEditorHandledClick={editorDrag.consumeHandledClick}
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
          raycastGameplaySurfaceAtClient={raycastGameplaySurfaceAtClient}
        />
        </RoomProjectionProvider>
      </div>
    </div>
  );
});
