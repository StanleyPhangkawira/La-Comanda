import React, { createContext, useContext, useMemo } from 'react';
import type { CustomRoomLayout } from '../../../utils/customRoomLayout';
import type { RoomCustomizationExtra } from '../../../utils/roomCustomizationTypes';
import type { ActiveTopologyMeta, FloorTopologyContext } from '../../../engine/floorTopology';
import {
  buildFloorTopologyContext,
  DEFAULT_TOPOLOGY_META,
} from '../../../engine/floorTopology';
import { getFloorRoomLayoutCoords } from '../../floor/floorCoords';
import type { DioramaRoomShape, DioramaRoomSize, FloorProjectorDelegate } from './perspectiveTypes';
import { getRoomBounds } from './perspectiveTypes';
import {
  projectEllipsePathD,
  projectFloor,
  projectFloorAtHeight,
  projectPolygonPathD,
  projectQuadPoints,
  projectRoundedRectPathD,
  ProjectionOverrides,
  unprojectFloor,
  unprojectFloorAtHeight,
} from './perspectiveMath';
import { CanonicalTransform, projectSvgPathD } from './perspectiveSvgPathProjector';
import { buildUnifiedFloorPaths } from './perspectiveRoomGeometry';
import { createTableLocalProjector } from './perspectiveExtrusion';
import { getDioramaStationCoords } from '../scene/dioramaStationCoords';
import type { ProjectedPoint } from './perspectiveTypes';

export interface RoomProjectionEnv {
  projector: FloorProjectorDelegate | null;
  projectorVersion: number;
  customLayout: CustomRoomLayout | null;
  customizationExtra: RoomCustomizationExtra | null;
  topologyMeta: ActiveTopologyMeta | null;
  raycastPlaneAtClient?: ((clientX: number, clientY: number, elevationY: number) => { x: number; y: number } | null) | null;
  onUpdatePropTransform?: (
    propId: string,
    patch: { rotation?: number; scale?: number; surfaceElevationY?: number },
    coalesceUndo?: boolean
  ) => void;
  onUpdateStaircase?: (
    stairId: string,
    patch: { width?: number; run?: number; bottomY?: number; topY?: number; rotationY?: number },
    coalesceUndo?: boolean
  ) => void;
  onDragUndoGroupChange?: (active: boolean) => void;
}

export const DEFAULT_ROOM_PROJECTION_ENV: RoomProjectionEnv = {
  projector: null,
  projectorVersion: 0,
  customLayout: null,
  customizationExtra: null,
  topologyMeta: { ...DEFAULT_TOPOLOGY_META },
  raycastPlaneAtClient: null,
};

