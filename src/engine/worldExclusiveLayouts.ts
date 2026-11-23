import {
  BistroColor,
  SeatZone,
  TableCapacity,
  TableSlot,
  TableVariant,
} from '../types/game';
import {
  COUNTER_BAR_STOOL_XS,
  COUNTER_BAR_Y,
  DEFAULT_BAR_GROUP_ID,
} from './counterBarLogic';

interface SpecialSlotBlueprint {
  capacity: TableCapacity;
  x: number;
  y: number;
  tableVariant?: TableVariant;
  seatZone?: SeatZone;
  isScenic?: boolean;
  colorLocked?: boolean;
  barGroupId?: string;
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
      barGroupId: DEFAULT_BAR_GROUP_ID,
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

  const palettePool = [
    ...(activePalette.length > 0 ? activePalette : (['CORAL', 'TEAL', 'GOLD'] as BistroColor[])),
  ];
  for (let i = palettePool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [palettePool[i], palettePool[j]] = [palettePool[j], palettePool[i]];
  }
  let boothColorCursor = 0;

  return specs.map((spec, idx) => {
    const isBarStool = spec.tableVariant === 'COUNTER_BAR';
    const seatLen = isBarStool ? 1 : spec.capacity;
    const lockedColor = spec.colorLocked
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
      barGroupId: spec.barGroupId,
      barSeatIndex: spec.barSeatIndex,
      barLeadSlotIndex: isBarStool ? null : undefined,
      x: spec.x,
      y: spec.y,
      state: 'EMPTY',
      party: null,
    };
  });
}
