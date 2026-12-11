import * as THREE from 'three';
import {
  ActivePhoneCall,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  PackagingOrderState,
  PatioWeatherState,
  ServerWorkerState,
  TableSlot,
  WorkerOutfitId,
} from '../../../types/game';
import { Diorama2DThemeId } from '../../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import type { FloorSimStore } from '../../../state/floorSimStore';
import type { RoomEditorInteractionStore } from '../../../state/roomEditorInteractionStore';
import type { World1UnlitMaterialPool } from '../world1LightingAndMats';
import type { World1RoomBuildResult } from '../world1RoomBuilder';
import type { World1FloorZones3DHandle } from '../world1FloorZones3D';
import type { World1ArchPropsHandle } from '../world1ArchPropsBuilder';
import type { TableDropHighlightInfo, World1TablesManagerHandle } from '../world1TablesBuilder';
import type { World1StationsHandle } from '../world1StationsBuilder';
import type { World1People3DHandle } from '../world1People3DSync';
import type { World1People2DBillboardsHandle } from '../world1People2DBillboards';
import type { World1CustomPropsAndElevationsHandle } from '../world1CustomPropsAndElevations';
import type { World1StairsManagerHandle } from '../world1StairsMeshBuilder';
import type { World1FencesManagerHandle } from '../world1FencesBuilder';
import type { World1ShadowCatcherHandle } from '../world1ShadowCatcher3D';
import type { World11PatioAndAwningHandle } from '../world11PatioAndAwning3D';
import type { EditorGhostPreview3DHandle, EditorGhostPreviewOptions } from '../editor/ghostPreview3D';
import type { EditorTactileFx3DHandle } from '../editor/editorTactileFx3D';
import type { EditorShapeOutline3DHandle } from '../editor/editorShapeOutline3D';
import type { EditorHoverArrows3DHandle } from '../editor/editorHoverArrows3D';
import type {
  ThreeEditorPickResult,
  ThreeEditorWallHit,
} from '../editor/threeEditorRaycaster';
import type { EditorSurfaceSnapResult } from '../editor/surfaceRaycastSnap';
import type { DragState } from '../../floor/floorCoords';
import type {
  EditorDragGuides,
  EditorTactileFxEvent,
} from '../../diorama2d/viewer/editor/editorToolTypes';

export interface World1LiveSceneSnapshot {
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: ServerWorkerState;
  chef?: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  selectedSlotIndex: number | null;
  hoveredSlotIndex: number | null;
  selectedTrayId: string | null;
  isFurnitureUpgraded: boolean;
  isDecorUpgraded: boolean;
  decorTier?: number;
  forceStylizedTables?: boolean;
  hasMoreCustomers: boolean;
  showAllStations: boolean;
  peopleMode: '2D' | '3D';
  stylistAvailable: boolean;
  hasPodium: boolean;
  hasDrinkCooler: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer: boolean;
  hasPhoneOrders: boolean;
  hasElectricityPanel: boolean;
  podiumActiveSec: number;
  coolerReady: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  vinylActiveSec: number;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  electricityOutage: boolean;
  customizationExtra?: RoomCustomizationExtra | null;
  dropHighlight?: TableDropHighlightInfo;
  activeDrag?: DragState | null;
  grabbedPartyId?: string | null;
  hasIndoorPatio?: boolean;
  patioWeather?: PatioWeatherState;
  awningExtendedSec?: number;
  awningCooldownSec?: number;
  isStylistArmed?: boolean;
  isDraggingStylist?: boolean;
  isStartingPeriod?: boolean;
  showingPrevLayout?: boolean;
  hoveredWaitingMember?: { partyId: string; memberIdx: number } | null;
  hideActors?: boolean;
  editorGhost?: EditorGhostPreviewOptions | null;
  editorTactileFx?: EditorTactileFxEvent | null;
  editorDragGuides?: EditorDragGuides | null;
  tableEditorMode?: boolean;
}

export interface UseWorld1ThreeStageOptions {
  floorSimStore?: FloorSimStore;
  editorInteractionStore?: RoomEditorInteractionStore;
  worldNumber: number;
  bonusThemeId?: Diorama2DThemeId | null;
  roomSize?: DioramaRoomSize;
  customRoomLayout?: CustomRoomLayout | null;
  roomLayoutRev?: number;
  customizationExtra?: RoomCustomizationExtra | null;
  customizationRev?: number;
  canvasMountRef: React.RefObject<HTMLDivElement | null>;
  orbitCameraRef: React.RefObject<THREE.PerspectiveCamera>;
  sceneSnapshotRef: React.RefObject<World1LiveSceneSnapshot>;
  stageSize: { width: number; height: number };
  allowOrbitInspect: boolean;
  tableEditorMode?: boolean;
  stylizedPbrPrototype?: boolean;
  experimentalWorldMode?: boolean;
  workerOutfitId?: WorkerOutfitId;
  resetCameraSignal: number;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  isDecorUpgraded: boolean;
  waitingSlotY?: readonly number[];
  onOrbitCameraChange: () => void;
  onOrbitDragStateChange?: (orbiting: boolean) => void;
  onRequestEnableOrbit?: () => void;
}

export interface World1ThreeStageHandle {
  applyLockedViewBox: (vx: number, vy: number, vbW: number, vbH: number) => void;
  pickEditorTargetAtClient: (
    clientX: number,
    clientY: number,
    opts?: { allowWallPanels?: boolean }
  ) => ThreeEditorPickResult | null;
  raycastSurfaceAtClient: (
    clientX: number,
    clientY: number,
    snapGrid: boolean,
    gameplayMode?: boolean
  ) => EditorSurfaceSnapResult | null;
  raycastWallAtClient: (clientX: number, clientY: number) => ThreeEditorWallHit | null;
  raycastPlaneAtClient: (
    clientX: number,
    clientY: number,
    elevationY: number
  ) => { x: number; y: number } | null;
  getActiveCameraAndRect: () => { camera: THREE.Camera; rect: DOMRect } | null;
}

export interface ActiveStageHandles {
  mats: World1UnlitMaterialPool | null;
  room: World1RoomBuildResult | null;
  floorZones: World1FloorZones3DHandle | null;
  archProps: World1ArchPropsHandle | null;
  tablesMgr: World1TablesManagerHandle | null;
  customExtrasMgr: World1CustomPropsAndElevationsHandle | null;
  stairsMgr?: World1StairsManagerHandle | null;
  fencesMgr?: World1FencesManagerHandle | null;
  shadowCatcherMgr?: World1ShadowCatcherHandle | null;
  stationsMgr: World1StationsHandle | null;
  patioAwningMgr: World11PatioAndAwningHandle | null;
  people3DMgr: World1People3DHandle | null;
  people2DMgr: World1People2DBillboardsHandle | null;
  ghostPreviewMgr?: EditorGhostPreview3DHandle | null;
  tactileFxMgr?: EditorTactileFx3DHandle | null;
  shapeOutlineMgr?: EditorShapeOutline3DHandle | null;
  hoverArrowsMgr?: EditorHoverArrows3DHandle | null;
}

export const IS_SOFTWARE_GL = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();
