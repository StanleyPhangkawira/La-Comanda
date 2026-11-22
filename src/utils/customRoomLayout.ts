import {
  FloorRoomLayoutCoords,
  FloorRoomSize,
} from '../components/floor/floorCoords';
import { ObstacleRect } from '../engine/floorPathfinding';
import {
  CustomRoomLayout,
  CustomRoomSizePreset,
  EditableDecorId,
  EditableStationId,
  getBaseRoomCenterY,
  getCustomRoomCanonicalExtents,
  isSameRoomEditorTarget,
  KitchenPassSide,
  ROOM_CENTER_X,
  ROOM_CENTER_Y,
  ROOM_HEIGHT_MAX,
  ROOM_HEIGHT_MIN,
  ROOM_SIZE_PRESETS,
  ROOM_WIDTH_MAX,
  ROOM_WIDTH_MIN,
  RoomEdge,
  RoomEditorTarget,
  RoomPoint,
  SerializedCustomLevel,
  SerializedCustomLevelTable,
  WallItemTransform,
  WallSide,
} from './customRoomCore';

export {
  getBaseRoomCenterY,
  getCustomRoomCanonicalExtents,
  isSameRoomEditorTarget,
  ROOM_CENTER_X,
  ROOM_CENTER_Y,
  ROOM_HEIGHT_MAX,
  ROOM_HEIGHT_MIN,
  ROOM_SIZE_PRESETS,
  ROOM_WIDTH_MAX,
  ROOM_WIDTH_MIN,
};
export type {
  CustomRoomLayout,
  CustomRoomSizePreset,
  EditableDecorId,
  EditableStationId,
  KitchenPassSide,
  RoomEdge,
  RoomEditorTarget,
  RoomPoint,
  SerializedCustomLevel,
  SerializedCustomLevelTable,
  WallItemTransform,
  WallSide,
};

export const STATION_META: Record<
  EditableStationId,
  { label: string; shortLabel: string; halfW: number; halfH: number; blocksWalk: boolean }
> = {
  podium: { label: 'Host Podium', shortLabel: 'Podium', halfW: 36, halfH: 30, blocksWalk: true },
  door: { label: 'Entrance Door', shortLabel: 'Door', halfW: 54, halfH: 22, blocksWalk: false },
  cooler: { label: 'Drink Cooler', shortLabel: 'Cooler', halfW: 54, halfH: 50, blocksWalk: true },
  dessert: { label: 'Dessert Stand', shortLabel: 'Dessert', halfW: 40, halfH: 28, blocksWalk: true },
  tapas: { label: 'Tapas Stand', shortLabel: 'Tapas', halfW: 40, halfH: 28, blocksWalk: true },
  vinyl: { label: 'Acoustic Vinyl', shortLabel: 'Vinyl', halfW: 46, halfH: 20, blocksWalk: true },
  packaging: {
    label: 'Packaging Table',
    shortLabel: 'Packaging',
    halfW: 56,
    halfH: 20,
    blocksWalk: true,
  },
  phone: { label: 'Phone Station', shortLabel: 'Phone', halfW: 46, halfH: 20, blocksWalk: true },
  stylist: { label: 'Bistro Stylist', shortLabel: 'Stylist', halfW: 32, halfH: 32, blocksWalk: false },
  panel: { label: 'Breaker Panel', shortLabel: 'Breaker', halfW: 32, halfH: 36, blocksWalk: false },
};

export const ALL_EDITABLE_STATIONS: readonly EditableStationId[] = [
  'podium',
  'door',
  'cooler',
  'dessert',
  'tapas',
  'vinyl',
  'packaging',
  'phone',
  'stylist',
  'panel',
];

// ============================================================================
// ACTIVE PLAYTEST OVERRIDE REGISTRY
// ============================================================================
// Kept strictly null outside of Playtest custom-room sessions so Campaign,
// Shift, and Inspect modes preserve 100% original geometry & pathfinding.
let activeCustomRoomLayout: CustomRoomLayout | null = null;

export function setActiveCustomRoomLayout(layout: CustomRoomLayout | null): void {
  activeCustomRoomLayout = layout;
}

