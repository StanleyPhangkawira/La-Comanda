import React, { useCallback } from 'react';
import { DrinkTarget } from '../components/floor/floorCoords';
import {
  FloorSimState,
  STYLIST_SETUP_SEC,
  isSameServerTask,
} from '../engine/floorSimHelpers';
import { resolveSeatPartyAtSlot } from '../engine/seatPartyLogic';
import {
  findCounterBarSeatRun,
  getBarGroupId,
  getCounterBarRunStartingAt,
  isCounterBarSlot,
  resolveBarLeadSlotIndex,
} from '../engine/counterBarLogic';
import { SeatedCustomer, ServerTask, ShiftQuestEventDelta } from '../types/game';
import { soundFX } from '../utils/sound';

export interface UseFloorStationHandlersParams {
  floorStateRef: React.RefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  shiftStatus: 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
  isTutorialOpen: boolean;
  showServerIntro: boolean;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
  hasVinylPlayer: boolean;
  hasElectricityPanel: boolean;
  tipMultiplier: number;
  setSelectedTrayId: React.Dispatch<React.SetStateAction<string | null>>;
  setIsDrinkArmed: React.Dispatch<React.SetStateAction<boolean>>;
  setIsDessertArmed: React.Dispatch<React.SetStateAction<boolean>>;
  setIsTapasArmed: React.Dispatch<React.SetStateAction<boolean>>;
  setIsStylistArmed: React.Dispatch<React.SetStateAction<boolean>>;
  onAddScore: (delta: number) => void;
  onAddTips: (delta: number) => void;
  onEmitQuestEvents?: (delta: ShiftQuestEventDelta) => void;
}

