export type {
  ActiveTopologyMeta,
  ExperimentalWorldId,
  FloorTierZone,
  FloorTopologyContext,
  StairPortal,
} from './topology/topologyTypesAndMeta';

export {
  DEFAULT_TOPOLOGY_META,
  getActiveFloorTopologyMeta,
  isExperimentalWorldThemeId,
  isPointInsidePolygon,
  setActiveFloorTopologyMeta,
} from './topology/topologyTypesAndMeta';

export { getExperimentalWorldTopology } from './topology/experimentalWorldTopologies';

export {
  buildFloorTopologyContext,
  getFloorElevationAt,
  resolveTableSurfaceElevationY,
} from './topology/topologyElevationAndBuild';

export type {
  FloorZoneBounds,
  FloorZoneGraph,
  FloorZoneNode,
  MultiLevelWaypoint,
  ZoneEdgeSide,
  ZonePortal,
  ZonePortalKind,
} from './topology/floorZoneGraphTypes';

export {
  buildFloorZoneGraphFromTopology,
  computeZonePortalObstacles,
  findZoneAtPoint,
  getZoneGraphElevationAt,
  splitEdgeInterval,
} from './topology/floorZoneGraphBuilder';

export {
  computeMultiLevelPath,
  findConnectedPortalPath,
} from './topology/multiLevelPathfinder';
