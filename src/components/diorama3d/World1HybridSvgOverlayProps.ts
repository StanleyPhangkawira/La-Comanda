import React from 'react';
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
  TableSlot,
} from '../../types/game';
import type { FloatingTipPopup, SmokePuffParticle } from '../../engine/floatingPopups';
import type { LevelFloorDiffSummary } from '../../engine/tableProgression';
import type { FloorUpgradeVisualFlags } from '../floor/floorUpgradeVisualFlags';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import type { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import type { RoomEdge, RoomEditorTarget } from '../../utils/customRoomLayout';
import type { DeckEdgeSide } from '../../utils/editor/cozyContextRules';
import type { TableSlotValidation } from '../../utils/tableEditorLayout';
import type { DioramaPerspectiveSceneSVGProps } from '../diorama2d/scene/DioramaSceneProps';
import type { FloorSimStore } from '../../state/floorSimStore';
import type { RoomEditorInteractionStore } from '../../state/roomEditorInteractionStore';
import type { DragState } from '../floor/floorCoords';
import type {
  BuildBrushKind,
  RoomEditorToolMode,
} from '../diorama2d/viewer/editor/editorToolTypes';

export interface World1HybridSvgOverlayProps {
  floorSimStore?: FloorSimStore;
  drinkCooldownSec?: number;
  svgRef: React.RefObject<SVGSVGElement | null>;
  viewBox: string;
  allowOrbitInspect: boolean;
  tableEditorMode: boolean;
  isStartingPeriod: boolean;
  dioramaTheme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  projectionRev: number;
  roomLayoutRev: number;
  customizationRev: number;
  customShape: CustomRoomShape | null;
  hasMoreCustomers: boolean;
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  dioramaServerActor: DioramaPerspectiveSceneSVGProps['server'];
  showAllStations: boolean;
  upgradeFlags: FloorUpgradeVisualFlags;
  floorDiff?: LevelFloorDiffSummary | null;
  chef: ChefWorkerState;
  passSlots: Array<CookingTicket | null>;
  activePhoneCall: ActivePhoneCall | null;
  packagingSlot: PackagingOrderState | null;
  hasDrinkCooler: boolean;
  coolerReady: boolean;
  coolerCooldownProgress: number;
  hasDessertStand: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  podiumReady: boolean;
  podiumCooldownProgress: number;
  podiumActiveSec: number;
  vinylUsesRemaining: number;
  vinylActiveSec: number;
  vinylCooldownSec: number;
  hasIndoorPatio: boolean;
  patioWeather: PatioWeatherState;
  awningExtendedSec: number;
  awningCooldownSec: number;
  electricityOutage: boolean;
  selectedSlotIndex: number | null;
  selectedTrayId: string | null;
  actionChain: { type: ChainActionType | null; count: number; visibleSec: number };
  quizComboBurst: QuizComboBurst | null;
  hoverSeatSparkles: DioramaPerspectiveSceneSVGProps['hoverSeatSparkles'];
  wrongTableHints: DioramaPerspectiveSceneSVGProps['wrongTableHints'];
  floorTapRing: FloorTapRing | null;
  dragState: DragState | null;
  dragStateRef: React.RefObject<DragState | null>;
  pendingDragRef: React.RefObject<unknown>;
  suppressNextSvgClickRef: React.RefObject<boolean>;
  hoveredHit: DioramaPerspectiveSceneSVGProps['hoveredHit'];
  hoveredWaitingMember: { partyId: string; memberIdx: number } | null;
  setHoveredWaitingMember: NonNullable<DioramaPerspectiveSceneSVGProps['setHoveredWaitingMember']>;
  floatingPopups: FloatingTipPopup[];
  smokePuffs: SmokePuffParticle[];
  isDraggingEditorTarget: boolean;
  handleEditorPointerMove: (e: React.PointerEvent) => boolean;
  handleEditorPointerEnd: (e: React.PointerEvent) => boolean;
  handleEditorPointerLeave?: () => void;
  handleEditorFloorPointerDown?: (e: React.PointerEvent) => boolean;
  handleEditorTargetPointerDown: (
    e: React.PointerEvent,
    target: RoomEditorTarget,
    originX: number,
    originY: number
  ) => void;
  handleEditorStretchTableStart?: (
    e: React.PointerEvent,
    slotIndex: number,
    originX: number,
    originY: number,
    currentCapacity: number
  ) => void;
  handleDeckEdgeStart?: (e: React.PointerEvent, zoneId: string, edge: DeckEdgeSide) => void;
  handleDeckHeightStart?: (e: React.PointerEvent, zoneId: string) => void;
  editorToolMode?: RoomEditorToolMode;
  activeBuildBrush?: BuildBrushKind;
  editorInteractionStore?: RoomEditorInteractionStore;
  hoveredTargetKey?: string | null;
  onEditorHoverTarget?: (
    target: RoomEditorTarget | null,
    label: string | null,
    clientX?: number,
    clientY?: number
  ) => void;
  handleDragMove: (pointerId: number, clientX: number, clientY: number) => void;
  handleDragEnd: (pointerId: number, clientX: number, clientY: number, cancelled: boolean) => void;
  startPartyPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startPartyPointerDown']>;
  startTrayPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startTrayPointerDown']>;
  startDrinkPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startDrinkPointerDown']>;
  startDessertPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startDessertPointerDown']>;
  startTapasPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startTapasPointerDown']>;
  startStylistPointerDown: NonNullable<DioramaPerspectiveSceneSVGProps['startStylistPointerDown']>;
  onSelectTable: (slot: TableSlot) => void;
  onClickPassSlot: (passIdx: number) => void;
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
  onClickFloor?: (svgX: number, svgY: number, targetElevationY?: number) => void;
  onSkipStartingPeriod?: () => void;
  clientToCanonCoords: (clientX: number, clientY: number) => { x: number; y: number };
  raycastGameplaySurfaceAtClient?: (
    clientX: number,
    clientY: number
  ) => { canonX: number; canonY: number; elevationY: number } | null;
  editorSelection: RoomEditorTarget | null;
  editorValidationBySlot?: Record<number, TableSlotValidation>;
  editorSnapGrid: boolean;
  onEditorSelectTarget?: (target: RoomEditorTarget | null) => void;
  consumeEditorHandledClick?: () => boolean;
  onStepRoomEdge?: (edge: RoomEdge, delta: number) => void;
}
