import {
  CustomerArchetype,
  CustomerParty,
  PatioWeatherState,
  TableSlot,
} from '../types/game';
import type { FloorRoomSize } from '../components/floor/floorCoords';
import type { ObstacleRect } from './floorPathfinding';
import {
  getLevelInWorld,
  getShiftNumber,
  getWorldForLevel,
} from '../data/curriculum/worldScale';
import {
  COUNTER_BAR_SEAT_SPACING,
  getCounterBarPartySeatOffsets,
} from './counterBarLogic';
export { buildWorldExclusiveTableSlots } from './worldExclusiveLayouts';

export interface TableSeatOffset {
  x: number;
  y: number;
  side: 'left' | 'right';
  facing: 'left' | 'right' | 'back';
  dishX: number;
  dishY: number;
}

/**
 * World-exclusive seating & spatial mechanics (12 Worlds × 32 Levels):
 * - World 9 (W9 L2–32): Counter Bar Seating (Night-Market Spice & Tapas Bar)
 * - World 11 (W11 L2–32): Scenic Edge Seats (La Concha Harbor View)
 * - World 11 (W11 L3–32): Indoor + Exterior Sidewalk Patio (Retractable Awning + Weather)
 * - World 12 (W12 L2–32): Plush Lounge Booths (Fixed-Color Velvet Banquettes)
 */

export const WORLD11_PATIO_DIVIDER_Y = 295;
export const WORLD11_AWNING_DURATION_SEC = 18.0;
export const WORLD11_AWNING_COOLDOWN_SEC = 8.0;

export const WORLD11_AWNING_CRANK_COORDS = {
  x: 640,
  y: WORLD11_PATIO_DIVIDER_Y,
  walkX: 640,
  walkY: 320,
} as const;

/** Glass conservatory partition panels separating Indoor Lounge (y > 295) & Exterior Harbor Patio (y < 295).
 *  Leaves 4 wide walkable French-door archways aligned strictly with vertical table aisles. */
export const WORLD11_PATIO_DIVIDER_OBSTACLES: readonly ObstacleRect[] = [
  { left: -124, right: 34, top: 286, bottom: 304 },
  { left: 180, right: 330, top: 286, bottom: 304 },
  { left: 565, right: 715, top: 286, bottom: 304 },
  { left: 950, right: 1100, top: 286, bottom: 304 },
];

export const STATION_UNLOCK_SHIFTS = {
  electricityPanel: getShiftNumber(2, 5), // Shift 37 (W2 L5)
  phoneOrders: getShiftNumber(2, 9), // Shift 41 (W2 L9)
  drinkCooler: getShiftNumber(2, 1), // Shift 33 (W2 L1)
  podium: getShiftNumber(3, 6), // Shift 70 (W3 L6)
  vinylPlayer: getShiftNumber(4, 9), // Shift 105 (W4 L9)
  dessertStand: getShiftNumber(5, 1), // Shift 129 (W5 L1)
  tapasStand: getShiftNumber(6, 13), // Shift 173 (W6 L13)
} as const;

export const CRITIC_UNLOCK_SHIFT = getShiftNumber(2, 6); // Shift 38 (W2 L6)
export const STYLIST_UNLOCK_SHIFT = getShiftNumber(7, 1); // Shift 97 (W7 L1, Tour 1)

export function hasCounterBarForLevel(levelNumber: number, isCustomSession = false): boolean {
  if (isCustomSession) return false;
  return getWorldForLevel(levelNumber) === 9 && getLevelInWorld(levelNumber) >= 2;
}

export function hasScenicSeatsForLevel(levelNumber: number, isCustomSession = false): boolean {
  if (isCustomSession) return false;
  return getWorldForLevel(levelNumber) === 11 && getLevelInWorld(levelNumber) >= 2;
}

export function hasIndoorPatioForLevel(levelNumber: number, isCustomSession = false): boolean {
  if (isCustomSession) return false;
  return getWorldForLevel(levelNumber) === 11 && getLevelInWorld(levelNumber) >= 3;
}

