import { soundFX } from '../../utils/sound';
import {
  ANNOYED_FACE_DURATION_SEC,
  CELEBRATING_PAYMENT_SECONDS,
} from '../floorSimHelpers';
import {
  createCheckoutFloatingPopup,
  createSmokePuff,
} from '../floatingPopups';
import {
  ARCHETYPE_RULES,
  createInitialSeatedSlots,
} from '../tableProgression';
import { FloorTickContext, bumpQuestEvent } from './tickContext';
import {
  computeWorldSeatingDrainMultiplier,
  getSeatOffsetsForTableSlot,
} from '../worldMechanics';
import {
  isCounterBarCompanion,
  isCounterBarSlot,
  transitionBarGroupState,
} from '../counterBarLogic';

export function tickSeatedTables(
  ctx: FloorTickContext,
  triggerRingAnnoyance: boolean
): void {
  const {
    dt,
    slowPatienceDt,
    activeDeviceDt,
    menuOpenNow,
    selectedSlotIndexNow,
    activeHeartIntervalSec,
    upgradeEffects,
    passSlots,
    chef,
    server,
    floatingPopups,
    smokePuffs,
    soundEvents,
  } = ctx;

  const purgePartyKitchenTickets = (partyId: string) => {
    for (let pIdx = 0; pIdx < passSlots.length; pIdx++) {
      if (passSlots[pIdx]?.partyId === partyId) {
        passSlots[pIdx] = null;
      }
    }
    chef.orderQueue = chef.orderQueue.filter((t) => t.partyId !== partyId);
    if (chef.activeOrder?.partyId === partyId) {
      chef.activeOrder = null;
      chef.dishName = null;
      chef.state = 'IDLE';
    }
    if (chef.carryingOrder?.partyId === partyId) {
      chef.carryingOrder = null;
      chef.targetPassSlot = null;
      chef.dishName = null;
      chef.state = 'WALKING_TO_STOVE';
    }
    server.heldTrays = server.heldTrays.filter((t) => t.partyId !== partyId);
  };

  const barTransitions: Array<{ leadSlotIndex: number; nextState: 'DIRTY' | 'EMPTY' }> = [];

  const slots = ctx.slots;
  for (let slotIdx = 0; slotIdx < slots.length; slotIdx++) {
    const slot = slots[slotIdx];
    if (isCounterBarCompanion(slot) || slot.state !== 'OCCUPIED' || !slot.party) continue;
    let party = slot.party;
    const arch = ARCHETYPE_RULES[party.archetype];
    let dirtyBase = false;

    let annoyedTimerSec = party.annoyedTimerSec;
    if (annoyedTimerSec && annoyedTimerSec > 0) {
      const nextAnnoyed = annoyedTimerSec - dt;
      annoyedTimerSec = nextAnnoyed > 0 ? nextAnnoyed : undefined;
      dirtyBase = true;
    }

    let calmFreezeSec = party.calmFreezeSec;
    if (calmFreezeSec && calmFreezeSec > 0) {
      const nextCalm = Math.max(0, calmFreezeSec - dt);
      if (nextCalm === 0) ctx.discreteDirty = true;
      calmFreezeSec = nextCalm;
      dirtyBase = true;
    }

    let tapasEatTimerSec = party.tapasEatTimerSec;
    let tapasEatTotalSec = party.tapasEatTotalSec;
    if (tapasEatTimerSec && tapasEatTimerSec > 0) {
      const nextTapas = tapasEatTimerSec - activeDeviceDt;
      tapasEatTimerSec = nextTapas > 0 ? nextTapas : undefined;
      tapasEatTotalSec = nextTapas > 0 ? tapasEatTotalSec : undefined;
      dirtyBase = true;
    }

    const isFrozen =
      ctx.infinitePatience ||
      (calmFreezeSec ?? 0) > 0 ||
      (tapasEatTimerSec ?? 0) > 0;
    const baseArchDrain =
      party.archetype === 'COUPLE'
        ? slot.isDecorated
          ? 0.75
          : 1.25
        : arch.patienceDrainMultiplier * (slot.isDecorated ? 0.75 : 1.0);
    const vinylDrainMult = ctx.vinylActiveSec > 0 ? 0.75 : 1.0;
    const worldSeatingDrainMult = computeWorldSeatingDrainMultiplier(
      slot,
      party,
      ctx.patioWeather,
      ctx.awningExtendedSec
    );
    const effectiveDrainMultiplier = isFrozen
      ? 0
      : baseArchDrain * vinylDrainMult * worldSeatingDrainMult;

    let baseHearts = party.hearts;
    if (!ctx.infinitePatience && triggerRingAnnoyance && party.phase !== 'CELEBRATING_PAYMENT') {
      const isEatingPhase =
        party.phase === 'EATING' ||
        party.phase === 'EATING_DESSERT';
      const heartDrop = arch.phoneAnnoyanceHearts ?? 1;
      const reducedHearts = baseHearts - heartDrop;
      if (!isEatingPhase && reducedHearts <= 0) {
        ctx.angryDepartures += 1;
        ctx.discreteDirty = true;
        const seats = getSeatOffsetsForTableSlot(slot);
        const seatedList =
          party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity);
        seats.forEach((seat, sIdx) => {
          if (!seatedList[sIdx]) return;
          smokePuffs.push(createSmokePuff(slot.x + seat.x, slot.y + seat.y - 22, 1.0));
        });
        purgePartyKitchenTickets(party.id);
        if (isCounterBarSlot(slot)) {
          barTransitions.push({ leadSlotIndex: slot.slotIndex, nextState: 'EMPTY' });
        }
        slots[slotIdx] = {
          ...slot,
          state: 'EMPTY' as const,
          party: null,
          dirtyDishes: undefined,
        };
        continue;
      }
      const clampedHearts = Math.max(1, reducedHearts);
      if (clampedHearts !== baseHearts) ctx.discreteDirty = true;
      baseHearts = clampedHearts;
      annoyedTimerSec = ANNOYED_FACE_DURATION_SEC;
      dirtyBase = true;
    }

    let seatMatchPopups = party.seatMatchPopups;
    if (seatMatchPopups) {
      let anyActivePopup = false;
      const tickedPopups = new Array(seatMatchPopups.length);
      for (let mpIdx = 0; mpIdx < seatMatchPopups.length; mpIdx++) {
        const mp = seatMatchPopups[mpIdx];
        if (!mp) {
          tickedPopups[mpIdx] = null;
          continue;
        }
        const nextT = mp.timerSec - dt;
        if (nextT <= 0) {
          tickedPopups[mpIdx] = null;
        } else {
          anyActivePopup = true;
          tickedPopups[mpIdx] = { ...mp, timerSec: nextT };
        }
      }
      seatMatchPopups = anyActivePopup ? tickedPopups : undefined;
      dirtyBase = true;
    }

    if (dirtyBase) {
      party = {
        ...party,
        hearts: baseHearts,
        annoyedTimerSec,
        calmFreezeSec,
        tapasEatTimerSec,
        tapasEatTotalSec,
        seatMatchPopups,
      };
    }

    let photoPending = party.photoPending;
    let photoCooldownSec = party.photoCooldownSec;
    const blockingStateForPhoto =
      Boolean(party.wantsTapas && !party.tapasServed) ||
      (party.phase === 'READY_TO_ORDER' && party.orderStatus === 'WAITING_ORDER');
    if (
      arch.asksForPhotos &&
      !party.photoCompleted &&
      !photoPending &&
      !blockingStateForPhoto &&
      party.phase !== 'EATING' &&
      party.phase !== 'WAITING_DESSERT' &&
      party.phase !== 'EATING_DESSERT' &&
      party.phase !== 'CELEBRATING_PAYMENT'
    ) {
      photoCooldownSec -= slowPatienceDt;
      if (photoCooldownSec <= 0) {
        photoPending = true;
      }
    }

    if (party.phase === 'READING_MENU') {
      const nextTimer = party.phaseTimerSec - slowPatienceDt;
      if (nextTimer <= 0) {
        ctx.discreteDirty = true;
        soundEvents.push(() => soundFX.playMenuDoneReading());
        slots[slotIdx] = {
          ...slot,
          party: {
            ...party,
            photoPending,
            photoCooldownSec,
            phase: 'READY_TO_ORDER',
            orderStatus: 'WAITING_ORDER',
            phaseTimerSec: 0,
          },
        };
        continue;
      }
      slots[slotIdx] = {
        ...slot,
        party: {
          ...party,
          photoPending,
          photoCooldownSec,
          phaseTimerSec: nextTimer,
        },
      };
      continue;
    }

    if (party.phase === 'READY_TO_ORDER') {
      if (menuOpenNow && selectedSlotIndexNow === slot.slotIndex) {
        if (party !== slot.party) slots[slotIdx] = { ...slot, party };
        continue;
      }
      const drainRate = ctx.infinitePatience ? 0 : slowPatienceDt * effectiveDrainMultiplier;
      let timeLeft = party.secondsUntilHeartLoss - drainRate;
      let hearts = ctx.infinitePatience ? Math.max(party.hearts, party.maxHearts) : party.hearts;
      if (!ctx.infinitePatience && timeLeft <= 0) {
        hearts -= 1;
        timeLeft += activeHeartIntervalSec;
        ctx.discreteDirty = true;
      }
      if (hearts !== party.hearts) ctx.discreteDirty = true;
      if (hearts <= 0) {
        ctx.angryDepartures += 1;
        ctx.discreteDirty = true;
        const seats = getSeatOffsetsForTableSlot(slot);
        const seatedList =
          party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity);
        seats.forEach((seat, sIdx) => {
          if (!seatedList[sIdx]) return;
          smokePuffs.push(createSmokePuff(slot.x + seat.x, slot.y + seat.y - 22, 1.0));
        });
        purgePartyKitchenTickets(party.id);
        if (isCounterBarSlot(slot)) {
          barTransitions.push({ leadSlotIndex: slot.slotIndex, nextState: 'EMPTY' });
        }
        slots[slotIdx] = {
          ...slot,
          state: 'EMPTY' as const,
          party: null,
          dirtyDishes: undefined,
        };
        continue;
      }
      slots[slotIdx] = {
        ...slot,
        party: {
          ...party,
          photoPending,
          photoCooldownSec,
          hearts,
          secondsUntilHeartLoss: timeLeft,
        },
      };
      continue;
    }

    if (party.phase === 'EATING') {
      const nextTimer = party.phaseTimerSec - activeDeviceDt;
      if (nextTimer <= 0) {
        ctx.discreteDirty = true;
        if (party.wantsDessert && !party.dessertServed) {
          slots[slotIdx] = {
            ...slot,
            party: {
              ...party,
              phase: 'WAITING_DESSERT' as const,
              phaseTimerSec: 0,
              secondsUntilHeartLoss: Math.max(
                party.secondsUntilHeartLoss,
                activeHeartIntervalSec * 0.85
              ),
            },
          };
          continue;
        }

        const perCust = party.perCustomerPayment ?? Math.floor(85 / 6);
        const totalBill = party.pendingCheckoutScore ?? perCust * party.size;
        const checkoutTips = party.pendingCheckoutTips ?? Math.floor(20 / 6);
        ctx.scoreDelta += totalBill;
        ctx.tipsDelta += checkoutTips;
        if (party.hearts >= 5) {
          bumpQuestEvent(ctx, 'satisfiedParties', 1);
        }
        soundEvents.push(() => soundFX.playChaChing());

        const seats = getSeatOffsetsForTableSlot(slot);
        const seatedList =
          party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity);
        seats.forEach((seat, sIdx) => {
          if (!seatedList[sIdx]) return;
          floatingPopups.push(
            createCheckoutFloatingPopup(
              slot.x + seat.x + (seat.facing === 'back' ? 0 : seat.side === 'left' ? 2 : -2),
              slot.y + seat.y - 58,
              perCust
            )
          );
        });

        slots[slotIdx] = {
          ...slot,
          dirtyDishes: seatedList.map((cust) =>
            cust ? { avatarVariant: cust.avatarVariant, dishMode: 'MAIN' as const } : null
          ),
          party: {
            ...party,
            phase: 'CELEBRATING_PAYMENT' as const,
            phaseTimerSec: CELEBRATING_PAYMENT_SECONDS,
            phaseTotalSec: CELEBRATING_PAYMENT_SECONDS,
            perCustomerPayment: perCust,
          },
        };
        continue;
      }
      slots[slotIdx] = {
        ...slot,
        party: {
          ...party,
          phaseTimerSec: nextTimer,
        },
      };
      continue;
    }

    if (party.phase === 'WAITING_DESSERT') {
      const drainRate = ctx.infinitePatience ? 0 : slowPatienceDt * effectiveDrainMultiplier;
      let timeLeft = party.secondsUntilHeartLoss - drainRate;
      let hearts = ctx.infinitePatience ? Math.max(party.hearts, party.maxHearts) : party.hearts;
      if (!ctx.infinitePatience && timeLeft <= 0) {
        hearts -= 1;
        timeLeft += activeHeartIntervalSec;
        ctx.discreteDirty = true;
      }
      if (hearts !== party.hearts) ctx.discreteDirty = true;
      if (hearts <= 0) {
        ctx.angryDepartures += 1;
        ctx.discreteDirty = true;
        const seats = getSeatOffsetsForTableSlot(slot);
        const seatedList =
          party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity);
        seats.forEach((seat, sIdx) => {
          if (!seatedList[sIdx]) return;
          smokePuffs.push(createSmokePuff(slot.x + seat.x, slot.y + seat.y - 22, 1.0));
        });
        if (isCounterBarSlot(slot)) {
          barTransitions.push({ leadSlotIndex: slot.slotIndex, nextState: 'EMPTY' });
        }
        slots[slotIdx] = {
          ...slot,
          state: 'EMPTY' as const,
          party: null,
          dirtyDishes: undefined,
        };
        continue;
      }
      slots[slotIdx] = {
        ...slot,
        party: {
          ...party,
          hearts,
          secondsUntilHeartLoss: timeLeft,
        },
      };
      continue;
    }

    if (party.phase === 'EATING_DESSERT') {
      const nextTimer = party.phaseTimerSec - activeDeviceDt;
      if (nextTimer <= 0) {
        ctx.discreteDirty = true;
        const perCust = party.perCustomerPayment ?? Math.floor(85 / 6);
        const sideBonus = Math.floor(80 / 6);
        const finalPerCust = perCust + Math.floor(sideBonus / Math.max(1, party.size));
        const totalBill = (party.pendingCheckoutScore ?? perCust * party.size) + sideBonus;
        const sideTip = Math.floor(
          (15 * arch.tipMultiplier * upgradeEffects.tipMultiplier) / 6
        );
        const checkoutTips = (party.pendingCheckoutTips ?? Math.floor(20 / 6)) + sideTip;
        ctx.scoreDelta += totalBill;
        ctx.tipsDelta += checkoutTips;
        if (party.hearts >= 5) {
          bumpQuestEvent(ctx, 'satisfiedParties', 1);
        }
        soundEvents.push(() => soundFX.playChaChing());

        const seats = getSeatOffsetsForTableSlot(slot);
        const seatedList =
          party.seatedSlots ?? createInitialSeatedSlots(party.customers, slot.capacity);
        seats.forEach((seat, sIdx) => {
          if (!seatedList[sIdx]) return;
          floatingPopups.push(
            createCheckoutFloatingPopup(
              slot.x + seat.x + (seat.facing === 'back' ? 0 : seat.side === 'left' ? 2 : -2),
              slot.y + seat.y - 58,
              finalPerCust
            )
          );
        });

        slots[slotIdx] = {
          ...slot,
          dirtyDishes: seatedList.map((cust) =>
            cust ? { avatarVariant: cust.avatarVariant, dishMode: 'DESSERT' as const } : null
          ),
          party: {
            ...party,
            phase: 'CELEBRATING_PAYMENT' as const,
            phaseTimerSec: CELEBRATING_PAYMENT_SECONDS,
            phaseTotalSec: CELEBRATING_PAYMENT_SECONDS,
            perCustomerPayment: finalPerCust,
          },
        };
        continue;
      }
      slots[slotIdx] = {
        ...slot,
        party: {
          ...party,
          phaseTimerSec: nextTimer,
        },
      };
      continue;
    }

    if (party.phase === 'CELEBRATING_PAYMENT') {
      const nextTimer = party.phaseTimerSec - activeDeviceDt;
      if (nextTimer <= 0) {
        ctx.discreteDirty = true;
        if (isCounterBarSlot(slot)) {
          barTransitions.push({ leadSlotIndex: slot.slotIndex, nextState: 'DIRTY' });
        }
        slots[slotIdx] = {
          ...slot,
          state: 'DIRTY' as const,
          party: null,
        };
        continue;
      }
      slots[slotIdx] = {
        ...slot,
        party: {
          ...party,
          phaseTimerSec: nextTimer,
        },
      };
      continue;
    }

    if (party !== slot.party) {
      slots[slotIdx] = { ...slot, party };
    }
  }

  for (const tr of barTransitions) {
    ctx.slots = transitionBarGroupState(ctx.slots, tr.leadSlotIndex, tr.nextState);
  }
}
