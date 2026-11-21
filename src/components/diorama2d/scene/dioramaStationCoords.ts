import {
  CookingTicket,
  ServerDirection,
  ServerTask,
} from '../../../types/game';
import {
  DioramaRoomSize,
  getRoomBounds,
  projectFloor,
  projectQuadPoints,
} from '../dioramaPerspective';
import {
  buildDioramaStationCoordsFromCustomLayout,
  getActiveCustomRoomLayout,
} from '../../../utils/customRoomLayout';
import { getFloorRoomLayoutCoords } from '../../floor/floorCoords';

export interface DioramaServerActorState {
  x: number;
  y: number;
  direction: ServerDirection;
  isMoving: boolean;
  targetX: number | null;
  targetY: number | null;
  waypoints?: Array<{ x: number; y: number }>;
  heldTrays?: CookingTicket[];
  carryingDrink?: boolean;
  carryingDessert?: boolean;
  carryingTapas?: boolean;
  isCleaning?: boolean;
  isTakingPhoto?: boolean;
  activeTask?: ServerTask | null;
  taskQueue?: ServerTask[];
  taskWaitSec?: number;
}

export interface DioramaFloatingPopup {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  ageSec: number;
  durationSec: number;
}

export interface DioramaSmokePuff {
  id: string;
  x: number;
  y: number;
  ageSec: number;
  durationSec: number;
}

export function getDioramaStationCoords(roomSize: DioramaRoomSize) {
  const custom = getActiveCustomRoomLayout();
  if (custom) {
    return buildDioramaStationCoordsFromCustomLayout(custom);
  }
  if (roomSize === 'EXPANDED') {
    return {
      waitingX: -24,
      waitingSlotY: [146, 248, 350, 452, 554, 656] as readonly number[],
      doorX: -24,
      doorY: 822,
      podiumX: -24,
      podiumY: 66,
      alcoveX: 1420,
      alcoveY: 96,
      stoveX: 1496,
      stoveY: 134,
      chefX: 1446,
      chefY: 178,
      bellX: 1346,
      bellY: 186,
      passLeftX: 1294,
      passRightX: 1398,
      passTopY: 204,
      passBotY: 616,
      passSlotCenterX: 1346,
      passSlotYs: [256, 336, 416, 496] as readonly number[],
      coolerX: 1344,
      coolerY: 668,
      dessertX: 1328,
      dessertY: 796,
      tapasX: 1444,
      tapasY: 796,
      panelX: 1540,
      panelY: 720,
      vinylX: 390,
      vinylY: 768,
      packagingX: 620,
      packagingY: 768,
      phoneX: 850,
      phoneY: 768,
      stylistX: 210,
      stylistY: 812,
      planters: [
        { pid: 'tl', x: 96, y: 54 },
        { pid: 'bl', x: 96, y: 806 },
        { pid: 'tr', x: 1218, y: 66 },
        { pid: 'br', x: 1222, y: 806 },
      ],
    };
  }

  return {
    waitingX: 114,
    waitingSlotY: [184, 280, 376, 472, 568, 664] as readonly number[],
    doorX: 106,
    doorY: 774,
    podiumX: 114,
    podiumY: 112,
    alcoveX: 1274,
    alcoveY: 128,
    stoveX: 1352,
    stoveY: 162,
    chefX: 1280,
    chefY: 196,
    bellX: 1204,
    bellY: 212,
    passLeftX: 1154,
    passRightX: 1254,
    passTopY: 228,
    passBotY: 554,
    passSlotCenterX: 1204,
    passSlotYs: [290, 358, 426, 494] as readonly number[],
    coolerX: 1204,
    coolerY: 612,
    dessertX: 1188,
    dessertY: 742,
    tapasX: 1292,
    tapasY: 742,
    panelX: 1394,
    panelY: 682,
    vinylX: 438,
    vinylY: 674,
    packagingX: 605,
    packagingY: 674,
    phoneX: 775,
    phoneY: 674,
    stylistX: 302,
    stylistY: 756,
    planters: [
      { pid: 'tl', x: 232, y: 108 },
      { pid: 'bl', x: 232, y: 756 },
      { pid: 'tr', x: 1082, y: 120 },
      { pid: 'br', x: 1090, y: 756 },
    ],
  };
}