export function hasPlushBoothsForLevel(levelNumber: number, isCustomSession = false): boolean {
  if (isCustomSession) return false;
  return getWorldForLevel(levelNumber) === 12 && getLevelInWorld(levelNumber) >= 2;
}

export function hasCriticForLevel(levelNumber: number, isCustomSession = false): boolean {
  return !isCustomSession && levelNumber >= CRITIC_UNLOCK_SHIFT;
}

export function hasStylistForLevel(levelNumber: number, isCustomSession = false): boolean {
  return !isCustomSession && levelNumber >= STYLIST_UNLOCK_SHIFT;
}

export interface StationUnlocksForLevel {
  hasElectricityPanel: boolean;
  hasPhoneOrders: boolean;
  hasDrinkCooler: boolean;
  hasPodium: boolean;
  hasVinylPlayer: boolean;
  hasDessertStand: boolean;
  hasTapasStand: boolean;
}

export function getStationUnlocksForLevel(
  levelNumber: number,
  isCustomSession = false,
  coolerUnlockedFromStart = false
): StationUnlocksForLevel {
  return {
    hasElectricityPanel: !isCustomSession && levelNumber >= STATION_UNLOCK_SHIFTS.electricityPanel,
    hasPhoneOrders: !isCustomSession && levelNumber >= STATION_UNLOCK_SHIFTS.phoneOrders,
    hasDrinkCooler:
      coolerUnlockedFromStart ||
      (!isCustomSession && levelNumber >= STATION_UNLOCK_SHIFTS.drinkCooler),
    hasPodium: !isCustomSession && levelNumber >= STATION_UNLOCK_SHIFTS.podium,
    hasVinylPlayer: !isCustomSession && levelNumber >= STATION_UNLOCK_SHIFTS.vinylPlayer,
    hasDessertStand: !isCustomSession && levelNumber >= STATION_UNLOCK_SHIFTS.dessertStand,
    hasTapasStand: !isCustomSession && levelNumber >= STATION_UNLOCK_SHIFTS.tapasStand,
  };
}

export function getCampaignRoomSizeForLevel(
  levelNumber: number,
  isCustomSession = false
): FloorRoomSize {
  if (
    hasCounterBarForLevel(levelNumber, isCustomSession) ||
    hasIndoorPatioForLevel(levelNumber, isCustomSession) ||
    hasPlushBoothsForLevel(levelNumber, isCustomSession)
  ) {
    return 'EXPANDED';
  }
  return 'STANDARD';
}

export const WORLD4_FOUNTAIN_MIN_LEVEL_IN_WORLD = 11;
export const WORLD4_FOUNTAIN_CENTER = { x: 656, y: 392 } as const;
/** Solid octagonal Barcelona courtyard fountain collision footprint (76u basin + 22u server clearance). */
export const WORLD4_FOUNTAIN_OBSTACLE: ObstacleRect = {
  left: 534,
  right: 778,
  top: 274,
  bottom: 510,
};

export function hasWorld4CenterFountain(levelNumber: number, isCustomSession = false): boolean {
  if (isCustomSession || levelNumber <= 0) return false;
  return getWorldForLevel(levelNumber) === 4 && getLevelInWorld(levelNumber) >= WORLD4_FOUNTAIN_MIN_LEVEL_IN_WORLD;
}

const EMPTY_OBSTACLES: ObstacleRect[] = [];
const CACHED_WORLD4_FOUNTAIN_OBSTACLES: ObstacleRect[] = [WORLD4_FOUNTAIN_OBSTACLE];
const CACHED_WORLD11_PATIO_OBSTACLES: ObstacleRect[] = [...WORLD11_PATIO_DIVIDER_OBSTACLES];

export function getWorldCenterFountainObstacles(hasCenterFountain: boolean): ObstacleRect[] {
  return hasCenterFountain ? CACHED_WORLD4_FOUNTAIN_OBSTACLES : EMPTY_OBSTACLES;
}

