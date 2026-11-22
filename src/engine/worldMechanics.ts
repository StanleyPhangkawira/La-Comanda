import {
  BistroColor,
  CustomerArchetype,
  CustomerParty,
  PatioWeatherState,
  SeatZone,
  TableCapacity,
  TableSlot,
  TableVariant,
} from '../types/game';
import type { FloorRoomSize } from '../components/floor/floorCoords';
import type { ObstacleRect } from './floorPathfinding';
import {
  COUNTER_BAR_SEAT_SPACING,
  COUNTER_BAR_STOOL_XS,
  COUNTER_BAR_Y,
  getCounterBarPartySeatOffsets,
} from './counterBarLogic';

export interface TableSeatOffset {
  x: number;
  y: number;
  side: 'left' | 'right';
  facing: 'left' | 'right' | 'back';
  dishX: number;
  dishY: number;
}

/**
 * World-exclusive seating & spatial mechanics:
 * - World 9 (Shifts 82–90, W9 L2+): Counter Bar Seating (Night-Market Spice & Tapas Bar)
 * - World 11 (Shifts 102–110, W11 L2+): Scenic Edge Seats (La Concha Harbor View)
 * - World 11 (Shifts 103–110, W11 L3+): Indoor + Exterior Sidewalk Patio (Retractable Awning + Weather)
 * - World 12 (Shifts 112–120, W12 L2+): Plush Lounge Booths (Fixed-Color Velvet Banquettes)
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

export function hasCounterBarForLevel(levelNumber: number, isCustomSession = false): boolean {
  return !isCustomSession && levelNumber >= 82 && levelNumber <= 90;
}

export function hasScenicSeatsForLevel(levelNumber: number, isCustomSession = false): boolean {
  return !isCustomSession && levelNumber >= 102 && levelNumber <= 110;
}

export function hasIndoorPatioForLevel(levelNumber: number, isCustomSession = false): boolean {
  return !isCustomSession && levelNumber >= 103 && levelNumber <= 110;
}

export function hasPlushBoothsForLevel(levelNumber: number, isCustomSession = false): boolean {
  return !isCustomSession && levelNumber >= 112 && levelNumber <= 120;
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

export function getWorldPatioDividerObstacles(hasIndoorPatio: boolean): ObstacleRect[] {
  return hasIndoorPatio ? WORLD11_PATIO_DIVIDER_OBSTACLES.map((r) => ({ ...r })) : [];
}

/** Per-table visual dimensions (canonical width & depth) matching 3D geometry 1:1. */
export function getTableVisualDims(slot: Pick<TableSlot, 'capacity' | 'tableVariant'>): {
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

/** Cycles Harbor Patio weather cleanly between CLEAR, SUNBURST, and RAIN during W11 Shifts 103–110. */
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

interface SpecialSlotBlueprint {
  capacity: TableCapacity;
  x: number;
  y: number;
  tableVariant?: TableVariant;
  seatZone?: SeatZone;
  isScenic?: boolean;
  colorLocked?: boolean;
  barSeatIndex?: number;
}

/**
 * Deterministic, mathematically collision-checked table layouts for World 9 (L2–10),
 * World 11 (L2 & L3–10), and World 12 (L2–10). Returns null for all other shifts so
 * standard progression remains 100% untouched.
 */
export function buildWorldExclusiveTableSlots(
  levelNumber: number,
  rng: () => number,
  activePalette: BistroColor[]
): TableSlot[] | null {
  let specs: SpecialSlotBlueprint[] | null = null;

  // WORLD 9 (Shifts 82–90): Unified 6-Seat Free-Combine Spice Counter Bar + Plaza Tables (EXPANDED)
  if (levelNumber >= 82 && levelNumber <= 90) {
    const barSlots: SpecialSlotBlueprint[] = COUNTER_BAR_STOOL_XS.map((x, barIdx) => ({
      capacity: 6,
      x,
      y: COUNTER_BAR_Y,
      tableVariant: 'COUNTER_BAR',
      barSeatIndex: barIdx,
    }));

    const diningRow1Caps: TableCapacity[] =
      levelNumber <= 82
        ? [4, 6]
        : levelNumber <= 84
        ? [4, 6, 4]
        : levelNumber <= 86
        ? [4, 6, 6]
        : levelNumber <= 88
        ? [4, 6, 4]
        : [6, 6, 4];
    const diningRow2Caps: TableCapacity[] =
      levelNumber <= 86 ? [4, 6] : [4, 6, 6];

    const row1Xs = diningRow1Caps.length === 2 ? [370, 910] : [255, 640, 1025];
    const row2Xs = diningRow2Caps.length === 2 ? [370, 910] : [255, 640, 1025];

    specs = [
      ...barSlots,
      ...diningRow1Caps.map((capacity, idx) => ({
        capacity,
        x: row1Xs[idx],
        y: 352,
        tableVariant: 'STANDARD' as const,
      })),
      ...diningRow2Caps.map((capacity, idx) => ({
        capacity,
        x: row2Xs[idx],
        y: 576,
        tableVariant: 'STANDARD' as const,
      })),
    ];
  }

  // WORLD 11 Shift 102 (W11 L2): Open-Air Harbor Terrace with Back-Row Scenic Edge Seats (STANDARD)
  if (levelNumber === 102) {
    specs = [
      { capacity: 4, x: 346, y: 150, isScenic: true, seatZone: 'PATIO' },
      { capacity: 4, x: 656, y: 150, isScenic: true, seatZone: 'PATIO' },
      { capacity: 6, x: 966, y: 150, isScenic: true, seatZone: 'PATIO' },
      { capacity: 4, x: 346, y: 346 },
      { capacity: 6, x: 656, y: 346 },
      { capacity: 6, x: 966, y: 346 },
      { capacity: 4, x: 656, y: 542 },
    ];
  }

  // WORLD 11 Shifts 103–110 (W11 L3–10): Indoor Harbor Lounge + Exterior Sidewalk Patio (EXPANDED)
  if (levelNumber >= 103 && levelNumber <= 110) {
    const patioCaps: TableCapacity[] =
      levelNumber <= 104 ? [4, 6, 4] : levelNumber <= 106 ? [4, 6, 6] : [6, 6, 6];
    const indoorR1Caps: TableCapacity[] =
      levelNumber <= 104 ? [4, 6, 4] : levelNumber <= 108 ? [6, 6, 4] : [6, 6, 6];
    const indoorR2Caps: TableCapacity[] =
      levelNumber <= 108 ? [4, 6] : [4, 4, 6];

    const r2Xs = indoorR2Caps.length === 2 ? [380, 900] : [255, 640, 1025];
    specs = [
      ...patioCaps.map((capacity, idx) => ({
        capacity,
        x: [255, 640, 1025][idx],
        y: 146,
        seatZone: 'PATIO' as const,
        isScenic: true,
      })),
      ...indoorR1Caps.map((capacity, idx) => ({
        capacity,
        x: [255, 640, 1025][idx],
        y: 422,
        seatZone: 'INDOOR' as const,
      })),
      ...indoorR2Caps.map((capacity, idx) => ({
        capacity,
        x: r2Xs[idx],
        y: 622,
        seatZone: 'INDOOR' as const,
      })),
    ];
  }

  // WORLD 12 Shifts 112–120 (W12 L2–10): Imperial Salón with Fixed-Color Plush Lounge Booths (EXPANDED)
  if (levelNumber >= 112 && levelNumber <= 120) {
    const threeBooths = levelNumber >= 116;
    const r1Caps: TableCapacity[] =
      levelNumber <= 112 ? [4, 6, 6] : [6, 6, 6];
    const r2Caps: TableCapacity[] =
      levelNumber <= 114 ? [6, 4, 6] : [6, 6, 6];
    const r3Caps: TableCapacity[] =
      levelNumber <= 112 ? [4] : levelNumber <= 116 ? [6, 4] : [6, 6];
    const r3Xs = r3Caps.length === 1 ? [640] : [380, 900];

    specs = [
      ...r1Caps.map((capacity, idx) => {
        const isBooth = threeBooths || idx === 0 || idx === 2;
        return {
          capacity,
          x: [255, 640, 1025][idx],
          y: 148,
          tableVariant: isBooth ? ('PLUSH_BOOTH' as const) : ('STANDARD' as const),
          colorLocked: isBooth,
          seatZone: 'INDOOR' as const,
        };
      }),
      ...r2Caps.map((capacity, idx) => ({
        capacity,
        x: [255, 640, 1025][idx],
        y: 382,
        tableVariant: 'STANDARD' as const,
        seatZone: 'INDOOR' as const,
      })),
      ...r3Caps.map((capacity, idx) => ({
        capacity,
        x: r3Xs[idx],
        y: 618,
        tableVariant: 'STANDARD' as const,
        seatZone: 'INDOOR' as const,
      })),
    ];
  }

  if (!specs) return null;

  // Deterministic distinct colors for locked Plush Booths drawn from active shift palette
  const palettePool = [...(activePalette.length > 0 ? activePalette : (['CORAL', 'TEAL', 'GOLD'] as BistroColor[]))];
  for (let i = palettePool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [palettePool[i], palettePool[j]] = [palettePool[j], palettePool[i]];
  }
  let boothColorCursor = 0;

  return specs.map((spec, idx) => {
    const isBarStool = spec.tableVariant === 'COUNTER_BAR';
    const seatLen = isBarStool ? 1 : spec.capacity;
    const lockedColor =
      spec.colorLocked
        ? palettePool[boothColorCursor++ % palettePool.length]
        : null;
    return {
      slotIndex: idx,
      tableNumber: idx + 1,
      capacity: spec.capacity,
      seatColors: Array.from({ length: seatLen }, () => lockedColor),
      seatStreaks: Array.from({ length: seatLen }, () => (lockedColor ? 1 : 0)),
      tableVariant: spec.tableVariant ?? 'STANDARD',
      seatZone: spec.seatZone,
      isScenic: spec.isScenic ?? false,
      colorLocked: spec.colorLocked ?? false,
      barSeatIndex: spec.barSeatIndex,
      barLeadSlotIndex: isBarStool ? null : undefined,
      x: spec.x,
      y: spec.y,
      state: 'EMPTY',
      party: null,
    };
  });
}
