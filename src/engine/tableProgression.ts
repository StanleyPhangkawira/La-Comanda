import {
  BistroColor,
  CustomerArchetype,
  LevelConfig,
  SeatedCustomer,
  ServerWaypoint,
  StarDifficulty,
  StepDefinition,
  TableCapacity,
  TableSlot,
} from '../types/game';
import { CAMPAIGN_LEVELS } from '../data/curriculum';
import {
  computeBalancedSpawnIntervalMs,
  SpawnPacingContext,
} from './spawnPacing';

export const CUSTOMER_NAMES = [
  'Mateo',
  'Lucía',
  'Sofía',
  'Diego',
  'Elena',
  'Carlos',
  'Carmen',
  'Pablo',
  'Valeria',
  'Hugo',
  'Marta',
  'Leo',
];

export const BISTRO_COLORS: BistroColor[] = ['CORAL', 'TEAL', 'GOLD', 'PLUM', 'GREEN'];

export interface BistroColorTheme {
  id: BistroColor;
  label: string;
  clothHex: string;
  trimHex: string;
  darkHex: string;
  badgeBg: string;
}

export const BISTRO_COLOR_THEMES: Record<BistroColor, BistroColorTheme> = {
  CORAL: {
    id: 'CORAL',
    label: 'Red',
    clothHex: '#E04D2E',
    trimHex: '#9E2A14',
    darkHex: '#6E190A',
    badgeBg: '#FFE4DE',
  },
  TEAL: {
    id: 'TEAL',
    label: 'Blue',
    clothHex: '#3142D8',
    trimHex: '#1D2999',
    darkHex: '#121963',
    badgeBg: '#E0E7FF',
  },
  GOLD: {
    id: 'GOLD',
    label: 'Yellow',
    clothHex: '#F0A500',
    trimHex: '#B46900',
    darkHex: '#734100',
    badgeBg: '#FEF3C7',
  },
  PLUM: {
    id: 'PLUM',
    label: 'Purple',
    clothHex: '#8C35B5',
    trimHex: '#5E1D80',
    darkHex: '#3D1057',
    badgeBg: '#F3E8FF',
  },
  GREEN: {
    id: 'GREEN',
    label: 'Green',
    clothHex: '#2E9E6B',
    trimHex: '#196944',
    darkHex: '#0F422B',
    badgeBg: '#D1FAE5',
  },
};

export function getUnlockedColorsForLevel(levelNumber: number): BistroColor[] {
  const colors: BistroColor[] = ['CORAL', 'TEAL'];
  if (levelNumber >= 21) colors.push('GOLD');
  if (levelNumber >= 41) colors.push('PLUM');
  if (levelNumber >= 61) colors.push('GREEN');
  return colors;
}

export interface ArchetypeRuleSpec {
  id: CustomerArchetype;
  label: string;
  unlockLevel: number;
  readMultiplier: number;
  eatMultiplier: number;
  patienceDrainMultiplier: number;
  tipMultiplier: number;
  wrongAnswerCostsHeart: boolean;
  asksForPhotos: boolean;
  shortHint: string;
}