export function getActiveCustomRoomLayout(): CustomRoomLayout | null {
  return activeCustomRoomLayout;
}

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function snapVal(v: number, step: number): number {
  return step > 1 ? Math.round(v / step) * step : Math.round(v);
}

import { TableCapacity, TableSlot } from '../types/game';

export function createDefaultCustomRoomLayout(
  roomSize: FloorRoomSize = 'STANDARD'
): CustomRoomLayout {
  if (roomSize === 'EXPANDED') {
    return {
      version: 1,
      roomWidth: 1720,
      roomHeight: 840,
      waitingZone: {
        x: -24,
        topY: 146,
        spacingY: 102,
      },
      kitchenZone: {
        x: 1346,
        y: 410,
        passSide: 'left',
      },
      stations: {
        podium: { x: -24, y: 66 },
        door: { x: -24, y: 822 },
        cooler: { x: 1344, y: 668 },
        dessert: { x: 1328, y: 796 },
        tapas: { x: 1444, y: 796 },
        vinyl: { x: 390, y: 768 },
        packaging: { x: 620, y: 768 },
        phone: { x: 850, y: 768 },
        stylist: { x: 210, y: 812 },
        panel: { x: 1540, y: 720 },
      },
    };
  }

  return {
    version: 1,
    roomWidth: 1416,
    roomHeight: 724,
    waitingZone: {
      x: 114,
      topY: 184,
      spacingY: 96,
    },
    kitchenZone: {
      x: 1204,
      y: 391,
      passSide: 'left',
    },
    stations: {
      podium: { x: 114, y: 112 },
      door: { x: 106, y: 774 },
      cooler: { x: 1204, y: 612 },
      dessert: { x: 1188, y: 742 },
      tapas: { x: 1292, y: 742 },
      vinyl: { x: 438, y: 674 },
      packaging: { x: 605, y: 674 },
      phone: { x: 775, y: 674 },
      stylist: { x: 302, y: 756 },
      panel: { x: 1394, y: 682 },
    },
  };
}

export interface CustomKitchenDerivedGeometry {
  passLeftX: number;
  passRightX: number;
  passTopY: number;
  passBotY: number;
  passSlotCenterX: number;
  passSlotYs: readonly number[];
  bellX: number;
  bellY: number;
  alcoveX: number;
  alcoveY: number;
  stoveX: number;
  stoveY: number;
  chefStoveX: number;
  chefStoveY: number;
  chefAisleX: number;
  chefPlaceX: number;
  passWalkX: number;
  passWalkY: number;
  kitchenLeftX: number;
  kitchenRightX: number;
  kitchenTopY: number;
  kitchenBotY: number;
  kitchenObstacle: ObstacleRect;
  passSide: KitchenPassSide;
}

