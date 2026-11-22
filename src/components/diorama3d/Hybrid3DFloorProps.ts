import type { PanelScreenAnchor } from '../PowerOutageOverlay';
import type {
  ActivePhoneCall,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  PatioWeatherState,
  QuizComboBurst,
  SeatedCustomer,
  ServerWorkerState,
  TableSlot,
} from '../../types/game';
import type { LevelFloorDiffSummary } from '../../engine/tableProgression';
import type { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import type { DrinkTarget } from '../floor/floorCoords';
import type { Diorama2DThemeId } from '../diorama2d/diorama2dThemes';
import type { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { CustomRoomLayout, RoomEdge, RoomEditorTarget } from '../../utils/customRoomLayout';
import type { TableSlotValidation } from '../../utils/tableEditorLayout';
import type { RoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import type { FloorSimStore } from '../../state/floorSimStore';

/**
 * Standalone 3D-first shift floor contract (decoupled from retired `BistroFloorProps`).
 */
export interface FloorShiftBaseProps {
  floorSimStore?: FloorSimStore;
  drinkCooldownSec?: number;
  worldNumber?: number;
  levelNumber?: number;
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
  onClickFloor?: (svgX: number, svgY: number) => void;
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
  // Room Editor props (live 3D editing)
  tableEditorMode?: boolean;
  editorSelection?: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  editorSnapGrid?: boolean;
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  onEditorMoveTarget?: (target: RoomEditorTarget, x: number, y: number) => void;
  onStepRoomEdge?: (edge: RoomEdge, delta: number) => void;
}
