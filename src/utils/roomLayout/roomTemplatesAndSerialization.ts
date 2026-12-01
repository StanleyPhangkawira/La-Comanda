import { FloorRoomSize } from '../../components/floor/floorCoords';
import { TableCapacity, TableSlot } from '../../types/game';
import {
  CustomRoomLayout,
  KitchenPassSide,
  SerializedCustomLevel,
  SerializedCustomLevelTable,
} from '../customRoomCore';
import {
  ALL_EDITABLE_STATIONS,
  createDefaultCustomRoomLayout,
} from './stationMeta';
import { resizeCustomRoomLayout } from './roomResizeAndClamps';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  RoomCustomizationExtra,
} from '../roomCustomizationTypes';

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export type RoomTemplateId = 'DEFAULT' | 'ISLAND_CHEF' | 'SPLIT_WING';

export function buildRoomTemplate(
  templateId: RoomTemplateId,
  baseRoomSize: FloorRoomSize
): {
  layout: CustomRoomLayout;
  tables: SerializedCustomLevelTable[] | null;
} {
  if (templateId === 'DEFAULT') {
    return {
      layout: createDefaultCustomRoomLayout(baseRoomSize),
      tables: null,
    };
  }

  if (templateId === 'ISLAND_CHEF') {
    // Wide 2040x860 room with the Chef & Pass right in the CENTER and dining tables on BOTH LEFT & RIGHT sides!
    const layout: CustomRoomLayout = {
      version: 1,
      roomWidth: 2040,
      roomHeight: 860,
      waitingZone: {
        x: -200,
        topY: 164,
        spacingY: 100,
      },
      kitchenZone: {
        x: 720,
        y: 416,
        passSide: 'left',
      },
      stations: {
        podium: { x: -200, y: 80 },
        door: { x: -200, y: 836 },
        cooler: { x: 720, y: 676 },
        dessert: { x: 840, y: 786 },
        tapas: { x: 960, y: 786 },
        vinyl: { x: 240, y: 784 },
        packaging: { x: 400, y: 784 },
        phone: { x: 560, y: 784 },
        stylist: { x: 72, y: 816 },
        panel: { x: 1696, y: 720 },
      },
    };
    const tables: SerializedCustomLevelTable[] = [
      // Left dining wing (between waiting line and central chef island)
      { x: 104, y: 184, capacity: 4 },
      { x: 448, y: 184, capacity: 2 },
      { x: 104, y: 404, capacity: 4 },
      { x: 448, y: 404, capacity: 4 },
      { x: 104, y: 616, capacity: 2 },
      // Right dining wing (to the RIGHT of the chef's area!)
      { x: 1120, y: 184, capacity: 4 },
      { x: 1480, y: 184, capacity: 6 },
      { x: 1120, y: 420, capacity: 4 },
      { x: 1480, y: 420, capacity: 4 },
      { x: 1260, y: 648, capacity: 2 },
    ];
    return { layout, tables };
  }

  // SPLIT_WING: Waiting line shifted inward with VIP Patio tables on the LEFT of the waiting line!
  const layout: CustomRoomLayout = {
    version: 1,
    roomWidth: 2040,
    roomHeight: 860,
    waitingZone: {
      x: 248,
      topY: 168,
      spacingY: 100,
    },
    kitchenZone: {
      x: 1500,
      y: 410,
      passSide: 'left',
    },
    stations: {
      podium: { x: 248, y: 82 },
      door: { x: 248, y: 836 },
      cooler: { x: 1500, y: 672 },
      dessert: { x: 1490, y: 794 },
      tapas: { x: 1608, y: 794 },
      vinyl: { x: 640, y: 778 },
      packaging: { x: 840, y: 778 },
      phone: { x: 1040, y: 778 },
      stylist: { x: 452, y: 814 },
      panel: { x: 1700, y: 716 },
    },
  };
  const tables: SerializedCustomLevelTable[] = [
    // Left VIP Wing (to the LEFT of the customer waiting line!)
    { x: -72, y: 180, capacity: 4, isDecorated: true },
    { x: -72, y: 412, capacity: 4, isDecorated: true },
    { x: -72, y: 644, capacity: 2, isDecorated: true },
    // Main Right Dining Floor
    { x: 540, y: 176, capacity: 4 },
    { x: 884, y: 176, capacity: 6 },
    { x: 1220, y: 176, capacity: 2 },
    { x: 540, y: 416, capacity: 4 },
    { x: 884, y: 416, capacity: 4 },
    { x: 1220, y: 416, capacity: 4 },
    { x: 1220, y: 632, capacity: 2 },
  ];
  return { layout, tables };
}

