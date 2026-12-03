import { createBadgeFloatingPopup, createSmokePuff } from '../engine/floatingPopups';
import { FloorSimState } from '../engine/floorSimHelpers';
import { getTableBadgeCoords } from '../engine/shiftTicketHelpers';
import { createInitialSeatedSlots } from '../engine/tableProgression';
import { getSeatOffsetsForTableSlot } from '../engine/worldMechanics';
import { transitionBarGroupState } from '../engine/counterBarLogic';

/**
 * Applies the -1 heart penalty (and potential angry departure) for a wrong answer
 * on a table whose customer archetype deducts hearts on mistakes.
 * Returns `true` if the party departed angrily (ticket drawer should close).
 */
export function applyTableHeartPenaltyOnWrongAnswer(
  prev: FloorSimState,
  selectedSlotIndex: number,
  commitFloorState: (next: FloorSimState) => void
): boolean {
  const slot = prev.slots[selectedSlotIndex];
  if (slot?.state !== 'OCCUPIED' || !slot.party) return false;

  const newHearts = slot.party.hearts - 1;
  if (newHearts <= 0) {
    const seats = getSeatOffsetsForTableSlot(slot);
    const seatedList =
      slot.party.seatedSlots ??
      createInitialSeatedSlots(slot.party.customers, slot.capacity);
    const extraPuffs = seats
      .map((seat, sIdx) =>
        seatedList[sIdx]
          ? createSmokePuff(slot.x + seat.x, slot.y + seat.y - 22, 1.0)
          : null
      )
      .filter((p): p is NonNullable<typeof p> => p !== null);
    const nextSlots = transitionBarGroupState(prev.slots, selectedSlotIndex, 'EMPTY');
    commitFloorState({
      ...prev,
      slots: nextSlots,
      smokePuffs: [...prev.smokePuffs, ...extraPuffs],
      angryDepartures: prev.angryDepartures + 1,
    });
    return true;
  }

  const nextSlots = prev.slots.map((s) =>
    s.slotIndex === selectedSlotIndex && s.party
      ? {
          ...s,
          party: {
            ...s.party,
            hearts: newHearts,
            hadWrongAnswer: true,
          },
        }
      : s
  );
  const badgePt = getTableBadgeCoords(slot);
  commitFloorState({
    ...prev,
    slots: nextSlots,
    floatingPopups: [
      ...prev.floatingPopups,
      createBadgeFloatingPopup(badgePt.x, badgePt.y, 'heart', '-1', 'heart'),
    ],
  });
  return false;
}