export function createRoomProjectionApi(
  partialEnv: Partial<RoomProjectionEnv> = {},
  hasProvider = false
) {
  const env: RoomProjectionEnv = {
    projector: partialEnv.projector ?? null,
    projectorVersion: partialEnv.projectorVersion ?? 0,
    customLayout: partialEnv.customLayout ?? null,
    customizationExtra: partialEnv.customizationExtra ?? null,
    topologyMeta: partialEnv.topologyMeta ?? DEFAULT_TOPOLOGY_META,
    raycastPlaneAtClient: partialEnv.raycastPlaneAtClient ?? null,
    onUpdatePropTransform: partialEnv.onUpdatePropTransform,
    onDragUndoGroupChange: partialEnv.onDragUndoGroupChange,
  };
  const overrides: ProjectionOverrides | undefined = hasProvider
    ? {
        projector: env.projector,
        customLayout: env.customLayout,
      }
    : undefined;
  const customLayoutArg = hasProvider ? env.customLayout : undefined;
  const topologyCache = new Map<DioramaRoomSize, FloorTopologyContext>();

  return {
    hasProvider,
    env,
    overrides,
    getRoomBounds: (roomSize: DioramaRoomSize) => getRoomBounds(roomSize, customLayoutArg),
    projectFloor: (x: number, y: number, roomSize: DioramaRoomSize = 'STANDARD') =>
      projectFloor(x, y, roomSize, overrides),
    projectFloorAtHeight: (
      x: number,
      y: number,
      elevY: number,
      roomSize: DioramaRoomSize = 'STANDARD'
    ) => projectFloorAtHeight(x, y, elevY, roomSize, overrides),
    unprojectFloor: (svgX: number, svgY: number, roomSize: DioramaRoomSize = 'STANDARD') =>
      unprojectFloor(svgX, svgY, roomSize, overrides),
    unprojectFloorAtHeight: (
      svgX: number,
      svgY: number,
      elevY: number,
      roomSize: DioramaRoomSize = 'STANDARD'
    ) => unprojectFloorAtHeight(svgX, svgY, elevY, roomSize, overrides),
    raycastPlaneAtClient: (clientX: number, clientY: number, elevationY: number) =>
      env.raycastPlaneAtClient?.(clientX, clientY, elevationY) ?? null,
    projectQuadPoints: (
      corners: Array<[number, number]>,
      roomSize: DioramaRoomSize = 'STANDARD'
    ) => projectQuadPoints(corners, roomSize, overrides),
    projectPolygonPathD: (
      points: Array<[number, number]>,
      roomSize: DioramaRoomSize = 'STANDARD',
      closed = true
    ) => projectPolygonPathD(points, roomSize, closed, overrides),
    projectEllipsePathD: (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      roomSize: DioramaRoomSize = 'STANDARD',
      segments = 32
    ) => projectEllipsePathD(cx, cy, rx, ry, roomSize, segments, overrides),
    projectRoundedRectPathD: (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      roomSize: DioramaRoomSize = 'STANDARD'
    ) => projectRoundedRectPathD(x, y, w, h, r, roomSize, overrides),
    projectSvgPathD: (
      d: string,
      roomSize: DioramaRoomSize = 'STANDARD',
      transform?: CanonicalTransform,
      curveSteps = 7
    ) => projectSvgPathD(d, roomSize, transform, curveSteps, overrides),
    buildUnifiedFloorPaths: (shape: DioramaRoomShape, roomSize: DioramaRoomSize) =>
      buildUnifiedFloorPaths(shape, roomSize, overrides),
    createTableLocalProjector: (
      slotX: number,
      slotY: number,
      anchor: ProjectedPoint,
      roomSize: DioramaRoomSize
    ) => createTableLocalProjector(slotX, slotY, anchor, roomSize, overrides),
    getDioramaStationCoords: (roomSize: DioramaRoomSize) =>
      getDioramaStationCoords(roomSize, customLayoutArg),
    getFloorRoomLayoutCoords: (roomSize: DioramaRoomSize = 'STANDARD', isMobile = false) =>
      getFloorRoomLayoutCoords(roomSize, isMobile, customLayoutArg),
    buildTopologyContext: (roomSize: DioramaRoomSize = 'STANDARD'): FloorTopologyContext => {
      const cached = topologyCache.get(roomSize);
      if (cached) return cached;
      const built = hasProvider
        ? buildFloorTopologyContext(
            roomSize,
            env.customizationExtra,
            undefined,
            undefined,
            env.customLayout,
            env.topologyMeta
          )
        : buildFloorTopologyContext(roomSize);
      topologyCache.set(roomSize, built);
      return built;
    },
  };
}

export type RoomProjectionApi = ReturnType<typeof createRoomProjectionApi>;

const DEFAULT_API = createRoomProjectionApi(DEFAULT_ROOM_PROJECTION_ENV, false);

export const RoomProjectionContext = createContext<RoomProjectionApi>(DEFAULT_API);

export const RoomProjectionProvider: React.FC<{
  env: Partial<RoomProjectionEnv>;
  children: React.ReactNode;
}> = ({ env, children }) => {
  const api = useMemo(
    () => createRoomProjectionApi(env, true),
    [
      env.projector,
      env.projectorVersion,
      env.customLayout,
      env.customizationExtra,
      env.topologyMeta?.roomShape,
      env.topologyMeta?.experimentalWorldId,
    ]
  );
  return <RoomProjectionContext.Provider value={api}>{children}</RoomProjectionContext.Provider>;
};

export function useRoomProjection(): RoomProjectionApi {
  return useContext(RoomProjectionContext);
}
