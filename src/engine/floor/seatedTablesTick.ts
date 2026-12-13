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

    if (party.annoyedTimerSec && party.annoyedTimerSec > 0) {
      const nextAnnoyed = party.annoyedTimerSec - dt;
      party = {
        ...party,
        annoyedTimerSec: nextAnnoyed > 0 ? nextAnnoyed : undefined,
      };
    }

    if (party.calmFreezeSec && party.calmFreezeSec > 0) {
      party = {
        ...party,
        calmFreezeSec: Math.max(0, party.calmFreezeSec - dt),
      };
    }

    if (party.tapasEatTimerSec && party.tapasEatTimerSec > 0) {
      const nextTapas = party.tapasEatTimerSec - activeDeviceDt;
      party = {
        ...party,
        tapasEatTimerSec: nextTapas > 0 ? nextTapas : undefined,
        tapasEatTotalSec: nextTapas > 0 ? party.tapasEatTotalSec : undefined,
      };
    }

    const isFrozen =
      ctx.infinitePatience ||
      (party.calmFreezeSec ?? 0) > 0 ||
      (party.tapasEatTimerSec ?? 0) > 0;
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

    if (!ctx.infinitePatience && triggerRingAnnoyance && party.phase !== 'CELEBRATING_PAYMENT') {
      const isEatingPhase =
        party.phase === 'EATING' ||
        party.phase === 'EATING_DESSERT';
      const heartDrop = arch.phoneAnnoyanceHearts ?? 1;
      const reducedHearts = party.hearts - heartDrop;
      if (!isEatingPhase && reducedHearts <= 0) {
        ctx.angryDepartures += 1;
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
      party = {
        ...party,
        hearts: Math.max(1, reducedHearts),
        annoyedTimerSec: ANNOYED_FACE_DURATION_SEC,
      };
    }

    if (party.seatMatchPopups) {
      let anyActivePopup = false;
      const tickedPopups = party.seatMatchPopups.map((mp) => {
        if (!mp) return null;
        const nextT = mp.timerSec - dt;
        if (nextT <= 0) return null;
        anyActivePopup = true;
        return { ...mp, timerSec: nextT };
      });
      party = {
        ...party,
        seatMatchPopups: anyActivePopup ? tickedPopups : undefined,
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
      }
      if (hearts <= 0) {
        ctx.angryDepartures += 1;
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
      }
      if (hearts <= 0) {
        ctx.angryDepartures += 1;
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
