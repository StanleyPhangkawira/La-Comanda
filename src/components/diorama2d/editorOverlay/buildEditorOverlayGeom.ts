import {
  ALL_EDITABLE_STATIONS,
  EditableStationId,
  STATION_META,
  deriveKitchenGeometry,
  deriveWaitingSlotYs,
  deriveWaitingZoneRect,
  getActiveCustomRoomLayout,
} from '../../../utils/customRoomLayout';
import { DioramaRoomSize } from '../dioramaPerspective';
import type { RoomProjectionApi } from '../perspective/RoomProjectionContext';

export function buildEditorOverlayGeom(proj: RoomProjectionApi, roomSize: DioramaRoomSize) {
  const room = proj.getFloorRoomLayoutCoords(roomSize);
  const custom = proj.hasProvider ? proj.env.customLayout : getActiveCustomRoomLayout();

  const diningBoundsPts = proj.projectQuadPoints(
    [
      [room.walkMinX, room.walkMinY],
      [room.walkMaxX, room.walkMinY],
      [room.walkMaxX, room.walkMaxY],
      [room.walkMinX, room.walkMaxY],
    ],
    roomSize
  );

  const gridLines: Array<{ x1: number; y1: number; x2: number; y2: number; key: string }> = [];
  const STEP = 64;
  const startX = Math.ceil(room.walkMinX / STEP) * STEP;
  for (let gx = startX; gx < room.walkMaxX; gx += STEP) {
    const top = proj.projectFloor(gx, room.walkMinY, roomSize);
    const bot = proj.projectFloor(gx, room.walkMaxY, roomSize);
    gridLines.push({ key: `vx-${gx}`, x1: top.x, y1: top.y, x2: bot.x, y2: bot.y });
  }
  const startY = Math.ceil(room.walkMinY / STEP) * STEP;
  for (let gy = startY; gy < room.walkMaxY; gy += STEP) {
    const left = proj.projectFloor(room.walkMinX, gy, roomSize);
    const right = proj.projectFloor(room.walkMaxX, gy, roomSize);
    gridLines.push({ key: `hy-${gy}`, x1: left.x, y1: left.y, x2: right.x, y2: right.y });
  }

  if (!custom) {
    return {
      diningBoundsPts,
      gridLines,
      waitingZone: null,
      kitchenZone: null,
      stations: [] as Array<{
        id: EditableStationId;
        label: string;
        x: number;
        y: number;
        quadPts: string;
        labelPt: { x: number; y: number; scale: number };
      }>,
    };
  }

  const waitRect = deriveWaitingZoneRect(custom);
  const waitSlotYs = deriveWaitingSlotYs(custom);
  const waitingQuadPts = proj.projectQuadPoints(
    [
      [waitRect.left, waitRect.top],
      [waitRect.right, waitRect.top],
      [waitRect.right, waitRect.bottom],
      [waitRect.left, waitRect.bottom],
    ],
    roomSize
  );
  const waitingLabelPt = proj.projectFloor(
    custom.waitingZone.x,
    (waitSlotYs[0] + waitSlotYs[waitSlotYs.length - 1]) * 0.5,
    roomSize
  );
  const waitingDots = waitSlotYs.map((wy, idx) => ({
    idx: idx + 1,
    pt: proj.projectFloor(custom.waitingZone.x, wy, roomSize),
  }));

  const k = deriveKitchenGeometry(custom);
  const kObs = k.kitchenObstacle;
  const kitchenQuadPts = proj.projectQuadPoints(
    [
      [kObs.left, kObs.top],
      [kObs.right, kObs.top],
      [kObs.right, kObs.bottom],
      [kObs.left, kObs.bottom],
    ],
    roomSize
  );
  const kitchenLabelPt = proj.projectFloor(
    (kObs.left + kObs.right) * 0.5,
    custom.kitchenZone.y,
    roomSize
  );
  const passWalkPt = proj.projectFloor(k.passWalkX, k.passWalkY, roomSize);

  const stations = ALL_EDITABLE_STATIONS.map((id) => {
    const pt = custom.stations[id];
    const meta = STATION_META[id];
    const quadPts = proj.projectQuadPoints(
      [
        [pt.x - meta.halfW, pt.y - meta.halfH],
        [pt.x + meta.halfW, pt.y - meta.halfH],
        [pt.x + meta.halfW, pt.y + meta.halfH],
        [pt.x - meta.halfW, pt.y + meta.halfH],
      ],
      roomSize
    );
    const labelPt = proj.projectFloor(pt.x, pt.y + meta.halfH + 14, roomSize);
    return {
      id,
      label: meta.shortLabel,
      x: pt.x,
      y: pt.y,
      quadPts,
      labelPt,
    };
  });

  return {
    diningBoundsPts,
    gridLines,
    waitingZone: {
      originX: custom.waitingZone.x,
      originY: custom.waitingZone.topY,
      quadPts: waitingQuadPts,
      labelPt: waitingLabelPt,
      dots: waitingDots,
    },
    kitchenZone: {
      originX: custom.kitchenZone.x,
      originY: custom.kitchenZone.y,
      passSide: custom.kitchenZone.passSide,
      quadPts: kitchenQuadPts,
      labelPt: kitchenLabelPt,
      passWalkPt,
    },
    stations,
  };
}