export function getWorldPatioDividerObstacles(hasIndoorPatio: boolean): ObstacleRect[] {
  return hasIndoorPatio ? CACHED_WORLD11_PATIO_OBSTACLES : EMPTY_OBSTACLES;
}

/** Per-table visual dimensions (canonical width & depth) matching 3D geometry 1:1. */
export function getTableVisualDims(
  slot: Pick<TableSlot, 'capacity' | 'tableVariant'>
): {
  tw: number;
  th: number;
} {
  if (slot.tableVariant === 'COUNTER_BAR') {
    return { tw: COUNTER_BAR_SEAT_SPACING, th: 52 };
  }
  if (slot.capacity === 6) return { tw: 152, th: 136 };
  if (slot.capacity === 4) return { tw: 148, th: 116 };
  return { tw: 130, th: 76 };
}

/** Per-table seat offsets supporting Counter Bar stools, Plush Booth banquettes, and Standard chairs. */
export function getSeatOffsetsForTableSlot(
  slot: Pick<TableSlot, 'capacity' | 'tableVariant' | 'barSpan' | 'party'>
): TableSeatOffset[] {
  if (slot.tableVariant === 'COUNTER_BAR') {
    const span = Math.max(1, slot.barSpan ?? slot.party?.size ?? 1);
    return getCounterBarPartySeatOffsets(span);
  }
  if (slot.tableVariant === 'PLUSH_BOOTH') {
    if (slot.capacity === 6) {
      return [
        { x: -104, y: -42, side: 'left', facing: 'right', dishX: -36, dishY: -36 },
        { x: 104, y: -42, side: 'right', facing: 'left', dishX: 36, dishY: -36 },
        { x: -104, y: 0, side: 'left', facing: 'right', dishX: -36, dishY: 0 },
        { x: 104, y: 0, side: 'right', facing: 'left', dishX: 36, dishY: 0 },
        { x: -104, y: 42, side: 'left', facing: 'right', dishX: -36, dishY: 36 },
        { x: 104, y: 42, side: 'right', facing: 'left', dishX: 36, dishY: 36 },
      ];
    }
    return [
      { x: -102, y: -27, side: 'left', facing: 'right', dishX: -34, dishY: -22 },
      { x: 102, y: -27, side: 'right', facing: 'left', dishX: 34, dishY: -22 },
      { x: -102, y: 27, side: 'left', facing: 'right', dishX: -34, dishY: 22 },
      { x: 102, y: 27, side: 'right', facing: 'left', dishX: 34, dishY: 22 },
    ];
  }
  if (slot.capacity === 6) {
    return [
      { x: -100, y: -42, side: 'left', facing: 'right', dishX: -36, dishY: -36 },
      { x: 100, y: -42, side: 'right', facing: 'left', dishX: 36, dishY: -36 },
      { x: -100, y: 0, side: 'left', facing: 'right', dishX: -36, dishY: 0 },
      { x: 100, y: 0, side: 'right', facing: 'left', dishX: 36, dishY: 0 },
      { x: -100, y: 42, side: 'left', facing: 'right', dishX: -36, dishY: 36 },
      { x: 100, y: 42, side: 'right', facing: 'left', dishX: 36, dishY: 36 },
    ];
  }
  if (slot.capacity === 4) {
    return [
      { x: -98, y: -26, side: 'left', facing: 'right', dishX: -34, dishY: -22 },
      { x: 98, y: -26, side: 'right', facing: 'left', dishX: 34, dishY: -22 },
      { x: -98, y: 26, side: 'left', facing: 'right', dishX: -34, dishY: 22 },
      { x: 98, y: 26, side: 'right', facing: 'left', dishX: 34, dishY: 22 },
    ];
  }
  return [
    { x: -89, y: 0, side: 'left', facing: 'right', dishX: -32, dishY: 0 },
    { x: 89, y: 0, side: 'right', facing: 'left', dishX: 32, dishY: 0 },
  ];
}

