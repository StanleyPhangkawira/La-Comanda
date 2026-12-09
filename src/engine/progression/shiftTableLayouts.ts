import {
  BistroColor,
  LevelConfig,
  StarDifficulty,
  StepDefinition,
  TableCapacity,
  TableSlot,
} from '../../types/game';
import {
  clampCampaignLevel,
  getLevelInWorld,
  getWorldForLevel,
} from '../../data/curriculum/worldScale';
import {
  buildWorldExclusiveTableSlots,
  getCampaignRoomSizeForLevel,
} from '../worldMechanics';
import {
  hasWorld2CourtyardLoftForLevel,
  WORLD2_LOFT_ELEVATION_Y,
} from '../world2CourtyardLoft';
import { getUnlockedColorsForLevel } from './colorAndArchetypeRules';

/** 5 smooth progression tiers per 32-level world: [L1–3, L4–8, L9–16, L17–24, L25–32]. */
const STANDARD_WORLD_LAYOUT_TIERS: Readonly<Record<number, readonly TableCapacity[][]>> = {
  1: [
    [2, 2, 2],
    [2, 2, 2, 4],
    [2, 2, 2, 4, 2],
    [2, 2, 4, 4, 2],
    [2, 2, 4, 4, 2, 4],
  ],
  2: [
    [2, 2, 2, 4],
    [2, 2, 4, 4],
    [2, 2, 4, 4, 2],
    [2, 2, 4, 4, 2, 4],
    [2, 2, 4, 4, 2, 4, 2],
  ],
  3: [
    [2, 2, 4, 4],
    [2, 2, 4, 4, 4],
    [2, 2, 4, 4, 4, 2],
    [2, 2, 4, 4, 4, 2, 2],
    [2, 2, 4, 4, 4, 2, 2, 4],
  ],
  4: [
    [2, 2, 4, 6],
    [2, 2, 4, 6, 4],
    [2, 2, 4, 6, 4, 4],
    [2, 2, 4, 6, 4, 4, 6],
    [2, 2, 4, 6, 4, 4, 6, 2],
  ],
  5: [
    [2, 2, 4, 6, 4],
    [2, 4, 4, 6, 4, 4],
    [2, 4, 4, 6, 4, 4, 6],
    [2, 4, 4, 6, 4, 4, 6, 2],
    [4, 4, 4, 6, 4, 4, 6, 2],
  ],
  6: [
    [2, 4, 4, 6, 4],
    [2, 4, 4, 6, 4, 6],
    [2, 4, 4, 6, 4, 6, 2],
    [2, 4, 4, 6, 4, 6, 2, 4],
    [6, 4, 4, 6, 4, 6, 2, 4],
  ],
  7: [
    [2, 2, 4, 6, 4, 6],
    [2, 4, 4, 6, 4, 6, 4],
    [2, 4, 6, 6, 4, 6, 4],
    [2, 4, 6, 6, 4, 6, 4, 2],
    [4, 4, 6, 6, 4, 6, 4, 2],
  ],
  8: [
    [2, 4, 4, 6, 4, 6],
    [2, 4, 4, 6, 4, 6, 6],
    [2, 4, 4, 6, 4, 6, 6, 4],
    [4, 4, 4, 6, 4, 6, 6, 4],
    [4, 6, 4, 6, 6, 6, 6, 4],
  ],
  10: [
    [2, 4, 6, 6, 4, 6],
    [4, 4, 6, 6, 4, 6, 4],
    [4, 6, 6, 6, 4, 6, 4],
    [4, 6, 6, 6, 4, 6, 4, 4],
    [6, 6, 6, 6, 4, 6, 4, 4],
  ],
};

function getStandardTierIndex(levelInWorld: number): number {
  if (levelInWorld <= 3) return 0; // Opener (L1–3)
  if (levelInWorld <= 8) return 1; // First bump at x4 (L4–8)
  if (levelInWorld <= 16) return 2; // Act 2 bump at x9 (L9–16)
  if (levelInWorld <= 24) return 3; // Act 3 bump at x17 (L17–24)
  return 4; // Act 4 bump at x25 (L25–32)
}

export function getLayoutForShiftNumber(levelNumber: number): TableCapacity[] {
  const clamped = clampCampaignLevel(levelNumber);
  const worldNumber = getWorldForLevel(clamped);
  const levelInWorld = getLevelInWorld(clamped);

  // World 9: L1 standard plaza; L2–32 Unified 6-Seat Counter Bar + Plaza dining
  if (worldNumber === 9) {
    if (levelInWorld === 1) return [2, 4, 6, 4, 4, 6];
    if (levelInWorld <= 4) return [6, 4, 6, 4, 6];
    if (levelInWorld <= 8) return [6, 4, 6, 4, 4, 6];
    if (levelInWorld <= 16) return [6, 4, 6, 6, 4, 6];
    if (levelInWorld <= 24) return [6, 4, 6, 4, 4, 6, 6];
    return [6, 6, 6, 4, 4, 6, 6];
  }

  // World 11: L1 open terrace; L2 Scenic Harbor Edge; L3–32 Indoor Lounge + Exterior Sidewalk Patio
  if (worldNumber === 11) {
    if (levelInWorld === 1) return [4, 4, 6, 6, 4, 6];
    if (levelInWorld === 2) return [4, 4, 6, 4, 6, 6, 4];
    if (levelInWorld <= 8) return [4, 6, 4, 4, 6, 4, 4, 6];
    if (levelInWorld <= 16) return [4, 6, 6, 6, 6, 4, 4, 6];
    if (levelInWorld <= 24) return [6, 6, 6, 6, 6, 4, 4, 6];
    return [6, 6, 6, 6, 6, 6, 4, 4, 6];
  }

  // World 12: L1 standard banquet; L2–32 Imperial Plush Lounge Booths (3rd booth activates at L17+)
  if (worldNumber === 12) {
    if (levelInWorld <= 4) return [4, 6, 6, 6, 4, 6, 4];
    if (levelInWorld <= 12) return [6, 6, 6, 6, 4, 6, 6, 4];
    if (levelInWorld <= 24) return [6, 6, 6, 6, 6, 6, 6, 4];
    return [6, 6, 6, 6, 6, 6, 6, 6];
  }

  const tiers = STANDARD_WORLD_LAYOUT_TIERS[worldNumber] ?? STANDARD_WORLD_LAYOUT_TIERS[10];
  return [...tiers[getStandardTierIndex(levelInWorld)]];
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
  const levelInWorld = levelNum > 0 ? getLevelInWorld(levelNum) : 0;
  const shouldPreColorSeats = levelInWorld >= 17;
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
          const rawColors = buildInitialSeatColorsForTable(slot.capacity, levelNum, rng, false);
          const seatColors =
            slot.tableVariant === 'COUNTER_BAR' ? [rawColors[0] ?? null] : rawColors;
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

  const hasWorld2Loft = levelNum > 0 && hasWorld2CourtyardLoftForLevel(levelNum, isCustomSession);

  return capacities.map((capacity, idx) => {
    const seatColors = preColoredPerTable
      ? preColoredPerTable[idx]
      : Array.from({ length: capacity }, () => null);
    const pt = coords[idx] ?? coords[coords.length - 1];
    const onWorld2Loft = hasWorld2Loft && pt.y <= 265;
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
      ...(onWorld2Loft ? { surfaceElevationY: WORLD2_LOFT_ELEVATION_Y } : {}),
      state: 'EMPTY',
      party: null,
    };
  });
}
