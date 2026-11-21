import assert from 'node:assert/strict';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../src/engine/floorTopology';
import {
  computeOrthogonalPath,
  resolveWalkableFloorPoint,
} from '../src/engine/floorPathfinding';
import { createDefaultRoomCustomizationExtra } from '../src/utils/roomCustomizationTypes';
import { TableSlot } from '../src/types/game';

const emptySlots: TableSlot[] = [];

// 1. L_LOUNGE contour keeps front-left wing inside & blocks outside stepped bay
{
  const extra = createDefaultRoomCustomizationExtra();
  extra.roomShape = 'L_LOUNGE';
  const topo = buildFloorTopologyContext('STANDARD', extra, null, 'L_LOUNGE');

  // Inside the extended front-right wing
  const wingPt = resolveWalkableFloorPoint(600, 740, emptySlots, [], 'STANDARD', false, topo);
  assert(wingPt && wingPt.x === 600 && wingPt.y === 740, 'Front-right L-wing should be walkable');

  // Outside the stepped left edge (beyond botY on the left leg)
  const outPt = resolveWalkableFloorPoint(140, 820, emptySlots, [], 'STANDARD', false, topo);
  assert(outPt === null, 'Point outside L_LOUNGE front-left edge should return null');
}

// 2. Multi-tier elevation zone routes strictly through stair portal
{
  const extra = createDefaultRoomCustomizationExtra();
  extra.elevationZones = [
    {
      id: 'vip-deck',
      label: 'VIP Deck',
      x: 520,
      y: 260,
      w: 280,
      d: 180,
      elevation: 36,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    },
  ];
  const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');
  assert.equal(getFloorElevationAt(520, 260, topo), 36, 'Center of tier should have elevation 36');
  assert.equal(getFloorElevationAt(520, 600, topo), 0, 'Main floor should have elevation 0');

  // Mid-stairs height should interpolate between 0 and 36
  const midStairElev = getFloorElevationAt(520, 350 + 24, topo);
  assert(
    midStairElev > 5 && midStairElev < 35,
    `Expected interpolated stair elevation between 5 and 35, got ${midStairElev}`
  );

  // Path from side of deck (260, 260) onto deck center (520, 260) MUST route via front stairs (around x=520, y=350)
  const path = computeOrthogonalPath(260, 260, 520, 260, emptySlots, [], 'STANDARD', false, topo);
  assert(path.length >= 2, 'Path onto railed deck should route around railing via stairs');
  const passesNearFrontStair = path.some((wp) => wp.y >= 340);
  assert(passesNearFrontStair, 'Expected path to route south to front stair entrance');
}

// 3. Custom props: PARTITION blocks walkability while RUG remains walkable
{
  const extra = createDefaultRoomCustomizationExtra();
  extra.customProps = [
    { id: 'rug-1', kind: 'RUG', x: 500, y: 460, rotation: 0, scale: 1 },
    { id: 'div-1', kind: 'PARTITION', x: 720, y: 460, rotation: 0, scale: 1 },
  ];
  const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');

  const rugDest = resolveWalkableFloorPoint(500, 460, emptySlots, [], 'STANDARD', false, topo);
  assert(rugDest && rugDest.x === 500 && rugDest.y === 460, 'Rug center must stay walkable');

  const divDest = resolveWalkableFloorPoint(720, 460, emptySlots, [], 'STANDARD', false, topo);
  assert(
    !divDest || Math.abs(divDest.x - 720) > 40 || Math.abs(divDest.y - 460) > 12,
    'Partition center must be blocked'
  );
}

// 4. All 5 Experimental Worlds produce valid multi-tier topologies & reachable stair paths
for (const expId of ['underwater', 'streetside', 'rooftop', 'neon', 'futuristic'] as const) {
  const topo = buildFloorTopologyContext('STANDARD', null, expId, null);
  assert(topo.tiers.length >= 1, `Expected >=1 tier in experimental world ${expId}`);
  const tier = topo.tiers[0];
  assert.equal(
    getFloorElevationAt(tier.x, tier.y, topo),
    tier.elevation,
    `Expected tier elevation ${tier.elevation} in ${expId}`
  );
  const path = computeOrthogonalPath(700, 560, tier.x, tier.y, emptySlots, [], 'STANDARD', false, topo);
  assert(path.length >= 1, `Expected valid path onto tier in ${expId}`);
}

console.log('Topology & multi-level pathfinding verification passed (all 4 suites).');
