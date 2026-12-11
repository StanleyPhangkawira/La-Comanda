import React from 'react';
import {
  ActivePhoneCall,
  ChainActionType,
  CookingTicket,
  CustomerParty,
  FloorTapRing,
  PackagingOrderState,
  PatioWeatherState,
  QuizComboBurst,
  ServerDirection,
  TableSlot,
} from '../../../types/game';
import { FloatingTipPopup, SmokePuffParticle } from '../../../engine/floatingPopups';
import { Diorama2DThemeSpec } from '../diorama2dThemes';
import { DioramaRoomSize } from '../dioramaPerspective';
import { DragState, DropHitTarget } from '../../floor/floorCoords';
import { DioramaServerActorState } from './dioramaStationCoords';
import { HoverSeatSparkle, WrongTableHint } from '../../../hooks/dragFeedbackHelpers';

export type { DioramaServerActorState };

export interface DioramaPerspectiveSceneSVGProps {
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  roomLayoutRev?: number;
  slots: TableSlot[];
  waitingQueue: CustomerParty[];
  waitingSlotY: readonly number[];
  server: DioramaServerActorState;
  showAllStations: boolean;
  hideHighFreqInScene?: boolean;
  hide2DCharacterDragGhosts?: boolean;
  isMobileLayout?: boolean;
  tablePerspective?: boolean;
  hasDrinkCooler?: boolean;
  hasPodium?: boolean;
  hasDessertStand?: boolean;
  hasTapasStand?: boolean;
  hasVinylPlayer?: boolean;
  hasPhoneOrders?: boolean;
  hasElectricityPanel?: boolean;
  isStartingPeriod?: boolean;
  isOldStartingPhase?: boolean;
  showingPrevLayout?: boolean;
  didPanelUnlock?: boolean;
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
  cleaningSlotIndex?: number | null;
  cleaningProgress?: number;
  actionChain?: { type: ChainActionType | null; count: number; visibleSec: number };
  quizComboBurst?: QuizComboBurst | null;
  hoverSeatSparkles?: HoverSeatSparkle[];
  wrongTableHints?: WrongTableHint[];
  floorTapRing?: FloorTapRing | null;
  dragState?: DragState | null;
  hoveredHit?: DropHitTarget;
  setHoveredWaitingMember?: React.Dispatch<
    React.SetStateAction<{ partyId: string; memberIdx: number } | null>
  >;
  baseFloatingPopups?: FloatingTipPopup[];
  baseSmokePuffs?: SmokePuffParticle[];
  startPartyPointerDown?: (e: React.PointerEvent, party: CustomerParty) => void;
  startTrayPointerDown?: (e: React.PointerEvent, ticket: CookingTicket) => void;
  startDrinkPointerDown?: (e: React.PointerEvent) => void;
  startDessertPointerDown?: (e: React.PointerEvent) => void;
  startTapasPointerDown?: (e: React.PointerEvent) => void;
  startStylistPointerDown?: (e: React.PointerEvent) => void;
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
