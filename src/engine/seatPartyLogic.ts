import {
  FloorSimState,
  READ_MENU_SECONDS,
  SERVICE_BONUS_SECONDS,
} from './floorSimHelpers';
import {
  createBadgeFloatingPopup,
  createSeatMatchFloatingPopup,
  FloatingTipPopup,
} from './floatingPopups';
import { ARCHETYPE_RULES, createInitialSeatedSlots } from './tableProgression';
import {
  evaluateWorldSeatingArrivalBonus,
  getSeatOffsetsForTableSlot,
} from './worldMechanics';
import {
  findCounterBarSeatRun,
  getBarGroupId,
  getCounterBarRunStartingAt,
  isCounterBarSlot,
} from './counterBarLogic';
import {
  BistroColor,
  CustomerParty,
  SeatMatchPopup,
  SeatedCustomer,
  TableSlot,
} from '../types/game';

export interface SeatPartyOutcome {
  nextSlot: TableSlot;
  nextSlots: TableSlot[];
  newFloatingPopups: FloatingTipPopup[];
  matchedSeats: number;
  matchScore: number;
  matchTips: number;
  nextLastSeatColor: BistroColor | null;
  nextColorChain: number;
  scenicSparkle: boolean;
}

function resolveSeatPartyAtCounterBar(
  prev: FloorSimState,
  slot: TableSlot,
  party: CustomerParty,
  tipMultiplier: number
): SeatPartyOutcome | null {
  const run =
    getCounterBarRunStartingAt(prev.slots, slot.slotIndex, party.size) ??
    findCounterBarSeatRun(prev.slots, party.size, slot.x, slot.y, getBarGroupId(slot));
  if (!run) return null;

  const arch = ARCHETYPE_RULES[party.archetype];
  // Strictly preserve waiting-line left-to-right customer order on the Counter Bar
  const orderedCustomers = [...party.customers];
  const seatMatchPopups: Array<SeatMatchPopup | null> = Array.from(
    { length: orderedCustomers.length },
    () => null
  );
  const newFloatingPopups: FloatingTipPopup[] = [];

  let matchedSeats = 0;
  let firstMatchedColor: BistroColor | null = null;
  let streakScoreSum = 0;
  let streakTipsSum = 0;

  const updatedBySlotIdx = new Map<
    number,
    { seatColor: BistroColor; seatStreak: number }
  >();

  for (let cIdx = 0; cIdx < orderedCustomers.length; cIdx++) {
    const cust = orderedCustomers[cIdx];
    const targetIdx = run.slotIndices[cIdx];
    const stoolSlot = prev.slots[targetIdx];
    const chairColor = stoolSlot?.seatColors[0] ?? null;
    const prevStreak = stoolSlot?.seatStreaks?.[0] ?? 0;

    const isSeatMatched = arch.prefersDifferentChairColor
      ? !chairColor || chairColor !== cust.colorId
      : Boolean(chairColor && chairColor === cust.colorId);

    if (isSeatMatched) {
      const nextStreak = Math.min(4, Math.max(2, prevStreak + 1));
      updatedBySlotIdx.set(targetIdx, {
        seatColor: cust.colorId,
        seatStreak: nextStreak,
      });
      matchedSeats++;
      if (!firstMatchedColor) firstMatchedColor = chairColor ?? cust.colorId;

      const seatBaseAmount = Math.floor(100 / 6);
      const seatReward = Math.floor((100 * nextStreak) / 6);
      streakScoreSum += seatReward;
      streakTipsSum += 14 * nextStreak;
      seatMatchPopups[cIdx] = {
        amount: seatBaseAmount,
        streak: nextStreak,
        colorId: cust.colorId,
        timerSec: 1.05,
      };
      if (stoolSlot) {
        newFloatingPopups.push(
          createSeatMatchFloatingPopup(
            stoolSlot.x,
            stoolSlot.y - 40,
            seatBaseAmount,
            nextStreak,
            cust.colorId
          )
        );
      }
    } else {
      updatedBySlotIdx.set(targetIdx, {
        seatColor: cust.colorId,
        seatStreak: 1,
      });
    }
  }

  const fullTableMatch = matchedSeats === party.size && matchedSeats >= 2;
  let nextColorChain = prev.colorChainCount;
  let nextLastSeatColor = prev.lastSeatColor;
  let matchScore = 0;
  let matchTips = 0;

  if (matchedSeats > 0 && firstMatchedColor) {
    nextColorChain =
      nextLastSeatColor === firstMatchedColor ? prev.colorChainCount + 1 : 1;
    nextLastSeatColor = firstMatchedColor;
    matchScore =
      streakScoreSum +
      (fullTableMatch ? Math.floor(100 / 6) : 0) +
      (nextColorChain >= 2 ? Math.floor((40 * nextColorChain) / 6) : 0);
    matchTips = Math.floor(
      ((streakTipsSum + (fullTableMatch ? 16 : 0) + nextColorChain * 5) *
        tipMultiplier) /
        6
    );
  } else {
    nextColorChain = 0;
    nextLastSeatColor = null;
  }

  const leadSlot = prev.slots[run.leadSlotIndex];
  const seatedParty: CustomerParty = {
    ...party,
    customers: orderedCustomers,
    seatedSlots: orderedCustomers,
    seatMatchPopups,
    phase: 'READING_MENU',
    phaseTimerSec: READ_MENU_SECONDS * arch.readMultiplier,
    phaseTotalSec: READ_MENU_SECONDS * arch.readMultiplier,
    hearts: Math.min(party.maxHearts, party.hearts + matchedSeats),
    secondsUntilHeartLoss: party.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
    question: {
      ...party.question,
      tableLabel: `Bar ${leadSlot.tableNumber}`,
    },
  };

  const claimedSet = new Set(run.slotIndices);
  let nextLeadSlot: TableSlot = leadSlot;
  const nextSlots = prev.slots.map((s) => {
    if (!claimedSet.has(s.slotIndex)) return s;
    const upd = updatedBySlotIdx.get(s.slotIndex);
    const nextSeatColors: Array<BistroColor | null> = [
      upd?.seatColor ?? s.seatColors[0] ?? null,
    ];
    const nextSeatStreaks = [upd?.seatStreak ?? s.seatStreaks?.[0] ?? 1];

    if (s.slotIndex === run.leadSlotIndex) {
      nextLeadSlot = {
        ...s,
        state: 'OCCUPIED',
        seatColors: nextSeatColors,
        seatStreaks: nextSeatStreaks,
        barSpan: party.size,
        barLeadSlotIndex: null,
        party: seatedParty,
      };
      return nextLeadSlot;
    }

    return {
      ...s,
      state: 'OCCUPIED' as const,
      seatColors: nextSeatColors,
      seatStreaks: nextSeatStreaks,
      barSpan: 0,
      barLeadSlotIndex: run.leadSlotIndex,
      party: null,
    };
  });

  return {
    nextSlot: nextLeadSlot,
    nextSlots,
    newFloatingPopups,
    matchedSeats,
    matchScore,
    matchTips,
    nextLastSeatColor,
    nextColorChain,
    scenicSparkle: false,
  };
}