export const ARCHETYPE_RULES: Record<CustomerArchetype, ArchetypeRuleSpec> = {
  REGULAR: {
    id: 'REGULAR',
    label: 'Regulars',
    unlockLevel: 1,
    readMultiplier: 1.0,
    eatMultiplier: 1.0,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: 'Balanced bistro guests',
  },
  OLD_MAN: {
    id: 'OLD_MAN',
    label: 'Old Men',
    unlockLevel: 11,
    readMultiplier: 1.45,
    eatMultiplier: 1.45,
    patienceDrainMultiplier: 0.8,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: 'Slow reader & eater · 20% calmer patience',
  },
  BUSINESS_WOMAN: {
    id: 'BUSINESS_WOMAN',
    label: 'Business Women',
    unlockLevel: 21,
    readMultiplier: 0.58,
    eatMultiplier: 0.58,
    patienceDrainMultiplier: 1.1,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: 'Fast reader & eater · 10% faster drain',
  },
  BUSINESSMAN: {
    id: 'BUSINESSMAN',
    label: 'Businessmen',
    unlockLevel: 31,
    readMultiplier: 1.0,
    eatMultiplier: 1.0,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 1.25,
    wrongAnswerCostsHeart: true,
    asksForPhotos: false,
    shortHint: '+25% Tips · Wrong answer costs 1 heart',
  },
  TOURIST: {
    id: 'TOURIST',
    label: 'Tourists',
    unlockLevel: 41,
    readMultiplier: 1.05,
    eatMultiplier: 1.05,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 1.1,
    wrongAnswerCostsHeart: false,
    asksForPhotos: true,
    shortHint: '+10% Tips · Asks for 1s café photos',
  },
  CRITIC: {
    id: 'CRITIC',
    label: 'Food Critic',
    unlockLevel: 16,
    readMultiplier: 0.9,
    eatMultiplier: 0.9,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 2.0,
    wrongAnswerCostsHeart: true,
    asksForPhotos: false,
    shortHint: '2× Tips · Clears past mistake if correct',
  },
};

export function getUnlockedArchetypesForLevel(levelNumber: number): CustomerArchetype[] {
  const list: CustomerArchetype[] = ['REGULAR'];
  if (levelNumber >= 11) list.push('OLD_MAN');
  if (levelNumber >= 21) list.push('BUSINESS_WOMAN');
  if (levelNumber >= 31) list.push('BUSINESSMAN');
  if (levelNumber >= 41) list.push('TOURIST');
  return list;
}

export function pickArchetypeForParty(
  levelNumber: number,
  rng: () => number
): CustomerArchetype {
  const unlocked = getUnlockedArchetypesForLevel(levelNumber);
  if (unlocked.length === 1) return 'REGULAR';

  const newest = unlocked[unlocked.length - 1];
  const newestSpec = ARCHETYPE_RULES[newest];
  if (levelNumber - newestSpec.unlockLevel < 10 && rng() < 0.36) {
    return newest;
  }

  return unlocked[Math.floor(rng() * unlocked.length)];
}

/**
 * Generates per-customer outfit colors from the level's unlocked color pool.
 * Lv.1+: Red & Blue | Lv.21+: +Yellow | Lv.41+: +Purple | Lv.61+: +Green.
 */
export function pickPartyCustomerColors(
  size: number,
  levelNumber: number,
  rng: () => number
): BistroColor[] {
  const pool = getUnlockedColorsForLevel(levelNumber);
  const c1 = pool[Math.floor(rng() * pool.length)];
  if (size <= 1 || rng() < 0.56) {
    return Array.from({ length: size }, () => c1);
  }
  const others = pool.filter((c) => c !== c1);
  const c2 = others.length > 0 ? others[Math.floor(rng() * others.length)] : c1;
  const remaining = others.filter((c) => c !== c2);
  const c3 = remaining.length > 0 && rng() < 0.35 ? remaining[Math.floor(rng() * remaining.length)] : c1;

  if (size === 2) return [c1, c2];
  if (size === 3) return [c1, c2, rng() < 0.5 ? c1 : c2];
  if (size === 4) return rng() < 0.5 ? [c1, c1, c2, c2] : [c1, c2, c1, c2];
  if (size === 5) return rng() < 0.5 ? [c1, c1, c2, c2, c3] : [c1, c2, c3, c1, c2];
  return rng() < 0.5 ? [c1, c1, c2, c2, c3, c3] : [c1, c2, c1, c2, c3, c2];
}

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

