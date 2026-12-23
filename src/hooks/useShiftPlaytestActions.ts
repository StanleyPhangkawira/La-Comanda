import React, { useCallback } from 'react';
import { FloorSimState, PendingPartySpec } from '../engine/floorSimHelpers';
import {
  CustomPracticeSession,
  CustomerParty,
  LevelConfig,
} from '../types/game';
import { soundFX } from '../utils/sound';

export interface UseShiftPlaytestActionsParams {
  floorStateRef: React.RefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  createWaitingParty: (
    spec: PendingPartySpec,
    levelToUse: LevelConfig,
    sessionToUse: CustomPracticeSession | null,
    heartIntervalSec: number,
    rng: () => number
  ) => CustomerParty;
  effectiveLevelConfig: LevelConfig;
  customSession: CustomPracticeSession | null;
  activeHeartIntervalSec: number;
  rngRef: React.MutableRefObject<() => number>;
  expertScore: number;
  setDailyTotalParties: React.Dispatch<React.SetStateAction<number>>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setShiftTipsEarned: React.Dispatch<React.SetStateAction<number>>;
}

/**
 * Playtest quick-action handlers (spawn guest, fast cook, bus all, toggle outage, instant win).
 */
export function useShiftPlaytestActions({
  floorStateRef,
  commitFloorState,
  createWaitingParty,
  effectiveLevelConfig,
  customSession,
  activeHeartIntervalSec,
  rngRef,
  expertScore,
  setDailyTotalParties,
  setScore,
  setShiftTipsEarned,
}: UseShiftPlaytestActionsParams) {
  const handlePlaytestSpawnGuest = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.waitingQueue.length >= 6) return;
    soundFX.playGuestArrive();
    if (prev.pendingParties.length > 0) {
      const [first, ...rest] = prev.pendingParties;
      const spawned = createWaitingParty(
        first,
        effectiveLevelConfig,
        customSession,
        activeHeartIntervalSec,
        rngRef.current
      );
      commitFloorState({
        ...prev,
        pendingParties: rest,
        waitingQueue: [...prev.waitingQueue, spawned],
      });
    } else {
      const extra = createWaitingParty(
        { size: 2, weightTier: 3 },
        effectiveLevelConfig,
        customSession,
        activeHeartIntervalSec,
        rngRef.current
      );
      setDailyTotalParties((d) => d + 1);
      commitFloorState({
        ...prev,
        waitingQueue: [...prev.waitingQueue, extra],
      });
    }
  }, [
    floorStateRef,
    createWaitingParty,
    effectiveLevelConfig,
    customSession,
    activeHeartIntervalSec,
    rngRef,
    commitFloorState,
    setDailyTotalParties,
  ]);

  const handlePlaytestFastCook = useCallback(() => {
    const prev = floorStateRef.current;
    const nextChef = {
      ...prev.chef,
      activeOrder: prev.chef.activeOrder
        ? { ...prev.chef.activeOrder, remainingCookSec: 0.01 }
        : null,
      orderQueue: prev.chef.orderQueue.map((t) => ({ ...t, remainingCookSec: 0.01 })),
    };
    soundFX.playKitchenReady();
    commitFloorState({ ...prev, chef: nextChef });
  }, [floorStateRef, commitFloorState]);

  const handlePlaytestBusAll = useCallback(() => {
    const prev = floorStateRef.current;
    const nextSlots = prev.slots.map((s) =>
      s.state === 'DIRTY' ? { ...s, state: 'EMPTY' as const } : s
    );
    soundFX.playTableWipe();
    commitFloorState({ ...prev, slots: nextSlots });
  }, [floorStateRef, commitFloorState]);

  const handlePlaytestToggleOutage = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.electricityOutage) {
      soundFX.playPowerRestore();
      commitFloorState({ ...prev, electricityOutage: false });
    } else {
      soundFX.playPowerOutage();
      commitFloorState({ ...prev, electricityOutage: true, electricityTriggered: true });
    }
  }, [floorStateRef, commitFloorState]);

  const handlePlaytestWinShift = useCallback(() => {
    soundFX.playChaChing();
    setScore((s) => s + Math.max(200, expertScore));
    setShiftTipsEarned((t) => t + 100);
    commitFloorState({
      ...floorStateRef.current,
      electricityOutage: false,
      pendingParties: [],
      waitingQueue: [],
      pendingPhoneCalls: 0,
      activePhoneCall: null,
      packagingSlot: null,
      passSlots: [null, null, null, null],
      slots: floorStateRef.current.slots.map((s) => ({
        ...s,
        state: 'EMPTY',
        party: null,
      })),
      chef: {
        ...floorStateRef.current.chef,
        activeOrder: null,
        carryingOrder: null,
        orderQueue: [],
        state: 'IDLE',
      },
      server: {
        ...floorStateRef.current.server,
        heldTrays: [],
      },
    });
  }, [floorStateRef, expertScore, setScore, setShiftTipsEarned, commitFloorState]);

  return {
    handlePlaytestSpawnGuest,
    handlePlaytestFastCook,
    handlePlaytestBusAll,
    handlePlaytestToggleOutage,
    handlePlaytestWinShift,
  };
}
