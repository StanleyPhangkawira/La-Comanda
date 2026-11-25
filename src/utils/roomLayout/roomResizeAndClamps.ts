import {
  CustomRoomLayout,
  EditableStationId,
  getBaseRoomCenterY,
  getCustomRoomCanonicalExtents,
  KitchenPassSide,
  ROOM_CENTER_X,
  ROOM_HEIGHT_MAX,
  ROOM_HEIGHT_MIN,
  ROOM_WIDTH_MAX,
  ROOM_WIDTH_MIN,
  RoomEdge,
  RoomPoint,
} from '../customRoomCore';
import { ALL_EDITABLE_STATIONS, STATION_META } from './stationMeta';
import {
  ContourPolygon,
  getContourBoundingBox,
} from '../tableEditorBounds';

function getContourAwareExtents(
  layout: CustomRoomLayout,
  customContour?: ContourPolygon | null
) {
  const ext = getCustomRoomCanonicalExtents(layout);
  if (!customContour || customContour.length < 4) return ext;
  const box = getContourBoundingBox(customContour);
  return {
    ...ext,
    canonLeftX: Math.min(ext.canonLeftX, box.leftX),
    canonRightX: Math.max(ext.canonRightX, box.rightX),
    canonTopY: Math.min(ext.canonTopY, box.topY),
    canonBotY: Math.max(ext.canonBotY, box.botY),
  };
}

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function snapVal(v: number, step: number): number {
  return step > 1 ? Math.round(v / step) * step : Math.round(v);
}

export function clampWaitingZonePosition(
  layout: CustomRoomLayout,
  x: number,
  topY: number,
  snapStep = 0,
  customContour?: ContourPolygon | null
): { x: number; topY: number } {
  const ext = getContourAwareExtents(layout, customContour);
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
  snapStep = 0,
  customContour?: ContourPolygon | null
): { x: number; y: number } {
  const ext = getContourAwareExtents(layout, customContour);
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
  snapStep = 0,
  customContour?: ContourPolygon | null
): RoomPoint {
  const ext = getContourAwareExtents(layout, customContour);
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
  nextHeight: number,
  nextOffsets?: { offsetX?: number; offsetY?: number }
): CustomRoomLayout {
  const prevExt = getCustomRoomCanonicalExtents(layout);
  const clampedW = clampVal(Math.round(nextWidth), ROOM_WIDTH_MIN, ROOM_WIDTH_MAX);
  const clampedH = clampVal(Math.round(nextHeight), ROOM_HEIGHT_MIN, ROOM_HEIGHT_MAX);
  const draft: CustomRoomLayout = {
    ...layout,
    roomWidth: clampedW,
    roomHeight: clampedH,
    ...(nextOffsets?.offsetX !== undefined ? { offsetX: nextOffsets.offsetX } : {}),
    ...(nextOffsets?.offsetY !== undefined ? { offsetY: nextOffsets.offsetY } : {}),
  };
  const nextExt = getCustomRoomCanonicalExtents(draft);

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

  // Keep wall-mounted breaker panel attached if it sits flush along right or left wall
  const prevPanel = draft.stations.panel;
  if (prevExt.canonRightX - prevPanel.x <= 44) {
    nextStations.panel = {
      ...prevPanel,
      x: nextExt.canonRightX - (prevExt.canonRightX - prevPanel.x),
    };
  } else if (prevPanel.x - prevExt.canonLeftX <= 44) {
    nextStations.panel = {
      ...prevPanel,
      x: nextExt.canonLeftX + (prevPanel.x - prevExt.canonLeftX),
    };
  }

  // Keep entrance door attached to the front threshold if it sits along the front edge
  const prevDoor = draft.stations.door;
  if (prevExt.canonBotY - prevDoor.y <= 44) {
    nextStations.door = {
      ...prevDoor,
      y: nextExt.canonBotY - (prevExt.canonBotY - prevDoor.y),
    };
  }

  for (const id of ALL_EDITABLE_STATIONS) {
    nextStations[id] = clampStationPosition(
      draft,
      id,
      nextStations[id].x,
      nextStations[id].y,
      0
    );
  }

  let nextWallItems = draft.wallItems;
  if (draft.wallItems) {
    nextWallItems = {};
    for (const [itemId, item] of Object.entries(draft.wallItems)) {
      const clampedHeight =
        typeof item.height === 'number' ? clampVal(Math.round(item.height), 155, 385) : undefined;
      if (item.wall === 'back') {
        const pad = itemId.startsWith('window_3d_') ? 103 : 40;
        const minAlong = nextExt.canonLeftX + pad;
        const maxAlong = Math.max(minAlong, nextExt.canonRightX - pad);
        nextWallItems[itemId] = {
          ...item,
          ...(typeof item.along === 'number'
            ? { along: clampVal(Math.round(item.along), minAlong, maxAlong) }
            : {}),
          ...(clampedHeight !== undefined ? { height: clampedHeight } : {}),
        };
      } else {
        const pad = itemId.includes('_plaque_') ? 95 : 60;
        const minAlong = nextExt.canonTopY + pad;
        const maxAlong = Math.max(minAlong, nextExt.canonBotY - pad);
        nextWallItems[itemId] = {
          ...item,
          ...(typeof item.along === 'number'
            ? { along: clampVal(Math.round(item.along), minAlong, maxAlong) }
            : {}),
          ...(clampedHeight !== undefined ? { height: clampedHeight } : {}),
        };
      }
    }
  }

  return {
    ...draft,
    waitingZone: { ...draft.waitingZone, x: nextWaiting.x, topY: nextWaiting.topY },
    kitchenZone: { ...draft.kitchenZone, x: nextKitchen.x, y: nextKitchen.y },
    stations: nextStations,
    ...(nextWallItems ? { wallItems: nextWallItems } : {}),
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

  return resizeCustomRoomLayout(layout, nextW, nextH, {
    offsetX: nextOffsetX,
    offsetY: nextOffsetY,
  });
}