export function getLayoutForShiftNumber(levelNumber: number): TableCapacity[] {
  const maxShift = CAMPAIGN_LEVELS.length;
  const n = Math.max(1, Math.min(maxShift, Math.floor(levelNumber)));

  // World 1 (Lv 1-10): 2 -> 6 tables
  if (n <= 2) return [2, 2];
  if (n <= 4) return [2, 2, 4];
  if (n <= 6) return [2, 2, 4, 2];
  if (n <= 8) return [2, 2, 4, 2, 4];
  if (n <= 10) return [2, 2, 4, 2, 4, 4];

  // World 2 (Lv 11-20): 3 -> 7 tables
  if (n <= 12) return [2, 2, 4];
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

  // World 9 (Lv 81-90): Fresh 6 -> 8 table mix
  if (n <= 82) return [2, 4, 6, 4, 4, 6];
  if (n <= 84) return [4, 4, 6, 4, 4, 6, 2];
  if (n <= 86) return [4, 4, 6, 4, 6, 6, 2];
  if (n <= 88) return [4, 4, 6, 4, 6, 6, 4, 2];
  if (n <= 90) return [4, 6, 6, 4, 6, 6, 4, 4];

  // World 10 (Lv 91-100): High-capacity bistro floor
  if (n <= 92) return [2, 4, 6, 6, 4, 6];
  if (n <= 94) return [4, 4, 6, 6, 4, 6, 4];
  if (n <= 96) return [4, 6, 6, 6, 4, 6, 4];
  if (n <= 98) return [4, 6, 6, 6, 4, 6, 4, 4];
  if (n <= 100) return [6, 6, 6, 6, 4, 6, 4, 4];

  // World 11 (Lv 101-110): Harbor terrace 6 -> 8 layout
  if (n <= 102) return [4, 4, 6, 6, 4, 6];
  if (n <= 104) return [4, 6, 6, 6, 4, 6, 6];
  if (n <= 106) return [4, 6, 6, 6, 6, 6, 4, 4];
  if (n <= 108) return [6, 6, 6, 6, 6, 6, 4, 4];
  if (n <= 110) return [6, 6, 6, 6, 6, 6, 6, 4];

  // World 12 (Lv 111-120): Grand A2 Banquet floor
  if (n <= 112) return [4, 6, 6, 6, 4, 6, 4];
  if (n <= 114) return [4, 6, 6, 6, 6, 6, 6, 4];
  if (n <= 116) return [6, 6, 6, 6, 6, 6, 6, 4];
  if (n <= 118) return [6, 6, 6, 6, 6, 6, 6, 6];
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

export interface TableDiffEntry {
  slotIndex: number;
  status: 'SAME' | 'ADDED' | 'UPGRADED' | 'RESIZED';
  prevCapacity?: TableCapacity;
  currCapacity: TableCapacity;
}

export interface LevelFloorDiffSummary {
  prevLevelNumber: number | null;
  currLevelNumber: number;
  prevCapacities: TableCapacity[] | null;
  entries: TableDiffEntry[];
  counts: { c2: number; c4: number; c6: number; total: number };
  prevCounts: { c2: number; c4: number; c6: number; total: number } | null;
}

function countCapacities(layout: TableCapacity[]) {
  return {
    c2: layout.filter((c) => c === 2).length,
    c4: layout.filter((c) => c === 4).length,
    c6: layout.filter((c) => c === 6).length,
    total: layout.length,
  };
}

export function computeLevelFloorDiff(levelNumber: number): LevelFloorDiffSummary {
  const currLayout = getLayoutForShiftNumber(levelNumber);
  if (levelNumber <= 1) {
    return {
      prevLevelNumber: null,
      currLevelNumber: levelNumber,
      prevCapacities: null,
      entries: currLayout.map((currCapacity, slotIndex) => ({
        slotIndex,
        status: 'ADDED',
        currCapacity,
      })),
      counts: countCapacities(currLayout),
      prevCounts: null,
    };
  }

  const prevLevelNumber = levelNumber - 1;
  const prevLayout = getLayoutForShiftNumber(prevLevelNumber);
  const entries: TableDiffEntry[] = currLayout.map((currCapacity, slotIndex) => {
    if (slotIndex >= prevLayout.length) {
      return { slotIndex, status: 'ADDED', currCapacity };
    }
    const prevCap = prevLayout[slotIndex];
    if (currCapacity > prevCap) {
      return { slotIndex, status: 'UPGRADED', prevCapacity: prevCap, currCapacity };
    }
    if (currCapacity < prevCap) {
      return { slotIndex, status: 'RESIZED', prevCapacity: prevCap, currCapacity };
    }
    return { slotIndex, status: 'SAME', prevCapacity: prevCap, currCapacity };
  });

  return {
    prevLevelNumber,
    currLevelNumber: levelNumber,
    prevCapacities: prevLayout,
    entries,
    counts: countCapacities(currLayout),
    prevCounts: countCapacities(prevLayout),
  };
}

/**
 * Cozy Bistro Layout Coordinates (1440 x 820 SVG space):
 * - Left Host Stand Carpet: x = 40..206, WAITING_X = 120
 * - Center Amber Checkered Dining Floor: x = 230..1150, y = 110..660 (bottom center clear for HUD!)
 * - Right Teal Kitchen Pass & Chef Window: x = 1185..1410
 */
export function buildInitialTableSlots(capacities: TableCapacity[]): TableSlot[] {
  const count = capacities.length;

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
    { x: 366, y: 205 },
    { x: 668, y: 205 },
    { x: 970, y: 205 },
    { x: 366, y: 515 },
    { x: 668, y: 515 },
    { x: 970, y: 515 },
  ];

  const coords7 = [
    { x: 364, y: 162 },
    { x: 667, y: 162 },
    { x: 970, y: 162 },
    { x: 667, y: 348 },
    { x: 364, y: 534 },
    { x: 667, y: 534 },
    { x: 970, y: 534 },
  ];

  const coords8 = [
    { x: 364, y: 162 },
    { x: 667, y: 162 },
    { x: 970, y: 162 },
    { x: 495, y: 348 },
    { x: 840, y: 348 },
    { x: 364, y: 534 },
    { x: 667, y: 534 },
    { x: 970, y: 534 },
  ];

  const coords =
    count <= 2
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

  return capacities.map((capacity, idx) => ({
    slotIndex: idx,
    tableNumber: idx + 1,
    capacity,
    seatColors: Array.from({ length: capacity }, () => null),
    seatStreaks: Array.from({ length: capacity }, () => 0),
    x: coords[idx].x,
    y: coords[idx].y,
    state: 'EMPTY',
    party: null,
  }));
}