// ============================================================================
// CUSTOM LEVEL JSON SERIALIZATION / IMPORT
// ============================================================================

export function serializeCustomLevelJson(
  layout: CustomRoomLayout,
  slots: TableSlot[],
  extra?: RoomCustomizationExtra | null
): string {
  const payload: SerializedCustomLevel = {
    version: 1,
    room: layout,
    tables: slots.map((s) => ({
      x: Math.round(s.x),
      y: Math.round(s.y),
      capacity: s.capacity,
      isDecorated: Boolean(s.isDecorated),
      seatColors: [...s.seatColors],
      ...(typeof s.surfaceElevationY === 'number' && s.surfaceElevationY !== 0
        ? { surfaceElevationY: Math.round(s.surfaceElevationY) }
        : {}),
      ...(s.tableVariant === 'COUNTER_BAR'
        ? {
            tableVariant: 'COUNTER_BAR' as const,
            barGroupId: s.barGroupId ?? null,
            barSeatIndex: s.barSeatIndex ?? null,
            barLeadSlotIndex: s.barLeadSlotIndex ?? null,
          }
        : {}),
    })),
    ...(extra ? { extra: cloneRoomCustomizationExtra(extra) } : {}),
  };
  return JSON.stringify(payload, null, 2);
}

export function sanitizeRoomCustomizationExtra(
  rawExtra: unknown
): RoomCustomizationExtra | undefined {
  if (!rawExtra || typeof rawExtra !== 'object') return undefined;
  const e = rawExtra as Partial<RoomCustomizationExtra>;
  const def = createDefaultRoomCustomizationExtra();
  const merged: RoomCustomizationExtra = {
    roomShape: e.roomShape ?? def.roomShape,
    lighting: e.lighting && typeof e.lighting === 'object'
      ? { ...def.lighting, ...e.lighting }
      : def.lighting,
    elevationZones: Array.isArray(e.elevationZones) ? e.elevationZones.map((z) => ({ ...z })) : [],
    customProps: Array.isArray(e.customProps) ? e.customProps.map((p) => ({ ...p })) : [],
    ...(e.activeMaterials && typeof e.activeMaterials === 'object'
      ? { activeMaterials: { ...e.activeMaterials } }
      : {}),
    ...(Array.isArray(e.floorZones) ? { floorZones: e.floorZones.map((z) => ({ ...z })) } : {}),
    ...(Array.isArray(e.zonePortals) ? { zonePortals: e.zonePortals.map((p) => ({ ...p })) } : {}),
    ...(Array.isArray(e.roomCells) ? { roomCells: [...e.roomCells] } : {}),
    ...(Array.isArray(e.customContour)
      ? {
          customContour: e.customContour.map(
            (pt) => [Number(pt[0]) || 0, Number(pt[1]) || 0] as [number, number]
          ),
        }
      : {}),
    ...(Array.isArray(e.wallPanels)
      ? {
          wallPanels: e.wallPanels.map((w) => ({
            ...w,
            ...(Array.isArray(w.openings)
              ? { openings: w.openings.map((o) => ({ ...o })) }
              : {}),
          })),
        }
      : {}),
    ...(typeof e.autoWrapContourWalls === 'boolean'
      ? { autoWrapContourWalls: e.autoWrapContourWalls }
      : {}),
    ...(Array.isArray(e.staircases)
      ? { staircases: e.staircases.map((s) => ({ ...s })) }
      : {}),
    ...(Array.isArray(e.fences)
      ? {
          fences: e.fences.map((f) => ({
            ...f,
            points: Array.isArray(f.points)
              ? f.points.map((pt) => ({ x: Number(pt.x) || 0, y: Number(pt.y) || 0 }))
              : [],
          })),
        }
      : {}),
    ...(Array.isArray(e.floorSlabs)
      ? {
          floorSlabs: e.floorSlabs
            .filter((s) => s && typeof s === 'object' && Array.isArray(s.contour) && s.contour.length >= 3)
            .map((s) => ({
              ...s,
              contour: s.contour.map(
                (pt) => [Number(pt[0]) || 0, Number(pt[1]) || 0] as [number, number]
              ),
              ...(Array.isArray(s.holes)
                ? {
                    holes: s.holes
                      .filter((h) => Array.isArray(h) && h.length >= 3)
                      .map((h) =>
                        h.map((pt) => [Number(pt[0]) || 0, Number(pt[1]) || 0] as [number, number])
                      ),
                  }
                : {}),
              ...(Array.isArray(s.cells) ? { cells: [...s.cells] } : {}),
            })),
        }
      : {}),
  };
  return cloneRoomCustomizationExtra(merged);
}

