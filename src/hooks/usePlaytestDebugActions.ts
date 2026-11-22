import { useCallback } from 'react';
import {
  ActivePhoneCall,
  CustomerParty,
  LevelConfig,
} from '../types/game';
import { FloorSimState, PendingPartySpec } from '../engine/floorSimHelpers';
import { createInitialSeatedSlots } from '../engine/tableProgression';
import { soundFX } from '../utils/sound';

export interface UsePlaytestDebugActionsParams {
  floorStateRef: React.MutableRefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  rngRef: React.RefObject<() => number>;
  playtestLevelConfig: LevelConfig;
  activeHeartIntervalSec: number;
  createWaitingParty: (
    spec: PendingPartySpec,
    levelToUse: LevelConfig,
    sessionToUse: null,
    heartIntervalSec: number,
    rng: () => number
  ) => CustomerParty;
  createIncomingPhoneCall: (
    levelToUse: LevelConfig,
    heartIntervalSec: number,
    rng: () => number
  ) => ActivePhoneCall;
  setIsWiringModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

/**
 * Debug / sandbox toolbar triggers for spawning guests, fast cooking, phone calls,
 * power outages, and bulk table bussing.
 */
export function usePlaytestDebugActions({
  floorStateRef,
  commitFloorState,
  rngRef,
  playtestLevelConfig,
  activeHeartIntervalSec,
  createWaitingParty,
  createIncomingPhoneCall,
  setIsWiringModalOpen,
}: UsePlaytestDebugActionsParams) {
  const handleSpawnGuest = useCallback(
    (count = 1) => {
      const prev = floorStateRef.current;
      const maxCap = Math.max(...prev.slots.map((s) => s.capacity), 2);
      const freeSlots = Math.max(0, 6 - prev.waitingQueue.length);
      const toAdd = Math.min(count, freeSlots);
      if (toAdd <= 0) return;

      soundFX.playGuestArrive();
      const sizePool =
        maxCap >= 6 ? [1, 2, 2, 3, 4, 4, 6] : maxCap >= 4 ? [1, 2, 2, 3, 4] : [1, 2];
      const added: CustomerParty[] = [];
      for (let i = 0; i < toAdd; i++) {
        const size = sizePool[Math.floor(rngRef.current() * sizePool.length)];
        added.push(
          createWaitingParty(
            { size, weightTier: 3 },
            playtestLevelConfig,
            null,
            activeHeartIntervalSec,
            rngRef.current
          )
        );
      }
      commitFloorState({
        ...prev,
        waitingQueue: [...prev.waitingQueue, ...added],
      });
    },
    [
      floorStateRef,
      rngRef,
      createWaitingParty,
      playtestLevelConfig,
      activeHeartIntervalSec,
      commitFloorState,
    ]
  );

  const handlePopulateDemoGuests = useCallback(() => {
    const prev = floorStateRef.current;
    let filledAny = false;
    const nextSlots = prev.slots.map((slot, idx) => {
      if (slot.state !== 'EMPTY') return slot;
      filledAny = true;
      const party = createWaitingParty(
        { size: Math.min(slot.capacity, idx % 2 === 0 ? slot.capacity : 2), weightTier: 3 },
        playtestLevelConfig,
        null,
        activeHeartIntervalSec,
        rngRef.current
      );
      party.phase = idx % 2 === 0 ? 'EATING' : 'READY_TO_ORDER';
      party.orderStatus = idx % 2 === 0 ? 'SERVED' : 'WAITING_ORDER';
      party.phaseTimerSec = 5.5;
      party.phaseTotalSec = 6.75;
      party.seatedSlots = createInitialSeatedSlots(party.customers, slot.capacity);
      return { ...slot, state: 'OCCUPIED' as const, party };
    });
    if (filledAny) {
      soundFX.playGuestArrive();
      commitFloorState({ ...prev, slots: nextSlots });
    }
  }, [
    floorStateRef,
    rngRef,
    createWaitingParty,
    playtestLevelConfig,
    activeHeartIntervalSec,
    commitFloorState,
  ]);

  const handleFastCook = useCallback(() => {
    const prev = floorStateRef.current;
    soundFX.playKitchenReady();
    commitFloorState({
      ...prev,
      chef: {
        ...prev.chef,
        activeOrder: prev.chef.activeOrder
          ? { ...prev.chef.activeOrder, remainingCookSec: 0.01 }
          : null,
        orderQueue: prev.chef.orderQueue.map((t) => ({
          ...t,
          remainingCookSec: 0.01,
        })),
      },
    });
  }, [floorStateRef, commitFloorState]);

  const handleTriggerPhone = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.activePhoneCall) return;
    soundFX.playPhoneRing();
    const call = createIncomingPhoneCall(
      playtestLevelConfig,
      activeHeartIntervalSec,
      rngRef.current
    );
    commitFloorState({ ...prev, activePhoneCall: call });
  }, [
    floorStateRef,
    rngRef,
    createIncomingPhoneCall,
    playtestLevelConfig,
    activeHeartIntervalSec,
    commitFloorState,
  ]);

  const handleToggleOutage = useCallback(() => {
    const prev = floorStateRef.current;
    if (prev.electricityOutage) {
      soundFX.playPowerRestore();
      setIsWiringModalOpen(false);
      commitFloorState({ ...prev, electricityOutage: false });
    } else {
      soundFX.playPowerOutage();
      commitFloorState({ ...prev, electricityOutage: true, electricityTriggered: true });
    }
  }, [floorStateRef, commitFloorState, setIsWiringModalOpen]);

  const handleBusAll = useCallback(() => {
    const prev = floorStateRef.current;
    if (!prev.slots.some((s) => s.state === 'DIRTY')) return;
    soundFX.playTableWipe();
    commitFloorState({
      ...prev,
      slots: prev.slots.map((s) =>
        s.state === 'DIRTY' ? { ...s, state: 'EMPTY' as const, party: null } : s
      ),
    });
  }, [floorStateRef, commitFloorState]);

  return {
    handleSpawnGuest,
    handlePopulateDemoGuests,
    handleFastCook,
    handleTriggerPhone,
    handleToggleOutage,
    handleBusAll,
  };
}