export interface ObstacleRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const TAKEOUT_STATIONS_OBSTACLE: ObstacleRect = {
  left: 520,
  right: 850,
  top: 640,
  bottom: 726,
};

function getTableObstacleRect(sl: TableSlot): ObstacleRect {
  const halfW = sl.capacity === 6 ? 142 : sl.capacity === 4 ? 140 : 132;
  const topH = sl.capacity === 6 ? 70 : sl.capacity === 4 ? 64 : 52;
  const bottomH = sl.capacity === 6 ? 84 : sl.capacity === 4 ? 80 : 68;
  return {
    left: sl.x - halfW,
    right: sl.x + halfW,
    top: sl.y - topH,
    bottom: sl.y + bottomH,
  };
}

function isPointBlocked(x: number, y: number, obstacles: ObstacleRect[]): boolean {
  if (x < 192 || x > 1136 || y < 82 || y > 774) return true;
  for (const r of obstacles) {
    if (x > r.left && x < r.right && y > r.top && y < r.bottom) {
      return true;
    }
  }
  return false;
}

function isOrthogonalSegmentClear(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: ObstacleRect[]
): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const EPS = 1.5;

  for (const r of obstacles) {
    if (Math.abs(y1 - y2) <= EPS) {
      if (y1 > r.top && y1 < r.bottom && maxX > r.left && minX < r.right) return false;
    } else if (Math.abs(x1 - x2) <= EPS) {
      if (x1 > r.left && x1 < r.right && maxY > r.top && minY < r.bottom) return false;
    } else {
      return false;
    }
  }
  return true;
}

