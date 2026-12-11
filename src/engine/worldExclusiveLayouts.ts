import {
  BistroColor,
  SeatZone,
  TableCapacity,
  TableSlot,
  TableVariant,
} from '../types/game';
import {
  getLevelInWorld,
  getWorldForLevel,
} from '../data/curriculum/worldScale';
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
 * Deterministic, mathematically collision-checked table layouts for World 9 (L2–32),
 * World 11 (L2 & L3–32), and World 12 (L2–32). Returns null for all other shifts so
 * standard progression remains 100% untouched.
 */
export function buildWorldExclusiveTableSlots(
  levelNumber: number,
  rng: () => number,
  activePalette: BistroColor[]
): TableSlot[] | null {
  const worldNumber = getWorldForLevel(levelNumber);
  const levelInWorld = getLevelInWorld(levelNumber);
  let specs: SpecialSlotBlueprint[] | null = null;

  // WORLD 4 (W4 L11–32): Grand Barcelona Trencadís Center Courtyard Fountain (x=656, y=392)
  // All tables ring the enlarged central fountain with wide walkable aisles on all 4 sides (zero overlap).
  if (worldNumber === 4 && levelInWorld >= 11) {
    if (levelInWorld <= 16) {
      // 6 tables: [2, 2, 4, 6, 4, 4]
      specs = [
        { capacity: 2, x: 334, y: 188 },
        { capacity: 2, x: 656, y: 186 },
        { capacity: 4, x: 978, y: 188 },
        { capacity: 6, x: 334, y: 590 },
        { capacity: 4, x: 656, y: 594 },
        { capacity: 4, x: 978, y: 590 },
      ];
    } else if (levelInWorld <= 24) {
      // 7 tables: [2, 2, 4, 6, 4, 4, 6] — 7th table flanks left of the fountain, never in center
      specs = [
        { capacity: 2, x: 334, y: 188 },
        { capacity: 2, x: 656, y: 186 },
        { capacity: 4, x: 978, y: 188 },
        { capacity: 6, x: 334, y: 392 },
        { capacity: 4, x: 334, y: 590 },
        { capacity: 4, x: 656, y: 594 },
        { capacity: 6, x: 978, y: 590 },
      ];
    } else {
      // 8 tables: [2, 2, 4, 6, 4, 4, 6, 2] — symmetric 8-table courtyard ring around the fountain
      specs = [
        { capacity: 2, x: 334, y: 188 },
        { capacity: 2, x: 656, y: 186 },
        { capacity: 4, x: 978, y: 188 },
        { capacity: 6, x: 334, y: 392 },
        { capacity: 4, x: 978, y: 392 },
        { capacity: 6, x: 334, y: 590 },
        { capacity: 2, x: 656, y: 594 },
        { capacity: 4, x: 978, y: 590 },
      ];
    }
  }

  // WORLD 9 (W9 L2–32): Unified 6-Seat Free-Combine Spice Counter Bar + Plaza Tables (EXPANDED)
  if (worldNumber === 9 && levelInWorld >= 2) {
    const barSlots: SpecialSlotBlueprint[] = COUNTER_BAR_STOOL_XS.map((x, barIdx) => ({
      capacity: 6,
      x,
      y: COUNTER_BAR_Y,
      tableVariant: 'COUNTER_BAR',
      barGroupId: DEFAULT_BAR_GROUP_ID,
      barSeatIndex: barIdx,
    }));

    const diningRow1Caps: TableCapacity[] =
      levelInWorld <= 4
        ? [4, 6]
        : levelInWorld <= 8
        ? [4, 6, 4]
        : levelInWorld <= 16
        ? [4, 6, 6]
        : levelInWorld <= 24
        ? [4, 6, 4]
        : [6, 6, 4];
    const diningRow2Caps: TableCapacity[] =
      levelInWorld <= 16 ? [4, 6] : [4, 6, 6];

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

  // WORLD 11 L2: Open-Air Harbor Terrace with Back-Row Scenic Edge Seats (STANDARD)
  if (worldNumber === 11 && levelInWorld === 2) {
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

  // WORLD 11 (W11 L3–32): Indoor Harbor Lounge + Exterior Sidewalk Patio (EXPANDED)
  if (worldNumber === 11 && levelInWorld >= 3) {
    const patioCaps: TableCapacity[] =
      levelInWorld <= 8 ? [4, 6, 4] : levelInWorld <= 16 ? [4, 6, 6] : [6, 6, 6];
    const indoorR1Caps: TableCapacity[] =
      levelInWorld <= 8 ? [4, 6, 4] : levelInWorld <= 24 ? [6, 6, 4] : [6, 6, 6];
    const indoorR2Caps: TableCapacity[] =
      levelInWorld <= 24 ? [4, 6] : [4, 4, 6];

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

  // WORLD 12 (W12 L2–32): Imperial Salón with Fixed-Color Plush Lounge Booths (EXPANDED)
  if (worldNumber === 12 && levelInWorld >= 2) {
    const threeBooths = levelInWorld >= 17;
    const r1Caps: TableCapacity[] =
      levelInWorld <= 4 ? [4, 6, 6] : [6, 6, 6];
    const r2Caps: TableCapacity[] =
      levelInWorld <= 12 ? [6, 4, 6] : [6, 6, 6];
    const r3Caps: TableCapacity[] =
      levelInWorld <= 4 ? [4] : levelInWorld <= 24 ? [6, 4] : [6, 6];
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
