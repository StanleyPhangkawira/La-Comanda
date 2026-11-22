import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { TableSlot } from '../../types/game';
import { getFloorRoomLayoutCoords } from '../floor/floorCoords';
import { BistroFloorProps } from '../IsometricCafeFloor';
import { FloorSharedSvgDefs } from '../floor/FloorSharedSvgDefs';
import { computeFloorUpgradeVisualFlags } from '../floor/floorUpgradeVisualFlags';
import { useFloorDragController } from '../../hooks/useFloorDragController';
import {
  Diorama2DThemeId,
  getDioramaThemeById,
  getDioramaThemeForWorld,
} from '../diorama2d/diorama2dThemes';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  FloorProjectorDelegate,
  setActiveFloorProjector,
} from '../diorama2d/dioramaPerspective';
import {
  DioramaPerspectiveSceneSVG,
  DioramaServerActorState,
} from '../diorama2d/DioramaPerspectiveSceneSVG';
import { TableDropHighlightInfo } from './world1TablesBuilder';
import { resolveBarLeadSlotIndex } from '../../engine/counterBarLogic';
import { DioramaTableEditorOverlaySVG } from '../diorama2d/DioramaTableEditorOverlaySVG';
import { RoomEditorTarget } from '../../utils/customRoomLayout';
import { TableSlotValidation } from '../../utils/tableEditorLayout';
import { RoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import {
  applyLockedPoseToCamera,
  applyOrbitPoseToCamera,
  createThreeFloorProjector,
} from './world1CameraMath';
import {
  useWorld1ThreeStage,
  World1LiveSceneSnapshot,
} from './useWorld1ThreeStage';
import { useWorld1LockedPanLoop } from './useWorld1LockedPanLoop';
import { useWorld1EditorDrag } from './useWorld1EditorDrag';

export interface World1Hybrid3DFloorProps extends BistroFloorProps {
  bonusThemeId?: Diorama2DThemeId | null;
  roomSize?: DioramaRoomSize;
  roomLayoutRev?: number;
  customizationExtra?: RoomCustomizationExtra | null;
  customizationRev?: number;
  forceStylizedTables?: boolean;
  allowOrbitInspect?: boolean;
  resetCameraSignal?: number;
  showAllStations?: boolean;
  peopleMode?: '2D' | '3D';
  // Room Editor props (live 3D editing)
  tableEditorMode?: boolean;
  editorSelection?: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  editorSnapGrid?: boolean;
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorMoveTarget?: (target: RoomEditorTarget, x: number, y: number) => void;
  onStepRoomEdge?: (edge: import('../../utils/customRoomLayout').RoomEdge, delta: number) => void;
}

/**
 * Color-Faithful Hybrid 3D Diorama Stage (Worlds 1-12):
 * - Layer 1 (Three.js WebGL, NoToneMapping): Exact-color unlit room shell + sculpted 3D windows/sconces
 *   with soft additive glow, flat-bottomed COCINA hood, world-themed corner planters, door, Z-aligned 3D
 *   tables/chairs/dishes, pass counter, detailed workstations, outage-only electric arcs, and optional 3D people.
 * - Layer 2 (SVG Overlay driven by Three.js camera projection): Untouched 2D SVG people (when peopleMode='2D'),
 *   hitboxes, drag ghosts, patience hearts, menus, popups, and puffs.
 */
export const World1Hybrid3DFloor: React.FC<World1Hybrid3DFloorProps> = ({
  worldNumber = 1,
  levelNumber = 1,
  hasMoreCustomers = true,
  slots,
  waitingQueue,
  selectedSlotIndex,
  selectedTrayId,
  isDrinkArmed,
  server,
  chef,
  passSlots,
  actionChain,
  quizComboBurst = null,
  onSelectReadyTray,
  onClickPassSlot,
  onToggleDrinkArmed,
  onClickCoolerStation,
  onSeatPartyImmediate,
  onClickTable,
  onClickFloor,
  onDragServeTray,
  hasDrinkCooler,
  coolerReady,
  coolerCooldownProgress = 100,
  onGiveDrink,
  hasPodium = false,
  podiumReady = false,
  podiumCooldownProgress = 100,
  podiumActiveSec = 0,
  onUsePodium,
  hasDessertStand = false,
  isDessertArmed = false,
  onToggleDessertArmed,
  onClickDessertStation,
  onGiveDessert,
  hasTapasStand = false,
  isTapasArmed = false,
  onToggleTapasArmed,
  onClickTapasStation,
  onGiveTapas,
  hasVinylPlayer = false,
  vinylUsesRemaining = 2,
  vinylActiveSec = 0,
  vinylCooldownSec = 0,
  onUseVinyl,
  hasIndoorPatio = false,
  patioWeather = 'CLEAR',
  awningExtendedSec = 0,
  awningCooldownSec = 0,
  onUseAwning,
  stylistAvailable = false,
  isStylistArmed = false,
  onToggleStylistArmed,
  onAssignStylist,
  hasElectricityPanel = false,
  electricityOutage = false,
  onClickElectricityPanel,
  onPanelAnchorChange,
  hasPhoneOrders = false,
  activePhoneCall = null,
  packagingSlot = null,
  floatingPopups,
  smokePuffs = [],
  floorTapRing,
  onClickPhone,
  onClickPackagingTable,
  onDragServePackaging,
  startingPeriodSec = 0,
  floorDiff = null,
  onSkipStartingPeriod,
  isMobileLayout = false,
  bonusThemeId = null,
  roomSize = 'STANDARD',
  roomLayoutRev = 0,
  customizationExtra = null,
  customizationRev = 0,
  forceStylizedTables = false,
  allowOrbitInspect = false,
  resetCameraSignal = 0,
  showAllStations = false,
  peopleMode = '2D',
  tableEditorMode = false,
  editorSelection = null,
  editorValidationBySlot,
  editorSnapGrid = true,
  onEditorSelectTarget,
  onEditorMoveTarget,
  onStepRoomEdge,
}) => {
  const dioramaTheme = useMemo(
    () => (bonusThemeId ? getDioramaThemeById(bonusThemeId) : getDioramaThemeForWorld(worldNumber)),
    [bonusThemeId, worldNumber]
  );
  const worldTheme = dioramaTheme.worldTheme;
  const roomCoords = useMemo(
    () => getFloorRoomLayoutCoords(roomSize, isMobileLayout),
    [roomSize, isMobileLayout, roomLayoutRev]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const suppressNextSvgClickRef = useRef(false);
  const updatePanelAnchorRef = useRef<(() => void) | null>(null);
  const isStartingPeriod = startingPeriodSec > 0;

  const [hoveredWaitingMember, setHoveredWaitingMember] = useState<{
    partyId: string;
    memberIdx: number;
  } | null>(null);

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;

  const allowOrbitRef = useRef(allowOrbitInspect);
  allowOrbitRef.current = allowOrbitInspect;
  const [projectionRev, setProjectionRev] = useState(1);

  const lockedFullCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  if (!lockedFullCameraRef.current) {
    const cam = new THREE.PerspectiveCamera();
    applyLockedPoseToCamera(cam);
    lockedFullCameraRef.current = cam;
  }

  const orbitCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  if (!orbitCameraRef.current) {
    const cam = new THREE.PerspectiveCamera();
    applyOrbitPoseToCamera(cam, stageSizeRef.current.width, stageSizeRef.current.height);
    orbitCameraRef.current = cam;
  }

  const projectorRef = useRef<FloorProjectorDelegate | null>(null);
  if (!projectorRef.current) {
    projectorRef.current = createThreeFloorProjector(
      lockedFullCameraRef.current,
      orbitCameraRef.current,
      () => allowOrbitRef.current,
      () => stageSizeRef.current
    );
  }

  // Install Three.js projector synchronously before rendering untouched SVG people overlay
  setActiveFloorProjector(projectorRef.current, false);

  useEffect(() => {
    setActiveFloorProjector(projectorRef.current, true);
    setProjectionRev((v) => v + 1);
    return () => {
      setActiveFloorProjector(null, true);
    };
  }, []);

  const handleOrbitCameraChange = useCallback(() => {
    setActiveFloorProjector(projectorRef.current, true);
    setProjectionRev((v) => v + 1);
  }, []);

  useEffect(() => {
    setActiveFloorProjector(projectorRef.current, true);
    setProjectionRev((v) => v + 1);
  }, [allowOrbitInspect, stageSize.width, stageSize.height]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [isCoarsePointer, setIsCoarsePointer] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(pointer: coarse)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const onChange = () => setIsCoarsePointer(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const followServerMode = isMobileLayout || isCoarsePointer;
  const upgradeFlags = computeFloorUpgradeVisualFlags({
    isStartingPeriod,
    startingPeriodSec,
    slots,
    floorDiff,
    levelNumber,
    roomSize,
    hasPodium,
    hasVinylPlayer,
    hasTapasStand,
    hasElectricityPanel,
    hasPhoneOrders,
    stylistAvailable,
  });

  const clientToSvgCoords = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: clientX, y: clientY };
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: clientX, y: clientY };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const svgPt = pt.matrixTransform(ctm.inverse());
    return { x: svgPt.x, y: svgPt.y };
  }, []);

  const clientToCanonCoords = useCallback(
    (clientX: number, clientY: number) => {
      const proj = projectorRef.current;
      if (!proj) return { x: 720, y: 410 };
      const svgPt = clientToSvgCoords(clientX, clientY);
      return proj.unprojectFloor(svgPt.x, svgPt.y, roomSize);
    },
    [roomSize, clientToSvgCoords]
  );

  const editorDrag = useWorld1EditorDrag({
    tableEditorMode,
    allowOrbitInspect,
    roomSize,
    clientToCanonCoords,
    clientToSvgCoords,
    onEditorSelectTarget,
    onEditorMoveTarget,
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
    svgRef,
    suppressNextSvgClickRef,
    clientToFloorCoords: clientToCanonCoords,
    packagingHit,
    waitingHit,
    cancelDragWhen: electricityOutage || allowOrbitInspect || tableEditorMode,
    isStartingPeriod,
    electricityOutage,
    slots,
    waitingQueue,
    hasPhoneOrders: showAllStations || hasPhoneOrders,
    hasDrinkCooler: showAllStations || hasDrinkCooler,
    coolerReady,
    isDrinkArmed,
    hasDessertStand: showAllStations || hasDessertStand,
    hasTapasStand: showAllStations || hasTapasStand,
    stylistAvailable: showAllStations || stylistAvailable,
    selectedTrayId,
    onSeatPartyImmediate,
    onSelectReadyTray,
    onToggleDrinkArmed,
    onClickCoolerStation,
    onGiveDrink,
    onToggleDessertArmed,
    onClickDessertStation,
    onGiveDessert,
    onToggleTapasArmed,
    onClickTapasStation,
    onGiveTapas,
    onToggleStylistArmed,
    onAssignStylist,
    onDragServeTray,
    onDragServePackaging,
  });

  const serverIsMoving =
    (server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0) ||
    (server.activeTask === null && server.taskQueue.length > 0);
  const serverLastWp = server.waypoints[server.waypoints.length - 1];
  const serverIsCleaning = server.activeTask?.type === 'BUS' && server.taskWaitSec > 0;
  const serverIsTakingPhoto = server.cameraFlashSec > 0;

  // Include server.x, server.y, server.direction so animated 2D SVG server glides at 60fps
  const dioramaServerActor = useMemo<DioramaServerActorState>(
    () => ({
      x: server.x,
      y: server.y,
      direction: server.direction,
      isMoving: serverIsMoving,
      targetX: serverLastWp?.x ?? null,
      targetY: serverLastWp?.y ?? null,
      waypoints: server.waypoints,
      heldTrays: server.heldTrays,
      carryingDrink: server.carryingDrink,
      carryingDessert: server.carryingDessert,
      carryingTapas: server.carryingTapas,
      isCleaning: serverIsCleaning,
      isTakingPhoto: serverIsTakingPhoto,
      activeTask: server.activeTask,
      taskQueue: server.taskQueue,
      taskWaitSec: server.taskWaitSec,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      server.x,
      server.y,
      server.direction,
      serverIsMoving,
      serverLastWp?.x,
      serverLastWp?.y,
      server.heldTrays,
      server.carryingDrink,
      server.carryingDessert,
      server.carryingTapas,
      serverIsCleaning,
      serverIsTakingPhoto,
      server.activeTask?.type,
      server.taskQueue.length,
    ]
  );

  const activeDrag = dragCtrl.dragState;
  const hoveredSlotIndex =
    activeDrag?.type === 'PARTY' && activeDrag.hoveredTableIdx !== null
      ? activeDrag.hoveredTableIdx
      : dragCtrl.hoveredHit?.kind === 'TABLE'
      ? resolveBarLeadSlotIndex(slots, dragCtrl.hoveredHit.slot.slotIndex)
      : null;

  const selectedTrayTicket = selectedTrayId
    ? passSlots.find((t) => t && t.id === selectedTrayId) ?? null
    : null;
  const introDiffEntriesBySlot = useMemo(() => {
    const map: Record<number, 'SAME' | 'ADDED' | 'UPGRADED' | 'RESIZED'> = {};
    if (floorDiff?.entries) {
      floorDiff.entries.forEach((entry) => {
        map[entry.slotIndex] = entry.status;
      });
    }
    return map;
  }, [floorDiff]);
  const dropHighlight: TableDropHighlightInfo = {
    activeDragType: activeDrag?.type ?? null,
    dragPartySize: activeDrag?.type === 'PARTY' ? activeDrag.party.size : 0,
    dragTraySlotIndex: activeDrag?.type === 'TRAY' ? activeDrag.ticket.slotIndex : null,
    isTrayForPackaging:
      activeDrag?.type === 'TRAY' && activeDrag.ticket.targetType === 'PACKAGING',
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
    isStylistArmed,
    serverCarryingDessert: server.carryingDessert,
    serverCarryingTapas: server.carryingTapas,
    heldTraySlotIndices: server.heldTrays
      .filter((t) => t.targetType !== 'PACKAGING')
      .map((t) => t.slotIndex),
    selectedTraySlotIndex:
      selectedTrayTicket && selectedTrayTicket.targetType !== 'PACKAGING'
        ? selectedTrayTicket.slotIndex
        : null,
    isStartingPeriod,
    tableEditorMode,
    introDiff: isStartingPeriod
      ? {
          isOldStartingPhase: upgradeFlags.isOldStartingPhase,
          didFurnitureUpgrade: upgradeFlags.didFurnitureUpgrade,
          entriesBySlot: introDiffEntriesBySlot,
        }
      : undefined,
  };

  const sceneSnapshotRef = useRef<World1LiveSceneSnapshot>({
    slots: upgradeFlags.displaySlots,
    waitingQueue,
    waitingSlotY: roomCoords.waitingSlotY,
    server,
    chef,
    passSlots,
    selectedSlotIndex,
    hoveredSlotIndex,
    selectedTrayId,
    isFurnitureUpgraded: upgradeFlags.isFurnitureUpgraded,
    isDecorUpgraded: upgradeFlags.isDecorUpgraded,
    forceStylizedTables,
    hasMoreCustomers,
    showAllStations,
    peopleMode,
    stylistAvailable: upgradeFlags.effectiveStylistAvailable,
    hasPodium: upgradeFlags.displayedHasPodium,
    hasDrinkCooler,
    hasDessertStand,
    hasTapasStand: upgradeFlags.displayedHasTapasStand,
    hasVinylPlayer: upgradeFlags.displayedHasVinylPlayer,
    hasPhoneOrders: upgradeFlags.displayedHasPhoneOrders,
    hasElectricityPanel: upgradeFlags.displayedHasElectricityPanel,
    podiumActiveSec,
    coolerReady,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
    vinylActiveSec,
    activePhoneCall,
    packagingSlot,
    electricityOutage,
    customizationExtra,
    dropHighlight,
    grabbedPartyId: activeDrag?.type === 'PARTY' ? activeDrag.party.id : null,
    hasIndoorPatio,
    patioWeather,
    awningExtendedSec,
    awningCooldownSec,
    isStylistArmed,
    isDraggingStylist: activeDrag?.type === 'STYLIST',
    isStartingPeriod,
    hoveredWaitingMember,
    hideActors: tableEditorMode,
  });

  sceneSnapshotRef.current = {
    slots: upgradeFlags.displaySlots,
    waitingQueue,
    waitingSlotY: roomCoords.waitingSlotY,
    server,
    chef,
    passSlots,
    selectedSlotIndex,
    hoveredSlotIndex,
    selectedTrayId,
    isFurnitureUpgraded: upgradeFlags.isFurnitureUpgraded,
    isDecorUpgraded: upgradeFlags.isDecorUpgraded,
    forceStylizedTables,
    hasMoreCustomers,
    showAllStations,
    peopleMode,
    stylistAvailable: upgradeFlags.effectiveStylistAvailable,
    hasPodium: upgradeFlags.displayedHasPodium,
    hasDrinkCooler,
    hasDessertStand,
    hasTapasStand: upgradeFlags.displayedHasTapasStand,
    hasVinylPlayer: upgradeFlags.displayedHasVinylPlayer,
    hasPhoneOrders: upgradeFlags.displayedHasPhoneOrders,
    hasElectricityPanel: upgradeFlags.displayedHasElectricityPanel,
    podiumActiveSec,
    coolerReady,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
    vinylActiveSec,
    activePhoneCall,
    packagingSlot,
    electricityOutage,
    customizationExtra,
    dropHighlight,
    grabbedPartyId: activeDrag?.type === 'PARTY' ? activeDrag.party.id : null,
    hasIndoorPatio,
    patioWeather,
    awningExtendedSec,
    awningCooldownSec,
    isStylistArmed,
    isDraggingStylist: activeDrag?.type === 'STYLIST',
    isStartingPeriod,
    hoveredWaitingMember,
    hideActors: false,
  };

  const waitingSlotYKey = roomCoords.waitingSlotY.join(',');
  const stableWaitingSlotY = useMemo(() => roomCoords.waitingSlotY, [waitingSlotYKey]);

  const { applyLockedViewBox } = useWorld1ThreeStage({
    worldNumber,
    bonusThemeId,
    roomSize,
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
  });

  const viewBox = useWorld1LockedPanLoop({
    stageRef,
    svgRef,
    projectorRef,
    dragStateRef: dragCtrl.dragStateRef,
    stageSize,
    followServerMode,
    allowOrbitInspect,
    roomSize,
    roomLayoutRev,
    disablePan: tableEditorMode,
    serverX: server.x,
    serverY: server.y,
    hasElectricityPanel,
    electricityOutage,
    updatePanelAnchorRef,
    applyLockedViewBox,
  });

  useLayoutEffect(() => {
    if (!onPanelAnchorChange) return;
    if (!hasElectricityPanel || !electricityOutage) {
      updatePanelAnchorRef.current = null;
      onPanelAnchorChange(null);
      return;
    }
    const updateAnchor = () => {
      const svg = svgRef.current;
      const proj = projectorRef.current;
      if (!svg || !proj) return;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const panelElevY =
        dioramaTheme.layoutMode === 'OPEN_AIR'
          ? DIORAMA_3D_ELEVATIONS.BREAKER_OPEN_AIR_Y
          : DIORAMA_3D_ELEVATIONS.BREAKER_INDOOR_Y;
      const panelProj = proj.projectPoint3D
        ? proj.projectPoint3D(roomCoords.panelX, roomCoords.panelY, panelElevY, 'STANDARD')
        : proj.projectFloor(roomCoords.panelX, roomCoords.panelY, 'STANDARD');
      const pt = svg.createSVGPoint();
      pt.x = panelProj.x;
      pt.y = panelProj.y;
      const t = pt.matrixTransform(ctm);
      onPanelAnchorChange({ x: t.x, y: t.y, scale: (ctm.a || 1) * panelProj.scale });
    };
    updatePanelAnchorRef.current = updateAnchor;
    updateAnchor();
    window.addEventListener('resize', updateAnchor);
    return () => {
      updatePanelAnchorRef.current = null;
      window.removeEventListener('resize', updateAnchor);
    };
  }, [
    hasElectricityPanel,
    electricityOutage,
    onPanelAnchorChange,
    roomCoords.panelX,
    roomCoords.panelY,
    dioramaTheme.layoutMode,
    projectionRev,
  ]);

  const handleSelectTable = useCallback((slot: TableSlot) => onClickTable(slot.slotIndex), [onClickTable]);
  const handleClickPass = useCallback((passIdx: number) => onClickPassSlot?.(passIdx), [onClickPassSlot]);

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
      <svg
        ref={svgRef}
        viewBox={viewBox}
        preserveAspectRatio="none"
        onPointerMove={(e) => {
          if (editorDrag.handleSvgPointerMove(e)) return;
          if (allowOrbitInspect || tableEditorMode || (!dragCtrl.pendingDragRef.current && !dragCtrl.dragStateRef.current)) return;
          dragCtrl.handlePointerMoveEvent(e.pointerId, e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (editorDrag.handleSvgPointerEnd(e)) return;
          if (allowOrbitInspect || tableEditorMode || (!dragCtrl.pendingDragRef.current && !dragCtrl.dragStateRef.current)) return;
          dragCtrl.handlePointerEndEvent(e.pointerId, e.clientX, e.clientY, false);
        }}
        onPointerCancel={(e) => {
          if (editorDrag.handleSvgPointerEnd(e)) return;
          if (allowOrbitInspect || tableEditorMode || (!dragCtrl.pendingDragRef.current && !dragCtrl.dragStateRef.current)) return;
          dragCtrl.handlePointerEndEvent(e.pointerId, e.clientX, e.clientY, true);
        }}
        onClick={(e) => {
          if (allowOrbitInspect) return;
          if (tableEditorMode) {
            onEditorSelectTarget?.(null);
            return;
          }
          if (suppressNextSvgClickRef.current) {
            suppressNextSvgClickRef.current = false;
            return;
          }
          if (isStartingPeriod) {
            onSkipStartingPeriod?.();
            return;
          }
          if (onClickFloor) {
            const coords = clientToCanonCoords(e.clientX, e.clientY);
            onClickFloor(coords.x, coords.y);
          }
        }}
        className={`absolute inset-0 w-full h-full touch-none select-none ${
          allowOrbitInspect && !tableEditorMode ? 'pointer-events-none' : 'pointer-events-auto'
        } ${
          dragCtrl.dragState || editorDrag.isDraggingEditorTarget
            ? 'cursor-grabbing'
            : allowOrbitInspect && tableEditorMode
            ? 'cursor-grab'
            : isStartingPeriod
            ? 'cursor-pointer'
            : ''
        }`}
      >
        <FloorSharedSvgDefs
          variant="DIORAMA"
          skyTop={worldTheme.skyTop}
          skyBottom={worldTheme.skyBottom}
          accentGlow={dioramaTheme.exterior.accentGlow}
        />
        <DioramaPerspectiveSceneSVG
          theme={dioramaTheme}
          roomSize={roomSize}
          roomLayoutRev={projectionRev + roomLayoutRev * 1000}
          slots={upgradeFlags.displaySlots}
          waitingQueue={waitingQueue}
          waitingSlotY={roomCoords.waitingSlotY}
          server={dioramaServerActor}
          showDemoGuests={false}
          showAllStations={showAllStations}
          isFurnitureUpgraded={upgradeFlags.isFurnitureUpgraded}
          isDecorUpgraded={upgradeFlags.isDecorUpgraded}
          isFloorUpgraded={upgradeFlags.isFloorUpgraded}
          isCarpetUpgraded={upgradeFlags.isCarpetUpgraded}
          tallWall={true}
          hideFloorAndCarpets={true}
          hide3DProps={true}
          hideSvgPeople={true}
          tablePerspective={true}
          hasMoreCustomers={hasMoreCustomers}
          hasDrinkCooler={showAllStations || hasDrinkCooler}
          hasPodium={showAllStations || upgradeFlags.displayedHasPodium}
          hasDessertStand={showAllStations || hasDessertStand}
          hasTapasStand={showAllStations || upgradeFlags.displayedHasTapasStand}
          hasVinylPlayer={showAllStations || upgradeFlags.displayedHasVinylPlayer}
          hasPhoneOrders={showAllStations || upgradeFlags.displayedHasPhoneOrders}
          hasElectricityPanel={showAllStations || upgradeFlags.displayedHasElectricityPanel}
          isStartingPeriod={isStartingPeriod}
          isOldStartingPhase={upgradeFlags.isOldStartingPhase}
          showingPrevLayout={upgradeFlags.showingPrevLayout}
          floorDiff={floorDiff}
          playtestMode={false}
          chef={chef}
          passSlots={passSlots}
          activePhoneCall={activePhoneCall}
          packagingSlot={packagingSlot}
          electricityOutage={electricityOutage}
          coolerReady={coolerReady}
          coolerCooldownProgress={coolerCooldownProgress}
          isDrinkArmed={isDrinkArmed}
          isDessertArmed={isDessertArmed}
          isTapasArmed={isTapasArmed}
          isStylistArmed={isStylistArmed}
          stylistAvailable={showAllStations || upgradeFlags.effectiveStylistAvailable}
          podiumReady={podiumReady}
          podiumCooldownProgress={podiumCooldownProgress}
          podiumActiveSec={podiumActiveSec}
          vinylUsesRemaining={vinylUsesRemaining}
          vinylActiveSec={vinylActiveSec}
          vinylCooldownSec={vinylCooldownSec}
          hasIndoorPatio={hasIndoorPatio}
          patioWeather={patioWeather}
          awningExtendedSec={awningExtendedSec}
          awningCooldownSec={awningCooldownSec}
          selectedSlotIndex={selectedSlotIndex}
          selectedTrayId={selectedTrayId}
          actionChain={actionChain}
          quizComboBurst={quizComboBurst}
          hoverSeatSparkles={dragCtrl.hoverSeatSparkles}
          wrongTableHints={dragCtrl.wrongTableHints}
          floorTapRing={floorTapRing}
          dragState={dragCtrl.dragState}
          hoveredHit={dragCtrl.hoveredHit}
          hoveredWaitingMember={hoveredWaitingMember}
          setHoveredWaitingMember={setHoveredWaitingMember}
          baseFloatingPopups={floatingPopups}
          baseSmokePuffs={smokePuffs}
          startPartyPointerDown={dragCtrl.startPartyPointerDown}
          startTrayPointerDown={dragCtrl.startTrayPointerDown}
          startDrinkPointerDown={dragCtrl.startDrinkPointerDown}
          startDessertPointerDown={dragCtrl.startDessertPointerDown}
          startTapasPointerDown={dragCtrl.startTapasPointerDown}
          startStylistPointerDown={dragCtrl.startStylistPointerDown}
          onSelectTable={handleSelectTable}
          onClickPassSlot={handleClickPass}
          onClickCooler={onClickCoolerStation}
          onClickDessert={onClickDessertStation}
          onClickTapas={onClickTapasStation}
          onClickVinyl={onUseVinyl}
          onClickAwning={onUseAwning}
          onClickPodium={onUsePodium}
          onClickPhone={onClickPhone}
          onClickPackaging={onClickPackagingTable}
          onClickStylist={onToggleStylistArmed}
          onClickBreakerPanel={onClickElectricityPanel}
        />
        {tableEditorMode && (
          <DioramaTableEditorOverlaySVG
            theme={dioramaTheme}
            roomSize={roomSize}
            customShape={customizationExtra?.roomShape ?? null}
            isFloorUpgraded={upgradeFlags.isFloorUpgraded}
            isDecorUpgraded={upgradeFlags.isDecorUpgraded}
            isExperimental={dioramaTheme.kind === 'EXPERIMENTAL'}
            roomLayoutRev={projectionRev + roomLayoutRev * 1000}
            customizationRev={customizationRev}
            slots={upgradeFlags.displaySlots}
            editorSelection={editorSelection}
            validationBySlot={editorValidationBySlot}
            snapGrid={editorSnapGrid}
            onStepRoomEdge={onStepRoomEdge}
            onEditorTargetPointerDown={editorDrag.handleTargetPointerDown}
          />
        )}
      </svg>
    </div>
  );
};