export function useFloorStationHandlers(params: UseFloorStationHandlersParams) {
  const {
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
    tipMultiplier,
    setSelectedTrayId,
    setIsDrinkArmed,
    setIsDessertArmed,
    setIsTapasArmed,
    setIsStylistArmed,
    onAddScore,
    onAddTips,
    onEmitQuestEvents,
  } = params;

  const enqueueServerTasks = useCallback(
    (newTasks: ServerTask[]) => {
      const prev = floorStateRef.current;
      const isIdleWalk = (t: ServerTask | null | undefined) =>
        t?.type === 'MOVE_TO' || t?.type === 'WALK_STATION';
      const cancelIdleMove = newTasks.length > 0 && isIdleWalk(prev.server.activeTask);
      const queueCopy: ServerTask[] = prev.server.taskQueue.filter((t) => !isIdleWalk(t));
      for (const task of newTasks) {
        if (queueCopy.length >= 6) break;
        const alreadyQueued =
          (!cancelIdleMove &&
            prev.server.activeTask &&
            isSameServerTask(prev.server.activeTask, task)) ||
          queueCopy.some((t) => isSameServerTask(t, task));
        if (!alreadyQueued) {
          queueCopy.push(task);
        }
      }
      commitFloorState({
        ...prev,
        server: {
          ...prev.server,
          activeTask: cancelIdleMove ? null : prev.server.activeTask,
          waypoints: cancelIdleMove ? [] : prev.server.waypoints,
          taskQueue: queueCopy,
        },
      });
    },
    [floorStateRef, commitFloorState]
  );

  const handleSeatPartyImmediate = useCallback(
    (partyId: string, slotIndex: number, overrideSlots?: Array<SeatedCustomer | null>) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const party = prev.waitingQueue.find((p) => p.id === partyId);
      const slot = prev.slots[slotIndex];
      if (!party || !slot || slot.isLocked) return;

      if (isCounterBarSlot(slot)) {
        const barRun =
          getCounterBarRunStartingAt(prev.slots, slotIndex, party.size) ??
          findCounterBarSeatRun(prev.slots, party.size, slot.x, slot.y, getBarGroupId(slot));
        if (!barRun) return;
      } else if (
        slot.isLocked ||
        slot.state !== 'EMPTY' ||
        (slot.decorSetupTimerSec ?? 0) > 0 ||
        slot.capacity < party.size
      ) {
        return;
      }

      const outcome = resolveSeatPartyAtSlot(prev, slot, party, tipMultiplier, overrideSlots);

      soundFX.playSeatGuests();
      if (outcome.matchedSeats > 0 || outcome.scenicSparkle) {
        window.setTimeout(() => soundFX.playColorSeatMatch(), 45);
      }

      commitFloorState({
        ...prev,
        slots: outcome.nextSlots,
        waitingQueue: prev.waitingQueue.filter((p) => p.id !== partyId),
        floatingPopups: [...prev.floatingPopups, ...outcome.newFloatingPopups],
        lastSeatColor: outcome.nextLastSeatColor,
        colorChainCount: outcome.nextColorChain,
        shiftCash: (prev.shiftCash ?? 0) + outcome.matchScore,
      });

      if (outcome.matchScore > 0) onAddScore(outcome.matchScore);
      if (outcome.matchTips > 0) onAddTips(outcome.matchTips);
      if (outcome.matchedSeats > 0) {
        onEmitQuestEvents?.({ colorMatches: outcome.matchedSeats });
      }
    },
    [
      floorStateRef,
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      tipMultiplier,
      commitFloorState,
      onAddScore,
      onAddTips,
      onEmitQuestEvents,
    ]
  );

  const handleGiveDrink = useCallback(
    (target: DrinkTarget) => {
      if (!hasDrinkCooler) return;
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      if (!prev.coolerReady && !prev.server.carryingDrink) return;
      soundFX.playUiClick();
      setIsDrinkArmed(false);
      if (target.kind === 'WAITING') {
        enqueueServerTasks([{ type: 'DRINK_WAITING', partyId: target.partyId }]);
      } else {
        const resolvedIdx = resolveBarLeadSlotIndex(prev.slots, target.slotIndex);
        enqueueServerTasks([{ type: 'DRINK_TABLE', slotIndex: resolvedIdx }]);
      }
    },
    [hasDrinkCooler, floorStateRef, setIsDrinkArmed, enqueueServerTasks]
  );

  const handleUsePodium = useCallback(() => {
    if (!hasPodium) return;
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    if (prev.podiumReady && prev.podiumActiveSec <= 0) {
      enqueueServerTasks([{ type: 'USE_PODIUM' }]);
    } else {
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PODIUM' }]);
    }
  }, [hasPodium, floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleGiveDessert = useCallback(
    (slotIndex: number) => {
      if (!hasDessertStand) return;
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const resolvedIdx = resolveBarLeadSlotIndex(prev.slots, slotIndex);
      const slot = prev.slots[resolvedIdx];
      if (!slot || slot.state !== 'OCCUPIED' || slot.party?.phase !== 'WAITING_DESSERT') return;
      soundFX.playUiClick();
      setIsDessertArmed(false);
      enqueueServerTasks([{ type: 'SERVE_DESSERT', slotIndex: resolvedIdx }]);
    },
    [hasDessertStand, floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, setIsDessertArmed, enqueueServerTasks]
  );

  const handleGiveTapas = useCallback(
    (slotIndex: number) => {
      if (!hasTapasStand) return;
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const resolvedIdx = resolveBarLeadSlotIndex(prev.slots, slotIndex);
      const slot = prev.slots[resolvedIdx];
      if (
        !slot ||
        slot.state !== 'OCCUPIED' ||
        !slot.party ||
        !slot.party.wantsTapas ||
        slot.party.tapasServed ||
        (slot.party.phase !== 'READING_MENU' && slot.party.phase !== 'READY_TO_ORDER') ||
        slot.party.orderStatus === 'SERVED'
      ) {
        return;
      }
      soundFX.playUiClick();
      setIsTapasArmed(false);
      enqueueServerTasks([{ type: 'SERVE_TAPAS', slotIndex: resolvedIdx }]);
    },
    [hasTapasStand, floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, setIsTapasArmed, enqueueServerTasks]
  );

  const handleUseVinyl = useCallback(() => {
    if (!hasVinylPlayer) return;
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    if (prev.vinylUsesRemaining > 0 && prev.vinylActiveSec <= 0 && prev.vinylCooldownSec <= 0) {
      enqueueServerTasks([{ type: 'USE_VINYL' }]);
    } else {
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'VINYL' }]);
    }
  }, [hasVinylPlayer, floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleAssignStylist = useCallback(
    (slotIndex: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const slot = prev.slots[slotIndex];
      if (
        !prev.stylistAvailable ||
        !slot ||
        isCounterBarSlot(slot) ||
        slot.state !== 'EMPTY' ||
        slot.isDecorated ||
        (slot.decorSetupTimerSec ?? 0) > 0 ||
        (slot.decorFinishTimerSec ?? 0) > 0
      ) {
        return;
      }

      soundFX.playStylistStart();
      setIsStylistArmed(false);
      const nextSlots = prev.slots.map((s) =>
        s.slotIndex === slotIndex ? { ...s, decorSetupTimerSec: STYLIST_SETUP_SEC } : s
      );
      commitFloorState({
        ...prev,
        slots: nextSlots,
        stylistAvailable: false,
        stylistUsedCount: prev.stylistUsedCount + 1,
      });
    },
    [floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, setIsStylistArmed, commitFloorState]
  );

  const handleClickElectricityPanel = useCallback(() => {
    if (!hasElectricityPanel) return;
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    soundFX.playUiClick();
    if (prev.electricityOutage) {
      const fixTask: ServerTask = { type: 'FIX_ELECTRICITY' };
      if (prev.server.activeTask?.type === 'FIX_ELECTRICITY') return;
      commitFloorState({
        ...prev,
        server: {
          ...prev.server,
          activeTask: null,
          waypoints: [],
          taskWaitSec: 0,
          taskQueue: [fixTask],
        },
      });
    } else {
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PANEL' }]);
    }
  }, [hasElectricityPanel, floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, commitFloorState, enqueueServerTasks]);

  const handleDragServeTray = useCallback(
    (ticketId: string, slotIndex: number) => {
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const resolvedIdx = resolveBarLeadSlotIndex(prev.slots, slotIndex);
      const passIdx = prev.passSlots.findIndex((t) => t !== null && t.id === ticketId && t.ready);
      const ticket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
      const heldTicket = prev.server.heldTrays.find((t) => t.id === ticketId);
      const targetTicket = ticket || heldTicket;
      if (
        !targetTicket ||
        targetTicket.targetType === 'PACKAGING' ||
        targetTicket.slotIndex !== resolvedIdx
      ) {
        return;
      }

      soundFX.playUiClick();
      setSelectedTrayId(null);
      if (ticket) {
        enqueueServerTasks([
          { type: 'PICKUP_TRAY', ticketId: ticket.id, passSlotIndex: passIdx },
          { type: 'SERVE_TRAY', slotIndex: resolvedIdx },
        ]);
      } else {
        enqueueServerTasks([{ type: 'SERVE_TRAY', slotIndex: resolvedIdx }]);
      }
    },
    [floorStateRef, setSelectedTrayId, enqueueServerTasks]
  );

  const handleDragServePackaging = useCallback(
    (ticketId: string) => {
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      if (prev.packagingSlot) return;
      const passIdx = prev.passSlots.findIndex(
        (t) => t !== null && t.id === ticketId && t.ready && t.targetType === 'PACKAGING'
      );
      const passTicket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
      const heldTicket = prev.server.heldTrays.find(
        (t) => t.id === ticketId && t.targetType === 'PACKAGING'
      );
      if (!passTicket && !heldTicket) return;

      soundFX.playUiClick();
      setSelectedTrayId(null);
      if (passTicket) {
        enqueueServerTasks([
          { type: 'PICKUP_TRAY', ticketId: passTicket.id, passSlotIndex: passIdx },
          { type: 'SERVE_PACKAGING' },
        ]);
      } else {
        enqueueServerTasks([{ type: 'SERVE_PACKAGING' }]);
      }
    },
    [floorStateRef, setSelectedTrayId, enqueueServerTasks]
  );

  const handleClickPhone = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    const call = prev.activePhoneCall;
    if (call && (call.stage === 'RINGING' || call.stage === 'ANSWERED')) {
      enqueueServerTasks([{ type: 'ANSWER_PHONE', phoneOrderId: call.id }]);
    } else {
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PHONE' }]);
    }
  }, [floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleClickPackagingTable = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    if (prev.packagingSlot) {
      soundFX.playUiClick();
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PACKAGING' }]);
      return;
    }

    const heldToGo = prev.server.heldTrays.find((t) => t.targetType === 'PACKAGING');
    if (heldToGo) {
      soundFX.playUiClick();
      setSelectedTrayId(null);
      enqueueServerTasks([{ type: 'SERVE_PACKAGING' }]);
      return;
    }

    const passIdx = prev.passSlots.findIndex(
      (t) => t !== null && t.ready && t.targetType === 'PACKAGING'
    );
    const passTicket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
    if (!passTicket) {
      soundFX.playUiClick();
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PACKAGING' }]);
      return;
    }

    const pickupAlreadyQueued =
      (prev.server.activeTask?.type === 'PICKUP_TRAY' &&
        prev.server.activeTask.ticketId === passTicket.id) ||
      prev.server.taskQueue.some(
        (t) => t.type === 'PICKUP_TRAY' && t.ticketId === passTicket.id
      );

    soundFX.playUiClick();
    setSelectedTrayId(null);
    if (pickupAlreadyQueued) {
      enqueueServerTasks([{ type: 'SERVE_PACKAGING' }]);
    } else {
      enqueueServerTasks([
        { type: 'PICKUP_TRAY', ticketId: passTicket.id, passSlotIndex: passIdx },
        { type: 'SERVE_PACKAGING' },
      ]);
    }
  }, [floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, setSelectedTrayId, enqueueServerTasks]);

  const handleUseAwning = useCallback(() => {
    const prev = floorStateRef.current;
    if (!prev.hasIndoorPatio) return;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    if (prev.awningExtendedSec <= 0 && prev.awningCooldownSec <= 0) {
      enqueueServerTasks([{ type: 'USE_AWNING' }]);
    } else {
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'AWNING' }]);
    }
  }, [floorStateRef, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  return {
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
  };
}
