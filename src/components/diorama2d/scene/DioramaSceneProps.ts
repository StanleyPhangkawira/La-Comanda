import React from 'react';
import {
  ActivePhoneCall,
  BistroColor,
  ChainActionType,
  ChefWorkerState,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  PatioWeatherState,
  QuizComboBurst,
  ServerDirection,
  TableSlot,
} from '../../../types/game';
import { LevelFloorDiffSummary } from '../../../engine/tableProgression';
import { FloatingTipPopup, SmokePuffParticle } from '../../../engine/floatingPopups';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { DioramaRoomSize } from '../dioramaPerspective';
import { TableSlotValidation } from '../../../utils/tableEditorLayout';
import { RoomEditorTarget } from '../../../utils/customRoomLayout';
import { DragState, DropHitTarget } from '../../floor/floorCoords';
import {
  DioramaFloatingPopup,
  DioramaServerActorState,
  DioramaSmokePuff,
} from './dioramaStationCoords';
import { HoverSeatSparkle, WrongTableHint } from '../../../hooks/dragFeedbackHelpers';

export type {
  DioramaFloatingPopup,
  DioramaServerActorState,
  DioramaSmokePuff,
};

export interface DioramaPerspectiveSceneSVGProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  roomLayoutRev?: number;
  customizationRev?: number;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: DioramaServerActorState;
  showDemoGuests: boolean;
  showAllStations: boolean;
  isFurnitureUpgraded: boolean;
  isDecorUpgraded: boolean;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  tallWall?: boolean;
  blackoutBg?: boolean;
  customBgUrl?: string | null;
  hideFloorAndCarpets?: boolean;
  hide3DProps?: boolean;
  hideSvgPeople?: boolean;
  hideHighFreqInScene?: boolean;
  tablePerspective?: boolean;
  aiScreenshotMode?: boolean;
  aiShowZoneLabels?: boolean;
  // Playtest Whole Room Editor mode
  tableEditorMode?: boolean;
  editorSelection?: RoomEditorTarget | null;
  editorDraggingTarget?: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  editorSnapGrid?: boolean;
  onEditorTargetPointerDown?: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  // Optional per-station visibility (defaults to showAllStations for Inspect mode)
  hasMoreCustomers?: boolean;
  hasDrinkCooler?: boolean;
  hasPodium?: boolean;
  hasDessertStand?: boolean;
  hasTapasStand?: boolean;
  hasVinylPlayer?: boolean;
  hasPhoneOrders?: boolean;
  hasElectricityPanel?: boolean;
  // Starting period / upgrade highlight flags
  isStartingPeriod?: boolean;
  isOldStartingPhase?: boolean;
  showingPrevLayout?: boolean;
  floorDiff?: LevelFloorDiffSummary | null;
  didFurnitureUpgrade?: boolean;
  didDecorUpgrade?: boolean;
  didFloorUpgrade?: boolean;
  didCarpetUpgrade?: boolean;
  didPodiumUnlock?: boolean;
  didVinylUnlock?: boolean;
  didStylistUnlock?: boolean;
  didTapasUnlock?: boolean;
  didPanelUnlock?: boolean;
  didPhoneUnlock?: boolean;
  // Live gameplay state
  playtestMode?: boolean;
  chef?: ChefWorkerState;
  passSlots?: Array<CookingTicket | null>;
  activePhoneCall?: ActivePhoneCall | null;
  packagingSlot?: PackagingOrderState | null;
  electricityOutage?: boolean;
  coolerReady?: boolean;
  coolerCooldownProgress?: number;
  isDrinkArmed?: boolean;
  isDessertArmed?: boolean;
  isTapasArmed?: boolean;
  isStylistArmed?: boolean;
  stylistAvailable?: boolean;
  podiumReady?: boolean;
  podiumCooldownProgress?: number;
  podiumActiveSec?: number;
  vinylUsesRemaining?: number;
  vinylActiveSec?: number;
  vinylCooldownSec?: number;
  hasIndoorPatio?: boolean;
  patioWeather?: PatioWeatherState;
  awningExtendedSec?: number;
  awningCooldownSec?: number;
  selectedSlotIndex?: number | null;
  selectedTrayId?: string | null;
  selectedWaitingPartyId?: string | null;
  selectedWaitingPartyColor?: BistroColor | null;
  selectedPartySize?: number | null;
  cleaningSlotIndex?: number | null;
  cleaningProgress?: number;
  actionChain?: { type: ChainActionType | null; count: number; visibleSec: number };
  quizComboBurst?: QuizComboBurst | null;
  hoverSeatSparkles?: HoverSeatSparkle[];
  wrongTableHints?: WrongTableHint[];
  floorTapRing?: FloorTapRing | null;
  // Base-game drag-and-drop & hover state
  dragState?: DragState | null;
  hoveredHit?: DropHitTarget;
  hoveredWaitingMember?: { partyId: string; memberIdx: number } | null;
  setHoveredWaitingMember?: React.Dispatch<
    React.SetStateAction<{ partyId: string; memberIdx: number } | null>
  >;
  // Base-game popups & puffs (canonical floor coords, projected inside scene)
  baseFloatingPopups?: FloatingTipPopup[];
  baseSmokePuffs?: SmokePuffParticle[];
  // Legacy Inspect popups & puffs
  floatingPopups?: DioramaFloatingPopup[];
  smokePuffs?: DioramaSmokePuff[];
  // Drag starters (base-game pointer mechanics)
  startPartyPointerDown?: (e: React.PointerEvent, party: CustomerParty) => void;
  startTrayPointerDown?: (e: React.PointerEvent, ticket: CookingTicket) => void;
  startDrinkPointerDown?: (e: React.PointerEvent) => void;
  startDessertPointerDown?: (e: React.PointerEvent) => void;
  startTapasPointerDown?: (e: React.PointerEvent) => void;
  startStylistPointerDown?: (e: React.PointerEvent) => void;
  // Interactive click callbacks
  onSelectWalkTarget?: (canonX: number, canonY: number, arrivalFacing?: ServerDirection) => void;
  onSelectTable?: (slot: TableSlot) => void;
  onSelectWaitingParty?: (party: CustomerParty) => void;
  onClickPassSlot?: (passIdx: number, ticket: CookingTicket | null) => void;
  onClickCooler?: () => void;
  onClickDessert?: () => void;
  onClickTapas?: () => void;
  onClickVinyl?: () => void;
  onClickAwning?: () => void;
  onClickPodium?: () => void;
  onClickPhone?: () => void;
  onClickPackaging?: () => void;
  onClickStylist?: () => void;
  onClickBreakerPanel?: () => void;
}
