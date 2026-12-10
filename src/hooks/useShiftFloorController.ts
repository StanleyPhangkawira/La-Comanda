import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FloorRoomSize } from '../components/floor/floorCoords';
import { PanelScreenAnchor } from '../components/PowerOutageOverlay';
import { FloorSimState, PendingPartySpec } from '../engine/floorSimHelpers';
import {
  FloorSimStore,
  createFloorSimStore,
  useFloorSimDiscrete,
} from '../state/floorSimStore';
import { createInitialEmptyFloorState } from '../engine/shiftTicketHelpers';
import {
  ActivePhoneCall,
  CustomPracticeSession,
  CustomerParty,
  GameScreen,
  LevelConfig,
  ShiftQuestEventDelta,
  StarDifficulty,
} from '../types/game';
import { ResolvedUpgradeEffects } from '../utils/progressStorage';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import { useFloorStationHandlers } from './useFloorStationHandlers';
import { useFloorTableAndNavHandlers } from './useFloorTableAndNavHandlers';
import { useFloorSimLoop } from './useFloorSimLoop';
import { useInLevelUpgradeHandler } from './useInLevelUpgradeHandler';

interface UseShiftFloorControllerParams {
  roomSize?: FloorRoomSize;
  customLayoutRef?: React.RefObject<CustomRoomLayout | null>;
  customizationExtraRef?: React.RefObject<RoomCustomizationExtra | null>;
  screen: GameScreen;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  isTutorialOpen: boolean;
  showServerIntro: boolean;
  isMobileViewportRef: React.RefObject<boolean>;
  activeHeartIntervalSec: number;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer: boolean;
  hasElectricityPanel: boolean;
  hasPhoneOrders: boolean;
  upgradeEffects: ResolvedUpgradeEffects;
  effectiveLevelConfig: LevelConfig;
  customSession: CustomPracticeSession | null;
  selectedDifficulty: StarDifficulty;
  spawnIntervalMs: number;
  rngRef: React.RefObject<() => number>;
  createWaitingParty: (
    spec: PendingPartySpec,
    levelToUse: LevelConfig,
    sessionToUse: CustomPracticeSession | null,
    heartIntervalSec: number,
    rng: () => number
  ) => CustomerParty;
  createIncomingPhoneCall: (
    levelToUse: LevelConfig,
    heartIntervalSec: number,
    rng: () => number
  ) => ActivePhoneCall;
  onAddScore: (delta: number) => void;
  onAddTips: (delta: number) => void;
  onAddServed: (delta: number) => void;
  onSubtractDailyParties: (delta: number) => void;
  infinitePatience?: boolean;
  compactTableFront?: boolean;
  simSpeedMultiplier?: number;
  autoFillOrders?: boolean;
  onAutoFillOrderSlot?: (slotIndex: number) => void;
  onAutoFillPhoneOrder?: () => void;
  onAutoResolveOutage?: () => void;
  onEmitQuestEvents?: (delta: ShiftQuestEventDelta) => void;
}

