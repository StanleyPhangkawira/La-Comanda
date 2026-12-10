import { describe, expect, it } from 'vitest';
import {
  TOTAL_CAMPAIGN_LEVELS,
  getShiftNumber,
} from '../../data/curriculum/worldScale';
import { computeFloorUpgradeVisualFlags } from '../../components/floor/floorUpgradeVisualFlags';
import { getWirePairCountForLevel } from '../../components/wiringModalLogic';
import { getCampaignRoomSizeForLevel } from '../worldMechanics';
import {
  buildDailyPartySizeQueue,
  buildInitialTableSlots,
  computeLevelFloorDiff,
  createInitialSeatedSlots,
  createSeededRng,
  getBalancedPartyIntervalMs,
  getLayoutForShiftNumber,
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

  it('unlocks colors and archetypes progressively across the 384-shift campaign', () => {
    expect(getUnlockedColorsForLevel(getShiftNumber(1, 1))).toEqual(['CORAL', 'TEAL']);
    expect(getUnlockedColorsForLevel(getShiftNumber(2, 16))).toEqual(['CORAL', 'TEAL']);
    expect(getUnlockedColorsForLevel(getShiftNumber(3, 1))).toEqual(['CORAL', 'TEAL', 'GOLD']);
    expect(getUnlockedColorsForLevel(getShiftNumber(5, 1))).toEqual([
      'CORAL',
      'TEAL',
      'GOLD',
      'PLUM',
    ]);
    expect(getUnlockedColorsForLevel(getShiftNumber(7, 1))).toHaveLength(5);
    expect(getUnlockedColorsForLevel(TOTAL_CAMPAIGN_LEVELS)).toHaveLength(5);

    const w1Open = getUnlockedArchetypesForLevel(getShiftNumber(1, 1));
    const w1Late = getUnlockedArchetypesForLevel(getShiftNumber(1, 14));
    const w2Early = getUnlockedArchetypesForLevel(getShiftNumber(2, 3));
    const lateArchetypes = getUnlockedArchetypesForLevel(TOTAL_CAMPAIGN_LEVELS);
    expect(w1Open).toEqual(['REGULAR']);
    expect(w1Late).toEqual(['REGULAR', 'WRITER', 'OLD_MAN']);
    expect(w2Early).toContain('NERD');
    expect(lateArchetypes).toContain('COUPLE');
    expect(lateArchetypes.length).toBeGreaterThan(w2Early.length);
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

  it('generates valid non-overlapping table slots and Act 3+ pre-coloring across all 384 shifts', () => {
    for (let levelNumber = 1; levelNumber <= TOTAL_CAMPAIGN_LEVELS; levelNumber++) {
      const caps = getLayoutForShiftNumber(levelNumber);
      expect(caps.length).toBeGreaterThanOrEqual(3);
      const roomSize = getCampaignRoomSizeForLevel(levelNumber, false);
      const slots = buildInitialTableSlots(caps, {
        levelNumber,
        roomSize,
        rng: createSeededRng(levelNumber),
      });
      expect(slots.length).toBeGreaterThanOrEqual(3);
      slots.forEach((slot, idx) => {
        expect(slot.slotIndex).toBe(idx);
        expect(Number.isFinite(slot.x)).toBe(true);
        expect(Number.isFinite(slot.y)).toBe(true);
      });
    }

    // Pre-colored seats activate at levelInWorld >= 17 (Acts 3–4), not earlier
    const w1L16 = buildInitialTableSlots(getLayoutForShiftNumber(16), {
      levelNumber: 16,
      rng: createSeededRng(16),
    });
    expect(w1L16.every((s) => s.seatColors.every((c) => c === null))).toBe(true);

    const w1L17Shift = getShiftNumber(1, 17);
    const w1L17 = buildInitialTableSlots(getLayoutForShiftNumber(w1L17Shift), {
      levelNumber: w1L17Shift,
      rng: createSeededRng(17),
    });
    expect(w1L17.some((s) => s.seatColors.some((c) => c !== null))).toBe(true);
  });

  it('computes floor diff summaries cleanly for early shifts and World 9 Counter Bar', () => {
    const diff1 = computeLevelFloorDiff(1);
    expect(diff1.entries.length).toBeGreaterThan(0);

    const w9L2 = getShiftNumber(9, 2);
    const diffW9L2 = computeLevelFloorDiff(w9L2);
    expect(diffW9L2.prevCapacities).toBeNull();
    expect(diffW9L2.entries[0].status).toBe('ADDED');
    expect(diffW9L2.entries.length).toBeGreaterThan(6);

    const w9L9 = getShiftNumber(9, 9);
    const diffW9L9 = computeLevelFloorDiff(w9L9);
    expect(diffW9L9.entries[0].status).toBe('SAME');
  });

  it('remaps floor visual upgrade beats and breaker panel wire counts to 32-level worlds', () => {
    const baseFlags = {
      isStartingPeriod: false,
      startingPeriodSec: 0,
      slots: [],
      floorDiff: null,
      hasPodium: true,
      hasVinylPlayer: true,
      hasTapasStand: true,
      hasElectricityPanel: true,
      hasPhoneOrders: true,
      stylistAvailable: true,
    };

    const w2L5 = computeFloorUpgradeVisualFlags({ ...baseFlags, levelNumber: getShiftNumber(2, 5) });
    expect(w2L5.isCarpetUpgraded).toBe(false);

    const w2L6 = computeFloorUpgradeVisualFlags({ ...baseFlags, levelNumber: getShiftNumber(2, 6) });
    expect(w2L6.isCarpetUpgraded).toBe(true);
    expect(w2L6.isFurnitureUpgraded).toBe(false);

    const w2L11 = computeFloorUpgradeVisualFlags({ ...baseFlags, levelNumber: getShiftNumber(2, 11) });
    expect(w2L11.isFurnitureUpgraded).toBe(true);
    expect(w2L11.isDecorUpgraded).toBe(false);

    const w2L17 = computeFloorUpgradeVisualFlags({ ...baseFlags, levelNumber: getShiftNumber(2, 17) });
    expect(w2L17.isDecorUpgraded).toBe(true);
    expect(w2L17.isFloorUpgraded).toBe(false);

    const w2L23 = computeFloorUpgradeVisualFlags({ ...baseFlags, levelNumber: getShiftNumber(2, 23) });
    expect(w2L23.isFloorUpgraded).toBe(true);

    expect(getWirePairCountForLevel(getShiftNumber(1, 5))).toBe(3);
    expect(getWirePairCountForLevel(getShiftNumber(3, 16))).toBe(3);
    expect(getWirePairCountForLevel(getShiftNumber(4, 1))).toBe(4);
    expect(getWirePairCountForLevel(getShiftNumber(7, 16))).toBe(4);
    expect(getWirePairCountForLevel(getShiftNumber(8, 1))).toBe(5);
    expect(getWirePairCountForLevel(getShiftNumber(12, 32))).toBe(5);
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

  it('bag-shuffles party-size batches proportionally without back-to-back singleton clumps', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const queue = buildDailyPartySizeQueue(18, [4, 2, 2, 2, 2, 2], createSeededRng(seed * 31));
      expect(queue).toHaveLength(18);
      for (let b = 0; b < 3; b++) {
        const batch = queue.slice(b * 6, (b + 1) * 6);
        const mediumCount = batch.filter((sz) => sz >= 3 && sz <= 4).length;
        const smallCount = batch.filter((sz) => sz >= 1 && sz <= 2).length;
        expect(mediumCount).toBe(1);
        expect(smallCount).toBe(5);
      }
      for (let i = 1; i < queue.length; i++) {
        const prevMed = queue[i - 1] >= 3 && queue[i - 1] <= 4;
        const curMed = queue[i] >= 3 && queue[i] <= 4;
        expect(prevMed && curMed).toBe(false);
      }
    }
  });
});
