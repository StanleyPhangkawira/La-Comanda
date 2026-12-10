import React, { useEffect } from 'react';
import { FloorRoomSize } from '../components/floor/floorCoords';
import { FloorSimState, PendingPartySpec } from '../engine/floorSimHelpers';
import { stepFloorTick } from '../engine/floorTickEngine';
import { buildFloorTopologyContext, FloorTopologyContext } from '../engine/floorTopology';
import {
  ActivePhoneCall,
  CustomPracticeSession,
  CustomerParty,
  GameScreen,
  LevelConfig,
  ShiftQuestEventDelta,
  StarDifficulty,
} from '../types/game';
import type { CustomRoomLayout } from '../utils/customRoomLayout';
import type { ResolvedUpgradeEffects } from '../utils/progressStorage';
import type { RoomCustomizationExtra } from '../utils/roomCustomizationTypes';

export interface UseFloorSimLoopParams {
  screen: GameScreen;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  isTutorialOpen: boolean;
  showServerIntro: boolean;
  roomSize: FloorRoomSize;
  customLayoutRef?: React.RefObject<CustomRoomLayout | null>;
  customizationExtraRef?: React.RefObject<RoomCustomizationExtra | null>;
  floorStateRef: React.MutableRefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState, forceDiscrete?: boolean) => void;
  isMenuOpenRef: React.RefObject<boolean>;
  isPhoneMenuOpenRef: React.RefObject<boolean>;
  selectedSlotIndexRef: React.RefObject<number | null>;
  isWiringModalOpenRef: React.RefObject<boolean>;
  isMobileViewportRef: React.RefObject<boolean>;
  compactTableFrontRef: React.RefObject<boolean>;
  infinitePatience: boolean;
  simSpeedMultiplier: number;
  autoFillOrders: boolean;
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
  simCallbacksRef: React.RefObject<{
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
    onAutoFillOrderSlot?: (slotIndex: number) => void;
    onAutoFillPhoneOrder?: () => void;
    onAutoResolveOutage?: () => void;
    onEmitQuestEvents?: (delta: ShiftQuestEventDelta) => void;
  }>;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedTrayId: React.Dispatch<React.SetStateAction<string | null>>;
  setIsDrinkArmed: React.Dispatch<React.SetStateAction<boolean>>;
  setIsDessertArmed: React.Dispatch<React.SetStateAction<boolean>>;
  setIsTapasArmed: React.Dispatch<React.SetStateAction<boolean>>;
  setIsStylistArmed: React.Dispatch<React.SetStateAction<boolean>>;
  setIsWiringModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

/**
 * 60fps requestAnimationFrame simulation loop for active shift gameplay.
 * Extracted from `useShiftFloorController.ts` for modularity and maintainability.
 */
export function useFloorSimLoop(params: UseFloorSimLoopParams): void {
  const {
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
  } = params;

  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro) {
      return;
    }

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
      const mergedQuestEvents: ShiftQuestEventDelta = {};
      let hasQuestEvents = false;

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
        for (const [qk, qv] of Object.entries(out.questEvents) as Array<[keyof ShiftQuestEventDelta, number | undefined]>) {
          if (qv && qv > 0) {
            mergedQuestEvents[qk] = (mergedQuestEvents[qk] ?? 0) + qv;
            hasQuestEvents = true;
          }
        }
      }

      commitFloorState(currentFloor);
      for (const fn of allSoundEvents) fn();
      if (hasQuestEvents) cbs.onEmitQuestEvents?.(mergedQuestEvents);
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
    compactTableFrontRef,
    customLayoutRef,
    customizationExtraRef,
    floorStateRef,
    isMenuOpenRef,
    isPhoneMenuOpenRef,
    isWiringModalOpenRef,
    selectedSlotIndexRef,
    simCallbacksRef,
    setIsDessertArmed,
    setIsDrinkArmed,
    setIsPhoneMenuOpen,
    setIsStylistArmed,
    setIsTapasArmed,
    setIsWiringModalOpen,
    setSelectedSlotIndex,
    setSelectedTrayId,
  ]);
}
