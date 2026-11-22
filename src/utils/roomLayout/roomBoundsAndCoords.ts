import {
  FloorRoomLayoutCoords,
  FloorRoomSize,
} from '../../components/floor/floorCoords';
import { ObstacleRect } from '../../engine/floorPathfinding';
import {
  CustomRoomLayout,
  EditableStationId,
  getCustomRoomCanonicalExtents,
  ROOM_CENTER_X,
  RoomPoint,
} from '../customRoomCore';
import {
  ALL_EDITABLE_STATIONS,
  createDefaultCustomRoomLayout,
  STATION_META,
} from './stationMeta';
import {
  deriveKitchenGeometry,
  deriveWaitingSlotYs,
  deriveWaitingZoneRect,
} from './kitchenDerivedGeometry';

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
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
