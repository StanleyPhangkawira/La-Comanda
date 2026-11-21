import React, { useCallback } from 'react';
import {
  DrinkTarget,
  getSeatOffsetsForCapacity,
} from '../components/floor/floorCoords';
import {
  FloorSimState,
  READ_MENU_SECONDS,
  SERVICE_BONUS_SECONDS,
  STYLIST_SETUP_SEC,
  isSameServerTask,
} from '../engine/floorSimHelpers';
import { createSeatMatchFloatingPopup, FloatingTipPopup } from '../engine/floatingPopups';
import { ARCHETYPE_RULES, createInitialSeatedSlots } from '../engine/tableProgression';
import {
  BistroColor,
  SeatMatchPopup,
  SeatedCustomer,
  ServerTask,
} from '../types/game';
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
      if (
        !party ||
        !slot ||
        slot.state !== 'EMPTY' ||
        (slot.decorSetupTimerSec ?? 0) > 0 ||
        slot.capacity < party.size
      ) {
        return;
      }

      const finalSlots =
        overrideSlots && overrideSlots.length === slot.capacity
          ? overrideSlots
          : createInitialSeatedSlots(party.customers, slot.capacity);
      const arch = ARCHETYPE_RULES[party.archetype];
      const seats = getSeatOffsetsForCapacity(slot.capacity);

      const prevStreaks =
        slot.seatStreaks && slot.seatStreaks.length === slot.capacity
          ? slot.seatStreaks
          : Array.from({ length: slot.capacity }, () => 0);

      const immediateSeatColors = [...slot.seatColors];
      const nextSeatStreaks = [...prevStreaks];
      const seatMatchPopups: Array<SeatMatchPopup | null> = Array.from(
        { length: slot.capacity },
        () => null
      );
      const newFloatingPopups: FloatingTipPopup[] = [];

      let matchedSeats = 0;
      let firstMatchedColor: BistroColor | null = null;
      let streakScoreSum = 0;
      let streakTipsSum = 0;

      for (let sIdx = 0; sIdx < finalSlots.length; sIdx++) {
        const cust = finalSlots[sIdx];
        if (!cust) continue;

        const chairColor = slot.seatColors[sIdx];
        const prevStreak = prevStreaks[sIdx] ?? 0;

        const isSeatMatched = arch.prefersDifferentChairColor
          ? !chairColor || chairColor !== cust.colorId
          : Boolean(chairColor && chairColor === cust.colorId);

        if (isSeatMatched) {
          const nextStreak = Math.min(4, Math.max(2, prevStreak + 1));
          nextSeatStreaks[sIdx] = nextStreak;
          immediateSeatColors[sIdx] = cust.colorId;
          matchedSeats++;
          if (!firstMatchedColor) firstMatchedColor = cust.colorId;

          const seatBaseAmount = Math.floor(100 / 6);
          const seatReward = Math.floor((100 * nextStreak) / 6);
          streakScoreSum += seatReward;
          streakTipsSum += 14 * nextStreak;
          seatMatchPopups[sIdx] = {
            amount: seatBaseAmount,
            streak: nextStreak,
            colorId: cust.colorId,
            timerSec: 1.05,
          };
          const seat = seats[sIdx];
          if (seat) {
            newFloatingPopups.push(
              createSeatMatchFloatingPopup(
                slot.x + seat.x + (seat.side === 'left' ? 2 : -2),
                slot.y + seat.y - 58,
                seatBaseAmount,
                nextStreak,
                cust.colorId
              )
            );
          }
        } else {
          nextSeatStreaks[sIdx] = 1;
          immediateSeatColors[sIdx] = cust.colorId;
        }
      }

      const fullTableMatch = matchedSeats === party.size && matchedSeats >= 2;
      let nextColorChain = prev.colorChainCount;
      let nextLastSeatColor = prev.lastSeatColor;
      let matchScore = 0;
      let matchTips = 0;

      if (matchedSeats > 0 && firstMatchedColor) {
        nextColorChain = nextLastSeatColor === firstMatchedColor ? prev.colorChainCount + 1 : 1;
        nextLastSeatColor = firstMatchedColor;
        matchScore =
          streakScoreSum +
          (fullTableMatch ? Math.floor(100 / 6) : 0) +
          (nextColorChain >= 2 ? Math.floor((40 * nextColorChain) / 6) : 0);
        matchTips = Math.floor(
          ((streakTipsSum + (fullTableMatch ? 16 : 0) + nextColorChain * 5) * tipMultiplier) / 6
        );
      } else {
        nextColorChain = 0;
        nextLastSeatColor = null;
      }

      soundFX.playSeatGuests();
      if (matchedSeats > 0) {
        window.setTimeout(() => soundFX.playColorSeatMatch(), 45);
      }

      const orderedCustomers = finalSlots.filter((c): c is SeatedCustomer => c !== null);
      const nextSlots = prev.slots.map((s) =>
        s.slotIndex === slotIndex
          ? {
              ...s,
              state: 'OCCUPIED' as const,
              seatColors: immediateSeatColors,
              seatStreaks: nextSeatStreaks,
              party: {
                ...party,
                customers: orderedCustomers,
                seatedSlots: finalSlots,
                seatMatchPopups,
                phase: 'READING_MENU' as const,
                phaseTimerSec: READ_MENU_SECONDS * arch.readMultiplier,
                phaseTotalSec: READ_MENU_SECONDS * arch.readMultiplier,
                hearts: Math.min(party.maxHearts, party.hearts + matchedSeats),
                secondsUntilHeartLoss: party.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
                question: {
                  ...party.question,
                  tableLabel: `Table ${s.tableNumber}`,
                },
              },
            }
          : s
      );

      commitFloorState({
        ...prev,
        slots: nextSlots,
        waitingQueue: prev.waitingQueue.filter((p) => p.id !== partyId),
        floatingPopups: [...prev.floatingPopups, ...newFloatingPopups],
        lastSeatColor: nextLastSeatColor,
        colorChainCount: nextColorChain,
      });

      if (matchScore > 0) onAddScore(matchScore);
      if (matchTips > 0) onAddTips(matchTips);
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
        enqueueServerTasks([{ type: 'DRINK_TABLE', slotIndex: target.slotIndex }]);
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
      const slot = prev.slots[slotIndex];
      if (!slot || slot.state !== 'OCCUPIED' || slot.party?.phase !== 'WAITING_DESSERT') return;
      soundFX.playUiClick();
      setIsDessertArmed(false);
      enqueueServerTasks([{ type: 'SERVE_DESSERT', slotIndex }]);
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
      const slot = prev.slots[slotIndex];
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
      enqueueServerTasks([{ type: 'SERVE_TAPAS', slotIndex }]);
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
      const passIdx = prev.passSlots.findIndex((t) => t !== null && t.id === ticketId && t.ready);
      const ticket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
      const heldTicket = prev.server.heldTrays.find((t) => t.id === ticketId);
      const targetTicket = ticket || heldTicket;
      if (
        !targetTicket ||
        targetTicket.targetType === 'PACKAGING' ||
        targetTicket.slotIndex !== slotIndex
      ) {
        return;
      }

      soundFX.playUiClick();
      setSelectedTrayId(null);
      if (ticket) {
        enqueueServerTasks([
          { type: 'PICKUP_TRAY', ticketId: ticket.id, passSlotIndex: passIdx },
          { type: 'SERVE_TRAY', slotIndex },
        ]);
      } else {
        enqueueServerTasks([{ type: 'SERVE_TRAY', slotIndex }]);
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

  return {
    enqueueServerTasks,
    handleSeatPartyImmediate,
    handleGiveDrink,
    handleUsePodium,
    handleGiveDessert,
    handleGiveTapas,
    handleUseVinyl,
    handleAssignStylist,
    handleClickElectricityPanel,
    handleDragServeTray,
    handleDragServePackaging,
    handleClickPhone,
    handleClickPackagingTable,
  };
}