export function deriveKitchenGeometry(layout: CustomRoomLayout): CustomKitchenDerivedGeometry {
  const ext = getCustomRoomCanonicalExtents(layout);
  const kx = layout.kitchenZone.x;
  const ky = layout.kitchenZone.y;
  const passSide = layout.kitchenZone.passSide;
  const chefSign = passSide === 'left' ? 1 : -1;

  const passHalfW = 50;
  const passHalfH = 168;
  const passLeftX = Math.round(kx - passHalfW);
  const passRightX = Math.round(kx + passHalfW);
  const passTopY = Math.round(ky - passHalfH);
  const passBotY = Math.round(ky + passHalfH);
  const passSlotYs: readonly number[] = [
    Math.round(ky - 102),
    Math.round(ky - 34),
    Math.round(ky + 34),
    Math.round(ky + 102),
  ];

  const bellX = Math.round(kx);
  const bellY = Math.round(passTopY - 16);

  const alcoveX = Math.round(kx + chefSign * 70);
  const alcoveY = Math.round(passTopY - 96);
  const stoveX = Math.round(kx + chefSign * 144);
  const stoveY = Math.round(passTopY - 64);

  const chefStoveX = Math.round(kx + chefSign * 94);
  const chefStoveY = Math.round(passTopY - 38);
  const chefAisleX = Math.round(kx + chefSign * 102);
  const chefPlaceX = Math.round(kx + chefSign * 74);

  const walkMinX = ext.canonLeftX + 26;
  const walkMaxX = ext.canonRightX - 26;
  const rawPassWalkX = Math.round(kx - chefSign * 82);
  const passWalkX = clampVal(rawPassWalkX, walkMinX + 6, walkMaxX - 6);
  const passWalkY = Math.round(ky);

  const kitchenLeftX = Math.round(
    passSide === 'left' ? kx - 56 : kx - 196
  );
  const kitchenRightX = Math.round(
    passSide === 'left' ? kx + 196 : kx + 56
  );
  const kitchenTopY = Math.max(ext.canonTopY + 4, Math.round(passTopY - 142));
  const kitchenBotY = Math.min(ext.canonBotY - 4, Math.round(passBotY + 18));

  // Obstacle covers the pass counter + chef workspace + stove while keeping passWalkX clear
  const obsLeft = passSide === 'left' ? passLeftX - 8 : Math.min(passLeftX - 8, stoveX - 42);
  const obsRight = passSide === 'left' ? Math.max(passRightX + 8, stoveX + 42) : passRightX + 8;
  const obsTop = Math.min(passTopY - 16, alcoveY - 40);
  const obsBottom = passBotY + 12;

  return {
    passLeftX,
    passRightX,
    passTopY,
    passBotY,
    passSlotCenterX: Math.round(kx),
    passSlotYs,
    bellX,
    bellY,
    alcoveX,
    alcoveY,
    stoveX,
    stoveY,
    chefStoveX,
    chefStoveY,
    chefAisleX,
    chefPlaceX,
    passWalkX,
    passWalkY,
    kitchenLeftX,
    kitchenRightX,
    kitchenTopY,
    kitchenBotY,
    kitchenObstacle: {
      left: obsLeft,
      right: obsRight,
      top: obsTop,
      bottom: obsBottom,
    },
    passSide,
  };
}

export function deriveWaitingSlotYs(layout: CustomRoomLayout): readonly number[] {
  const { topY, spacingY } = layout.waitingZone;
  return Array.from({ length: 6 }, (_, i) => Math.round(topY + i * spacingY));
}

export function deriveWaitingZoneRect(layout: CustomRoomLayout): ObstacleRect {
  const slotYs = deriveWaitingSlotYs(layout);
  const wx = layout.waitingZone.x;
  return {
    left: Math.round(wx - 62),
    right: Math.round(wx + 62),
    top: Math.round(slotYs[0] - 32),
    bottom: Math.round(slotYs[slotYs.length - 1] + 36),
  };
}

export interface CustomRoomBoundsLike {
  size: FloorRoomSize;
  canonLeftX: number;
  canonRightX: number;
  canonTopY: number;
  canonBotY: number;
  centerX: number;
  backFloorY: number;
  frontFloorY: number;
  backScaleX: number;
  frontScaleX: number;
  backObjScale: number;
  frontObjScale: number;
  diningLeftX: number;
  diningRightX: number;
  kitchenLeftX: number;
  kitchenRightX: number;
  kitchenTopY?: number;
  kitchenBotY?: number;
  isCustomLayout?: boolean;
}