/**
 * Picks the closest unblocked spot directly above or directly below a target table's
 * horizontal center (outside its full chair+customer+table hitbox) so the server
 * never stops at the left/right sides or diagonal corners.
 */
export function getTableServiceAnchor(
  fromX: number,
  fromY: number,
  targetSlot: TableSlot,
  allSlots: TableSlot[],
  extraObstacles: ObstacleRect[] = []
): { x: number; y: number } {
  const obstacles = [...allSlots.map(getTableObstacleRect), ...extraObstacles];
  const rect = getTableObstacleRect(targetSlot);
  const pad = 12;

  const candidates = [
    { x: targetSlot.x, y: rect.bottom + pad },
    { x: targetSlot.x, y: rect.top - pad },
  ].filter((pt) => !isPointBlocked(pt.x, pt.y, obstacles));

  if (candidates.length === 0) {
    return { x: targetSlot.x, y: rect.bottom + pad };
  }

  candidates.sort(
    (a, b) =>
      Math.abs(a.x - fromX) +
      Math.abs(a.y - fromY) -
      (Math.abs(b.x - fromX) + Math.abs(b.y - fromY))
  );
  return candidates[0];
}

/**
 * Resolves a free dining-floor click into a valid obstacle-free destination inside the
 * server's walkable bounds, returning null for clicks outside the open dining floor.
 */
export function resolveWalkableFloorPoint(
  x: number,
  y: number,
  allSlots: TableSlot[],
  extraObstacles: ObstacleRect[] = []
): { x: number; y: number } | null {
  if (x < 170 || x > 1160 || y < 72 || y > 798) return null;

  const MIN_X = 192;
  const MAX_X = 1136;
  const MIN_Y = 82;
  const MAX_Y = 770;
  const cx = Math.max(MIN_X, Math.min(MAX_X, Math.round(x)));
  const cy = Math.max(MIN_Y, Math.min(MAX_Y, Math.round(y)));

  const obstacles = [...allSlots.map(getTableObstacleRect), ...extraObstacles];
  if (!isPointBlocked(cx, cy, obstacles)) {
    return { x: cx, y: cy };
  }

  const STEP = 16;
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (let gy = MIN_Y; gy <= MAX_Y; gy += STEP) {
    for (let gx = MIN_X; gx <= MAX_X; gx += STEP) {
      if (isPointBlocked(gx, gy, obstacles)) continue;
      const dist = Math.hypot(gx - cx, gy - cy);
      if (dist <= 150 && dist < bestDist) {
        bestDist = dist;
        best = { x: gx, y: gy };
      }
    }
  }
  return best;
}

function simplifyOrthogonalWaypoints(
  fromX: number,
  fromY: number,
  raw: ServerWaypoint[]
): ServerWaypoint[] {
  const EPS = 1.5;
  const pts = [{ x: fromX, y: fromY }, ...raw];
  const deduped: ServerWaypoint[] = [];
  for (const p of pts) {
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.abs(p.x - prev.x) > EPS || Math.abs(p.y - prev.y) > EPS) {
      deduped.push({ x: p.x, y: p.y });
    }
  }

  const simplified: ServerWaypoint[] = [];
  for (let i = 0; i < deduped.length; i++) {
    const curr = deduped[i];
    if (simplified.length >= 2) {
      const a = simplified[simplified.length - 2];
      const b = simplified[simplified.length - 1];
      const sameX = Math.abs(a.x - b.x) <= EPS && Math.abs(b.x - curr.x) <= EPS;
      const sameY = Math.abs(a.y - b.y) <= EPS && Math.abs(b.y - curr.y) <= EPS;
      if (sameX || sameY) {
        simplified[simplified.length - 1] = curr;
        continue;
      }
    }
    simplified.push(curr);
  }

  // Drop starting position
  return simplified.slice(1);
}

