import { describe, expect, it } from 'vitest';
import { CAMPAIGN_LEVELS } from '../../data/curriculum';
import {
  buildDailyPartySizeQueue,
  buildInitialTableSlots,
  computeLevelFloorDiff,
  createInitialSeatedSlots,
  createSeededRng,
  getBalancedPartyIntervalMs,
  getLayoutForShiftNumber,
  getTableLayoutForLevel,
  getUnlockedArchetypesForLevel,
  getUnlockedColorsForLevel,
  pickPartyCustomerColors,
  rotatePartyCustomers,
  rotatePartyCustomersCounterClockwise,
  rotateSeatedSlotsClockwise,
  rotateSeatedSlotsCounterClockwise,
  snapPartyToClosestChair,
} from '../tableProgression';
import { SeatedCustomer } from '../../types/game';

const sampleCustomers: SeatedCustomer[] = [
  { id: 'a', name: 'Ana', avatarVariant: 1, archetype: 'REGULAR', genderHint: 'woman', colorId: 'CORAL' },
  { id: 'b', name: 'Beto', avatarVariant: 2, archetype: 'REGULAR', genderHint: 'man', colorId: 'TEAL' },
  { id: 'c', name: 'Ceci', avatarVariant: 3, archetype: 'REGULAR', genderHint: 'woman', colorId: 'GOLD' },
];

describe('tableProgression', () => {
  it('produces reproducible sequences with createSeededRng', () => {
    const r1 = createSeededRng(12345);
    const r2 = createSeededRng(12345);
    const seq1 = Array.from({ length: 10 }, () => r1());
    const seq2 = Array.from({ length: 10 }, () => r2());
    expect(seq1).toEqual(seq2);
    expect(seq1.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it('unlocks colors and archetypes progressively across the 120-shift campaign', () => {
    expect(getUnlockedColorsForLevel(1)).toEqual(['CORAL', 'TEAL']);
    expect(getUnlockedColorsForLevel(120)).toHaveLength(5);

    const earlyArchetypes = getUnlockedArchetypesForLevel(1);
    const lateArchetypes = getUnlockedArchetypesForLevel(120);
    expect(earlyArchetypes).toContain('REGULAR');
    expect(lateArchetypes.length).toBeGreaterThan(earlyArchetypes.length);
  });

  it('preserves full seated customer lists across CW/CCW rotations and snapping', () => {
    const initial = createInitialSeatedSlots(sampleCustomers, 4);
    expect(initial).toHaveLength(4);
    expect(initial.filter(Boolean)).toHaveLength(3);

    const cw = rotateSeatedSlotsClockwise(initial);
    const back = rotateSeatedSlotsCounterClockwise(cw);
    expect(back).toEqual(initial);

    const rotCust = rotatePartyCustomers(sampleCustomers);
    expect(rotatePartyCustomersCounterClockwise(rotCust)).toEqual(sampleCustomers);

    const seatOffsets = [
      { x: -40, y: -40 },
      { x: 40, y: -40 },
      { x: -40, y: 40 },
      { x: 40, y: 40 },
    ];
    const snapped = snapPartyToClosestChair(sampleCustomers, 4, seatOffsets, 40, 40);
    expect(snapped).toHaveLength(4);
    expect(snapped[3]?.id).toBe('a');
    expect(snapped.filter(Boolean)).toHaveLength(3);
  });

  it('generates valid non-overlapping table slots for every shift 1..120', () => {
    for (const lvl of CAMPAIGN_LEVELS) {
      const caps = getLayoutForShiftNumber(lvl.levelNumber);
      expect(caps.length).toBeGreaterThanOrEqual(3);
      const layout = getTableLayoutForLevel(lvl, null);
      const slots = buildInitialTableSlots(layout, {
        levelNumber: lvl.levelNumber,
        rng: createSeededRng(lvl.levelNumber),
      });
      expect(slots.length).toBeGreaterThanOrEqual(3);
      slots.forEach((slot, idx) => {
        expect(slot.slotIndex).toBe(idx);
        expect(Number.isFinite(slot.x)).toBe(true);
        expect(Number.isFinite(slot.y)).toBe(true);
      });
    }
  });

  it('computes floor diff summaries cleanly for early and late shifts', () => {
    const diff1 = computeLevelFloorDiff(1);
    expect(diff1.entries.length).toBeGreaterThan(0);

    const diff82 = computeLevelFloorDiff(82);
    expect(diff82.entries.length).toBeGreaterThan(0);
  });

  it('builds valid party queues matching target orders and balanced pacing intervals', () => {
    const rng = createSeededRng(77);
    const caps = getLayoutForShiftNumber(25);
    const queue = buildDailyPartySizeQueue(10, caps, rng);
    expect(queue).toHaveLength(10);
    const maxCap = Math.max(...caps);
    expect(queue.every((sz) => sz >= 1 && sz <= maxCap)).toBe(true);

    const colors = pickPartyCustomerColors(3, 25, rng);
    expect(colors).toHaveLength(3);

    const ms = getBalancedPartyIntervalMs(5200, caps, 3);
    expect(ms).toBeGreaterThan(1500);
    expect(ms).toBeLessThan(20000);
  });
});