export function parseCustomLevelJson(
  raw: string
): { ok: true; data: SerializedCustomLevel } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON object' };
    }
    const room = parsed.room;
    if (
      !room ||
      typeof room.roomWidth !== 'number' ||
      typeof room.roomHeight !== 'number' ||
      !room.waitingZone ||
      !room.kitchenZone ||
      !room.stations
    ) {
      return { ok: false, error: 'Missing room dimensions, zones, or stations' };
    }
    const base = createDefaultCustomRoomLayout('STANDARD');
    const mergedStations = { ...base.stations };
    for (const id of ALL_EDITABLE_STATIONS) {
      const candidate = room.stations[id];
      if (candidate && typeof candidate.x === 'number' && typeof candidate.y === 'number') {
        mergedStations[id] = { x: Math.round(candidate.x), y: Math.round(candidate.y) };
      }
    }
    const passSide: KitchenPassSide =
      room.kitchenZone.passSide === 'right' ? 'right' : 'left';
    const cleanRoom = resizeCustomRoomLayout(
      {
        version: 1,
        roomWidth: room.roomWidth,
        roomHeight: room.roomHeight,
        ...(typeof room.offsetX === 'number' ? { offsetX: Math.round(room.offsetX) } : {}),
        ...(typeof room.offsetY === 'number' ? { offsetY: Math.round(room.offsetY) } : {}),
        waitingZone: {
          x: Number(room.waitingZone.x) || base.waitingZone.x,
          topY: Number(room.waitingZone.topY) || base.waitingZone.topY,
          spacingY: clampVal(Number(room.waitingZone.spacingY) || 96, 54, 124),
        },
        kitchenZone: {
          x: Number(room.kitchenZone.x) || base.kitchenZone.x,
          y: Number(room.kitchenZone.y) || base.kitchenZone.y,
          passSide,
        },
        stations: mergedStations,
        ...(room.decorZones && typeof room.decorZones === 'object'
          ? { decorZones: { ...room.decorZones } }
          : {}),
        ...(room.wallItems && typeof room.wallItems === 'object'
          ? { wallItems: { ...room.wallItems } }
          : {}),
      },
      room.roomWidth,
      room.roomHeight
    );

    const rawTables = Array.isArray(parsed.tables) ? parsed.tables : [];
    const tables: SerializedCustomLevelTable[] = rawTables
      .filter(
        (t: unknown): t is Record<string, unknown> =>
          Boolean(t && typeof t === 'object')
      )
      .map((t: Record<string, unknown>) => {
        const capNum = Number(t.capacity);
        const capacity: TableCapacity =
          capNum === 8 ? 8 : capNum === 6 ? 6 : capNum === 4 ? 4 : 2;
        const isCounterBar = t.tableVariant === 'COUNTER_BAR';
        const seatLen = isCounterBar ? 1 : capacity;
        const rawSeatColors = Array.isArray(t.seatColors) ? t.seatColors : null;
        const seatColors = rawSeatColors
          ? Array.from({ length: seatLen }, (_, i) => {
              const c = rawSeatColors[i];
              return c === 'CORAL' ||
                c === 'TEAL' ||
                c === 'GOLD' ||
                c === 'PLUM' ||
                c === 'GREEN'
                ? c
                : null;
            })
          : undefined;
        const elevNum =
          typeof t.surfaceElevationY === 'number' && Number.isFinite(t.surfaceElevationY)
            ? Math.round(t.surfaceElevationY)
            : undefined;
        return {
          x: Math.round(Number(t.x) || 720),
          y: Math.round(Number(t.y) || 400),
          capacity,
          isDecorated: Boolean(t.isDecorated),
          seatColors,
          ...(elevNum !== undefined && elevNum !== 0 ? { surfaceElevationY: elevNum } : {}),
          ...(isCounterBar
            ? {
                tableVariant: 'COUNTER_BAR' as const,
                barGroupId: typeof t.barGroupId === 'string' ? t.barGroupId : null,
                barSeatIndex:
                  typeof t.barSeatIndex === 'number' ? Math.round(t.barSeatIndex) : null,
                barLeadSlotIndex:
                  typeof t.barLeadSlotIndex === 'number'
                    ? Math.round(t.barLeadSlotIndex)
                    : null,
              }
            : {}),
        };
      });

    if (tables.length === 0) {
      return { ok: false, error: 'Level must include at least 1 table' };
    }

    const extra = sanitizeRoomCustomizationExtra(parsed.extra);

    return {
      ok: true,
      data: {
        version: 1,
        room: cleanRoom,
        tables,
        ...(extra ? { extra } : {}),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse JSON',
    };
  }
}
