import type { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import type { DioramaRoomSize } from '../../components/diorama2d/dioramaPerspective';
import type { ObstacleRect } from '../floorPathfinding';
import type { FloorZoneGraph } from './floorZoneGraphTypes';

export type ExperimentalWorldId =
  | 'underwater'
  | 'streetside'
  | 'rooftop'
  | 'neon'
  | 'futuristic';

export interface StairPortal {
  id: string;
  /** Center of the opening along the tier edge (canonical coords) */
  x: number;
  y: number;
  /** Direction the stairs extend outward from the tier edge */
  side: 'front' | 'back' | 'left' | 'right';
  /** Clear walkable opening width along the edge */
  width: number;
  /** Walkable ramp length outward from tier edge */
  runLength: number;
  /** Tier elevation at the top/inner edge */
  targetElevation: number;
}

export interface FloorTierZone {
  id: string;
  x: number;
  y: number;
  w: number;
  d: number;
  elevation: number;
  hasRailing: boolean;
  hasSteps: boolean;
  stairPortals: StairPortal[];
}

export interface FloorTopologyContext {
  roomSize: DioramaRoomSize;
  customLayout?: CustomRoomLayout | null;
  leftX: number;
  rightX: number;
  topY: number;
  botY: number;
  roomShape: CustomRoomShape;
  contour: Array<[number, number]>;
  tiers: FloorTierZone[];
  solidObstacles: ObstacleRect[];
  zoneGraph?: FloorZoneGraph;
}

export interface ActiveTopologyMeta {
  roomShape: CustomRoomShape;
  experimentalWorldId: ExperimentalWorldId | null;
}

export const DEFAULT_TOPOLOGY_META: ActiveTopologyMeta = {
  roomShape: 'RECT',
  experimentalWorldId: null,
};

let activeTopologyMeta: ActiveTopologyMeta = { ...DEFAULT_TOPOLOGY_META };

/**
 * @deprecated Legacy fallback shim retained only for frozen/static callers.
 * Active 3D/editor code should pass `topologyMeta` via `RoomProjectionEnv`.
 */
export function setActiveFloorTopologyMeta(
  roomShape: CustomRoomShape,
  experimentalWorldId: ExperimentalWorldId | null
): void {
  activeTopologyMeta = { roomShape, experimentalWorldId };
}

/**
 * @deprecated Legacy fallback shim retained only for frozen/static callers.
 */
export function getActiveFloorTopologyMeta(): ActiveTopologyMeta {
  return activeTopologyMeta;
}

export function isExperimentalWorldThemeId(
  id: string | null | undefined
): id is ExperimentalWorldId {
  return (
    id === 'underwater' ||
    id === 'streetside' ||
    id === 'rooftop' ||
    id === 'neon' ||
    id === 'futuristic'
  );
}

/**
 * Standard ray-casting point-in-polygon test in canonical floor coordinates.
 */
export function isPointInsidePolygon(
  x: number,
  y: number,
  poly: ReadonlyArray<[number, number]>
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersects =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}
