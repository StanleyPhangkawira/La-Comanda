import {
  CookingTicket,
  ServerDirection,
  ServerTask,
} from '../../../types/game';
import {
  DIORAMA_3D_ELEVATIONS,
  DioramaRoomSize,
  getRoomBounds,
  projectFloor,
  projectFloorAtHeight,
  projectQuadPoints,
  ProjectionOverrides,
} from '../dioramaPerspective';
import {
  buildDioramaStationCoordsFromCustomLayout,
  CustomRoomLayout,
  getActiveCustomRoomLayout,
} from '../../../utils/customRoomLayout';
import { getFloorRoomLayoutCoords } from '../../floor/floorCoords';

export interface DioramaServerActorState {
  x: number;
  y: number;
  elevationY?: number;
  direction: ServerDirection;
  isMoving: boolean;
  targetX: number | null;
  targetY: number | null;
  targetElevationY?: number | null;
  waypoints?: Array<{ x: number; y: number; elevationY?: number }>;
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

export function getDioramaStationCoords(
  roomSize: DioramaRoomSize,
  customLayoutOverride?: CustomRoomLayout | null
) {
  const custom =
    customLayoutOverride !== undefined ? customLayoutOverride : getActiveCustomRoomLayout();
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

export function buildDioramaStaticGeo(
  roomSize: DioramaRoomSize,
  isOpenAir = false,
  env?: ProjectionOverrides
) {
  const coords = getDioramaStationCoords(roomSize, env?.customLayout);
  const bounds = getRoomBounds(roomSize, env?.customLayout);
  const shiftWalkCoords = getFloorRoomLayoutCoords(roomSize, false, env?.customLayout);
  const panelAnchorElevY = isOpenAir
    ? DIORAMA_3D_ELEVATIONS.BREAKER_OPEN_AIR_Y - 18
    : DIORAMA_3D_ELEVATIONS.BREAKER_INDOOR_Y - 18;
  return {
    coords,
    bounds,
    shiftWalkCoords,
    doorPt: projectFloor(coords.doorX, coords.doorY, roomSize, env),
    podiumPt: projectFloorAtHeight(
      coords.podiumX,
      coords.podiumY,
      DIORAMA_3D_ELEVATIONS.PODIUM_TOP_Y,
      roomSize,
      env
    ),
    alcovePt: projectFloor(coords.alcoveX, coords.alcoveY, roomSize, env),
    stovePt: projectFloorAtHeight(
      coords.stoveX,
      coords.stoveY,
      DIORAMA_3D_ELEVATIONS.STOVE_TOP_Y,
      roomSize,
      env
    ),
    bellPt: projectFloorAtHeight(
      coords.bellX,
      coords.bellY,
      DIORAMA_3D_ELEVATIONS.PASS_DECK_Y + 2,
      roomSize,
      env
    ),
    coolerPt: projectFloorAtHeight(
      coords.coolerX,
      coords.coolerY,
      DIORAMA_3D_ELEVATIONS.COOLER_TOP_Y,
      roomSize,
      env
    ),
    dessertPt: projectFloorAtHeight(
      coords.dessertX,
      coords.dessertY,
      DIORAMA_3D_ELEVATIONS.DESSERT_TOP_Y,
      roomSize,
      env
    ),
    tapasPt: projectFloorAtHeight(
      coords.tapasX,
      coords.tapasY,
      DIORAMA_3D_ELEVATIONS.TAPAS_TOP_Y,
      roomSize,
      env
    ),
    vinylPt: projectFloorAtHeight(
      coords.vinylX,
      coords.vinylY,
      DIORAMA_3D_ELEVATIONS.VINYL_TOP_Y,
      roomSize,
      env
    ),
    packagingPt: projectFloorAtHeight(
      coords.packagingX,
      coords.packagingY,
      DIORAMA_3D_ELEVATIONS.PACKAGING_TOP_Y,
      roomSize,
      env
    ),
    phonePt: projectFloorAtHeight(
      coords.phoneX,
      coords.phoneY,
      DIORAMA_3D_ELEVATIONS.PHONE_TOP_Y,
      roomSize,
      env
    ),
    stylistPt: projectFloor(coords.stylistX, coords.stylistY, roomSize, env),
    panelPt: projectFloorAtHeight(coords.panelX, coords.panelY, panelAnchorElevY, roomSize, env),
    phoneHeartsPt: projectFloorAtHeight(
      coords.phoneX,
      coords.phoneY + 36,
      DIORAMA_3D_ELEVATIONS.STATION_TABLE_SKIRT_BOTTOM_Y - 10,
      roomSize,
      env
    ),
    chainBadgePt: projectFloor(260, 108, roomSize, env),
    passSlotPts: coords.passSlotYs.map((slotY) =>
      projectFloorAtHeight(
        coords.passSlotCenterX,
        slotY,
        DIORAMA_3D_ELEVATIONS.PASS_TRAY_Y,
        roomSize,
        env
      )
    ),
    planterPts: coords.planters.map((pt) => ({
      pid: pt.pid,
      proj: projectFloor(pt.x, pt.y, roomSize, env),
    })),
    passShadowCastPts: projectQuadPoints(
      [
        [coords.passLeftX + 10, coords.passTopY + 12],
        [coords.passRightX + 14, coords.passTopY + 12],
        [coords.passRightX + 14, coords.passBotY + 24],
        [coords.passLeftX + 10, coords.passBotY + 24],
      ],
      roomSize,
      env
    ),
    passShadowPts: projectQuadPoints(
      [
        [coords.passLeftX - 6, coords.passTopY + 8],
        [coords.passRightX, coords.passTopY + 8],
        [coords.passRightX, coords.passBotY + 18],
        [coords.passLeftX - 6, coords.passBotY + 18],
      ],
      roomSize,
      env
    ),
    passOuterPts: projectQuadPoints(
      [
        [coords.passLeftX, coords.passTopY],
        [coords.passRightX, coords.passTopY],
        [coords.passRightX, coords.passBotY],
        [coords.passLeftX, coords.passBotY],
      ],
      roomSize,
      env
    ),
    passInnerPts: projectQuadPoints(
      [
        [coords.passLeftX + 6, coords.passTopY + 8],
        [coords.passRightX - 6, coords.passTopY + 8],
        [coords.passRightX - 6, coords.passBotY - 8],
        [coords.passLeftX + 6, coords.passBotY - 8],
      ],
      roomSize,
      env
    ),
    passAccentPts: projectQuadPoints(
      [
        [coords.passLeftX + 14, coords.passTopY + 14],
        [coords.passRightX - 14, coords.passTopY + 14],
        [coords.passRightX - 14, coords.passTopY + 22],
        [coords.passLeftX + 14, coords.passTopY + 22],
      ],
      roomSize,
      env
    ),
  };
}

export type DioramaStaticGeo = ReturnType<typeof buildDioramaStaticGeo>;