/**
 * Resolves seating a waiting party at `slot`, honoring:
 * - World 9 unified 6-seat free-combine Counter Bar (left-to-right waiting-line order)
 * - Standard & Plush Booth chair color matching and streaks
 * - World 12 Plush Booth `colorLocked` velvet (never recolored on mismatch)
 * - World 11 Scenic Edge arrival bonuses (+1♥ for Tourists/Couples/Critics & auto-skip Tourist photo)
 */
export function resolveSeatPartyAtSlot(
  prev: FloorSimState,
  slot: TableSlot,
  party: CustomerParty,
  tipMultiplier: number,
  overrideSlots?: Array<SeatedCustomer | null>
): SeatPartyOutcome {
  if (isCounterBarSlot(slot)) {
    const barOutcome = resolveSeatPartyAtCounterBar(prev, slot, party, tipMultiplier);
    if (barOutcome) return barOutcome;
  }

  const finalSlots =
    overrideSlots && overrideSlots.length === slot.capacity
      ? overrideSlots
      : createInitialSeatedSlots(party.customers, slot.capacity);
  const arch = ARCHETYPE_RULES[party.archetype];
  const seats = getSeatOffsetsForTableSlot(slot);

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
      if (!slot.colorLocked) {
        immediateSeatColors[sIdx] = cust.colorId;
      }
      matchedSeats++;
      if (!firstMatchedColor) firstMatchedColor = chairColor ?? cust.colorId;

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
      if (!slot.colorLocked) {
        immediateSeatColors[sIdx] = cust.colorId;
      }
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

  const arrivalBonus = evaluateWorldSeatingArrivalBonus(slot, party);
  if (arrivalBonus.scenicSparkle) {
    newFloatingPopups.push(
      createBadgeFloatingPopup(slot.x, slot.y - 60, 'heart', '☀ +1', 'gold')
    );
  }

  const orderedCustomers = finalSlots.filter((c): c is SeatedCustomer => c !== null);
  const nextSlot: TableSlot = {
    ...slot,
    state: 'OCCUPIED',
    seatColors: immediateSeatColors,
    seatStreaks: nextSeatStreaks,
    party: {
      ...party,
      customers: orderedCustomers,
      seatedSlots: finalSlots,
      seatMatchPopups,
      phase: 'READING_MENU',
      phaseTimerSec: READ_MENU_SECONDS * arch.readMultiplier,
      phaseTotalSec: READ_MENU_SECONDS * arch.readMultiplier,
      hearts: Math.min(
        party.maxHearts,
        party.hearts + matchedSeats + arrivalBonus.bonusHearts
      ),
      photoCompleted: party.photoCompleted || arrivalBonus.skipTouristPhoto,
      photoPending: arrivalBonus.skipTouristPhoto ? false : party.photoPending,
      secondsUntilHeartLoss: party.secondsUntilHeartLoss + SERVICE_BONUS_SECONDS,
      question: {
        ...party.question,
        tableLabel: `Table ${slot.tableNumber}`,
      },
    },
  };

  const nextSlots = prev.slots.map((s) =>
    s.slotIndex === slot.slotIndex ? nextSlot : s
  );

  return {
    nextSlot,
    nextSlots,
    newFloatingPopups,
    matchedSeats,
    matchScore,
    matchTips,
    nextLastSeatColor,
    nextColorChain,
    scenicSparkle: arrivalBonus.scenicSparkle,
  };
}
