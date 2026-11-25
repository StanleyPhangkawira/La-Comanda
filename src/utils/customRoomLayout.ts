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
  WORKSPACE_BUILD_BOUNDS,
} from './customRoomCore';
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
} from './customRoomCore';

export {
  STATION_META,
  ALL_EDITABLE_STATIONS,
  setActiveCustomRoomLayout,
  getActiveCustomRoomLayout,
  createDefaultCustomRoomLayout,
} from './roomLayout/stationMeta';

export {
  deriveKitchenGeometry,
  deriveWaitingSlotYs,
  deriveWaitingZoneRect,
} from './roomLayout/kitchenDerivedGeometry';
export type { CustomKitchenDerivedGeometry } from './roomLayout/kitchenDerivedGeometry';

export {
  buildRoomBoundsFromCustomLayout,
  buildStationObstaclesFromCustomLayout,
  buildFloorCoordsFromCustomLayout,
  buildDioramaStationCoordsFromCustomLayout,
} from './roomLayout/roomBoundsAndCoords';
export type { CustomRoomBoundsLike } from './roomLayout/roomBoundsAndCoords';

export {
  clampWaitingZonePosition,
  clampKitchenZonePosition,
  clampStationPosition,
  resizeCustomRoomLayout,
  resizeCustomRoomEdge,
} from './roomLayout/roomResizeAndClamps';

export {
  buildRoomTemplate,
  serializeCustomLevelJson,
  parseCustomLevelJson,
} from './roomLayout/roomTemplatesAndSerialization';
export type { RoomTemplateId } from './roomLayout/roomTemplatesAndSerialization';