export function buildRoomBoundsFromCustomLayout(
  layout: CustomRoomLayout
): CustomRoomBoundsLike {
  const ext = getCustomRoomCanonicalExtents(layout);
  const size: FloorRoomSize =
    ext.roomWidth >= 1580 || ext.roomHeight >= 790 ? 'EXPANDED' : 'STANDARD';
  // Decouple kitchen floor bounds from Chef's Table (`kitchenZone`) so moving the
  // Chef's Table never moves the kitchen floor; only `decorZones.kitchenFloor` moves it.
  const defLayout = createDefaultCustomRoomLayout(size);
  const kfPt = layout.decorZones?.kitchenFloor ?? {
    x: defLayout.kitchenZone.x + (layout.offsetX ?? 0),
    y: defLayout.kitchenZone.y + (layout.offsetY ?? 0),
  };
  const kitchen = deriveKitchenGeometry({
    ...layout,
    kitchenZone: {
      x: kfPt.x,
      y: kfPt.y,
      passSide: defLayout.kitchenZone.passSide,
    },
  });

  // Interpolate perspective depth smoothly from Standard (724 -> 164..816) & Expanded (840 -> 112..874)
  const heightNorm = clampVal((ext.roomHeight - 724) / (840 - 724), -0.6, 2.2);
  const projSpan = Math.round(652 + heightNorm * 110);
  const projMidY = 491;
  const backFloorY = Math.round(projMidY - projSpan * 0.5);
  const frontFloorY = Math.round(projMidY + projSpan * 0.5);

  const widthNorm = clampVal((ext.roomWidth - 1416) / (1720 - 1416), -0.8, 2.5);
  const backScaleX = Number(clampVal(0.68 - Math.max(0, widthNorm) * 0.025, 0.62, 0.72).toFixed(3));
  const frontScaleX = Number(clampVal(1.0 + Math.max(0, widthNorm) * 0.02, 0.98, 1.06).toFixed(3));
  const backObjScale = Number(clampVal(0.74 - Math.max(0, heightNorm) * 0.028, 0.66, 0.78).toFixed(3));
  const frontObjScale = Number(clampVal(1.03 + Math.max(0, heightNorm) * 0.008, 1.0, 1.06).toFixed(3));

  return {
    size: ext.roomWidth >= 1580 || ext.roomHeight >= 790 ? 'EXPANDED' : 'STANDARD',
    canonLeftX: ext.canonLeftX,
    canonRightX: ext.canonRightX,
    canonTopY: ext.canonTopY,
    canonBotY: ext.canonBotY,
    centerX: ROOM_CENTER_X,
    backFloorY,
    frontFloorY,
    backScaleX,
    frontScaleX,
    backObjScale,
    frontObjScale,
    // Dining floor spans the entire room so tables can sit anywhere (even right of chef!)
    diningLeftX: ext.canonLeftX + 10,
    diningRightX: ext.canonRightX - 10,
    kitchenLeftX: clampVal(kitchen.kitchenLeftX, ext.canonLeftX + 12, ext.canonRightX - 12),
    kitchenRightX: clampVal(kitchen.kitchenRightX, ext.canonLeftX + 12, ext.canonRightX - 12),
    kitchenTopY: kitchen.kitchenTopY,
    kitchenBotY: kitchen.kitchenBotY,
    isCustomLayout: true,
  };
}

function computeStationWalkAnchor(
  stationId: EditableStationId,
  pt: RoomPoint,
  ext: ReturnType<typeof getCustomRoomCanonicalExtents>
): RoomPoint {
  const walkMinX = ext.canonLeftX + 28;
  const walkMaxX = ext.canonRightX - 28;
  const walkMinY = ext.canonTopY + 18;
  const walkMaxY = ext.canonBotY - 22;

  if (stationId === 'vinyl' || stationId === 'packaging' || stationId === 'phone') {
    const aboveY = pt.y - 46;
    const belowY = pt.y + 44;
    const targetY = aboveY >= walkMinY + 10 ? aboveY : belowY;
    return {
      x: clampVal(Math.round(pt.x), walkMinX, walkMaxX),
      y: clampVal(Math.round(targetY), walkMinY, walkMaxY),
    };
  }

  if (stationId === 'dessert' || stationId === 'tapas') {
    const aboveY = pt.y - 48;
    const leftX = pt.x - 66;
    if (pt.y > ext.canonBotY - 90 && leftX >= walkMinX + 20) {
      return {
        x: clampVal(Math.round(leftX), walkMinX, walkMaxX),
        y: clampVal(Math.round(pt.y), walkMinY, walkMaxY),
      };
    }
    return {
      x: clampVal(Math.round(pt.x), walkMinX, walkMaxX),
      y: clampVal(Math.round(aboveY >= walkMinY + 10 ? aboveY : pt.y + 52), walkMinY, walkMaxY),
    };
  }

  // Side-approached stations (cooler, podium, panel)
  const offset = stationId === 'cooler' ? 76 : stationId === 'podium' ? 74 : 58;
  const preferLeft = pt.x > ROOM_CENTER_X;
  const primaryX = preferLeft ? pt.x - offset : pt.x + offset;
  const fallbackX = preferLeft ? pt.x + offset : pt.x - offset;
  const chosenX =
    primaryX >= walkMinX + 8 && primaryX <= walkMaxX - 8 ? primaryX : fallbackX;
  return {
    x: clampVal(Math.round(chosenX), walkMinX, walkMaxX),
    y: clampVal(Math.round(pt.y), walkMinY, walkMaxY),
  };
}

