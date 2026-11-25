import type { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import type { DioramaRoomSize } from '../../components/diorama2d/dioramaPerspective';
import {
  FloorRoomSize,
  getFloorRoomLayoutCoords,
} from '../../components/floor/floorCoords';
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
  /** Optional lower elevation at the outer edge (for stepped deck-to-deck bridges, defaults to 0) */
  fromElevation?: number;
  /** Optional source zone ID for deck-to-deck bridge portals (defaults to ground rootZoneId) */
  fromZoneId?: string;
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
  /** True when high loft deck uses open columns/beams so ground-floor actors walk underneath. */
  walkableUnderneath?: boolean;
  /** Optional custom polygon contour when upper floor was sculpted into L/U/custom shapes. */
  contour?: Array<[number, number]>;
  /** Edges whose railings are suppressed (auto-joined same-height neighbors or touching walls). */
  suppressedRailingEdges?: {
    front?: boolean;
    back?: boolean;
    left?: boolean;
    right?: boolean;
  };
  /** Optional partial open intervals per edge (used by partial-span deck fusion). */
  openEdgeIntervals?: {
    front?: Array<{ a: number; b: number }>;
    back?: Array<{ a: number; b: number }>;
    left?: Array<{ a: number; b: number }>;
    right?: Array<{ a: number; b: number }>;
  };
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
  poly: ReadonlyArray<readonly [number, number]>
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

export function getEffectiveFloorWalkBounds(
  roomSize: FloorRoomSize,
  topology?: FloorTopologyContext
) {
  const room = getFloorRoomLayoutCoords(roomSize, false, topology?.customLayout);
  const hasSculptedContour = Boolean(
    topology && topology.contour.length >= 4 && (topology.customLayout || topology.contour.length > 4)
  );
  if (!hasSculptedContour || !topology) {
    return {
      walkMinX: room.walkMinX,
      walkMaxX: room.walkMaxX,
      walkMinY: room.walkMinY,
      walkMaxY: room.walkMaxY,
      clickMinX: room.floorClickMinX,
      clickMaxX: room.floorClickMaxX,
      clickMinY: room.floorClickMinY,
      clickMaxY: room.floorClickMaxY,
      enforcePolygon: Boolean(topology && topology.roomShape !== 'RECT'),
    };
  }
  return {
    walkMinX: Math.min(room.walkMinX, topology.leftX + 26),
    walkMaxX: Math.max(room.walkMaxX, topology.rightX - 26),
    walkMinY: Math.min(room.walkMinY, topology.topY + 14),
    walkMaxY: Math.max(room.walkMaxY, topology.botY - 18),
    clickMinX: Math.min(room.floorClickMinX, topology.leftX + 10),
    clickMaxX: Math.max(room.floorClickMaxX, topology.rightX - 10),
    clickMinY: Math.min(room.floorClickMinY, topology.topY + 6),
    clickMaxY: Math.max(room.floorClickMaxY, topology.botY - 8),
    enforcePolygon: topology.roomShape !== 'RECT' || topology.contour.length > 4,
  };
}
