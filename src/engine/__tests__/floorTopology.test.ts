import { describe, expect, it } from 'vitest';
import { buildFloorTopologyContext, getFloorElevationAt } from '../floorTopology';
import { computeOrthogonalPath, resolveWalkableFloorPoint } from '../floorPathfinding';
import { createDefaultRoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import { TableSlot } from '../../types/game';

const emptySlots: TableSlot[] = [];

describe('floorTopology & floorPathfinding', () => {
  it('enforces L_LOUNGE custom room contour walkability boundaries', () => {
    const extra = createDefaultRoomCustomizationExtra();
    extra.roomShape = 'L_LOUNGE';
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'L_LOUNGE');

    const wingPt = resolveWalkableFloorPoint(600, 740, emptySlots, [], 'STANDARD', false, topo);
    expect(wingPt).toEqual({ x: 600, y: 740 });

    const outPt = resolveWalkableFloorPoint(140, 820, emptySlots, [], 'STANDARD', false, topo);
    expect(outPt).toBeNull();
  });

  it('interpolates elevation across stair portals and routes onto railed raised decks via stairs', () => {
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
    expect(getFloorElevationAt(520, 260, topo)).toBe(36);
    expect(getFloorElevationAt(520, 600, topo)).toBe(0);

    const midStairElev = getFloorElevationAt(520, 350 + 24, topo);
    expect(midStairElev).toBeGreaterThan(5);
    expect(midStairElev).toBeLessThan(35);

    const path = computeOrthogonalPath(260, 260, 520, 260, emptySlots, [], 'STANDARD', false, topo);
    expect(path.length).toBeGreaterThanOrEqual(2);
    expect(path.some((wp) => wp.y >= 340)).toBe(true);
  });

  it('keeps RUG props walkable while blocking PARTITION props', () => {
    const extra = createDefaultRoomCustomizationExtra();
    extra.customProps = [
      { id: 'rug-1', kind: 'RUG', x: 500, y: 460, rotation: 0, scale: 1 },
      { id: 'div-1', kind: 'PARTITION', x: 720, y: 460, rotation: 0, scale: 1 },
    ];
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');

    const rugDest = resolveWalkableFloorPoint(500, 460, emptySlots, [], 'STANDARD', false, topo);
    expect(rugDest).toEqual({ x: 500, y: 460 });

    const divDest = resolveWalkableFloorPoint(720, 460, emptySlots, [], 'STANDARD', false, topo);
    expect(
      !divDest || Math.abs(divDest.x - 720) > 40 || Math.abs(divDest.y - 460) > 12
    ).toBe(true);
  });

  it('produces valid multi-tier topologies and reachable paths in all 5 experimental worlds', () => {
    for (const expId of ['underwater', 'streetside', 'rooftop', 'neon', 'futuristic'] as const) {
      const topo = buildFloorTopologyContext('STANDARD', null, expId, null);
      expect(topo.tiers.length).toBeGreaterThanOrEqual(1);
      const tier = topo.tiers[0];
      expect(getFloorElevationAt(tier.x, tier.y, topo)).toBe(tier.elevation);
      const path = computeOrthogonalPath(
        700,
        560,
        tier.x,
        tier.y,
        emptySlots,
        [],
        'STANDARD',
        false,
        topo
      );
      expect(path.length).toBeGreaterThanOrEqual(1);
    }
  });
});
