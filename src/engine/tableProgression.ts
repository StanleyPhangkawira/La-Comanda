import {
  BistroColor,
  CustomerArchetype,
  LevelConfig,
  SeatedCustomer,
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
import {
  buildWorldExclusiveTableSlots,
  getCampaignRoomSizeForLevel,
} from './worldMechanics';

export type { ObstacleRect } from './floorPathfinding';
export {
  TAKEOUT_STATIONS_OBSTACLE,
  computeOrthogonalPath,
  getTableServiceAnchor,
  resolveWalkableFloorPoint,
} from './floorPathfinding';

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
  plainDrainMultiplier?: number;
  decoratedDrainMultiplier?: number;
  tipMultiplier: number;
  wrongAnswerCostsHeart: boolean;
  asksForPhotos: boolean;
  forceTypedInput?: boolean;
  phoneAnnoyanceHearts?: number;
  prefersDifferentChairColor?: boolean;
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
  WRITER: {
    id: 'WRITER',
    label: 'Café Writers',
    unlockLevel: 6,
    readMultiplier: 1.45,
    eatMultiplier: 1.45,
    patienceDrainMultiplier: 0.8,
    tipMultiplier: 1.05,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    forceTypedInput: true,
    shortHint: 'Very patient · Always typed answer',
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
  NERD: {
    id: 'NERD',
    label: 'Nerds',
    unlockLevel: 13,
    readMultiplier: 1.45,
    eatMultiplier: 1.45,
    patienceDrainMultiplier: 0.8,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    phoneAnnoyanceHearts: 2,
    shortHint: 'Very patient · Hates noise (-2♥ on phone ring)',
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
  BUSINESS_WOMAN: {
    id: 'BUSINESS_WOMAN',
    label: 'Business Women',
    unlockLevel: 33,
    readMultiplier: 0.58,
    eatMultiplier: 0.58,
    patienceDrainMultiplier: 1.1,
    tipMultiplier: 1.0,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: 'Fast reader & eater · 10% faster drain',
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
  ARTIST: {
    id: 'ARTIST',
    label: 'Artists',
    unlockLevel: 44,
    readMultiplier: 1.0,
    eatMultiplier: 1.0,
    patienceDrainMultiplier: 1.0,
    tipMultiplier: 1.05,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    prefersDifferentChairColor: true,
    shortHint: 'Happy on different chair color or empty chair',
  },
  COUPLE: {
    id: 'COUPLE',
    label: 'Couples',
    unlockLevel: 51,
    readMultiplier: 1.0,
    eatMultiplier: 1.0,
    patienceDrainMultiplier: 1.0,
    plainDrainMultiplier: 1.25,
    decoratedDrainMultiplier: 0.75,
    tipMultiplier: 1.1,
    wrongAnswerCostsHeart: false,
    asksForPhotos: false,
    shortHint: '-25% patience plain · +25% on decorated table',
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
  if (levelNumber >= 6) list.push('WRITER');
  if (levelNumber >= 11) list.push('OLD_MAN');
  if (levelNumber >= 13) list.push('NERD');
  if (levelNumber >= 31) list.push('BUSINESSMAN');
  if (levelNumber >= 33) list.push('BUSINESS_WOMAN');
  if (levelNumber >= 41) list.push('TOURIST');
  if (levelNumber >= 44) list.push('ARTIST');
  if (levelNumber >= 51) list.push('COUPLE');
  return list;
}

export function pickArchetypeForParty(
  levelNumber: number,
  rng: () => number,
  partySize?: number
): CustomerArchetype {
  const rawUnlocked = getUnlockedArchetypesForLevel(levelNumber);
  const unlocked =
    partySize === undefined || partySize === 2
      ? rawUnlocked
      : rawUnlocked.filter((a) => a !== 'COUPLE');

  if (unlocked.length <= 1) return 'REGULAR';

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

  // World 9 (Lv 82–90): 6 linked Counter Bar stools occupy slotIndices 0..5, followed by plaza tables 6..N
  if (levelNumber >= 82 && levelNumber <= 90) {
    const plazaCurr = currLayout.slice(1);
    const plazaPrev = prevLevelNumber >= 82 ? prevLayout.slice(1) : [];
    const barEntries: TableDiffEntry[] = Array.from({ length: 6 }, (_, barIdx) => ({
      slotIndex: barIdx,
      status: levelNumber === 82 && barIdx === 0 ? 'ADDED' : 'SAME',
      currCapacity: 6,
    }));
    const plazaEntries: TableDiffEntry[] = plazaCurr.map((currCapacity, idx) => {
      const slotIndex = 6 + idx;
      if (levelNumber === 82) {
        return { slotIndex, status: 'SAME', currCapacity };
      }
      if (idx >= plazaPrev.length) {
        return { slotIndex, status: 'ADDED', currCapacity };
      }
      const prevCap = plazaPrev[idx];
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
      // Do not flicker standard Lv 81 tables over the new Expanded Counter Bar room on Lv 82
      prevCapacities: null,
      entries: [...barEntries, ...plazaEntries],
      counts: countCapacities(currLayout),
      prevCounts: countCapacities(prevLayout),
    };
  }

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
      | 'levelNumber'
      | 'difficulty'
      | 'levelType'
      | 'hasPhoneOrders'
      | 'hasDessertStand'
      | 'hasTapasStand'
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
    hasTapasStand: options?.hasTapasStand,
  });
}
