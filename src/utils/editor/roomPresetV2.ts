import {
  DioramaRoomSize,
  getRoomBounds,
} from '../../components/diorama2d/dioramaPerspective';
import type { FloorZoneNode, ZonePortal } from '../../engine/topology/floorZoneGraphTypes';
import type { TableSlot } from '../../types/game';
import type {
  CustomRoomLayout,
  SerializedCustomLevelTable,
} from '../customRoomLayout';
import { parseCustomLevelJson } from '../customRoomLayout';
import { sanitizeRoomCustomizationExtra } from '../roomLayout/roomTemplatesAndSerialization';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  RoomCustomizationExtra,
  RoomCustomProp,
} from '../roomCustomizationTypes';

export interface RoomPresetV2 {
  version: 2;
  name?: string;
  roomSize: DioramaRoomSize;
  room: CustomRoomLayout;
  tables: SerializedCustomLevelTable[];
  zones: FloorZoneNode[];
  portals: ZonePortal[];
  materials: {
    floor?: string;
    wall?: string;
    table?: string;
    rug?: string;
    waiting?: string;
    trim?: string;
  };
  placedProps: RoomCustomProp[];
  extra?: Partial<RoomCustomizationExtra>;
}

/** Converts live `TableSlot[]` into compact JSON-ready table descriptors. */
export function serializeTableSlotsForPreset(
  slots: readonly TableSlot[]
): SerializedCustomLevelTable[] {
  return slots.map((s) => ({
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
  }));
}

/** Builds a v2 multi-zone room preset payload preserving custom contours, wall panels & openings. */
export function serializeRoomPresetV2(params: {
  name?: string;
  roomSize: DioramaRoomSize;
  room: CustomRoomLayout;
  tables: SerializedCustomLevelTable[];
  extra?: RoomCustomizationExtra | null;
}): RoomPresetV2 {
  const { name, roomSize, room, tables, extra } = params;
  const coords = getRoomBounds(roomSize, room);
  const contour: Array<[number, number]> =
    extra?.customContour && extra.customContour.length >= 4
      ? extra.customContour.map(([x, y]) => [x, y] as [number, number])
      : [
          [coords.canonLeftX, coords.canonTopY],
          [coords.canonRightX, coords.canonTopY],
          [coords.canonRightX, coords.canonBotY],
          [coords.canonLeftX, coords.canonBotY],
        ];
  const groundZone: FloorZoneNode = {
    id: 'ground',
    label: 'Ground Floor',
    floorLevel: 0,
    elevationY: 0,
    bounds: {
      left: coords.canonLeftX,
      right: coords.canonRightX,
      top: coords.canonTopY,
      bottom: coords.canonBotY,
    },
    contour,
    floorMaterialId: extra?.activeMaterials?.floor,
    wallMaterialId: extra?.activeMaterials?.wall,
  };

  const extraZones = (extra?.floorZones ?? []).filter((z) => z.id !== 'ground');
  const clonedExtra = extra ? cloneRoomCustomizationExtra(extra) : undefined;
  return {
    version: 2,
    name,
    roomSize,
    room,
    tables,
    zones: [groundZone, ...extraZones],
    portals: [...(clonedExtra?.zonePortals ?? [])],
    materials: { ...(clonedExtra?.activeMaterials ?? {}) },
    placedProps: [...(clonedExtra?.customProps ?? [])],
    extra: clonedExtra,
  };
}

/** Convenience pretty-printed JSON serializer for UI export modals. */
export function serializeRoomPresetV2Json(params: {
  name?: string;
  roomSize: DioramaRoomSize;
  room: CustomRoomLayout;
  slots: readonly TableSlot[];
  extra?: RoomCustomizationExtra | null;
}): string {
  return JSON.stringify(
    serializeRoomPresetV2({
      name: params.name,
      roomSize: params.roomSize,
      room: params.room,
      tables: serializeTableSlotsForPreset(params.slots),
      extra: params.extra,
    }),
    null,
    2
  );
}