export function buildStationObstaclesFromCustomLayout(
  layout: CustomRoomLayout,
  options?: { includeWaitingLine?: boolean; includeKitchen?: boolean }
): ObstacleRect[] {
  const includeWaiting = options?.includeWaitingLine ?? true;
  const includeKitchen = options?.includeKitchen ?? true;
  const obstacles: ObstacleRect[] = [];

  if (includeKitchen) {
    obstacles.push(deriveKitchenGeometry(layout).kitchenObstacle);
  }
  if (includeWaiting) {
    obstacles.push(deriveWaitingZoneRect(layout));
  }

  for (const id of ALL_EDITABLE_STATIONS) {
    const meta = STATION_META[id];
    if (!meta.blocksWalk) continue;
    const pt = layout.stations[id];
    obstacles.push({
      left: Math.round(pt.x - meta.halfW),
      right: Math.round(pt.x + meta.halfW),
      top: Math.round(pt.y - meta.halfH),
      bottom: Math.round(pt.y + meta.halfH),
    });
  }

  return obstacles;
}

export function buildFloorCoordsFromCustomLayout(
  layout: CustomRoomLayout,
  fallbackRoomSize: FloorRoomSize = 'STANDARD'
): FloorRoomLayoutCoords {
  const ext = getCustomRoomCanonicalExtents(layout);
  const kitchen = deriveKitchenGeometry(layout);
  const waitingSlotY = deriveWaitingSlotYs(layout);

  const walkMinX = ext.canonLeftX + 26;
  const walkMaxX = ext.canonRightX - 26;
  const walkMinY = ext.canonTopY + 14;
  const walkMaxY = ext.canonBotY - 18;

  const preferRightOfQueue = layout.waitingZone.x + 82 <= walkMaxX - 24;
  const waitingWalkX = clampVal(
    Math.round(layout.waitingZone.x + (preferRightOfQueue ? 82 : -82)),
    walkMinX,
    walkMaxX
  );

  const podiumWalk = computeStationWalkAnchor('podium', layout.stations.podium, ext);
  const coolerWalk = computeStationWalkAnchor('cooler', layout.stations.cooler, ext);
  const dessertWalk = computeStationWalkAnchor('dessert', layout.stations.dessert, ext);
  const tapasWalk = computeStationWalkAnchor('tapas', layout.stations.tapas, ext);
  const panelWalk = computeStationWalkAnchor('panel', layout.stations.panel, ext);
  const vinylWalk = computeStationWalkAnchor('vinyl', layout.stations.vinyl, ext);
  const packagingWalk = computeStationWalkAnchor('packaging', layout.stations.packaging, ext);
  const phoneWalk = computeStationWalkAnchor('phone', layout.stations.phone, ext);

  const packagingPt = layout.stations.packaging;
  const phonePt = layout.stations.phone;
  const takeoutObstacle = {
    left: Math.round(Math.min(packagingPt.x - 58, phonePt.x - 48)),
    right: Math.round(Math.max(packagingPt.x + 58, phonePt.x + 48)),
    top: Math.round(Math.min(packagingPt.y, phonePt.y) - 34),
    bottom: Math.round(Math.max(packagingPt.y, phonePt.y) + 40),
  };

  const customObstacles = buildStationObstaclesFromCustomLayout(layout, {
    includeWaitingLine: true,
    includeKitchen: true,
  });

  return {
    roomSize: ext.roomWidth >= 1580 ? 'EXPANDED' : fallbackRoomSize,
    walkMinX,
    walkMaxX,
    walkMinY,
    walkMaxY,
    floorClickMinX: ext.canonLeftX + 10,
    floorClickMaxX: ext.canonRightX - 10,
    floorClickMinY: ext.canonTopY + 6,
    floorClickMaxY: ext.canonBotY - 8,
    waitingX: Math.round(layout.waitingZone.x),
    waitingWalkX,
    waitingSlotY,
    podiumX: Math.round(layout.stations.podium.x),
    podiumY: Math.round(layout.stations.podium.y),
    podiumWalkX: podiumWalk.x,
    podiumWalkY: podiumWalk.y,
    passWalkX: kitchen.passWalkX,
    passWalkY: kitchen.passWalkY,
    passSlotCenterX: kitchen.passSlotCenterX,
    passSlotY: kitchen.passSlotYs,
    passDropY: kitchen.passSlotYs,
    chefStoveX: kitchen.chefStoveX,
    chefStoveY: kitchen.chefStoveY,
    chefAisleX: kitchen.chefAisleX,
    chefPlaceX: kitchen.chefPlaceX,
    coolerX: Math.round(layout.stations.cooler.x),
    coolerY: Math.round(layout.stations.cooler.y),
    coolerWalkX: coolerWalk.x,
    coolerWalkY: coolerWalk.y,
    dessertX: Math.round(layout.stations.dessert.x),
    dessertY: Math.round(layout.stations.dessert.y),
    dessertWalkX: dessertWalk.x,
    dessertWalkY: dessertWalk.y,
    tapasX: Math.round(layout.stations.tapas.x),
    tapasY: Math.round(layout.stations.tapas.y),
    tapasWalkX: tapasWalk.x,
    tapasWalkY: tapasWalk.y,
    panelX: Math.round(layout.stations.panel.x),
    panelY: Math.round(layout.stations.panel.y),
    panelWalkX: panelWalk.x,
    panelWalkY: panelWalk.y,
    vinylX: Math.round(layout.stations.vinyl.x),
    vinylY: Math.round(layout.stations.vinyl.y),
    vinylWalkX: vinylWalk.x,
    vinylWalkY: vinylWalk.y,
    packagingX: Math.round(layout.stations.packaging.x),
    packagingY: Math.round(layout.stations.packaging.y),
    packagingWalkX: packagingWalk.x,
    packagingWalkY: packagingWalk.y,
    phoneX: Math.round(layout.stations.phone.x),
    phoneY: Math.round(layout.stations.phone.y),
    phoneWalkX: phoneWalk.x,
    phoneWalkY: phoneWalk.y,
    stylistX: Math.round(layout.stations.stylist.x),
    stylistY: Math.round(layout.stations.stylist.y),
    serverSpawnX: kitchen.passWalkX,
    serverSpawnY: kitchen.passWalkY,
    takeoutObstacle,
    customObstacles,
  };
}

