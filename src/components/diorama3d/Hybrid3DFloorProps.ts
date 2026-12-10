import type { PanelScreenAnchor } from '../PowerOutageOverlay';
import type {
  ActivePhoneCall,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  InLevelUpgradeAction,
  PackagingOrderState,
  PatioWeatherState,
  QuizComboBurst,
  SeatedCustomer,
  ServerWorkerState,
  TableSlot,
  WorkerOutfitId,
} from '../../types/game';
import type { LevelFloorDiffSummary } from '../../engine/tableProgression';
import type { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import type { DrinkTarget } from '../floor/floorCoords';
import type { Diorama2DThemeId } from '../diorama2d/diorama2dThemes';
import type { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { CustomRoomLayout, RoomEdge, RoomEditorTarget } from '../../utils/customRoomLayout';
import type { TableSlotValidation } from '../../utils/tableEditorLayout';
import type {
  RoomCustomizationExtra,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import type { TableStretchTarget } from '../../utils/editor/counterBarEditorOps';
import type { FloorSimStore } from '../../state/floorSimStore';
import type { RoomEditorInteractionStore } from '../../state/roomEditorInteractionStore';
import type {
  BuildBrushKind,
  EditorDragGuides,
  EditorPaintDeckRect,
  EditorTactileFxEvent,
  RoomEditorToolMode,
} from '../diorama2d/viewer/editor/editorToolTypes';
import type { EditorGhostPreviewOptions } from './editor/ghostPreview3D';
import type {
  LiveDeckResizePayload,
  LiveDeckStartPayload,
} from './editor/editorDragSessionTypes';

/**
 * Standalone 3D-first shift floor contract (decoupled from retired `BistroFloorProps`).
 */
export interface FloorShiftBaseProps {
  floorSimStore?: FloorSimStore;
  drinkCooldownSec?: number;
  worldNumber?: number;
  levelNumber?: number;
  isCustomSession?: boolean;
  forceAllInLevelUpgrades?: boolean;
  workerOutfitId?: WorkerOutfitId;
  onPurchaseInLevelUpgrade?: (action: InLevelUpgradeAction) => void;
  hasMoreCustomers?: boolean;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  isDrinkArmed: boolean;
  server: ServerWorkerState;
  chef: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  actionChain: { type: ChainActionType | null; count: number; visibleSec: number };
  quizComboBurst?: QuizComboBurst | null;
  onSelectReadyTray: (ticketId: string | null) => void;
  onClickPassSlot?: (passSlotIndex: number) => void;
  onToggleDrinkArmed: () => void;
  onClickCoolerStation?: () => void;
  onSeatPartyImmediate: (
    partyId: string,
    slotIndex: number,
    overrideSlots?: Array<SeatedCustomer | null>
  ) => void;
  onClickTable: (slotIndex: number) => void;
  onClickFloor?: (svgX: number, svgY: number, targetElevationY?: number) => void;
  onDragServeTray: (ticketId: string, slotIndex: number) => void;
  hasDrinkCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number;
  onGiveDrink: (target: DrinkTarget) => void;
  hasPodium?: boolean;
  podiumReady?: boolean;
  podiumCooldownProgress?: number;
  podiumActiveSec?: number;
  onUsePodium?: () => void;
  hasDessertStand?: boolean;
  isDessertArmed?: boolean;
  onToggleDessertArmed?: () => void;
  onClickDessertStation?: () => void;
  onGiveDessert?: (slotIndex: number) => void;
  hasTapasStand?: boolean;
  isTapasArmed?: boolean;
  onToggleTapasArmed?: () => void;
  onClickTapasStation?: () => void;
  onGiveTapas?: (slotIndex: number) => void;
  hasVinylPlayer?: boolean;
  vinylUsesRemaining?: number;
  vinylActiveSec?: number;
  vinylCooldownSec?: number;
  onUseVinyl?: () => void;
  hasIndoorPatio?: boolean;
  patioWeather?: PatioWeatherState;
  awningExtendedSec?: number;
  awningCooldownSec?: number;
  onUseAwning?: () => void;
  stylistAvailable?: boolean;
  isStylistArmed?: boolean;
  onToggleStylistArmed?: () => void;
  onAssignStylist?: (slotIndex: number) => void;
  hasElectricityPanel?: boolean;
  electricityOutage?: boolean;
  onClickElectricityPanel?: () => void;
  onPanelAnchorChange?: (anchor: PanelScreenAnchor | null) => void;
  hasPhoneOrders?: boolean;
  activePhoneCall?: ActivePhoneCall | null;
  packagingSlot?: PackagingOrderState | null;
  floatingPopups: FloatingTipPopup[];
  smokePuffs?: SmokePuffParticle[];
  floorTapRing: FloorTapRing | null;
  onClickPhone?: () => void;
  onClickPackagingTable?: () => void;
  onDragServePackaging?: (ticketId: string) => void;
  startingPeriodSec?: number;
  floorDiff?: LevelFloorDiffSummary | null;
  onSkipStartingPeriod?: () => void;
  isMobileLayout?: boolean;
}

export interface World1Hybrid3DFloorProps extends FloorShiftBaseProps {
  bonusThemeId?: Diorama2DThemeId | null;
  roomSize?: DioramaRoomSize;
  customRoomLayout?: CustomRoomLayout | null;
  roomLayoutRev?: number;
  customizationExtra?: RoomCustomizationExtra | null;
  customizationRev?: number;
  forceStylizedTables?: boolean;
  allowOrbitInspect?: boolean;
  resetCameraSignal?: number;
  showAllStations?: boolean;
  peopleMode?: '2D' | '3D';
  // Room Editor props (live 3D Tiny Glade editing)
  tableEditorMode?: boolean;
  editorInteractionStore?: RoomEditorInteractionStore;
  editorSelection?: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  editorSnapGrid?: boolean;
  editorToolMode?: RoomEditorToolMode;
  activeBuildBrush?: BuildBrushKind;
  hoveredTargetKey?: string | null;
  editorGhostOverride?: EditorGhostPreviewOptions | null;
  editorTactileFx?: EditorTactileFxEvent | null;
  editorDragGuides?: EditorDragGuides | null;
  onOrbitDragStateChange?: (isOrbiting: boolean) => void;
  onRequestEnableOrbit?: () => void;
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorTargetTap?: (target: RoomEditorTarget, clientX: number, clientY: number) => void;
  onEditorTargetContextMenu?: (target: RoomEditorTarget, clientX: number, clientY: number) => void;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
  onEditorMoveTarget?: (
    target: RoomEditorTarget,
    x: number,
    y: number,
    opts?: { freeform?: boolean; isInitialDrag?: boolean; surfaceElevationY?: number }
  ) => void;
  onEditorTossTarget?: (target: RoomEditorTarget, rawX: number, rawY: number) => void;
  onEditorStretchTable?: (slotIndex: number, target: TableStretchTarget) => number | void;
  onEditorDragUndoGroupChange?: (active: boolean) => void;
  onEditorFloorHover?: (
    canonX: number,
    canonY: number,
    clientX: number,
    clientY: number,
    surfaceElevY?: number
  ) => void;
  onEditorFloorLeave?: () => void;
  onEditorBrushTapFloor?: (
    canonX: number,
    canonY: number,
    surfaceElevY?: number,
    clientX?: number,
    clientY?: number
  ) => void;
  onEditorBrushTapTarget?: (target: RoomEditorTarget, canonX: number, canonY: number) => void;
  onEditorPaintDeckUpdate?: (rect: EditorPaintDeckRect | null, commit: boolean) => void;
  onEditorLiveDeckStart?: (payload: LiveDeckStartPayload) => string | null;
  onEditorLiveDeckResize?: (payload: LiveDeckResizePayload) => void;
  onEditorUpdateDeckGeom?: (
    zoneId: string,
    patch: Partial<Pick<RoomElevationZone, 'x' | 'y' | 'w' | 'd' | 'elevation'>>,
    opts?: { coalesceUndo?: boolean; prevElevation?: number }
  ) => void;
  onEditorUpdatePropTransform?: (
    propId: string,
    patch: { rotation?: number; scale?: number; surfaceElevationY?: number },
    coalesceUndo?: boolean
  ) => void;
  onEditorUpdateStaircase?: (
    stairId: string,
    patch: { width?: number; run?: number; bottomY?: number; topY?: number; rotationY?: number },
    coalesceUndo?: boolean
  ) => void;
  onEditorSculptRoomCell?: (
    canonX: number,
    canonY: number,
    mode: 'ADD' | 'CARVE',
    coalesceUndo: boolean,
    elevationY?: number
  ) => boolean;
  onEditorDragGuidesChange?: (guides: EditorDragGuides | null) => void;
  onEditorAnchorScreenUpdate?: (screenX: number, screenY: number) => void;
  onStepRoomEdge?: (edge: RoomEdge, delta: number) => void;
  /** Toggle Step 1 Stylized PBR prototype (PBR materials, bevels, cozy lighting, AO & bloom). */
  stylizedPbrPrototype?: boolean;
  /** Toggle experimental redesigned world architecture & assets (Worlds 2-12). */
  experimentalWorldMode?: boolean;
  /** Hide actors (chef, server, customers) without enabling Room Editor gizmos. */
  hideActors?: boolean;
}
