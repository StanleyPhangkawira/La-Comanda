import {
  buildRoomBoundsFromCustomLayout,
  CustomRoomLayout,
  getActiveCustomRoomLayout,
} from '../../../utils/customRoomLayout';

export type DioramaRoomSize = 'STANDARD' | 'EXPANDED';
export type DioramaRoomShape = 'RECT' | 'OCTAGON' | 'TERRACE';
export type DioramaLayoutMode = 'INDOOR' | 'OPEN_AIR';

export interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
  p: number;
  t: number;
}

export interface RoomBoundsSpec {
  size: DioramaRoomSize;
  canonLeftX: number;
  canonRightX: number;
  canonTopY: number;
  canonBotY: number;
  diningLeftX: number;
  diningRightX: number;
  kitchenLeftX: number;
  kitchenRightX: number;
  kitchenTopY?: number;
  kitchenBotY?: number;
  isCustomLayout?: boolean;
  centerX: number;
  backFloorY: number;
  frontFloorY: number;
  backScaleX: number;
  frontScaleX: number;
  backObjScale: number;
  frontObjScale: number;
}

export const STANDARD_ROOM_BOUNDS: RoomBoundsSpec = {
  size: 'STANDARD',
  canonLeftX: 12,
  canonRightX: 1428,
  canonTopY: 74,
  canonBotY: 798,
  diningLeftX: 26,
  diningRightX: 1148,
  kitchenLeftX: 1148,
  kitchenRightX: 1416,
  centerX: 720,
  backFloorY: 164,
  frontFloorY: 816,
  backScaleX: 0.68,
  frontScaleX: 1.0,
  backObjScale: 0.74,
  frontObjScale: 1.03,
};

export const EXPANDED_ROOM_BOUNDS: RoomBoundsSpec = {
  size: 'EXPANDED',
  canonLeftX: -140,
  canonRightX: 1580,
  canonTopY: 16,
  canonBotY: 856,
  diningLeftX: -124,
  diningRightX: 1280,
  kitchenLeftX: 1280,
  kitchenRightX: 1566,
  centerX: 720,
  backFloorY: 112,
  frontFloorY: 874,
  backScaleX: 0.65,
  frontScaleX: 1.03,
  backObjScale: 0.70,
  frontObjScale: 1.04,
};

export function getRoomBounds(
  roomSize: DioramaRoomSize,
  customLayoutOverride?: CustomRoomLayout | null
): RoomBoundsSpec {
  const custom =
    customLayoutOverride !== undefined ? customLayoutOverride : getActiveCustomRoomLayout();
  if (custom) {
    return buildRoomBoundsFromCustomLayout(custom);
  }
  return roomSize === 'EXPANDED' ? EXPANDED_ROOM_BOUNDS : STANDARD_ROOM_BOUNDS;
}

export interface FloorProjectorDelegate {
  projectFloor: (x: number, y: number, roomSize?: DioramaRoomSize) => ProjectedPoint;
  projectPoint3D?: (
    x: number,
    y: number,
    elevY: number,
    roomSize?: DioramaRoomSize
  ) => ProjectedPoint;
  unprojectFloor: (svgX: number, svgY: number, roomSize?: DioramaRoomSize) => { x: number; y: number };
  unprojectFloorAtHeight?: (
    svgX: number,
    svgY: number,
    elevY: number,
    roomSize?: DioramaRoomSize
  ) => { x: number; y: number };
}

let activeFloorProjector: FloorProjectorDelegate | null = null;
let floorProjectorVersion = 0;

export function setActiveFloorProjector(
  delegate: FloorProjectorDelegate | null,
  bumpVersion = true
): void {
  activeFloorProjector = delegate;
  if (bumpVersion) {
    floorProjectorVersion += 1;
  }
}

export function getActiveFloorProjector(): FloorProjectorDelegate | null {
  return activeFloorProjector;
}

export function getFloorProjectorVersion(): number {
  return floorProjectorVersion;
}

/**
 * Single-source-of-truth 3D surface elevations (Three.js world Y units) shared between
 * 3D geometry builders and height-aware 2D SVG interactive overlays.
 * In 2D SVG mode, projectFloorAtHeight ignores elevY so 2D rendering stays 100% identical.
 */
export const DIORAMA_3D_ELEVATIONS = {
  TABLE_TOP_Y: 80,
  TABLE_SKIRT_BOTTOM_Y: 20,
  STATION_TABLE_TOP_Y: 28,
  STATION_TABLE_SKIRT_BOTTOM_Y: 6,
  CHAIR_SEAT_Y: 34,
  PASS_DECK_Y: 26,
  PASS_TRAY_Y: 32,
  COOLER_TOP_Y: 25,
  DESSERT_TOP_Y: 24,
  TAPAS_TOP_Y: 23,
  STOVE_TOP_Y: 32,
  PODIUM_TOP_Y: 26,
  VINYL_TOP_Y: 30,
  PACKAGING_TOP_Y: 29,
  PHONE_TOP_Y: 32,
  BREAKER_INDOOR_Y: 92,
  BREAKER_OPEN_AIR_Y: 74,
} as const;