/** Obstacle bounding box matched precisely to 3D table/counter/booth footprints. */
export function getTableSlotObstacleRect(
  sl: Pick<TableSlot, 'x' | 'y' | 'capacity' | 'tableVariant'>,
  compactFront = false
): ObstacleRect {
  if (sl.tableVariant === 'COUNTER_BAR') {
    const halfSlice = COUNTER_BAR_SEAT_SPACING * 0.5;
    return {
      left: sl.x - halfSlice,
      right: sl.x + halfSlice,
      top: sl.y - 54,
      bottom: sl.y + 54,
    };
  }
  if (sl.tableVariant === 'PLUSH_BOOTH') {
    const halfW = 158;
    const topH = compactFront ? (sl.capacity === 6 ? 96 : 88) : sl.capacity === 6 ? 84 : 76;
    const bottomH = compactFront ? (sl.capacity === 6 ? 84 : 74) : sl.capacity === 6 ? 100 : 92;
    return {
      left: sl.x - halfW,
      right: sl.x + halfW,
      top: sl.y - topH,
      bottom: sl.y + bottomH,
    };
  }
  const halfW = sl.capacity === 6 ? 146 : sl.capacity === 4 ? 143 : 134;
  const topH = compactFront
    ? sl.capacity === 6
      ? 94
      : sl.capacity === 4
      ? 86
      : 68
    : sl.capacity === 6
    ? 80
    : sl.capacity === 4
    ? 72
    : 58;
  const bottomH = compactFront
    ? sl.capacity === 6
      ? 81
      : sl.capacity === 4
      ? 71
      : 51
    : sl.capacity === 6
    ? 98
    : sl.capacity === 4
    ? 90
    : 74;
  return {
    left: sl.x - halfW,
    right: sl.x + halfW,
    top: sl.y - topH,
    bottom: sl.y + bottomH,
  };
}

/** Bus duration per table variant: Plush Booths take 2x bussing, Counter Bar stools are quick (0.75x). */
export function getBusCleanDurationForSlot(
  slot: Pick<TableSlot, 'tableVariant'> | undefined,
  baseBusSec: number
): number {
  if (slot?.tableVariant === 'PLUSH_BOOTH') return baseBusSec * 2.0;
  if (slot?.tableVariant === 'COUNTER_BAR') return baseBusSec * 0.75;
  return baseBusSec;
}

const SCENIC_LOVER_ARCHETYPES: ReadonlySet<CustomerArchetype> = new Set([
  'TOURIST',
  'COUPLE',
  'CRITIC',
]);
const QUIET_INDOOR_ARCHETYPES: ReadonlySet<CustomerArchetype> = new Set(['WRITER', 'NERD']);

export function isScenicLoverArchetype(arch: CustomerArchetype): boolean {
  return SCENIC_LOVER_ARCHETYPES.has(arch);
}

export function isQuietIndoorArchetype(arch: CustomerArchetype): boolean {
  return QUIET_INDOOR_ARCHETYPES.has(arch);
}

/** Computes extra patience drain multiplier contributed by special seating & patio weather. */
export function computeWorldSeatingDrainMultiplier(
  slot: TableSlot,
  party: CustomerParty,
  patioWeather: PatioWeatherState,
  awningExtendedSec: number
): number {
  let mult = 1.0;
  if (slot.tableVariant === 'PLUSH_BOOTH') {
    mult *= 0.7; // +30% patience comfort
  }
  if (slot.seatZone === 'PATIO' && patioWeather === 'RAIN' && awningExtendedSec <= 0) {
    mult *= 1.45; // Uncovered rain shower makes outdoor patio guests impatient
  }
  if (
    (slot.seatZone === 'INDOOR' || (!slot.isScenic && slot.seatZone !== 'PATIO')) &&
    isQuietIndoorArchetype(party.archetype)
  ) {
    // Writers & Nerds relax slightly longer in calm indoor/non-scenic seats
    if (slot.seatZone === 'INDOOR') {
      mult *= 0.85;
    }
  }
  return mult;
}

