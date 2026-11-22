import {
  BistroColor,
  LevelConfig,
  StarDifficulty,
  StepDefinition,
  TableCapacity,
  TableSlot,
} from '../../types/game';
import { CAMPAIGN_LEVELS } from '../../data/curriculum';
import {
  buildWorldExclusiveTableSlots,
  getCampaignRoomSizeForLevel,
} from '../worldMechanics';
import { getUnlockedColorsForLevel } from './colorAndArchetypeRules';

export function getLayoutForShiftNumber(levelNumber: number): TableCapacity[] {
  const maxShift = CAMPAIGN_LEVELS.length;
  const n = Math.max(1, Math.min(maxShift, Math.floor(levelNumber)));

  // World 1 (Lv 1-10): 3 -> 6 tables (zero-upgrade 3★ balanced)
  if (n <= 2) return [2, 2, 2];
  if (n <= 4) return [2, 2, 2, 4];
  if (n <= 6) return [2, 2, 2, 4, 2];
  if (n <= 8) return [2, 2, 4, 4, 2];
  if (n <= 10) return [2, 2, 4, 4, 2, 4];

  // World 2 (Lv 11-20): 4 -> 7 tables
  if (n <= 12) return [2, 2, 2, 4];
  if (n <= 14) return [2, 2, 4, 4];
  if (n <= 16) return [2, 2, 4, 4, 2];
  if (n <= 18) return [2, 2, 4, 4, 2, 4];
  if (n <= 20) return [2, 2, 4, 4, 2, 4, 2];

  // World 3 (Lv 21-30): 4 -> 8 tables
  if (n <= 22) return [2, 2, 4, 4];
  if (n <= 24) return [2, 2, 4, 4, 4];
  if (n <= 26) return [2, 2, 4, 4, 4, 2];
  if (n <= 28) return [2, 2, 4, 4, 4, 2, 2];
  if (n <= 30) return [2, 2, 4, 4, 4, 2, 2, 4];

  // World 4 (Lv 31-40): Introduces 6-seat tables (4 -> 8 tables)
  if (n <= 32) return [2, 2, 4, 6];
  if (n <= 34) return [2, 2, 4, 6, 4];
  if (n <= 36) return [2, 2, 4, 6, 4, 4];
  if (n <= 38) return [2, 2, 4, 6, 4, 4, 6];
  if (n <= 40) return [2, 2, 4, 6, 4, 4, 6, 2];

  // World 5 (Lv 41-50): 5 -> 8 tables with upgrades
  if (n <= 42) return [2, 2, 4, 6, 4];
  if (n <= 44) return [2, 4, 4, 6, 4, 4];
  if (n <= 46) return [2, 4, 4, 6, 4, 4, 6];
  if (n <= 48) return [2, 4, 4, 6, 4, 4, 6, 2];
  if (n <= 50) return [4, 4, 4, 6, 4, 4, 6, 2];

  // World 6 (Lv 51-60): 5 -> 8 tables with 2->6 upgrade
  if (n <= 52) return [2, 4, 4, 6, 4];
  if (n <= 54) return [2, 4, 4, 6, 4, 6];
  if (n <= 56) return [2, 4, 4, 6, 4, 6, 2];
  if (n <= 58) return [2, 4, 4, 6, 4, 6, 2, 4];
  if (n <= 60) return [6, 4, 4, 6, 4, 6, 2, 4];

  // World 7 (Lv 61-70): 6 -> 8 tables with 4->6 & 2->4 upgrades
  if (n <= 62) return [2, 2, 4, 6, 4, 6];
  if (n <= 64) return [2, 4, 4, 6, 4, 6, 4];
  if (n <= 66) return [2, 4, 6, 6, 4, 6, 4];
  if (n <= 68) return [2, 4, 6, 6, 4, 6, 4, 2];
  if (n <= 70) return [4, 4, 6, 6, 4, 6, 4, 2];

  // World 8 (Lv 71-80): 6 -> 8 tables scaling to 5x 6-seat
  if (n <= 72) return [2, 4, 4, 6, 4, 6];
  if (n <= 74) return [2, 4, 4, 6, 4, 6, 6];
  if (n <= 76) return [2, 4, 4, 6, 4, 6, 6, 4];
  if (n <= 78) return [4, 4, 4, 6, 4, 6, 6, 4];
  if (n <= 80) return [4, 6, 4, 6, 6, 6, 6, 4];

  // World 9 (Lv 81-90): L1 standard plaza; L2-10 Unified 6-Seat Free-Combine Counter Bar + Plaza dining
  if (n === 81) return [2, 4, 6, 4, 4, 6];
  if (n === 82) return [6, 4, 6, 4, 6];
  if (n <= 84) return [6, 4, 6, 4, 4, 6];
  if (n <= 86) return [6, 4, 6, 6, 4, 6];
  if (n <= 88) return [6, 4, 6, 4, 4, 6, 6];
  if (n <= 90) return [6, 6, 6, 4, 4, 6, 6];

  // World 10 (Lv 91-100): High-capacity bistro floor
  if (n <= 92) return [2, 4, 6, 6, 4, 6];
  if (n <= 94) return [4, 4, 6, 6, 4, 6, 4];
  if (n <= 96) return [4, 6, 6, 6, 4, 6, 4];
  if (n <= 98) return [4, 6, 6, 6, 4, 6, 4, 4];
  if (n <= 100) return [6, 6, 6, 6, 4, 6, 4, 4];

  // World 11 (Lv 101-110): L1 open terrace; L2 Scenic Harbor Edge; L3-10 Indoor Lounge + Exterior Sidewalk Patio
  if (n === 101) return [4, 4, 6, 6, 4, 6];
  if (n === 102) return [4, 4, 6, 4, 6, 6, 4];
  if (n <= 104) return [4, 6, 4, 4, 6, 4, 4, 6];
  if (n <= 106) return [4, 6, 6, 6, 6, 4, 4, 6];
  if (n <= 108) return [6, 6, 6, 6, 6, 4, 4, 6];
  if (n <= 110) return [6, 6, 6, 6, 6, 6, 4, 4, 6];

  // World 12 (Lv 111-120): L1 standard banquet; L2-10 Imperial Plush Lounge Booths (EXPANDED)
  if (n === 111) return [4, 6, 6, 6, 4, 6, 4];
  if (n === 112) return [4, 6, 6, 6, 4, 6, 4];
  if (n <= 114) return [6, 6, 6, 6, 4, 6, 6, 4];
  if (n <= 116) return [6, 6, 6, 6, 6, 6, 6, 4];
  return [6, 6, 6, 6, 6, 6, 6, 6];
}

