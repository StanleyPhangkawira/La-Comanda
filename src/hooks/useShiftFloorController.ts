import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DrinkTarget,
  FloorRoomSize,
  getFloorRoomLayoutCoords,
  getSeatOffsetsForCapacity,
} from '../components/floor/floorCoords';
import { PanelScreenAnchor } from '../components/PowerOutageOverlay';
import {
  FloorSimState,
  PendingPartySpec,
  READ_MENU_SECONDS,
  SERVICE_BONUS_SECONDS,
  STYLIST_SETUP_SEC,
  computeServerWaypoints,
  isSameServerTask,
} from '../engine/floorSimHelpers';
import { stepFloorTick } from '../engine/floorTickEngine';
import { FloatingTipPopup, createSeatMatchFloatingPopup } from '../engine/floatingPopups';
import { createInitialEmptyFloorState } from '../engine/shiftTicketHelpers';
import {
  ARCHETYPE_RULES,
  ObstacleRect,
  createInitialSeatedSlots,
  resolveWalkableFloorPoint,
} from '../engine/tableProgression';
import {
  ActivePhoneCall,
  BistroColor,
  CustomPracticeSession,
  CustomerParty,
  GameScreen,
  LevelConfig,
  SeatMatchPopup,
  SeatedCustomer,
  ServerTask,
  StarDifficulty,
} from '../types/game';
import { ResolvedUpgradeEffects } from '../utils/progressStorage';
import { soundFX } from '../utils/sound';

interface UseShiftFloorControllerParams {
  roomSize?: FloorRoomSize;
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
  simSpeedMultiplier?: number;
  autoFillOrders?: boolean;
  onAutoFillOrderSlot?: (slotIndex: number) => void;
  onAutoFillPhoneOrder?: () => void;
  onAutoResolveOutage?: () => void;
}

