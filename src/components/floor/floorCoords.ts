import {
  CookingTicket,
  CustomerParty,
  SeatedCustomer,
  TableCapacity,
  TableSlot,
} from '../../types/game';
import {
  buildFloorCoordsFromCustomLayout,
  CustomRoomLayout,
  getActiveCustomRoomLayout,
} from '../../utils/customRoomLayout';
export {
  buildPerspectiveFloorTiles,
  DINING_FLOOR_TILES,
  getSeatOffsetsForCapacity,
  getWaitingClusterOffsets,
  KITCHEN_FLOOR_TILES,
} from './floorSeatsAndTiles';
export type { PerspectiveTileQuad } from './floorSeatsAndTiles';

export type DrinkTarget =
  | { kind: 'WAITING'; partyId: string }
  | { kind: 'TABLE'; slotIndex: number };

export type DragState =
  | {
      type: 'PARTY';
      party: CustomerParty;
      svgX: number;
      svgY: number;
      hoveredTableIdx: number | null;
      spinAnchorX: number | null;
      previewSlots: Array<SeatedCustomer | null> | null;
    }
  | {
      type: 'DRINK';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'DESSERT';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'TAPAS';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'STYLIST';
      svgX: number;
      svgY: number;
    }
  | {
      type: 'TRAY';
      ticket: CookingTicket;
      svgX: number;
      svgY: number;
    };

export type DropHitTarget =
  | { kind: 'PACKAGING' }
  | { kind: 'TABLE'; slot: TableSlot }
  | { kind: 'WAITING'; party: CustomerParty }
  | null;

export const FLOOR_COORDS = {
  VIEWBOX_W: 1440,
  VIEWBOX_H: 820,
  WAITING_X: 114,
  WAITING_SLOT_Y: [184, 280, 376, 472, 568, 664] as const,
  PASS_WALK_X: 1124,
  PASS_WALK_Y: 390,
  CHEF_X: 1296,
  CHEF_Y: 178,
  COOLER_X: 1204,
  COOLER_Y: 612,
  COOLER_WALK_X: 1124,
  COOLER_WALK_Y: 612,
  DESSERT_X: 1188,
  DESSERT_Y: 742,
  DESSERT_WALK_X: 1124,
  DESSERT_WALK_Y: 742,
  TAPAS_X: 1292,
  TAPAS_Y: 742,
  TAPAS_WALK_X: 1124,
  TAPAS_WALK_Y: 742,
  PODIUM_X: 114,
  PODIUM_Y: 112,
  PODIUM_WALK_X: 204,
  PODIUM_WALK_Y: 124,
  PANEL_X: 1394,
  PANEL_Y: 682,
  PANEL_WALK_X: 1336,
  PANEL_WALK_Y: 682,
  VINYL_X: 438,
  VINYL_Y: 674,
  VINYL_WALK_X: 438,
  VINYL_WALK_Y: 626,
  PACKAGING_X: 605,
  PACKAGING_Y: 674,
  PACKAGING_WALK_X: 605,
  PACKAGING_WALK_Y: 626,
  PHONE_X: 775,
  PHONE_Y: 674,
  PHONE_WALK_X: 775,
  PHONE_WALK_Y: 626,
  STYLIST_X: 302,
  STYLIST_Y: 756,
};

export type FloorRoomSize = 'STANDARD' | 'EXPANDED';

export interface FloorRoomLayoutCoords {
  roomSize: FloorRoomSize;
  walkMinX: number;
  walkMaxX: number;
  walkMinY: number;
  walkMaxY: number;
  floorClickMinX: number;
  floorClickMaxX: number;
  floorClickMinY: number;
  floorClickMaxY: number;
  waitingX: number;
  waitingWalkX: number;
  waitingSlotY: readonly number[];
  podiumX: number;
  podiumY: number;
  podiumWalkX: number;
  podiumWalkY: number;
  passWalkX: number;
  passWalkY: number;
  passSlotCenterX: number;
  passSlotY: readonly number[];
  passDropY: readonly number[];
  chefStoveX: number;
  chefStoveY: number;
  chefAisleX: number;
  chefPlaceX: number;
  coolerX: number;
  coolerY: number;
  coolerWalkX: number;
  coolerWalkY: number;
  dessertX: number;
  dessertY: number;
  dessertWalkX: number;
  dessertWalkY: number;
  tapasX: number;
  tapasY: number;
  tapasWalkX: number;
  tapasWalkY: number;
  panelX: number;
  panelY: number;
  panelWalkX: number;
  panelWalkY: number;
  vinylX: number;
  vinylY: number;
  vinylWalkX: number;
  vinylWalkY: number;
  packagingX: number;
  packagingY: number;
  packagingWalkX: number;
  packagingWalkY: number;
  phoneX: number;
  phoneY: number;
  phoneWalkX: number;
  phoneWalkY: number;
  stylistX: number;
  stylistY: number;
  serverSpawnX: number;
  serverSpawnY: number;
  takeoutObstacle: { left: number; right: number; top: number; bottom: number };
  vinylObstacle?: { left: number; right: number; top: number; bottom: number };
  customObstacles?: Array<{ left: number; right: number; top: number; bottom: number }>;
}

