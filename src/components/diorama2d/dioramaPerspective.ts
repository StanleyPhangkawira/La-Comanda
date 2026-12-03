export {
  STANDARD_ROOM_BOUNDS,
  EXPANDED_ROOM_BOUNDS,
  getRoomBounds,
  DIORAMA_3D_ELEVATIONS,
} from './perspective/perspectiveTypes';
export type {
  DioramaRoomSize,
  DioramaRoomShape,
  DioramaLayoutMode,
  ProjectedPoint,
  RoomBoundsSpec,
  FloorProjectorDelegate,
} from './perspective/perspectiveTypes';

export {
  lerp,
  clamp,
  projectFloorAtHeight,
  projectFloor,
  unprojectFloor,
  projectQuadPoints,
  projectPolygonPathD,
  projectEllipsePathD,
  projectRoundedRectPathD,
} from './perspective/perspectiveMath';
export type { ProjectionOverrides } from './perspective/perspectiveMath';

export { projectSvgPathD } from './perspective/perspectiveSvgPathProjector';
export type { CanonicalTransform } from './perspective/perspectiveSvgPathProjector';

export {
  getUnifiedFloorCanonicalContour,
  buildUnifiedFloorPaths,
  getDioramaRoomOuterBounds,
} from './perspective/perspectiveRoomGeometry';
export type { DioramaRoomOuterBounds } from './perspective/perspectiveRoomGeometry';

export {
  createTableLocalProjector,
  ptsToSvgPathD,
  sampleProjectedRoundedRectPts,
} from './perspective/perspectiveExtrusion';
export type { LocalPerspectiveProjector } from './perspective/perspectiveExtrusion';