export function useShiftFloorController(params: UseShiftFloorControllerParams) {
  const {
    roomSize = 'STANDARD',
    customLayoutRef,
    customizationExtraRef,
    screen,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isMobileViewportRef,
    activeHeartIntervalSec,
    hasDrinkCooler,
    hasPodium,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    spawnIntervalMs,
    rngRef,
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore,
    onAddTips,
    onAddServed,
    onSubtractDailyParties,
    infinitePatience = false,
    compactTableFront = false,
    simSpeedMultiplier = 1,
    autoFillOrders = false,
    onAutoFillOrderSlot,
    onAutoFillPhoneOrder,
    onAutoResolveOutage,
    onEmitQuestEvents,
  } = params;

  const floorSimStoreRef = useRef<FloorSimStore | null>(null);
  if (!floorSimStoreRef.current) {
    floorSimStoreRef.current = createFloorSimStore(createInitialEmptyFloorState());
  }
  const floorSimStore = floorSimStoreRef.current;
  const floorState = useFloorSimDiscrete(floorSimStore);
  const floorStateRef = useRef<FloorSimState>(floorSimStore.getState());
  floorStateRef.current = floorSimStore.getState();

  const commitFloorState = useCallback(
    (next: FloorSimState, forceDiscrete = false) => {
      floorStateRef.current = next;
      floorSimStore.setState(next, forceDiscrete);
    },
    [floorSimStore]
  );

  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState<boolean>(false);
  const [selectedTrayId, setSelectedTrayId] = useState<string | null>(null);
  const [isDrinkArmed, setIsDrinkArmed] = useState<boolean>(false);
  const [isDessertArmed, setIsDessertArmed] = useState<boolean>(false);
  const [isTapasArmed, setIsTapasArmed] = useState<boolean>(false);
  const [isStylistArmed, setIsStylistArmed] = useState<boolean>(false);
  const [isWiringModalOpen, setIsWiringModalOpen] = useState<boolean>(false);
  const [panelAnchor, setPanelAnchor] = useState<PanelScreenAnchor | null>(null);

  const isPhoneMenuOpenRef = useRef<boolean>(false);
  const isMenuOpenRef = useRef<boolean>(false);
  const selectedSlotIndexRef = useRef<number | null>(selectedSlotIndex);
  const isWiringModalOpenRef = useRef<boolean>(isWiringModalOpen);
  const compactTableFrontRef = useRef<boolean>(compactTableFront);
  compactTableFrontRef.current = compactTableFront;

  useEffect(() => {
    isPhoneMenuOpenRef.current = isPhoneMenuOpen;
  }, [isPhoneMenuOpen]);
  useEffect(() => {
    selectedSlotIndexRef.current = selectedSlotIndex;
  }, [selectedSlotIndex]);
  useEffect(() => {
    isWiringModalOpenRef.current = isWiringModalOpen;
  }, [isWiringModalOpen]);

  const activeSlot = selectedSlotIndex !== null ? floorState.slots[selectedSlotIndex] : null;
  const activeParty =
    activeSlot?.state === 'OCCUPIED' &&
    activeSlot.party &&
    activeSlot.party.phase === 'READY_TO_ORDER' &&
    activeSlot.party.orderStatus === 'WAITING_ORDER'
      ? activeSlot.party
      : null;
  const activePhoneQuestion =
    isPhoneMenuOpen && floorState.activePhoneCall?.stage === 'ANSWERED'
      ? floorState.activePhoneCall.question
      : null;
  const activeMenuSource: 'TABLE' | 'PHONE' | null =
    activeParty && activeParty.question
      ? 'TABLE'
      : activePhoneQuestion
      ? 'PHONE'
      : null;
  const activeTicketQuestion =
    activeMenuSource === 'TABLE'
      ? activeParty?.question || null
      : activeMenuSource === 'PHONE'
      ? activePhoneQuestion
      : null;
  const isMenuOpen = Boolean(activeMenuSource && activeTicketQuestion);

  useEffect(() => {
    isMenuOpenRef.current = isMenuOpen;
  }, [isMenuOpen]);

  const resetFloorSelectionForNewShift = useCallback(() => {
    setSelectedSlotIndex(null);
    setIsPhoneMenuOpen(false);
    setSelectedTrayId(null);
    setIsDrinkArmed(false);
    setIsDessertArmed(false);
    setIsTapasArmed(false);
    setIsStylistArmed(false);
    setIsWiringModalOpen(false);
  }, []);

  const {
    enqueueServerTasks,
    handleSeatPartyImmediate,
    handleGiveDrink,
    handleUsePodium,
    handleGiveDessert,
    handleGiveTapas,
    handleUseVinyl,
    handleUseAwning,
    handleAssignStylist,
    handleClickElectricityPanel,
    handleDragServeTray,
    handleDragServePackaging,
    handleClickPhone,
    handleClickPackagingTable,
  } = useFloorStationHandlers({
    floorStateRef,
    commitFloorState,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    hasDrinkCooler,
    hasPodium,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer,
    hasElectricityPanel,
    tipMultiplier: upgradeEffects.tipMultiplier,
    setSelectedTrayId,
    setIsDrinkArmed,
    setIsDessertArmed,
    setIsTapasArmed,
    setIsStylistArmed,
    onAddScore,
    onAddTips,
    onEmitQuestEvents,
  });

  const handlePurchaseInLevelUpgrade = useInLevelUpgradeHandler({
    floorStateRef,
    commitFloorState,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    levelNumber: effectiveLevelConfig.levelNumber,
    roomSize,
    onEmitQuestEvents,
  });

  const {
    handleSelectReadyTray,
    handleClickPassSlot,
    handleClickCoolerStation,
    handleClickDessertStation,
    handleClickTapasStation,
    handleClickTable,
    handleClickFloor,
  } = useFloorTableAndNavHandlers({
    roomSize,
    customLayoutRef,
    customizationExtraRef,
    floorStateRef,
    commitFloorState,
    isMobileViewportRef,
    compactTableFrontRef,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isStylistArmed,
    isDrinkArmed,
    isDessertArmed,
    isTapasArmed,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer,
    hasPhoneOrders,
    setSelectedTrayId,
    enqueueServerTasks,
    handleAssignStylist,
    handleGiveDrink,
    handleGiveDessert,
    handleGiveTapas,
    onPurchaseInLevelUpgrade: handlePurchaseInLevelUpgrade,
  });

  // Store callbacks in a ref so inline handler identities from callers (e.g. Sandbox)
  // never tear down and restart the 60fps requestAnimationFrame simulation loop.
  const simCallbacksRef = useRef({
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore,
    onAddTips,
    onAddServed,
    onSubtractDailyParties,
    onAutoFillOrderSlot,
    onAutoFillPhoneOrder,
    onAutoResolveOutage,
    onEmitQuestEvents,
  });
  simCallbacksRef.current = {
    createWaitingParty,
    createIncomingPhoneCall,
    onAddScore,
    onAddTips,
    onAddServed,
    onSubtractDailyParties,
    onAutoFillOrderSlot,
    onAutoFillPhoneOrder,
    onAutoResolveOutage,
    onEmitQuestEvents,
  };

  useFloorSimLoop({
    screen,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    roomSize,
    customLayoutRef,
    customizationExtraRef,
    floorStateRef,
    commitFloorState,
    isMenuOpenRef,
    isPhoneMenuOpenRef,
    selectedSlotIndexRef,
    isWiringModalOpenRef,
    isMobileViewportRef,
    compactTableFrontRef,
    infinitePatience,
    simSpeedMultiplier,
    autoFillOrders,
    activeHeartIntervalSec,
    hasDrinkCooler,
    hasPodium,
    hasDessertStand,
    hasTapasStand,
    hasVinylPlayer,
    hasElectricityPanel,
    hasPhoneOrders,
    upgradeEffects,
    effectiveLevelConfig,
    customSession,
    selectedDifficulty,
    spawnIntervalMs,
    rngRef,
    simCallbacksRef,
    setSelectedSlotIndex,
    setIsPhoneMenuOpen,
    setSelectedTrayId,
    setIsDrinkArmed,
    setIsDessertArmed,
    setIsTapasArmed,
    setIsStylistArmed,
    setIsWiringModalOpen,
  });

  return {
    floorSimStore,
    floorState,
    floorStateRef,
    commitFloorState,
    selectedSlotIndex,
    setSelectedSlotIndex,
    isPhoneMenuOpen,
    setIsPhoneMenuOpen,
    selectedTrayId,
    isDrinkArmed,
    setIsDrinkArmed,
    isDessertArmed,
    setIsDessertArmed,
    isTapasArmed,
    setIsTapasArmed,
    isStylistArmed,
    setIsStylistArmed,
    isWiringModalOpen,
    setIsWiringModalOpen,
    panelAnchor,
    setPanelAnchor,
    activeSlot,
    activeParty,
    activeMenuSource,
    activeTicketQuestion,
    isMenuOpen,
    resetFloorSelectionForNewShift,
    handleSeatPartyImmediate,
    handleGiveDrink,
    handleUsePodium,
    handleUseVinyl,
    handleUseAwning,
    handleGiveDessert,
    handleGiveTapas,
    handleAssignStylist,
    handleClickElectricityPanel,
    handleDragServeTray,
    handleDragServePackaging,
    handleClickPhone,
    handleClickPackagingTable,
    handleSelectReadyTray,
    handleClickPassSlot,
    handleClickCoolerStation,
    handleClickDessertStation,
    handleClickTapasStation,
    handleClickTable,
    handleClickFloor,
    handlePurchaseInLevelUpgrade,
  };
}
