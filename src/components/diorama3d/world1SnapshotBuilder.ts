import {
  ActivePhoneCall,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  PackagingOrderState,
  PatioWeatherState,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import { LevelFloorDiffSummary } from '../../engine/tableProgression';
import { resolveBarLeadSlotIndex } from '../../engine/counterBarLogic';
import { FloorUpgradeVisualFlags } from '../floor/floorUpgradeVisualFlags';
import { DragState, DropHitTarget } from '../floor/floorCoords';
import { DioramaServerActorState } from '../diorama2d/DioramaPerspectiveSceneSVG';
import { RoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import type { RoomEditorTarget, CustomRoomLayout } from '../../utils/customRoomLayout';
import type { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { TableDropHighlightInfo } from './world1TablesBuilder';
import type { World1LiveSceneSnapshot } from './useWorld1ThreeStage';
import type { EditorGhostPreviewOptions } from './editor/ghostPreview3D';
import type {
  EditorDragGuides,
  EditorTactileFxEvent,
} from '../diorama2d/viewer/editor/editorToolTypes';

/**
 * Derive the compact 2D/3D actor projection payload for the server worker.
 */
export function buildDioramaServerActor(server: ServerWorkerState): DioramaServerActorState {
  const serverIsMoving =
    (server.activeTask !== null && server.taskWaitSec <= 0 && server.waypoints.length > 0) ||
    (server.activeTask === null && server.taskQueue.length > 0);
  const serverLastWp = server.waypoints[server.waypoints.length - 1];
  const serverIsCleaning = server.activeTask?.type === 'BUS' && server.taskWaitSec > 0;
  const serverIsTakingPhoto = server.cameraFlashSec > 0;

  return {
    x: server.x,
    y: server.y,
    elevationY: server.elevationY ?? 0,
    direction: server.direction,
    isMoving: serverIsMoving,
    targetX: serverLastWp?.x ?? null,
    targetY: serverLastWp?.y ?? null,
    targetElevationY: serverLastWp?.elevationY ?? null,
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
  };
}

export interface SnapshotBuildInput {
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: ServerWorkerState;
  chef: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  activeDrag: DragState | null;
  hoveredHit: DropHitTarget;
  upgradeFlags: FloorUpgradeVisualFlags;
  floorDiff: LevelFloorDiffSummary | null;
  isStartingPeriod: boolean;
  tableEditorMode: boolean;
  forceStylizedTables: boolean;
  hasMoreCustomers: boolean;
  showAllStations: boolean;
  peopleMode: '2D' | '3D';
  hasDrinkCooler: boolean;
  hasDessertStand: boolean;
  podiumActiveSec: number;
  coolerReady: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  vinylActiveSec: number;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  electricityOutage: boolean;
  customizationExtra: RoomCustomizationExtra | null;
  hasIndoorPatio: boolean;
  patioWeather: PatioWeatherState;
  awningExtendedSec: number;
  awningCooldownSec: number;
  hoveredWaitingMember: { partyId: string; memberIdx: number } | null;
  editorSelection?: RoomEditorTarget | null;
  roomSize?: DioramaRoomSize;
  customRoomLayout?: CustomRoomLayout | null;
  editorGhostOverride?: EditorGhostPreviewOptions | null;
  editorTactileFx?: EditorTactileFxEvent | null;
  editorDragGuides?: EditorDragGuides | null;
  hideActors?: boolean;
}

/**
 * Build both hovered slot resolution and the Three.js live scene snapshot.
 */
export function buildWorld1SceneSnapshot(input: SnapshotBuildInput): World1LiveSceneSnapshot {
  const {
    slots,
    waitingQueue,
    waitingSlotY,
    server,
    chef,
    passSlots,
    selectedSlotIndex,
    selectedTrayId,
    activeDrag,
    hoveredHit,
    upgradeFlags,
    floorDiff,
    isStartingPeriod,
    tableEditorMode,
  } = input;

  const hoveredSlotIndex =
    activeDrag?.type === 'PARTY' && activeDrag.hoveredTableIdx !== null
      ? activeDrag.hoveredTableIdx
      : hoveredHit?.kind === 'TABLE'
      ? resolveBarLeadSlotIndex(slots, hoveredHit.slot.slotIndex)
      : null;

  const selectedTrayTicket = selectedTrayId
    ? passSlots.find((t) => t && t.id === selectedTrayId) ?? null
    : null;

  let introDiff: TableDropHighlightInfo['introDiff'];
  if (isStartingPeriod) {
    const entriesBySlot: Record<number, 'SAME' | 'ADDED' | 'UPGRADED' | 'RESIZED'> = {};
    if (floorDiff?.entries) {
      for (let i = 0; i < floorDiff.entries.length; i++) {
        const entry = floorDiff.entries[i];
        entriesBySlot[entry.slotIndex] = entry.status;
      }
    }
    introDiff = {
      isOldStartingPhase: upgradeFlags.isOldStartingPhase,
      didFurnitureUpgrade: upgradeFlags.didFurnitureUpgrade,
      entriesBySlot,
    };
  }

  const heldTraySlotIndices: number[] = [];
  for (let i = 0; i < server.heldTrays.length; i++) {
    const t = server.heldTrays[i];
    if (t.targetType !== 'PACKAGING') heldTraySlotIndices.push(t.slotIndex);
  }

  const dropHighlight: TableDropHighlightInfo = {
    activeDragType: activeDrag?.type ?? null,
    dragPartySize: activeDrag?.type === 'PARTY' ? activeDrag.party.size : 0,
    dragTraySlotIndex: activeDrag?.type === 'TRAY' ? activeDrag.ticket.slotIndex : null,
    isTrayForPackaging:
      activeDrag?.type === 'TRAY' && activeDrag.ticket.targetType === 'PACKAGING',
    isDrinkArmed: input.isDrinkArmed,
    isDessertArmed: input.isDessertArmed,
    isTapasArmed: input.isTapasArmed,
    isStylistArmed: input.isStylistArmed,
    serverCarryingDessert: server.carryingDessert,
    serverCarryingTapas: server.carryingTapas,
    heldTraySlotIndices,
    selectedTraySlotIndex:
      selectedTrayTicket && selectedTrayTicket.targetType !== 'PACKAGING'
        ? selectedTrayTicket.slotIndex
        : null,
    isStartingPeriod,
    tableEditorMode,
    introDiff,
  };

  return {
    slots: upgradeFlags.displaySlots,
    waitingQueue,
    waitingSlotY,
    server,
    chef,
    passSlots,
    selectedSlotIndex,
    hoveredSlotIndex,
    selectedTrayId,
    isFurnitureUpgraded: upgradeFlags.isFurnitureUpgraded,
    isDecorUpgraded: upgradeFlags.isDecorUpgraded,
    decorTier: upgradeFlags.isFloorUpgraded
      ? 4
      : upgradeFlags.isDecorUpgraded
      ? 3
      : upgradeFlags.isFurnitureUpgraded
      ? 2
      : upgradeFlags.isCarpetUpgraded
      ? 1
      : 0,
    forceStylizedTables: input.forceStylizedTables,
    hasMoreCustomers: input.hasMoreCustomers,
    showAllStations: input.showAllStations,
    peopleMode: input.peopleMode,
    stylistAvailable: upgradeFlags.effectiveStylistAvailable,
    hasPodium: upgradeFlags.displayedHasPodium,
    hasDrinkCooler: input.hasDrinkCooler,
    hasDessertStand: input.hasDessertStand,
    hasTapasStand: upgradeFlags.displayedHasTapasStand,
    hasVinylPlayer: upgradeFlags.displayedHasVinylPlayer,
    hasPhoneOrders: upgradeFlags.displayedHasPhoneOrders,
    hasElectricityPanel: upgradeFlags.displayedHasElectricityPanel,
    podiumActiveSec: input.podiumActiveSec,
    coolerReady: input.coolerReady,
    isDrinkArmed: input.isDrinkArmed,
    isDessertArmed: input.isDessertArmed,
    isTapasArmed: input.isTapasArmed,
    vinylActiveSec: input.vinylActiveSec,
    activePhoneCall: input.activePhoneCall,
    packagingSlot: input.packagingSlot,
    electricityOutage: input.electricityOutage,
    customizationExtra: input.customizationExtra,
    dropHighlight,
    activeDrag,
    grabbedPartyId: activeDrag?.type === 'PARTY' ? activeDrag.party.id : null,
    hasIndoorPatio: input.hasIndoorPatio,
    patioWeather: input.patioWeather,
    awningExtendedSec: input.awningExtendedSec,
    awningCooldownSec: input.awningCooldownSec,
    isStylistArmed: input.isStylistArmed,
    isDraggingStylist: activeDrag?.type === 'STYLIST',
    isStartingPeriod,
    showingPrevLayout: upgradeFlags.showingPrevLayout,
    hoveredWaitingMember: input.hoveredWaitingMember,
    hideActors: Boolean(input.hideActors),
    editorGhost: input.tableEditorMode
      ? input.editorGhostOverride ?? null
      : null,
    editorTactileFx: input.editorTactileFx ?? null,
    editorDragGuides: input.editorDragGuides ?? null,
    tableEditorMode: input.tableEditorMode,
  };
}