export function buildDioramaStationCoordsFromCustomLayout(layout: CustomRoomLayout) {
  const ext = getCustomRoomCanonicalExtents(layout);
  const kitchen = deriveKitchenGeometry(layout);
  const waitingSlotY = deriveWaitingSlotYs(layout);
  const st = layout.stations;

  return {
    waitingX: Math.round(layout.waitingZone.x),
    waitingSlotY,
    doorX: Math.round(st.door.x),
    doorY: Math.round(st.door.y),
    podiumX: Math.round(st.podium.x),
    podiumY: Math.round(st.podium.y),
    alcoveX: kitchen.alcoveX,
    alcoveY: kitchen.alcoveY,
    stoveX: kitchen.stoveX,
    stoveY: kitchen.stoveY,
    chefX: kitchen.chefStoveX,
    chefY: kitchen.chefStoveY,
    bellX: kitchen.bellX,
    bellY: kitchen.bellY,
    passLeftX: kitchen.passLeftX,
    passRightX: kitchen.passRightX,
    passTopY: kitchen.passTopY,
    passBotY: kitchen.passBotY,
    passSlotCenterX: kitchen.passSlotCenterX,
    passSlotYs: kitchen.passSlotYs,
    coolerX: Math.round(st.cooler.x),
    coolerY: Math.round(st.cooler.y),
    dessertX: Math.round(st.dessert.x),
    dessertY: Math.round(st.dessert.y),
    tapasX: Math.round(st.tapas.x),
    tapasY: Math.round(st.tapas.y),
    panelX: Math.round(st.panel.x),
    panelY: Math.round(st.panel.y),
    vinylX: Math.round(st.vinyl.x),
    vinylY: Math.round(st.vinyl.y),
    packagingX: Math.round(st.packaging.x),
    packagingY: Math.round(st.packaging.y),
    phoneX: Math.round(st.phone.x),
    phoneY: Math.round(st.phone.y),
    stylistX: Math.round(st.stylist.x),
    stylistY: Math.round(st.stylist.y),
    planters: [
      { pid: 'tl', x: ext.canonLeftX + 52, y: ext.canonTopY + 34 },
      { pid: 'bl', x: ext.canonLeftX + 52, y: ext.canonBotY - 46 },
      { pid: 'tr', x: ext.canonRightX - 52, y: ext.canonTopY + 34 },
      { pid: 'br', x: ext.canonRightX - 52, y: ext.canonBotY - 46 },
    ],
  };
}