export function useShiftFloorController(params: UseShiftFloorControllerParams) {
  const {
    roomSize = 'STANDARD',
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
    simSpeedMultiplier = 1,
    autoFillOrders = false,
    onAutoFillOrderSlot,
    onAutoFillPhoneOrder,
    onAutoResolveOutage,
  } = params;

  const [floorState, setFloorState] = useState<FloorSimState>(() =>
    createInitialEmptyFloorState()
  );
  const floorStateRef = useRef<FloorSimState>(floorState);

  const commitFloorState = useCallback((next: FloorSimState) => {
    floorStateRef.current = next;
    setFloorState(next);
  }, []);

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
    [commitFloorState]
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
          ((streakTipsSum + (fullTableMatch ? 16 : 0) + nextColorChain * 5) *
            upgradeEffects.tipMultiplier) /
            6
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
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      upgradeEffects.tipMultiplier,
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
    [hasDrinkCooler, enqueueServerTasks]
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
  }, [hasPodium, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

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
    [hasDessertStand, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]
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
    [hasTapasStand, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]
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
  }, [hasVinylPlayer, shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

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
        s.slotIndex === slotIndex
          ? {
              ...s,
              decorSetupTimerSec: STYLIST_SETUP_SEC,
            }
          : s
      );
      commitFloorState({
        ...prev,
        slots: nextSlots,
        stylistAvailable: false,
        stylistUsedCount: prev.stylistUsedCount + 1,
      });
    },
    [shiftStatus, isTutorialOpen, showServerIntro, commitFloorState]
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
  }, [hasElectricityPanel, shiftStatus, isTutorialOpen, showServerIntro, commitFloorState, enqueueServerTasks]);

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
    [enqueueServerTasks]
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
    [enqueueServerTasks]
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
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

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
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleSelectReadyTray = useCallback(
    (ticketId: string | null) => {
      if (!ticketId) {
        setSelectedTrayId(null);
        return;
      }
      const prev = floorStateRef.current;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const passIdx = prev.passSlots.findIndex((t) => t !== null && t.id === ticketId && t.ready);
      const ticket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
      if (!ticket) return;
      const queuedPickups = prev.server.taskQueue.filter((t) => t.type === 'PICKUP_TRAY').length;
      const activePickup = prev.server.activeTask?.type === 'PICKUP_TRAY' ? 1 : 0;
      soundFX.playUiClick();
      if (prev.server.heldTrays.length + queuedPickups + activePickup < 2) {
        setSelectedTrayId(ticketId);
        enqueueServerTasks([{ type: 'PICKUP_TRAY', ticketId, passSlotIndex: passIdx }]);
      } else {
        enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'PASS', passSlotIndex: passIdx }]);
      }
    },
    [enqueueServerTasks]
  );

  const handleClickPassSlot = useCallback(
    (passSlotIndex: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      soundFX.playUiClick();
      const ticket = passSlotIndex >= 0 ? prev.passSlots[passSlotIndex] ?? null : null;
      const queuedPickups = prev.server.taskQueue.filter((t) => t.type === 'PICKUP_TRAY').length;
      const activePickup = prev.server.activeTask?.type === 'PICKUP_TRAY' ? 1 : 0;
      if (ticket?.ready && prev.server.heldTrays.length + queuedPickups + activePickup < 2) {
        setSelectedTrayId(ticket.id);
        enqueueServerTasks([{ type: 'PICKUP_TRAY', ticketId: ticket.id, passSlotIndex }]);
      } else {
        enqueueServerTasks([
          {
            type: 'WALK_STATION',
            stationKind: 'PASS',
            passSlotIndex: passSlotIndex >= 0 ? passSlotIndex : undefined,
          },
        ]);
      }
    },
    [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]
  );

  const handleClickCoolerStation = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'COOLER' }]);
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleClickDessertStation = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'DESSERT' }]);
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleClickTapasStation = useCallback(() => {
    const prev = floorStateRef.current;
    if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
    if (prev.electricityOutage) {
      soundFX.playWrongPenalty();
      return;
    }
    soundFX.playUiClick();
    enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'TAPAS' }]);
  }, [shiftStatus, isTutorialOpen, showServerIntro, enqueueServerTasks]);

  const handleClickTable = useCallback(
    (slotIndex: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;
      if (prev.electricityOutage) {
        soundFX.playWrongPenalty();
        return;
      }
      const slot = prev.slots[slotIndex];
      if (!slot) return;

      if (
        isStylistArmed &&
        prev.stylistAvailable &&
        slot.state === 'EMPTY' &&
        !slot.isDecorated &&
        !(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0) &&
        !(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0)
      ) {
        handleAssignStylist(slotIndex);
        return;
      }

      if (
        isDrinkArmed &&
        slot.state === 'OCCUPIED' &&
        slot.party &&
        slot.party.phase !== 'CELEBRATING_PAYMENT'
      ) {
        handleGiveDrink({ kind: 'TABLE', slotIndex });
        return;
      }

      if (slot.state === 'DIRTY') {
        soundFX.playUiClick();
        enqueueServerTasks([{ type: 'BUS', slotIndex }]);
        return;
      }

      if (slot.state === 'OCCUPIED' && slot.party) {
        const party = slot.party;

        if (party.phase === 'WAITING_DESSERT' && (isDessertArmed || hasDessertStand)) {
          handleGiveDessert(slotIndex);
          return;
        }

        const needsPreMealTapas = Boolean(
          party.wantsTapas &&
            !party.tapasServed &&
            (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
            party.orderStatus !== 'SERVED'
        );
        if (
          needsPreMealTapas &&
          (isTapasArmed ||
            (hasTapasStand &&
              (party.phase === 'READING_MENU' ||
                (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'COOKING'))))
        ) {
          handleGiveTapas(slotIndex);
          return;
        }

        const photoAlreadyQueued =
          (prev.server.activeTask?.type === 'PHOTO' && prev.server.activeTask.slotIndex === slotIndex) ||
          prev.server.taskQueue.some((t) => t.type === 'PHOTO' && t.slotIndex === slotIndex);
        if (party.photoPending && !photoAlreadyQueued) {
          soundFX.playUiClick();
          enqueueServerTasks([{ type: 'PHOTO', slotIndex }]);
          return;
        }

        if (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'READY_ON_PASS') {
          const isHeld = prev.server.heldTrays.some((t) => t.slotIndex === slotIndex);
          const passIdx = prev.passSlots.findIndex(
            (t) => t !== null && t.slotIndex === slotIndex && t.ready
          );
          const passTicket = passIdx >= 0 ? prev.passSlots[passIdx] ?? undefined : undefined;
          const pickupAlreadyQueued =
            (prev.server.activeTask?.type === 'PICKUP_TRAY' &&
              passTicket &&
              prev.server.activeTask.ticketId === passTicket.id) ||
            prev.server.taskQueue.some(
              (t) => t.type === 'PICKUP_TRAY' && passTicket && t.ticketId === passTicket.id
            );

          setSelectedTrayId(null);
          if (isHeld || pickupAlreadyQueued) {
            soundFX.playUiClick();
            enqueueServerTasks([{ type: 'SERVE_TRAY', slotIndex }]);
            return;
          }
          if (passTicket) {
            soundFX.playUiClick();
            enqueueServerTasks([
              { type: 'PICKUP_TRAY', ticketId: passTicket.id, passSlotIndex: passIdx },
              { type: 'SERVE_TRAY', slotIndex },
            ]);
            return;
          }
        }

        if (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'WAITING_ORDER') {
          soundFX.playUiClick();
          enqueueServerTasks([{ type: 'ORDER', slotIndex }]);
          return;
        }
      }

      soundFX.playUiClick();
      enqueueServerTasks([{ type: 'WALK_STATION', stationKind: 'TABLE', slotIndex }]);
    },
    [
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      isStylistArmed,
      isDrinkArmed,
      isDessertArmed,
      isTapasArmed,
      hasDessertStand,
      hasTapasStand,
      handleAssignStylist,
      handleGiveDrink,
      handleGiveDessert,
      handleGiveTapas,
      enqueueServerTasks,
    ]
  );

  const handleClickFloor = useCallback(
    (svgX: number, svgY: number) => {
      const prev = floorStateRef.current;
      if (shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro || prev.startingPeriodSec > 0) return;

      const roomCoords = getFloorRoomLayoutCoords(roomSize, isMobileViewportRef.current);
      const extraObstacles: ObstacleRect[] = hasPhoneOrders ? [roomCoords.takeoutObstacle] : [];
      const dest = resolveWalkableFloorPoint(svgX, svgY, prev.slots, extraObstacles, roomSize);
      if (!dest) return;

      soundFX.playUiClick();
      const nextRing = {
        id: `tap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        x: dest.x,
        y: dest.y,
        elapsedSec: 0,
        durationSec: 0.55,
      };
      const moveTask: ServerTask = { type: 'MOVE_TO', x: dest.x, y: dest.y };

      if (!prev.server.activeTask || prev.server.activeTask.type === 'MOVE_TO') {
        const waypoints = computeServerWaypoints(
          prev.server.x,
          prev.server.y,
          dest.x,
          dest.y,
          prev.slots,
          extraObstacles,
          roomSize
        );
        commitFloorState({
          ...prev,
          floorTapRing: nextRing,
          server: {
            ...prev.server,
            activeTask: moveTask,
            waypoints,
            taskWaitSec: 0,
          },
        });
      } else {
        const queueCopy: ServerTask[] = prev.server.taskQueue.filter(
          (t) => t.type !== 'MOVE_TO'
        );
        if (queueCopy.length < 6) {
          queueCopy.push(moveTask);
        }
        commitFloorState({
          ...prev,
          floorTapRing: nextRing,
          server: {
            ...prev.server,
            taskQueue: queueCopy,
          },
        });
      }
    },
    [
      shiftStatus,
      isTutorialOpen,
      showServerIntro,
      hasPhoneOrders,
      roomSize,
      isMobileViewportRef,
      commitFloorState,
    ]
  );

  // 60FPS Simulation Loop
  useEffect(() => {
    if (screen !== 'PLAYING' || shiftStatus !== 'PLAYING' || isTutorialOpen || showServerIntro) return;

    let cancelled = false;
    let rafId = 0;
    let lastTimestamp = performance.now();

    const stepSimulation = (now: number) => {
      if (cancelled) return;
      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const baseDt = Math.min(0.033, Math.max(0.001, rawDt));
      const dt = baseDt * Math.max(1, Math.min(3, simSpeedMultiplier));

      const out = stepFloorTick({
        roomSize,
        prev: floorStateRef.current,
        dt,
        menuOpenNow: isMenuOpenRef.current,
        isPhoneMenuOpenNow: isPhoneMenuOpenRef.current,
        selectedSlotIndexNow: selectedSlotIndexRef.current,
        wiringModalNow: isWiringModalOpenRef.current,
        isMobileViewportNow: isMobileViewportRef.current,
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
        createWaitingParty,
        createIncomingPhoneCall,
      });

      commitFloorState(out.nextFloor);
      for (const fn of out.soundEvents) fn();
      if (out.scoreDelta > 0) onAddScore(out.scoreDelta);
      if (out.tipsDelta > 0) onAddTips(out.tipsDelta);
      if (out.servedDelta > 0) onAddServed(out.servedDelta);
      if (out.skippedPhoneCalls > 0) onSubtractDailyParties(out.skippedPhoneCalls);
      if (out.outageJustStarted) {
        setSelectedSlotIndex(null);
        setIsPhoneMenuOpen(false);
        setSelectedTrayId(null);
        setIsDrinkArmed(false);
        setIsDessertArmed(false);
        setIsTapasArmed(false);
        setIsStylistArmed(false);
      }
      if (out.openMenuSlot !== null) {
        if (autoFillOrders && onAutoFillOrderSlot) {
          onAutoFillOrderSlot(out.openMenuSlot);
        } else {
          setIsPhoneMenuOpen(false);
          setSelectedSlotIndex(out.openMenuSlot);
        }
      }
      if (out.openPhoneMenu) {
        if (autoFillOrders && onAutoFillPhoneOrder) {
          onAutoFillPhoneOrder();
        } else {
          setSelectedSlotIndex(null);
          setIsPhoneMenuOpen(true);
        }
      }
      if (out.openWiringModal) {
        if (autoFillOrders && onAutoResolveOutage) {
          onAutoResolveOutage();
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
    onAutoFillOrderSlot,
    onAutoFillPhoneOrder,
    onAutoResolveOutage,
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
    commitFloorState,
    onAddScore,
    onAddTips,
    onAddServed,
    onSubtractDailyParties,
  ]);

  return {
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