/** Computes extra tip multiplier from Plush Booths, Scenic Edge Seats, and Patio Sunburst. */
export function computeWorldSeatingTipMultiplier(
  slot: TableSlot,
  party: CustomerParty,
  patioWeather: PatioWeatherState
): number {
  let mult = 1.0;
  if (slot.tableVariant === 'PLUSH_BOOTH') {
    mult *= 1.2; // +20% luxury lounge tips
  }
  if (slot.isScenic && isScenicLoverArchetype(party.archetype)) {
    mult *= 1.18; // +18% scenic harbor view tips
  }
  if (slot.seatZone === 'PATIO' && patioWeather === 'SUNBURST') {
    mult *= 1.25; // +25% golden sunburst patio tips
  }
  return mult;
}

/** Evaluates immediate seating bonuses when a party is seated at a Scenic or Indoor table. */
export function evaluateWorldSeatingArrivalBonus(
  slot: TableSlot,
  party: CustomerParty
): {
  bonusHearts: number;
  skipTouristPhoto: boolean;
  scenicSparkle: boolean;
} {
  if (slot.isScenic && isScenicLoverArchetype(party.archetype)) {
    return {
      bonusHearts: 1,
      skipTouristPhoto: party.archetype === 'TOURIST',
      scenicSparkle: true,
    };
  }
  return {
    bonusHearts: 0,
    skipTouristPhoto: false,
    scenicSparkle: false,
  };
}

/** Cycles Harbor Patio weather cleanly between CLEAR, SUNBURST, and RAIN during W11 L3–32. */
export function stepPatioWeatherAndAwning(
  state: {
    hasIndoorPatio: boolean;
    patioWeather: PatioWeatherState;
    patioWeatherTimerSec: number;
    awningExtendedSec: number;
    awningCooldownSec: number;
  },
  dt: number,
  rng: () => number
): {
  patioWeather: PatioWeatherState;
  patioWeatherTimerSec: number;
  awningExtendedSec: number;
  awningCooldownSec: number;
  rainJustStarted: boolean;
} {
  if (!state.hasIndoorPatio) {
    return {
      patioWeather: 'CLEAR',
      patioWeatherTimerSec: 0,
      awningExtendedSec: 0,
      awningCooldownSec: 0,
      rainJustStarted: false,
    };
  }

  let awningExtendedSec = state.awningExtendedSec;
  let awningCooldownSec = state.awningCooldownSec;
  if (awningExtendedSec > 0) {
    awningExtendedSec = Math.max(0, awningExtendedSec - dt);
    if (awningExtendedSec <= 0) {
      awningCooldownSec = WORLD11_AWNING_COOLDOWN_SEC;
    }
  } else if (awningCooldownSec > 0) {
    awningCooldownSec = Math.max(0, awningCooldownSec - dt);
  }

  let patioWeather = state.patioWeather;
  let patioWeatherTimerSec = state.patioWeatherTimerSec - dt;
  let rainJustStarted = false;

  if (patioWeatherTimerSec <= 0) {
    if (patioWeather === 'CLEAR') {
      const nextIsRain = rng() < 0.54;
      patioWeather = nextIsRain ? 'RAIN' : 'SUNBURST';
      patioWeatherTimerSec = nextIsRain ? 14 + rng() * 5 : 15 + rng() * 5;
      rainJustStarted = nextIsRain;
    } else if (patioWeather === 'SUNBURST') {
      patioWeather = 'RAIN';
      patioWeatherTimerSec = 14 + rng() * 5;
      rainJustStarted = true;
    } else {
      patioWeather = 'CLEAR';
      patioWeatherTimerSec = 12 + rng() * 5;
    }
  }

  return {
    patioWeather,
    patioWeatherTimerSec,
    awningExtendedSec,
    awningCooldownSec,
    rainJustStarted,
  };
}