export function getRoomExtraObstacles(
  roomCoords: FloorRoomLayoutCoords,
  hasPhoneOrders: boolean,
  hasVinylPlayer = false
): Array<{ left: number; right: number; top: number; bottom: number }> {
  if (roomCoords.customObstacles && roomCoords.customObstacles.length > 0) {
    return roomCoords.customObstacles;
  }
  const obstacles: Array<{ left: number; right: number; top: number; bottom: number }> = [];
  if (hasPhoneOrders) {
    obstacles.push(roomCoords.takeoutObstacle);
  }
  if (hasVinylPlayer && roomCoords.vinylObstacle) {
    obstacles.push(roomCoords.vinylObstacle);
  }
  return obstacles;
}

export function getFloorPodiumAndQueueCoords(
  isMobile: boolean,
  roomSize: FloorRoomSize = 'STANDARD'
) {
  if (roomSize === 'EXPANDED') {
    return {
      podiumX: -24,
      podiumY: 66,
      podiumWalkX: 64,
      podiumWalkY: 78,
      waitingSlotY: [146, 248, 350, 452, 554, 656] as readonly number[],
    };
  }
  if (!isMobile) {
    return {
      podiumX: FLOOR_COORDS.PODIUM_X,
      podiumY: FLOOR_COORDS.PODIUM_Y,
      podiumWalkX: FLOOR_COORDS.PODIUM_WALK_X,
      podiumWalkY: FLOOR_COORDS.PODIUM_WALK_Y,
      waitingSlotY: FLOOR_COORDS.WAITING_SLOT_Y as readonly number[],
    };
  }
  return {
    podiumX: FLOOR_COORDS.PODIUM_X,
    podiumY: 160,
    podiumWalkX: FLOOR_COORDS.PODIUM_WALK_X,
    podiumWalkY: 164,
    waitingSlotY: [236, 320, 404, 488, 572, 656] as readonly number[],
  };
}

export const PASS_SLOT_Y = [264, 332, 400, 468];

