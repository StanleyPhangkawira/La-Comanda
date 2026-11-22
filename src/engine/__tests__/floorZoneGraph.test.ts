import { describe, expect, it } from 'vitest';
import {
  buildFloorTopologyContext,
  buildFloorZoneGraphFromTopology,
  computeMultiLevelPath,
  computeZonePortalObstacles,
  findConnectedPortalPath,
  findZoneAtPoint,
  getZoneGraphElevationAt,
} from '../floorTopology';
import { FloorZoneNode, ZonePortal } from '../topology/floorZoneGraphTypes';
import {
  autoJoinZonePortal,
  buildPaintedZoneFromDrag,
} from '../../components/diorama3d/editor/roomPaintDrag3D';

describe('floorZoneGraph & multiLevelPathfinder', () => {
  it('converts standard and experimental topologies losslessly into FloorZoneGraph', () => {
    const stdTopo = buildFloorTopologyContext('STANDARD', null, null, null, null);
    const stdGraph = buildFloorZoneGraphFromTopology(stdTopo);
    expect(stdGraph.rootZoneId).toBe('ground');
    expect(stdGraph.zones).toHaveLength(1);
    expect(stdGraph.portals).toHaveLength(0);

    const roofTopo = buildFloorTopologyContext('EXPANDED', null, 'rooftop', null, null);
    const roofGraph = buildFloorZoneGraphFromTopology(roofTopo);
    expect(roofGraph.zones.length).toBeGreaterThanOrEqual(1);
    expect(findZoneAtPoint(720, 440, roofGraph).id).toBeDefined();
  });

  it('routes across connected multi-floor zones via stair portals with smooth elevation interpolation', () => {
    const stdTopo = buildFloorTopologyContext('STANDARD', null, null, null, null);
    const mezz = buildPaintedZoneFromDrag(
      { x: 320, y: 180 },
      { x: 640, y: 340 },
      { floorLevel: 1, elevationY: 42, label: 'Upper Loft' }
    );
    const stair = autoJoinZonePortal({
      zone: mezz,
      neighborZoneId: 'ground',
      anchorTarget: { x: 480, y: 500 },
      portalKind: 'stair',
    });

    const graph = buildFloorZoneGraphFromTopology(stdTopo, [mezz], [stair]);
    expect(graph.zones).toHaveLength(2);
    expect(graph.portals).toHaveLength(1);

    const portalPath = findConnectedPortalPath(
      'ground',
      mezz.id,
      { x: 480, y: 600 },
      graph
    );
    expect(portalPath).toHaveLength(1);
    expect(portalPath[0].portal.id).toBe(stair.id);

    const path = computeMultiLevelPath({
      fromX: 480,
      fromY: 600,
      toX: 480,
      toY: 250,
      graph,
      slots: [],
      topology: stdTopo,
      toFloorLevel: 1,
    });

    expect(path.length).toBeGreaterThan(2);
    expect(path[0].elevationY).toBe(0);
    const last = path[path.length - 1];
    expect(last.zoneId).toBe(mezz.id);
    expect(last.elevationY).toBe(42);
    expect(
      getZoneGraphElevationAt(
        (stair.fromPoint.x + stair.toPoint.x) * 0.5,
        (stair.fromPoint.y + stair.toPoint.y) * 0.5,
        graph
      )
    ).toBeCloseTo(21, 1);
  });

  it('carves clean portal gaps out of auto-joined perimeter railing obstacles', () => {
    const zone: FloorZoneNode = {
      id: 'balcony',
      label: 'Balcony',
      floorLevel: 1,
      elevationY: 36,
      bounds: { left: 300, right: 620, top: 200, bottom: 360 },
      contour: [
        [300, 200],
        [620, 200],
        [620, 360],
        [300, 360],
      ],
      hasRailing: true,
      hasSteps: true,
    };
    const frontPortal: ZonePortal = {
      id: 'p_front',
      kind: 'stair',
      fromZoneId: 'ground',
      toZoneId: 'balcony',
      side: 'front',
      fromPoint: { x: 460, y: 408 },
      toPoint: { x: 460, y: 348 },
      width: 90,
      runLength: 48,
    };

    const obstacles = computeZonePortalObstacles([zone], [frontPortal]);
    // Front edge split around [415..505] -> 2 front segments + 1 back + 1 left + 1 right = 5 obstacles
    expect(obstacles.length).toBe(5);
    const blocksPortalCenter = obstacles.some(
      (r) => 460 >= r.left && 460 <= r.right && 360 >= r.top && 360 <= r.bottom
    );
    expect(blocksPortalCenter).toBe(false);
  });
});
