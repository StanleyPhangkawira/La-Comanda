import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FloorRoomSize } from '../components/floor/floorCoords';
import { PanelScreenAnchor } from '../components/PowerOutageOverlay';
import { FloorSimState, PendingPartySpec } from '../engine/floorSimHelpers';
import {
  FloorSimStore,
  createFloorSimStore,
  useFloorSimDiscrete,
} from '../state/floorSimStore';
import { stepFloorTick } from '../engine/floorTickEngine';
import { createInitialEmptyFloorState } from '../engine/shiftTicketHelpers';
import {
  ActivePhoneCall,
  CustomPracticeSession,
  CustomerParty,
  GameScreen,
  LevelConfig,
  StarDifficulty,
} from '../types/game';
import { ResolvedUpgradeEffects } from '../utils/progressStorage';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';
import { buildFloorTopologyContext, FloorTopologyContext } from '../engine/floorTopology';
import { useFloorStationHandlers } from './useFloorStationHandlers';
import { useFloorTableAndNavHandlers } from './useFloorTableAndNavHandlers';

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
  };

  // 60FPS Simulation Loop
  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro) return;

    let cancelled = false;
    let rafId = 0;
    let lastTimestamp = performance.now();
    let cachedTopo: {
      roomSize: FloorRoomSize;
      customLayout: CustomRoomLayout | null;
      customizationExtra: RoomCustomizationExtra | null;
      ctx: FloorTopologyContext | undefined;
    } | null = null;

    const stepSimulation = (now: number) => {
      if (cancelled) return;
      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      // Preserve real-time server speed even during brief frame dips by sub-stepping up to 100ms in <=33ms slices
      const clampedRealDt = Math.min(0.1, Math.max(0.001, rawDt));
      const speedMult = Math.max(1, Math.min(3, simSpeedMultiplier));
      const sliceCount = Math.max(1, Math.ceil(clampedRealDt / 0.033));
      const sliceDt = (clampedRealDt / sliceCount) * speedMult;
      const cbs = simCallbacksRef.current;

      let currentFloor = floorStateRef.current;
      let totalScoreDelta = 0;
      let totalTipsDelta = 0;
      let totalServedDelta = 0;
      let totalSkippedPhoneCalls = 0;
      let anyOutageStarted = false;
      let openMenuSlot: number | null = null;
      let openPhoneMenu = false;
      let openWiringModal = false;
      const allSoundEvents: Array<() => void> = [];

      const customLayout = customLayoutRef?.current ?? null;
      const customizationExtra = customizationExtraRef?.current ?? null;
      if (
        !cachedTopo ||
        cachedTopo.roomSize !== roomSize ||
        cachedTopo.customLayout !== customLayout ||
        cachedTopo.customizationExtra !== customizationExtra
      ) {
        cachedTopo = {
          roomSize,
          customLayout,
          customizationExtra,
          ctx:
            customLayout || customizationExtra
              ? buildFloorTopologyContext(
                  roomSize,
                  customizationExtra,
                  null,
                  customizationExtra?.roomShape ?? null,
                  customLayout
                )
              : undefined,
        };
      }
      const topologyOverride = cachedTopo.ctx;

      for (let s = 0; s < sliceCount; s++) {
        const out = stepFloorTick({
          roomSize,
          customLayout,
          topologyOverride,
          prev: currentFloor,
          dt: sliceDt,
          menuOpenNow: isMenuOpenRef.current,
          isPhoneMenuOpenNow: isPhoneMenuOpenRef.current,
          selectedSlotIndexNow: selectedSlotIndexRef.current,
          wiringModalNow: isWiringModalOpenRef.current,
          isMobileViewportNow: isMobileViewportRef.current,
          compactTableFront: compactTableFrontRef.current,
          infinitePatience,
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
          rng: rngRef.current,
          createWaitingParty: cbs.createWaitingParty,
          createIncomingPhoneCall: cbs.createIncomingPhoneCall,
        });
        currentFloor = out.nextFloor;
        totalScoreDelta += out.scoreDelta;
        totalTipsDelta += out.tipsDelta;
        totalServedDelta += out.servedDelta;
        totalSkippedPhoneCalls += out.skippedPhoneCalls;
        if (out.outageJustStarted) anyOutageStarted = true;
        if (out.openMenuSlot !== null) openMenuSlot = out.openMenuSlot;
        if (out.openPhoneMenu) openPhoneMenu = true;
        if (out.openWiringModal) openWiringModal = true;
        if (out.soundEvents.length > 0) allSoundEvents.push(...out.soundEvents);
      }

      commitFloorState(currentFloor);
      for (const fn of allSoundEvents) fn();
      if (totalScoreDelta > 0) cbs.onAddScore(totalScoreDelta);
      if (totalTipsDelta > 0) cbs.onAddTips(totalTipsDelta);
      if (totalServedDelta > 0) cbs.onAddServed(totalServedDelta);
      if (totalSkippedPhoneCalls > 0) cbs.onSubtractDailyParties(totalSkippedPhoneCalls);
      if (anyOutageStarted) {
        setSelectedSlotIndex(null);
        setIsPhoneMenuOpen(false);
        setSelectedTrayId(null);
        setIsDrinkArmed(false);
        setIsDessertArmed(false);
        setIsTapasArmed(false);
        setIsStylistArmed(false);
      }
      if (openMenuSlot !== null) {
        if (autoFillOrders && cbs.onAutoFillOrderSlot) {
          cbs.onAutoFillOrderSlot(openMenuSlot);
        } else {
          setIsPhoneMenuOpen(false);
          setSelectedSlotIndex(openMenuSlot);
        }
      }
      if (openPhoneMenu) {
        if (autoFillOrders && cbs.onAutoFillPhoneOrder) {
          cbs.onAutoFillPhoneOrder();
        } else {
          setSelectedSlotIndex(null);
          setIsPhoneMenuOpen(true);
        }
      }
      if (openWiringModal) {
        if (autoFillOrders && cbs.onAutoResolveOutage) {
          cbs.onAutoResolveOutage();
        } else {
          setIsWiringModalOpen(true);
        }
      }

      if (!cancelled) {
        rafId = window.requestAnimationFrame(stepSimulation);
      }
    };

    rafId = window.requestAnimationFrame(stepSimulation);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [
    roomSize,
    screen,
    shiftStatus,
    isTutorialOpen,
    showServerIntro,
    isMobileViewportRef,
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
    commitFloorState,
  ]);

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
  };
}
