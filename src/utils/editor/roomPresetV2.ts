import {
  DioramaRoomSize,
  getRoomBounds,
} from '../../components/diorama2d/dioramaPerspective';
import type { FloorZoneNode, ZonePortal } from '../../engine/topology/floorZoneGraphTypes';
import type {
  CustomRoomLayout,
  SerializedCustomLevelTable,
} from '../customRoomLayout';
import {
  parseCustomLevelJson,
} from '../customRoomLayout';
import {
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
    trim?: string;
  };
  placedProps: RoomCustomProp[];
  extra?: Partial<RoomCustomizationExtra>;
}

/** Builds a v2 multi-zone room preset JSON payload from active room, tables, and customization state. */
export function serializeRoomPresetV2(params: {
  name?: string;
  roomSize: DioramaRoomSize;
  room: CustomRoomLayout;
  tables: SerializedCustomLevelTable[];
  extra?: RoomCustomizationExtra | null;
}): RoomPresetV2 {
  const { name, roomSize, room, tables, extra } = params;
  const coords = getRoomBounds(roomSize, room);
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
    contour: [
      [coords.canonLeftX, coords.canonTopY],
      [coords.canonRightX, coords.canonTopY],
      [coords.canonRightX, coords.canonBotY],
      [coords.canonLeftX, coords.canonBotY],
    ],
    floorMaterialId: extra?.activeMaterials?.floor,
    wallMaterialId: extra?.activeMaterials?.wall,
  };

  const extraZones = (extra?.floorZones ?? []).filter((z) => z.id !== 'ground');
  return {
    version: 2,
    name,
    roomSize,
    room,
    tables,
    zones: [groundZone, ...extraZones],
    portals: [...(extra?.zonePortals ?? [])],
    materials: { ...(extra?.activeMaterials ?? {}) },
    placedProps: [...(extra?.customProps ?? [])],
    extra: extra ? { ...extra } : undefined,
  };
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
      obj.roomSize === 'EXPANDED' ? 'EXPANDED' : defaultRoomSize;
    const zones = Array.isArray(obj.zones) ? (obj.zones as FloorZoneNode[]) : [];
    const portals = Array.isArray(obj.portals) ? (obj.portals as ZonePortal[]) : [];
    const materials =
      obj.materials && typeof obj.materials === 'object'
        ? (obj.materials as RoomPresetV2['materials'])
        : {};
    const placedProps = Array.isArray(obj.placedProps)
      ? (obj.placedProps as RoomCustomProp[])
      : [];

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
        extra:
          obj.extra && typeof obj.extra === 'object'
            ? (obj.extra as Partial<RoomCustomizationExtra>)
            : undefined,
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
    }),
  };
}