export function getFloorRoomLayoutCoords(
  roomSize: FloorRoomSize = 'STANDARD',
  isMobile = false,
  customLayoutOverride?: CustomRoomLayout | null
): FloorRoomLayoutCoords {
  const custom =
    customLayoutOverride !== undefined ? customLayoutOverride : getActiveCustomRoomLayout();
  if (custom) {
    return buildFloorCoordsFromCustomLayout(custom, roomSize);
  }
  if (roomSize === 'EXPANDED') {
    const pq = getFloorPodiumAndQueueCoords(isMobile, 'EXPANDED');
    return {
      roomSize: 'EXPANDED',
      walkMinX: 58,
      walkMaxX: 1272,
      walkMinY: 36,
      walkMaxY: 836,
      floorClickMinX: 38,
      floorClickMaxX: 1296,
      floorClickMinY: 26,
      floorClickMaxY: 850,
      waitingX: -24,
      waitingWalkX: 56,
      waitingSlotY: pq.waitingSlotY,
      podiumX: pq.podiumX,
      podiumY: pq.podiumY,
      podiumWalkX: pq.podiumWalkX,
      podiumWalkY: pq.podiumWalkY,
      passWalkX: 1258,
      passWalkY: 376,
      passSlotCenterX: 1346,
      passSlotY: [256, 336, 416, 496] as readonly number[],
      passDropY: [256, 336, 416, 496] as readonly number[],
      chefStoveX: 1446,
      chefStoveY: 178,
      chefAisleX: 1456,
      chefPlaceX: 1424,
      coolerX: 1344,
      coolerY: 668,
      coolerWalkX: 1258,
      coolerWalkY: 668,
      dessertX: 1328,
      dessertY: 796,
      dessertWalkX: 1258,
      dessertWalkY: 796,
      tapasX: 1444,
      tapasY: 796,
      tapasWalkX: 1258,
      tapasWalkY: 796,
      panelX: 1540,
      panelY: 720,
      panelWalkX: 1476,
      panelWalkY: 720,
      vinylX: 390,
      vinylY: 768,
      vinylWalkX: 390,
      vinylWalkY: 720,
      packagingX: 620,
      packagingY: 768,
      packagingWalkX: 620,
      packagingWalkY: 720,
      phoneX: 850,
      phoneY: 768,
      phoneWalkX: 850,
      phoneWalkY: 720,
      stylistX: 210,
      stylistY: 812,
      serverSpawnX: 1248,
      serverSpawnY: 395,
      takeoutObstacle: {
        left: 530,
        right: 930,
        top: 742,
        bottom: 816,
      },
      vinylObstacle: {
        left: 326,
        right: 454,
        top: 742,
        bottom: 816,
      },
    };
  }

  const pq = getFloorPodiumAndQueueCoords(isMobile, 'STANDARD');
  return {
    roomSize: 'STANDARD',
    walkMinX: 192,
    walkMaxX: 1136,
    walkMinY: 82,
    walkMaxY: 774,
    floorClickMinX: 170,
    floorClickMaxX: 1160,
    floorClickMinY: 72,
    floorClickMaxY: 798,
    waitingX: FLOOR_COORDS.WAITING_X,
    waitingWalkX: FLOOR_COORDS.WAITING_X + 78,
    waitingSlotY: pq.waitingSlotY,
    podiumX: pq.podiumX,
    podiumY: pq.podiumY,
    podiumWalkX: pq.podiumWalkX,
    podiumWalkY: pq.podiumWalkY,
    passWalkX: FLOOR_COORDS.PASS_WALK_X,
    passWalkY: FLOOR_COORDS.PASS_WALK_Y,
    passSlotCenterX: 1204,
    passSlotY: PASS_SLOT_Y,
    passDropY: [290, 358, 426, 494] as readonly number[],
    chefStoveX: FLOOR_COORDS.CHEF_X,
    chefStoveY: FLOOR_COORDS.CHEF_Y,
    chefAisleX: 1304,
    chefPlaceX: 1278,
    coolerX: FLOOR_COORDS.COOLER_X,
    coolerY: FLOOR_COORDS.COOLER_Y,
    coolerWalkX: FLOOR_COORDS.COOLER_WALK_X,
    coolerWalkY: FLOOR_COORDS.COOLER_WALK_Y,
    dessertX: FLOOR_COORDS.DESSERT_X,
    dessertY: FLOOR_COORDS.DESSERT_Y,
    dessertWalkX: FLOOR_COORDS.DESSERT_WALK_X,
    dessertWalkY: FLOOR_COORDS.DESSERT_WALK_Y,
    tapasX: FLOOR_COORDS.TAPAS_X,
    tapasY: FLOOR_COORDS.TAPAS_Y,
    tapasWalkX: FLOOR_COORDS.TAPAS_WALK_X,
    tapasWalkY: FLOOR_COORDS.TAPAS_WALK_Y,
    panelX: FLOOR_COORDS.PANEL_X,
    panelY: FLOOR_COORDS.PANEL_Y,
    panelWalkX: FLOOR_COORDS.PANEL_WALK_X,
    panelWalkY: FLOOR_COORDS.PANEL_WALK_Y,
    vinylX: FLOOR_COORDS.VINYL_X,
    vinylY: FLOOR_COORDS.VINYL_Y,
    vinylWalkX: FLOOR_COORDS.VINYL_WALK_X,
    vinylWalkY: FLOOR_COORDS.VINYL_WALK_Y,
    packagingX: FLOOR_COORDS.PACKAGING_X,
    packagingY: FLOOR_COORDS.PACKAGING_Y,
    packagingWalkX: FLOOR_COORDS.PACKAGING_WALK_X,
    packagingWalkY: FLOOR_COORDS.PACKAGING_WALK_Y,
    phoneX: FLOOR_COORDS.PHONE_X,
    phoneY: FLOOR_COORDS.PHONE_Y,
    phoneWalkX: FLOOR_COORDS.PHONE_WALK_X,
    phoneWalkY: FLOOR_COORDS.PHONE_WALK_Y,
    stylistX: FLOOR_COORDS.STYLIST_X,
    stylistY: FLOOR_COORDS.STYLIST_Y,
    serverSpawnX: 1118,
    serverSpawnY: 390,
    takeoutObstacle: {
      left: 520,
      right: 850,
      top: 648,
      bottom: 726,
    },
    vinylObstacle: {
      left: 376,
      right: 500,
      top: 648,
      bottom: 726,
    },
  };
}