/**
 * Full-hitbox orthogonal pathfinder (strictly vertical/horizontal, zero table/customer overlaps).
 * Routes around ALL table+chair+customer bounding boxes using direct clear L-bends when unblocked
 * and a 16px-grid turn-penalized Dijkstra pathfinder otherwise.
 */
export function computeOrthogonalPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  slots: TableSlot[],
  extraObstacles: ObstacleRect[] = []
): ServerWaypoint[] {
  const EPS = 2;
  if (Math.abs(toX - fromX) + Math.abs(toY - fromY) < EPS) return [];

  const obstacles = [...slots.map(getTableObstacleRect), ...extraObstacles];

  // 1. Direct straight line
  if (
    (Math.abs(fromX - toX) <= EPS || Math.abs(fromY - toY) <= EPS) &&
    isOrthogonalSegmentClear(fromX, fromY, toX, toY, obstacles)
  ) {
    return [{ x: toX, y: toY }];
  }

  // 2. Clean 1-bend L-paths
  const hvClear =
    isOrthogonalSegmentClear(fromX, fromY, toX, fromY, obstacles) &&
    isOrthogonalSegmentClear(toX, fromY, toX, toY, obstacles);
  const vhClear =
    isOrthogonalSegmentClear(fromX, fromY, fromX, toY, obstacles) &&
    isOrthogonalSegmentClear(fromX, toY, toX, toY, obstacles);

  if (hvClear && vhClear) {
    return simplifyOrthogonalWaypoints(fromX, fromY, [
      { x: toX, y: fromY },
      { x: toX, y: toY },
    ]);
  }
  if (hvClear) {
    return simplifyOrthogonalWaypoints(fromX, fromY, [
      { x: toX, y: fromY },
      { x: toX, y: toY },
    ]);
  }
  if (vhClear) {
    return simplifyOrthogonalWaypoints(fromX, fromY, [
      { x: fromX, y: toY },
      { x: toX, y: toY },
    ]);
  }

  // 3. Grid-based orthogonal Dijkstra with turn penalty across 16px walkable cells
  const STEP = 16;
  const MIN_X = 192;
  const MAX_X = 1136;
  const MIN_Y = 82;
  const MAX_Y = 770;
  const COLS = Math.floor((MAX_X - MIN_X) / STEP) + 1;
  const ROWS = Math.floor((MAX_Y - MIN_Y) / STEP) + 1;

  const cellX = (c: number) => MIN_X + c * STEP;
  const cellY = (r: number) => MIN_Y + r * STEP;
  const clampCol = (x: number) =>
    Math.max(0, Math.min(COLS - 1, Math.round((x - MIN_X) / STEP)));
  const clampRow = (y: number) =>
    Math.max(0, Math.min(ROWS - 1, Math.round((y - MIN_Y) / STEP)));

  const blocked = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isPointBlocked(cellX(c), cellY(r), obstacles)) {
        blocked[r * COLS + c] = 1;
      }
    }
  }

  const findNearestFreeCell = (targetX: number, targetY: number) => {
    const baseC = clampCol(targetX);
    const baseR = clampRow(targetY);
    if (!blocked[baseR * COLS + baseC]) return { c: baseC, r: baseR };
    let best = { c: baseC, r: baseR };
    let bestD = Infinity;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (blocked[r * COLS + c]) continue;
        const d = Math.abs(cellX(c) - targetX) + Math.abs(cellY(r) - targetY);
        if (d < bestD) {
          bestD = d;
          best = { c, r };
        }
      }
    }
    return best;
  };

  const startCell = findNearestFreeCell(fromX, fromY);
  const goalCell = findNearestFreeCell(toX, toY);

  // State index = (r * COLS + c) * 4 + dir (0=R, 1=L, 2=D, 3=U)
  const totalStates = COLS * ROWS * 4;
  const dist = new Float64Array(totalStates).fill(Infinity);
  const parent = new Int32Array(totalStates).fill(-1);
  const queue: number[] = [];

  for (let d = 0; d < 4; d++) {
    const sIdx = (startCell.r * COLS + startCell.c) * 4 + d;
    dist[sIdx] = 0;
    queue.push(sIdx);
  }

  const dirs = [
    { dc: 1, dr: 0 },
    { dc: -1, dr: 0 },
    { dc: 0, dr: 1 },
    { dc: 0, dr: -1 },
  ];

  let goalState = -1;
  while (queue.length > 0) {
    let bestPos = 0;
    for (let i = 1; i < queue.length; i++) {
      if (dist[queue[i]] < dist[queue[bestPos]]) bestPos = i;
    }
    const currState = queue.splice(bestPos, 1)[0];
    const currCell = Math.floor(currState / 4);
    const currDir = currState % 4;
    const r = Math.floor(currCell / COLS);
    const c = currCell % COLS;

    if (c === goalCell.c && r === goalCell.r) {
      goalState = currState;
      break;
    }

    const currCost = dist[currState];
    for (let nd = 0; nd < 4; nd++) {
      const nc = c + dirs[nd].dc;
      const nr = r + dirs[nd].dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (blocked[nr * COLS + nc]) continue;
      if (
        !isOrthogonalSegmentClear(cellX(c), cellY(r), cellX(nc), cellY(nr), obstacles)
      ) {
        continue;
      }

      const turnPenalty = nd === currDir ? 0 : 0.45;
      const nextCost = currCost + 1 + turnPenalty;
      const nextState = (nr * COLS + nc) * 4 + nd;
      if (nextCost < dist[nextState]) {
        dist[nextState] = nextCost;
        parent[nextState] = currState;
        queue.push(nextState);
      }
    }
  }

  const rawPoints: ServerWaypoint[] = [];
  if (goalState !== -1) {
    const cellCoords: ServerWaypoint[] = [];
    let s = goalState;
    while (s !== -1) {
      const cell = Math.floor(s / 4);
      const r = Math.floor(cell / COLS);
      const c = cell % COLS;
      cellCoords.push({ x: cellX(c), y: cellY(r) });
      s = parent[s];
    }
    cellCoords.reverse();

    // Orthogonally bridge exact start -> first grid cell -> ... -> last grid cell -> exact goal
    const first = cellCoords[0];
    if (first && Math.abs(first.x - fromX) > 0.5 && Math.abs(first.y - fromY) > 0.5) {
      if (isOrthogonalSegmentClear(fromX, fromY, first.x, fromY, obstacles)) {
        rawPoints.push({ x: first.x, y: fromY });
      } else {
        rawPoints.push({ x: fromX, y: first.y });
      }
    }
    rawPoints.push(...cellCoords);
    const last = cellCoords[cellCoords.length - 1];
    if (last && Math.abs(last.x - toX) > 0.5 && Math.abs(last.y - toY) > 0.5) {
      if (isOrthogonalSegmentClear(last.x, last.y, toX, last.y, obstacles)) {
        rawPoints.push({ x: toX, y: last.y });
      } else {
        rawPoints.push({ x: last.x, y: toY });
      }
    }
    rawPoints.push({ x: toX, y: toY });
  } else {
    // Fallback strict orthogonal step via outer perimeter corridor
    rawPoints.push({ x: fromX, y: 105 }, { x: toX, y: 105 }, { x: toX, y: toY });
  }

  return simplifyOrthogonalWaypoints(fromX, fromY, rawPoints);
}