/** Rehydrates a complete `RoomCustomizationExtra` from a parsed `RoomPresetV2` payload. */
export function hydrateExtraFromRoomPresetV2(preset: RoomPresetV2): RoomCustomizationExtra {
  const base =
    sanitizeRoomCustomizationExtra(preset.extra) ?? createDefaultRoomCustomizationExtra();
  const nonGroundZones = preset.zones.filter((z) => z.id !== 'ground');
  if (nonGroundZones.length > 0 && (!base.floorZones || base.floorZones.length === 0)) {
    const existingElevIds = new Set(base.elevationZones.map((e) => e.id));
    const unmigrated: FloorZoneNode[] = [];
    for (const z of nonGroundZones) {
      const isSimpleRect = !z.contour || z.contour.length <= 4;
      if (isSimpleRect && !existingElevIds.has(z.id)) {
        const w = Math.max(96, Math.round(z.bounds.right - z.bounds.left));
        const d = Math.max(84, Math.round(z.bounds.bottom - z.bounds.top));
        base.elevationZones.push({
          id: z.id,
          label: z.label || (z.elevationY > 0 ? 'Mezzanine Wing' : 'Archway Wing'),
          x: Math.round((z.bounds.left + z.bounds.right) * 0.5),
          y: Math.round((z.bounds.top + z.bounds.bottom) * 0.5),
          w,
          d,
          elevation: Math.round(z.elevationY),
          hasSteps: z.hasSteps ?? z.elevationY > 0,
          hasRailing: z.hasRailing ?? z.elevationY > 0,
          materialStyle: z.elevationY > 0 ? 'BRASS_MEZZANINE' : 'STONE_TERRACE',
          supportStyle: 'AUTO',
          ...(z.floorMaterialId ? { floorMaterialId: z.floorMaterialId } : {}),
        });
        existingElevIds.add(z.id);
      } else {
        unmigrated.push({ ...z });
      }
    }
    if (unmigrated.length > 0) {
      base.floorZones = unmigrated;
    }
  }
  if (preset.portals.length > 0 && (!base.zonePortals || base.zonePortals.length === 0)) {
    base.zonePortals = preset.portals.map((p) => ({ ...p }));
  }
  if (preset.placedProps.length > 0 && base.customProps.length === 0) {
    base.customProps = preset.placedProps.map((p) => ({ ...p }));
  }
  if (preset.materials && Object.keys(preset.materials).length > 0) {
    base.activeMaterials = { ...(base.activeMaterials ?? {}), ...preset.materials };
  }
  const groundZone = preset.zones.find((z) => z.id === 'ground');
  if (
    (!base.customContour || base.customContour.length < 4) &&
    groundZone?.contour &&
    groundZone.contour.length >= 4
  ) {
    base.customContour = groundZone.contour.map(([x, y]) => [x, y] as [number, number]);
  }
  return cloneRoomCustomizationExtra(base);
}

/**
 * Parses either a v2 `RoomPresetV2` JSON string OR a legacy v1 `CustomRoomLayout` + tables
 * JSON string, losslessly migrating v1 presets into the v2 multi-zone schema.
 */
export function parseAndMigrateRoomPreset(
  rawJson: string,
  defaultRoomSize: DioramaRoomSize = 'STANDARD'
): { ok: true; data: RoomPresetV2; migratedFromV1: boolean } | { ok: false; error: string } {
  let obj: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Invalid preset JSON object' };
    }
    obj = parsed as Record<string, unknown>;
  } catch {
    return { ok: false, error: 'Malformed JSON syntax' };
  }

  if (obj.version === 2 && obj.room && Array.isArray(obj.tables)) {
    const v1Check = parseCustomLevelJson(
      JSON.stringify({ version: 1, room: obj.room, tables: obj.tables })
    );
    if (!v1Check.ok) {
      return { ok: false, error: v1Check.error };
    }
    const roomSize: DioramaRoomSize =
      obj.roomSize === 'EXPANDED'
        ? 'EXPANDED'
        : obj.roomSize === 'STANDARD'
        ? 'STANDARD'
        : defaultRoomSize;
    const zones = Array.isArray(obj.zones) ? (obj.zones as FloorZoneNode[]) : [];
    const portals = Array.isArray(obj.portals) ? (obj.portals as ZonePortal[]) : [];
    const materials =
      obj.materials && typeof obj.materials === 'object'
        ? (obj.materials as RoomPresetV2['materials'])
        : {};
    const placedProps = Array.isArray(obj.placedProps)
      ? (obj.placedProps as RoomCustomProp[])
      : [];
    const sanitizedExtra = sanitizeRoomCustomizationExtra(obj.extra);

    return {
      ok: true,
      migratedFromV1: false,
      data: {
        version: 2,
        name: typeof obj.name === 'string' ? obj.name : undefined,
        roomSize,
        room: v1Check.data.room,
        tables: v1Check.data.tables,
        zones,
        portals,
        materials,
        placedProps,
        extra: sanitizedExtra,
      },
    };
  }

  // Fallback to lossless v1 migration
  const v1 = parseCustomLevelJson(rawJson);
  if (!v1.ok) {
    return { ok: false, error: v1.error };
  }
  return {
    ok: true,
    migratedFromV1: true,
    data: serializeRoomPresetV2({
      roomSize: defaultRoomSize,
      room: v1.data.room,
      tables: v1.data.tables,
      extra: v1.data.extra,
    }),
  };
}
