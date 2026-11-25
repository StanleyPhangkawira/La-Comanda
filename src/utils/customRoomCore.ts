import { BistroColor, TableCapacity, TableVariant } from '../types/game';
import type { WorldWindowStyle } from '../data/themes/types';
import type { RoomCustomizationExtra } from './roomCustomizationTypes';

/**
 * Core Room Editor contracts, size limits & canonical room extents.
 * Re-exported by `customRoomLayout.ts` so every existing import keeps working.
 */

export type KitchenPassSide = 'left' | 'right';

export type EditableStationId =
  | 'podium'
  | 'door'
  | 'cooler'
  | 'dessert'
  | 'tapas'
  | 'vinyl'
  | 'packaging'
  | 'phone'
  | 'stylist'
  | 'panel';

export type EditableDecorId = 'middleCarpet' | 'kitchenFloor';

export type WallSide = 'back' | 'left' | 'right';

export type RoomEdge = 'left' | 'right' | 'back' | 'front';

export interface WallItemTransform {
  wall: WallSide;
  along?: number;
  height?: number;
  hidden?: boolean;
  scaleX?: number;
  scaleY?: number;
  /** Optional painted window style override for Scenic Windows (`window_3d_*`). */
  windowStyle?: WorldWindowStyle;
  /** Optional custom frame color hex for Scenic Windows. */
  frameColor?: string;
  /** Optional custom shutter color hex for Scenic Windows. */
  shutterColor?: string;
}

export type RoomEditorTarget =
  | { kind: 'TABLE'; slotIndex: number }
  | { kind: 'WAITING_LINE' }
  | { kind: 'KITCHEN' }
  | { kind: 'STATION'; stationId: EditableStationId }
  | { kind: 'DECOR_ZONE'; decorId: EditableDecorId }
  | { kind: 'WALL_ITEM'; itemId: string; wall: WallSide }
  | { kind: 'ROOM_EDGE'; edge: RoomEdge }
  | { kind: 'WALL_PANEL'; wallId: string }
  | { kind: 'WALL_OPENING'; wallId: string; openingId: string }
  | { kind: 'PROP'; propId: string }
  | { kind: 'ELEVATION'; zoneId: string }
  | { kind: 'STAIR'; stairId: string }
  | { kind: 'FENCE'; fenceId: string };

export interface RoomPoint {
  x: number;
  y: number;
}

export interface CustomRoomLayout {
  version: 1;
  roomWidth: number;
  roomHeight: number;
  /** Canonical shift of the room center (lets single edges grow while the opposite wall stays put). */
  offsetX?: number;
  offsetY?: number;
  waitingZone: {
    x: number;
    topY: number;
    spacingY: number;
  };
  kitchenZone: {
    x: number;
    y: number;
    passSide: KitchenPassSide;
  };
  stations: Record<EditableStationId, RoomPoint>;
  decorZones?: Partial<Record<EditableDecorId, RoomPoint>>;
  wallItems?: Record<string, WallItemTransform>;
}

export interface SerializedCustomLevelTable {
  x: number;
  y: number;
  capacity: TableCapacity;
  isDecorated?: boolean;
  seatColors?: Array<BistroColor | null>;
  surfaceElevationY?: number;
  tableVariant?: TableVariant;
  barGroupId?: string | null;
  barSeatIndex?: number | null;
  barLeadSlotIndex?: number | null;
}

export interface SerializedCustomLevel {
  version: 1;
  room: CustomRoomLayout;
  tables: SerializedCustomLevelTable[];
  extra?: RoomCustomizationExtra;
}

export interface CustomRoomSizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const ROOM_WIDTH_MIN = 1040;
export const ROOM_WIDTH_MAX = 6400;
export const ROOM_HEIGHT_MIN = 600;
export const ROOM_HEIGHT_MAX = 3200;

/** 300% expanded buildable workspace bounds in X, Y, and Z (starting room stays standard). */
export const WORKSPACE_BUILD_BOUNDS = {
  minX: -2400,
  maxX: 3840,
  minY: -1800,
  maxY: 2600,
  minZ: -128,
  maxZ: 1680,
} as const;

export const ROOM_CENTER_X = 720;
export const ROOM_CENTER_Y = 436;

export const ROOM_SIZE_PRESETS: readonly CustomRoomSizePreset[] = [
  { id: 'COMPACT', label: 'Compact', width: 1220, height: 680 },
  { id: 'STANDARD', label: 'Standard', width: 1416, height: 724 },
  { id: 'EXPANDED', label: 'Expanded', width: 1720, height: 840 },
  { id: 'WIDE', label: 'Wide', width: 2040, height: 840 },
  { id: 'GRAND', label: 'Grand', width: 2040, height: 980 },
  { id: 'ESTATE', label: 'Estate 3×', width: 4240, height: 2160 },
] as const;

function clampCore(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Base vertical center for a given room height (Standard 436, Expanded+ 440). */
export function getBaseRoomCenterY(roomHeight: number): number {
  return roomHeight >= 800 ? 440 : 436;
}

export function getCustomRoomCanonicalExtents(layout: CustomRoomLayout) {
  const w = clampCore(Math.round(layout.roomWidth), ROOM_WIDTH_MIN, ROOM_WIDTH_MAX);
  const h = clampCore(Math.round(layout.roomHeight), ROOM_HEIGHT_MIN, ROOM_HEIGHT_MAX);
  const centerX = ROOM_CENTER_X + Math.round(layout.offsetX ?? 0);
  const centerY = getBaseRoomCenterY(h) + Math.round(layout.offsetY ?? 0);
  const canonLeftX = Math.round(centerX - w / 2);
  const canonRightX = canonLeftX + w;
  const canonTopY = Math.round(centerY - h / 2);
  const canonBotY = canonTopY + h;
  return {
    roomWidth: w,
    roomHeight: h,
    canonLeftX,
    canonRightX,
    canonTopY,
    canonBotY,
  };
}

export function isSameRoomEditorTarget(
  a: RoomEditorTarget | null,
  b: RoomEditorTarget | null
): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'TABLE' && b.kind === 'TABLE') return a.slotIndex === b.slotIndex;
  if (a.kind === 'STATION' && b.kind === 'STATION') return a.stationId === b.stationId;
  if (a.kind === 'PROP' && b.kind === 'PROP') return a.propId === b.propId;
  if (a.kind === 'ELEVATION' && b.kind === 'ELEVATION') return a.zoneId === b.zoneId;
  if (a.kind === 'DECOR_ZONE' && b.kind === 'DECOR_ZONE') return a.decorId === b.decorId;
  if (a.kind === 'WALL_ITEM' && b.kind === 'WALL_ITEM') return a.itemId === b.itemId;
  if (a.kind === 'ROOM_EDGE' && b.kind === 'ROOM_EDGE') return a.edge === b.edge;
  if (a.kind === 'WALL_PANEL' && b.kind === 'WALL_PANEL') return a.wallId === b.wallId;
  if (a.kind === 'WALL_OPENING' && b.kind === 'WALL_OPENING') {
    return a.wallId === b.wallId && a.openingId === b.openingId;
  }
  if (a.kind === 'STAIR' && b.kind === 'STAIR') return a.stairId === b.stairId;
  if (a.kind === 'FENCE' && b.kind === 'FENCE') return a.fenceId === b.fenceId;
  return true;
}
