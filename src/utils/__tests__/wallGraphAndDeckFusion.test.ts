import { describe, expect, it } from 'vitest';
import {
  deriveContourPerimeterWallPanels,
  solveWallGraph,
} from '../editor/wallGraphSolver';
import { computeDeckEdgeFusion } from '../editor/deckFusionSolver';
import {
  resolveCozyPropPlacement,
  resolveSmartDeckContext,
} from '../editor/cozyContextRules';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../../engine/floorTopology';
import {
  createDefaultRoomCustomizationExtra,
  RoomElevationZone,
  RoomWallPanel,
} from '../roomCustomizationTypes';
import { hydrateExtraFromRoomPresetV2, serializeRoomPresetV2 } from '../editor/roomPresetV2';
import { createDefaultCustomRoomLayout } from '../customRoomLayout';

describe('Milestone 5: Wall graph solver, auto-contour walls, partial-span deck fusion & stepped bridges', () => {
  it('solves L-corners, T-junctions, collinear seams, semantic kinds, and deduplicated corner pilasters', () => {
    const panels: RoomWallPanel[] = [
      // Back wall horizontal
      { id: 'w_back', x: 500, y: 200, length: 400, bottomY: 0, height: 320, thickness: 24, rotationY: 0 },
      // Left wall meeting w_back at (300, 200) -> L-corner
      { id: 'w_left', x: 300, y: 350, length: 300, bottomY: 0, height: 320, thickness: 24, rotationY: Math.PI / 2 },
      // Mid divider T-junction into w_back at (500, 200)
      { id: 'w_mid', x: 500, y: 320, length: 240, bottomY: 0, height: 112, thickness: 24, rotationY: Math.PI / 2 },
      // Collinear continuation to the right of w_back (starts at x=700)
      { id: 'w_ext', x: 800, y: 200, length: 200, bottomY: 0, height: 320, thickness: 24, rotationY: 0 },
      // Floating overhead lintel
      { id: 'w_lintel', x: 500, y: 600, length: 200, bottomY: 200, height: 80, thickness: 24, rotationY: 0 },
    ];

    const solved = solveWallGraph(panels);
    expect(solved.byId.w_back.suppressLeftCap).toBe(true);
    expect(solved.byId.w_back.suppressRightCap).toBe(true);
    expect(solved.byId.w_ext.suppressLeftCap).toBe(true);
    expect(solved.byId.w_ext.suppressRightCap).toBe(false);
    expect(solved.byId.w_back.uvOffsetX).not.toBe(0);
    expect(solved.byId.w_mid.semanticKind).toBe('HALF_WALL');
    expect(solved.byId.w_lintel.semanticKind).toBe('FLOATING_LINTEL');
    expect(solved.cornerPosts.length).toBeGreaterThanOrEqual(2);
    expect(solved.byId.w_back.joinedNeighborIds).toContain('w_left');
    expect(solved.byId.w_back.joinedNeighborIds).toContain('w_mid');
    expect(solved.byId.w_back.joinedNeighborIds).toContain('w_ext');
  });

  it('wraps sculpted L-shaped contours with autoContour perimeter walls while preserving interior walls', () => {
    const lContour: Array<[number, number]> = [
      [128, 128],
      [1024, 128],
      [1024, 384],
      [768, 384],
      [768, 768],
      [128, 768],
    ];
    const interior: RoomWallPanel = {
      id: 'wall_interior_1',
      x: 440,
      y: 440,
      length: 180,
      bottomY: 0,
      height: 220,
      thickness: 20,
      rotationY: 0,
    };

    const nextPanels = deriveContourPerimeterWallPanels(lContour, [interior], 'wall_w1_cream');
    const autoWalls = nextPanels.filter((w) => w.autoContour);
    const preserved = nextPanels.find((w) => w.id === 'wall_interior_1');

    expect(preserved).toEqual(interior);
    // 6-edge L-shape has 4 north/west/east walls and 2 south front edges kept open
    expect(autoWalls.length).toBe(4);
    expect(autoWalls.every((w) => w.wallMaterialId === 'wall_w1_cream')).toBe(true);
  });

  it('fuses partial-span deck overlaps cleanly without dropping overhang railing colliders', () => {
    const bigDeck: RoomElevationZone = {
      id: 'deck_big',
      label: 'Big',
      x: 500,
      y: 400,
      w: 200,
      d: 400, // y in [200, 600]
      elevation: 32,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    };
    const smallSide: RoomElevationZone = {
      id: 'deck_small',
      label: 'Small',
      x: 700,
      y: 300,
      w: 200,
      d: 200, // y in [200, 400] -> touches only top half of bigDeck's right edge!
      elevation: 32,
      hasSteps: false,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    };

    const fusion = computeDeckEdgeFusion(bigDeck, [bigDeck, smallSide]);
    expect(fusion.fullSuppress.right).toBe(false);
    expect(fusion.openEdgeIntervals.right).toEqual([{ a: 200, b: 400 }]);

    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones = [bigDeck, smallSide];
    const topo = buildFloorTopologyContext('STANDARD', extra);
    // Right edge of bigDeck (x=600) must have NO vertical seam collider in [200, 400],
    // while keeping the exposed vertical overhang railing in [400, 600]
    const verticalSeamObstacles = topo.solidObstacles.filter(
      (r) => r.right - r.left <= 14 && r.left <= 600 && r.right >= 600 && r.bottom > 200 && r.top < 600
    );
    expect(verticalSeamObstacles).toHaveLength(1);
    expect(verticalSeamObstacles[0].top).toBeCloseTo(400, 1);
    expect(verticalSeamObstacles[0].bottom).toBeCloseTo(600, 1);
  });

  it('auto-generates stepped bridge stairs between adjacent terraced decks and interpolates height', () => {
    const lowerDeck: RoomElevationZone = {
      id: 'deck_low',
      label: 'Lower Terrace',
      x: 420,
      y: 420,
      w: 200,
      d: 200,
      elevation: 28,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    };
    const upperDeck: RoomElevationZone = {
      id: 'deck_high',
      label: 'Upper Terrace',
      x: 620,
      y: 420,
      w: 200,
      d: 200,
      elevation: 92, // +64 above lowerDeck
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'STONE_TERRACE',
    };

    const highCtx = resolveSmartDeckContext(upperDeck, [lowerDeck, upperDeck]);
    expect(highCtx.bridgeStairs).toHaveLength(1);
    expect(highCtx.bridgeStairs[0].side).toBe('left');
    expect(highCtx.bridgeStairs[0].fromElev).toBe(28);
    expect(highCtx.bridgeStairs[0].toElev).toBe(92);

    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones = [lowerDeck, upperDeck];
    const topo = buildFloorTopologyContext('STANDARD', extra);
    // ZoneGraph connects deck_low -> deck_high directly via stair bridge portal
    const bridgePortal = topo.zoneGraph?.portals.find(
      (p) => p.fromZoneId === 'deck_low' && p.toZoneId === 'deck_high'
    );
    expect(bridgePortal).toBeTruthy();

    // Midpoint of bridge ramp interpolates smoothly between 28 and 92
    const midElev = getFloorElevationAt(504, 420, topo);
    expect(midElev).toBeGreaterThan(35);
    expect(midElev).toBeLessThan(88);
  });

  it('snaps props to custom interior walls, chains PARTITION screens, and migrates legacy rect v2 zones', () => {
    const extra = createDefaultRoomCustomizationExtra();
    extra.wallPanels = [
      { id: 'w_int', x: 640, y: 420, length: 240, bottomY: 0, height: 240, thickness: 24, rotationY: 0 },
    ];
    extra.customProps = [
      { id: 'part_1', kind: 'PARTITION', x: 500, y: 560, rotation: 0, scale: 1, surfaceElevationY: 0 },
    ];
    const topo = buildFloorTopologyContext('STANDARD', extra);

    const wallSnap = resolveCozyPropPlacement({
      kind: 'LOUNGE_SOFA',
      rawX: 640,
      rawY: 452,
      baseRotation: 1.2,
      topology: topo,
      snapGrid: false,
      wallPanels: extra.wallPanels,
      existingProps: extra.customProps,
    });
    expect(wallSnap.snappedWall).toBe('panel');
    expect(wallSnap.rotation).toBeCloseTo(0, 2);

    const chainSnap = resolveCozyPropPlacement({
      kind: 'PARTITION',
      rawX: 604, // within 28u of part_1.x + 112 = 612
      rawY: 564,
      baseRotation: 0.7,
      topology: topo,
      snapGrid: false,
      wallPanels: extra.wallPanels,
      existingProps: extra.customProps,
    });
    expect(chainSnap.chainedPropId).toBe('part_1');
    expect(chainSnap.x).toBe(612);
    expect(chainSnap.y).toBe(560);

    // v2 hydration migrates legacy rectangular wing zone into unified elevationZones
    const preset = serializeRoomPresetV2({
      roomSize: 'STANDARD',
      room: createDefaultCustomRoomLayout('STANDARD'),
      tables: [],
      extra: createDefaultRoomCustomizationExtra(),
    });
    preset.zones.push({
      id: 'legacy_mezz',
      label: 'Legacy Mezz',
      floorLevel: 1,
      elevationY: 64,
      bounds: { left: 200, right: 440, top: 200, bottom: 380 },
      contour: [
        [200, 200],
        [440, 200],
        [440, 380],
        [200, 380],
      ],
    });
    const hydrated = hydrateExtraFromRoomPresetV2(preset);
    expect(hydrated.elevationZones.some((z) => z.id === 'legacy_mezz' && z.elevation === 64)).toBe(true);
  });
});