export function getTableLayoutForCustomSession(difficulty: StarDifficulty): TableCapacity[] {
  if (difficulty === 1) return [2, 2, 4, 2];
  if (difficulty === 2) return [2, 4, 2, 4, 2];
  return [2, 4, 6, 4, 2];
}

export function getTableLayoutForLevel(
  level: LevelConfig,
  customStepDrill: StepDefinition | null
): TableCapacity[] {
  if (customStepDrill) {
    const s = customStepDrill.stepNumber;
    if (s <= 10) return [2, 2, 4, 2];
    if (s <= 20) return [2, 4, 2, 4, 2];
    if (s <= 35) return [2, 4, 2, 4, 2, 4];
    return [2, 4, 6, 4, 2, 4, 2];
  }

  return getLayoutForShiftNumber(level.levelNumber);
}

function buildInitialSeatColorsForTable(
  capacity: TableCapacity,
  levelNumber: number,
  rng: () => number,
  forceColored = false
): Array<BistroColor | null> {
  const pool = getUnlockedColorsForLevel(levelNumber);
  const patternRoll = rng();

  // Uncolored (~24%), Fully Colored (~26%), Random/Checkered (~26%), Mixed Colored+Null (~24%)
  if (!forceColored && patternRoll < 0.24) {
    return Array.from({ length: capacity }, () => null);
  }

  const c1 = pool[Math.floor(rng() * pool.length)];
  const others = pool.filter((c) => c !== c1);
  const c2 = others.length > 0 ? others[Math.floor(rng() * others.length)] : c1;

  if (patternRoll < 0.5) {
    return Array.from({ length: capacity }, () => c1);
  }

  if (patternRoll < 0.76) {
    // Alternating / checkered / random colored
    if (rng() < 0.5) {
      return Array.from({ length: capacity }, (_, i) => (i % 2 === 0 ? c1 : c2));
    }
    return Array.from({ length: capacity }, () => pool[Math.floor(rng() * pool.length)]);
  }

  // Mixed (colored + uncolored) — ensure at least 1 colored & 1 uncolored
  const seats: Array<BistroColor | null> = Array.from({ length: capacity }, () =>
    rng() < 0.55 ? pool[Math.floor(rng() * pool.length)] : null
  );
  let hasColored = false;
  let hasEmpty = false;
  for (const s of seats) {
    if (s !== null) hasColored = true;
    else hasEmpty = true;
  }
  if (!hasColored) {
    seats[Math.floor(rng() * capacity)] = c1;
  }
  if (!hasEmpty) {
    seats[Math.floor(rng() * capacity)] = null;
  }
  return seats;
}