// ============================================================================
// CLAMPING & MUTATION HELPERS FOR ROOM EDITOR DRAGGING / RESIZING
// ============================================================================

export function clampWaitingZonePosition(
  layout: CustomRoomLayout,
  x: number,
  topY: number,
  snapStep = 0
): { x: number; topY: number } {
  const ext = getCustomRoomCanonicalExtents(layout);
  const queueSpanY = layout.waitingZone.spacingY * 5;
  const minX = ext.canonLeftX + 76;
  const maxX = ext.canonRightX - 76;
  const minTopY = ext.canonTopY + 46;
  const maxTopY = Math.max(minTopY, ext.canonBotY - queueSpanY - 48);
  return {
    x: clampVal(snapVal(x, snapStep), minX, maxX),
    topY: clampVal(snapVal(topY, snapStep), minTopY, maxTopY),
  };
}

export function clampKitchenZonePosition(
  layout: CustomRoomLayout,
  x: number,
  y: number,
  passSide: KitchenPassSide = layout.kitchenZone.passSide,
  snapStep = 0
): { x: number; y: number } {
  const ext = getCustomRoomCanonicalExtents(layout);
  const minX = passSide === 'left' ? ext.canonLeftX + 120 : ext.canonLeftX + 204;
  const maxX = passSide === 'left' ? ext.canonRightX - 204 : ext.canonRightX - 120;
  const minY = ext.canonTopY + 266;
  const maxY = Math.max(minY, ext.canonBotY - 188);
  return {
    x: clampVal(snapVal(x, snapStep), minX, maxX),
    y: clampVal(snapVal(y, snapStep), minY, maxY),
  };
}

export function clampStationPosition(
  layout: CustomRoomLayout,
  stationId: EditableStationId,
  x: number,
  y: number,
  snapStep = 0
): RoomPoint {
  const ext = getCustomRoomCanonicalExtents(layout);
  const meta = STATION_META[stationId];
  const padX = stationId === 'panel' ? 28 : Math.max(40, meta.halfW + 6);
  const padTopY = stationId === 'door' ? 40 : Math.max(36, meta.halfH + 8);
  const padBotY = stationId === 'door' ? 10 : Math.max(32, meta.halfH + 4);
  return {
    x: clampVal(snapVal(x, snapStep), ext.canonLeftX + padX, ext.canonRightX - padX),
    y: clampVal(snapVal(y, snapStep), ext.canonTopY + padTopY, ext.canonBotY - padBotY),
  };
}

export function resizeCustomRoomLayout(
  layout: CustomRoomLayout,
  nextWidth: number,
  nextHeight: number
): CustomRoomLayout {
  const clampedW = clampVal(Math.round(nextWidth), ROOM_WIDTH_MIN, ROOM_WIDTH_MAX);
  const clampedH = clampVal(Math.round(nextHeight), ROOM_HEIGHT_MIN, ROOM_HEIGHT_MAX);
  const draft: CustomRoomLayout = {
    ...layout,
    roomWidth: clampedW,
    roomHeight: clampedH,
  };
  const nextWaiting = clampWaitingZonePosition(
    draft,
    draft.waitingZone.x,
    draft.waitingZone.topY,
    0
  );
  const nextKitchen = clampKitchenZonePosition(
    draft,
    draft.kitchenZone.x,
    draft.kitchenZone.y,
    draft.kitchenZone.passSide,
    0
  );
  const nextStations = { ...draft.stations };
  for (const id of ALL_EDITABLE_STATIONS) {
    nextStations[id] = clampStationPosition(
      draft,
      id,
      draft.stations[id].x,
      draft.stations[id].y,
      0
    );
  }
  return {
    ...draft,
    waitingZone: { ...draft.waitingZone, x: nextWaiting.x, topY: nextWaiting.topY },
    kitchenZone: { ...draft.kitchenZone, x: nextKitchen.x, y: nextKitchen.y },
    stations: nextStations,
  };
}