/**
 * Builds a shuffled quota deck whose party-size buckets (1-2p, 3-4p, 5-6p) match
 * the floor's 2p/4p/6p table proportions within ±10% variance.
 */
export function buildDailyPartySizeQueue(
  totalParties: number,
  capacities: TableCapacity[],
  rng: () => number
): number[] {
  const safeTotal = Math.max(1, totalParties);
  const tableTotal = Math.max(1, capacities.length);
  const c2 = capacities.filter((c) => c === 2).length;
  const c4 = capacities.filter((c) => c === 4).length;
  const c6 = capacities.filter((c) => c === 6).length;

  const activeTiers: Array<{ tier: 2 | 4 | 6; ratio: number }> = [];
  if (c2 > 0) activeTiers.push({ tier: 2, ratio: c2 / tableTotal });
  if (c4 > 0) activeTiers.push({ tier: 4, ratio: c4 / tableTotal });
  if (c6 > 0) activeTiers.push({ tier: 6, ratio: c6 / tableTotal });

  if (activeTiers.length === 0) {
    activeTiers.push({ tier: 2, ratio: 1 });
  }

  // Largest-remainder exact quota allocation
  const rawCounts = activeTiers.map((t) => ({
    tier: t.tier,
    exact: t.ratio * safeTotal,
    count: Math.floor(t.ratio * safeTotal),
  }));
  let assigned = rawCounts.reduce((sum, r) => sum + r.count, 0);
  const byRemainder = [...rawCounts].sort(
    (a, b) => b.exact - b.count - (a.exact - a.count)
  );
  let rIdx = 0;
  while (assigned < safeTotal) {
    byRemainder[rIdx % byRemainder.length].count += 1;
    assigned += 1;
    rIdx += 1;
  }

  // Allow up to ±10% variance across active table tiers without exceeding ±10%
  if (rawCounts.length >= 2) {
    const maxDelta = Math.max(1, Math.floor(safeTotal * 0.1));
    const shiftBudget = Math.min(
      maxDelta,
      Math.floor(rng() * (maxDelta + 1))
    );
    for (let step = 0; step < shiftBudget; step++) {
      const donor = rawCounts[Math.floor(rng() * rawCounts.length)];
      const receiver = rawCounts[Math.floor(rng() * rawCounts.length)];
      if (donor !== receiver && donor.count > 1) {
        const donorNextRatio = (donor.count - 1) / safeTotal;
        const donorBaseRatio = donor.exact / safeTotal;
        const receiverNextRatio = (receiver.count + 1) / safeTotal;
        const receiverBaseRatio = receiver.exact / safeTotal;
        if (
          Math.abs(donorNextRatio - donorBaseRatio) <= 0.105 &&
          Math.abs(receiverNextRatio - receiverBaseRatio) <= 0.105
        ) {
          donor.count -= 1;
          receiver.count += 1;
        }
      }
    }
  }

  const queue: number[] = [];
  for (const bucket of rawCounts) {
    for (let i = 0; i < bucket.count; i++) {
      if (bucket.tier === 6) {
        queue.push(rng() < 0.65 ? 6 : 5);
      } else if (bucket.tier === 4) {
        queue.push(rng() < 0.65 ? 4 : 3);
      } else {
        queue.push(rng() < 0.72 ? 2 : 1);
      }
    }
  }

  // Fisher-Yates shuffle
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return queue;
}

/**
 * Computes balanced customer arrival cadence relative to active table count,
 * turnaround cycle duration, difficulty, and next party weight.
 */
export function getBalancedPartyIntervalMs(
  baseSpawnIntervalMs: number,
  capacities: TableCapacity[],
  nextPartyWeight: number,
  options?: Partial<
    Pick<
      SpawnPacingContext,
      'levelNumber' | 'difficulty' | 'levelType' | 'hasPhoneOrders' | 'hasDessertStand'
    >
  >
): number {
  return computeBalancedSpawnIntervalMs({
    baseSpawnIntervalMs,
    capacities,
    nextPartyWeight,
    levelNumber: options?.levelNumber,
    difficulty: options?.difficulty,
    levelType: options?.levelType,
    hasPhoneOrders: options?.hasPhoneOrders,
    hasDessertStand: options?.hasDessertStand,
  });
}