export function buildInitialTableSlots(
  capacities: TableCapacity[],
  options?: {
    levelNumber?: number;
    rng?: () => number;
    roomSize?: 'STANDARD' | 'EXPANDED';
    isCustomSession?: boolean;
  }
): TableSlot[] {
  const count = capacities.length;
  const roomSize = options?.roomSize ?? 'STANDARD';

  const coords2 = [
    { x: 470, y: 375 },
    { x: 870, y: 375 },
  ];

  const coords3 = [
    { x: 470, y: 235 },
    { x: 870, y: 235 },
    { x: 670, y: 525 },
  ];

  const coords4 = [
    { x: 470, y: 235 },
    { x: 870, y: 235 },
    { x: 470, y: 525 },
    { x: 870, y: 525 },
  ];

  const coords5 = [
    { x: 420, y: 205 },
    { x: 920, y: 205 },
    { x: 670, y: 375 },
    { x: 420, y: 545 },
    { x: 920, y: 545 },
  ];

  const coords6 = [
    { x: 346, y: 202 },
    { x: 656, y: 202 },
    { x: 966, y: 202 },
    { x: 346, y: 508 },
    { x: 656, y: 508 },
    { x: 966, y: 508 },
  ];

  const coords7 = [
    { x: 346, y: 150 },
    { x: 656, y: 150 },
    { x: 966, y: 150 },
    { x: 656, y: 346 },
    { x: 346, y: 542 },
    { x: 656, y: 542 },
    { x: 966, y: 542 },
  ];

  const coords8 = [
    { x: 346, y: 150 },
    { x: 656, y: 150 },
    { x: 966, y: 150 },
    { x: 492, y: 346 },
    { x: 820, y: 346 },
    { x: 346, y: 542 },
    { x: 656, y: 542 },
    { x: 966, y: 542 },
  ];

  const coordsExpanded9 = [
    { x: 255, y: 142 },
    { x: 640, y: 142 },
    { x: 1025, y: 142 },
    { x: 255, y: 374 },
    { x: 640, y: 374 },
    { x: 1025, y: 374 },
    { x: 255, y: 604 },
    { x: 640, y: 604 },
    { x: 1025, y: 604 },
  ];

  const coords =
    roomSize === 'EXPANDED'
      ? coordsExpanded9
      : count <= 2
      ? coords2
      : count === 3
      ? coords3
      : count === 4
      ? coords4
      : count === 5
      ? coords5
      : count === 6
      ? coords6
      : count === 7
      ? coords7
      : coords8;

  const levelNum = options?.levelNumber ?? 0;
  const levelInWorld = levelNum > 0 ? ((levelNum - 1) % 10) + 1 : 0;
  const shouldPreColorSeats = levelInWorld >= 6;
  const rng = options?.rng ?? Math.random;

  const isCustomSession = options?.isCustomSession ?? false;
  const requiredRoomForSpecial =
    levelNum > 0 ? getCampaignRoomSizeForLevel(levelNum, isCustomSession) : 'STANDARD';
  if (levelNum > 0 && !isCustomSession && (requiredRoomForSpecial === 'STANDARD' || roomSize === 'EXPANDED')) {
    const specialSlots = buildWorldExclusiveTableSlots(
      levelNum,
      rng,
      getUnlockedColorsForLevel(levelNum)
    );
    if (specialSlots) {
      if (shouldPreColorSeats) {
        return specialSlots.map((slot) => {
          if (slot.colorLocked) return slot;
          const seatColors = buildInitialSeatColorsForTable(slot.capacity, levelNum, rng, false);
          return {
            ...slot,
            seatColors,
            seatStreaks: seatColors.map((c) => (c ? 1 : 0)),
          };
        });
      }
      return specialSlots;
    }
  }

  const preColoredPerTable = shouldPreColorSeats
    ? capacities.map((cap) => buildInitialSeatColorsForTable(cap, levelNum, rng, false))
    : null;

  if (
    preColoredPerTable &&
    preColoredPerTable.length > 0 &&
    preColoredPerTable.every((seats) => !seats.some((s) => s !== null))
  ) {
    const pickIdx = Math.floor(rng() * preColoredPerTable.length);
    preColoredPerTable[pickIdx] = buildInitialSeatColorsForTable(
      capacities[pickIdx],
      levelNum,
      rng,
      true
    );
  }

  return capacities.map((capacity, idx) => {
    const seatColors = preColoredPerTable
      ? preColoredPerTable[idx]
      : Array.from({ length: capacity }, () => null);
    const pt = coords[idx] ?? coords[coords.length - 1];
    return {
      slotIndex: idx,
      tableNumber: idx + 1,
      capacity,
      seatColors,
      seatStreaks: seatColors.map((c) => (c ? 1 : 0)),
      isDecorated: false,
      decorSetupTimerSec: 0,
      x: pt.x,
      y: pt.y,
      state: 'EMPTY',
      party: null,
    };
  });
}