/**
 * Expands or shrinks the room from a single wall edge ('left' | 'right' | 'back' | 'front')
 * while keeping the opposite wall and all floor objects anchored in place.
 */
export function resizeCustomRoomEdge(
  layout: CustomRoomLayout,
  edge: RoomEdge,
  rawTargetCoord: number,
  snapStep = 16
): CustomRoomLayout {
  const ext = getCustomRoomCanonicalExtents(layout);
  const target = snapVal(rawTargetCoord, snapStep);

  let nextW = ext.roomWidth;
  let nextH = ext.roomHeight;
  let nextOffsetX = layout.offsetX ?? 0;
  let nextOffsetY = layout.offsetY ?? 0;

  if (edge === 'left') {
    const fixedRight = ext.canonRightX;
    nextW = clampVal(fixedRight - target, ROOM_WIDTH_MIN, ROOM_WIDTH_MAX);
    const nextLeft = fixedRight - nextW;
    nextOffsetX = Math.round((nextLeft + fixedRight) * 0.5 - ROOM_CENTER_X);
  } else if (edge === 'right') {
    const fixedLeft = ext.canonLeftX;
    nextW = clampVal(target - fixedLeft, ROOM_WIDTH_MIN, ROOM_WIDTH_MAX);
    const nextRight = fixedLeft + nextW;
    nextOffsetX = Math.round((fixedLeft + nextRight) * 0.5 - ROOM_CENTER_X);
  } else if (edge === 'back') {
    const fixedBot = ext.canonBotY;
    nextH = clampVal(fixedBot - target, ROOM_HEIGHT_MIN, ROOM_HEIGHT_MAX);
    const nextTop = fixedBot - nextH;
    nextOffsetY = Math.round((nextTop + fixedBot) * 0.5 - getBaseRoomCenterY(nextH));
  } else if (edge === 'front') {
    const fixedTop = ext.canonTopY;
    nextH = clampVal(target - fixedTop, ROOM_HEIGHT_MIN, ROOM_HEIGHT_MAX);
    const nextBot = fixedTop + nextH;
    nextOffsetY = Math.round((fixedTop + nextBot) * 0.5 - getBaseRoomCenterY(nextH));
  }

  return resizeCustomRoomLayout(
    {
      ...layout,
      offsetX: nextOffsetX,
      offsetY: nextOffsetY,
    },
    nextW,
    nextH
  );
}

// ============================================================================
// CURATED WHOLE-ROOM LEVEL TEMPLATES
// ============================================================================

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
  slots: TableSlot[]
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
    })),
  };
  return JSON.stringify(payload, null, 2);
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
        waitingZone: {
          x: Number(room.waitingZone.x) || base.waitingZone.x,
          topY: Number(room.waitingZone.topY) || base.waitingZone.topY,
          spacingY: clampVal(Number(room.waitingZone.spacingY) || 96, 72, 124),
        },
        kitchenZone: {
          x: Number(room.kitchenZone.x) || base.kitchenZone.x,
          y: Number(room.kitchenZone.y) || base.kitchenZone.y,
          passSide,
        },
        stations: mergedStations,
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
          capNum === 6 ? 6 : capNum === 4 ? 4 : 2;
        const rawSeatColors = Array.isArray(t.seatColors) ? t.seatColors : null;
        const seatColors = rawSeatColors
          ? Array.from({ length: capacity }, (_, i) => {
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
        return {
          x: Math.round(Number(t.x) || 720),
          y: Math.round(Number(t.y) || 400),
          capacity,
          isDecorated: Boolean(t.isDecorated),
          seatColors,
        };
      });

    if (tables.length === 0) {
      return { ok: false, error: 'Level must include at least 1 table' };
    }

    return {
      ok: true,
      data: {
        version: 1,
        room: cleanRoom,
        tables,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse JSON',
    };
  }
}