export function buildDioramaStaticGeo(roomSize: DioramaRoomSize) {
  const coords = getDioramaStationCoords(roomSize);
  const bounds = getRoomBounds(roomSize);
  const shiftWalkCoords = getFloorRoomLayoutCoords(roomSize);
  return {
    coords,
    bounds,
    shiftWalkCoords,
    doorPt: projectFloor(coords.doorX, coords.doorY, roomSize),
    podiumPt: projectFloor(coords.podiumX, coords.podiumY, roomSize),
    alcovePt: projectFloor(coords.alcoveX, coords.alcoveY, roomSize),
    stovePt: projectFloor(coords.stoveX, coords.stoveY, roomSize),
    bellPt: projectFloor(coords.bellX, coords.bellY, roomSize),
    coolerPt: projectFloor(coords.coolerX, coords.coolerY, roomSize),
    dessertPt: projectFloor(coords.dessertX, coords.dessertY, roomSize),
    tapasPt: projectFloor(coords.tapasX, coords.tapasY, roomSize),
    vinylPt: projectFloor(coords.vinylX, coords.vinylY, roomSize),
    packagingPt: projectFloor(coords.packagingX, coords.packagingY, roomSize),
    phonePt: projectFloor(coords.phoneX, coords.phoneY, roomSize),
    stylistPt: projectFloor(coords.stylistX, coords.stylistY, roomSize),
    panelPt: projectFloor(coords.panelX, coords.panelY, roomSize),
    phoneHeartsPt: projectFloor(coords.phoneX, coords.phoneY + 36, roomSize),
    chainBadgePt: projectFloor(260, 108, roomSize),
    passSlotPts: coords.passSlotYs.map((slotY) =>
      projectFloor(coords.passSlotCenterX, slotY, roomSize)
    ),
    planterPts: coords.planters.map((pt) => ({
      pid: pt.pid,
      proj: projectFloor(pt.x, pt.y, roomSize),
    })),
    passShadowCastPts: projectQuadPoints(
      [
        [coords.passLeftX + 10, coords.passTopY + 12],
        [coords.passRightX + 14, coords.passTopY + 12],
        [coords.passRightX + 14, coords.passBotY + 24],
        [coords.passLeftX + 10, coords.passBotY + 24],
      ],
      roomSize
    ),
    passShadowPts: projectQuadPoints(
      [
        [coords.passLeftX - 6, coords.passTopY + 8],
        [coords.passRightX, coords.passTopY + 8],
        [coords.passRightX, coords.passBotY + 18],
        [coords.passLeftX - 6, coords.passBotY + 18],
      ],
      roomSize
    ),
    passOuterPts: projectQuadPoints(
      [
        [coords.passLeftX, coords.passTopY],
        [coords.passRightX, coords.passTopY],
        [coords.passRightX, coords.passBotY],
        [coords.passLeftX, coords.passBotY],
      ],
      roomSize
    ),
    passInnerPts: projectQuadPoints(
      [
        [coords.passLeftX + 6, coords.passTopY + 8],
        [coords.passRightX - 6, coords.passTopY + 8],
        [coords.passRightX - 6, coords.passBotY - 8],
        [coords.passLeftX + 6, coords.passBotY - 8],
      ],
      roomSize
    ),
    passAccentPts: projectQuadPoints(
      [
        [coords.passLeftX + 14, coords.passTopY + 14],
        [coords.passRightX - 14, coords.passTopY + 14],
        [coords.passRightX - 14, coords.passTopY + 22],
        [coords.passLeftX + 14, coords.passTopY + 22],
      ],
      roomSize
    ),
  };
}

export type DioramaStaticGeo = ReturnType<typeof buildDioramaStaticGeo>;
