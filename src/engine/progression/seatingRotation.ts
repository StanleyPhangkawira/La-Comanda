import { SeatedCustomer, TableCapacity } from '../../types/game';

/**
 * Builds a sparse chair-slot array of length `capacity` (2, 4, or 6) so smaller
 * parties can occupy ANY chair on a larger table!
 */
export function createInitialSeatedSlots(
  customers: SeatedCustomer[],
  capacity: TableCapacity
): Array<SeatedCustomer | null> {
  return Array.from({ length: capacity }, (_, idx) => customers[idx] ?? null);
}

/**
 * Clockwise chair ring for a table capacity:
 * - 2-seat: [0 (Left), 1 (Right)]
 * - 4-seat: [0 (TL), 1 (TR), 3 (BR), 2 (BL)]
 * - 6-seat: [0 (TL), 1 (TR), 3 (MR), 5 (BR), 4 (BL), 2 (ML)]
 */
function getClockwiseRing(capacity: TableCapacity): number[] {
  if (capacity === 6) return [0, 1, 3, 5, 4, 2];
  return capacity === 4 ? [0, 1, 3, 2] : [0, 1];
}

/**
 * Snaps the first customer in a party to the chair closest to the cursor,
 * and arranges any remaining customers clockwise around the table.
 */
export function snapPartyToClosestChair(
  customers: SeatedCustomer[],
  capacity: TableCapacity,
  seatOffsets: Array<{ x: number; y: number }>,
  relX: number,
  relY: number
): Array<SeatedCustomer | null> {
  const slots: Array<SeatedCustomer | null> = Array.from({ length: capacity }, () => null);
  if (customers.length === 0 || seatOffsets.length === 0) return slots;

  let closestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < Math.min(capacity, seatOffsets.length); i++) {
    const d = Math.hypot(relX - seatOffsets[i].x, relY - seatOffsets[i].y);
    if (d < bestDist) {
      bestDist = d;
      closestIdx = i;
    }
  }

  const ring = getClockwiseRing(capacity);
  const startRingPos = Math.max(0, ring.indexOf(closestIdx));
  for (let cIdx = 0; cIdx < Math.min(customers.length, capacity); cIdx++) {
    const seatIdx = ring[(startRingPos + cIdx) % ring.length];
    slots[seatIdx] = customers[cIdx];
  }
  return slots;
}

/**
 * Rotates a sparse chair-slot array clockwise around the table:
 * - 2-seat [Left, Right] -> [Right, Left]
 * - 4-seat [TL, TR, BL, BR] -> [BL, TL, BR, TR]
 * - 6-seat [TL, TR, ML, MR, BL, BR] -> [ML, TL, BL, TR, BR, MR]
 */
export function rotateSeatedSlotsClockwise(
  slots: Array<SeatedCustomer | null>
): Array<SeatedCustomer | null> {
  if (slots.length === 2) {
    return [slots[1], slots[0]];
  }
  if (slots.length === 4) {
    return [slots[2], slots[0], slots[3], slots[1]];
  }
  if (slots.length === 6) {
    return [slots[2], slots[0], slots[4], slots[1], slots[5], slots[3]];
  }
  return slots;
}

/**
 * Rotates a sparse chair-slot array counter-clockwise around the table:
 * - 2-seat [Left, Right] -> [Right, Left]
 * - 4-seat [TL, TR, BL, BR] -> [TR, BR, TL, BL]
 * - 6-seat [TL, TR, ML, MR, BL, BR] -> [TR, MR, TL, BR, ML, BL]
 */
export function rotateSeatedSlotsCounterClockwise(
  slots: Array<SeatedCustomer | null>
): Array<SeatedCustomer | null> {
  if (slots.length === 2) {
    return [slots[1], slots[0]];
  }
  if (slots.length === 4) {
    return [slots[1], slots[3], slots[0], slots[2]];
  }
  if (slots.length === 6) {
    return [slots[1], slots[3], slots[0], slots[5], slots[2], slots[4]];
  }
  return slots;
}

export function rotatePartyCustomers(customers: SeatedCustomer[]): SeatedCustomer[] {
  if (customers.length <= 1) return customers;
  if (customers.length === 2) return [customers[1], customers[0]];
  if (customers.length === 3) return [customers[2], customers[0], customers[1]];
  if (customers.length === 4) return [customers[2], customers[0], customers[3], customers[1]];
  return [...customers.slice(1), customers[0]];
}

export function rotatePartyCustomersCounterClockwise(
  customers: SeatedCustomer[]
): SeatedCustomer[] {
  if (customers.length <= 1) return customers;
  if (customers.length === 2) return [customers[1], customers[0]];
  if (customers.length === 3) return [customers[1], customers[2], customers[0]];
  if (customers.length === 4) return [customers[1], customers[3], customers[0], customers[2]];
  return [customers[customers.length - 1], ...customers.slice(0, -1)];
}

export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
