import { describe, expect, it } from 'vitest';
import {
  snapDeckEdgeToNeighbors,
  snapDeckElevationTier,
  snapPointToPeerRhythm,
  snapWallEndpointToNeighbors,
} from '../editor/editorSmartSnap';
import type { RoomElevationZone, RoomWallPanel } from '../roomCustomizationTypes';

describe('editorSmartSnap — Structural Magnets, Tier Detents & Equal-Spacing Rhythm', () => {
  it('snaps deck height to magnetic architectural tiers and respects freeform override', () => {
    expect(snapDeckElevationTier(124, false)).toEqual({ elevation: 128, snappedTier: 128 });
    expect(snapDeckElevationTier(-20, false)).toEqual({ elevation: -24, snappedTier: -24 });
    expect(snapDeckElevationTier(61, false)).toEqual({ elevation: 64, snappedTier: 64 });
    expect(snapDeckElevationTier(124, true)).toEqual({ elevation: 124, snappedTier: null });
  });

  it('snaps deck edges flush to adjacent deck edges and room bounds', () => {
    const zones: RoomElevationZone[] = [
      {
        id: 'd1',
        label: 'A',
        x: 500,
        y: 400,
        w: 200,
        d: 160,
        elevation: 32,
        hasSteps: true,
        hasRailing: true,
        materialStyle: 'WOOD_DECK',
      },
    ];
    // d1 right edge is at 600; dragging another deck edge near 609 snaps flush to 600
    const res = snapDeckEdgeToNeighbors({
      zoneId: 'd2',
      axis: 'x',
      rawCoord: 609,
      zones,
    });
    expect(res).toEqual({ coord: 600, snapped: true });
  });

  it('snaps wall endpoints to neighboring wall corners and T-junction faces', () => {
    const walls: RoomWallPanel[] = [
      {
        id: 'w1',
        x: 500,
        y: 200,
        length: 300,
        bottomY: 0,
        height: 400,
        thickness: 24,
        rotationY: 0,
      },
    ];
    // w1 endpoints are (350, 200) and (650, 200)
    const corner = snapWallEndpointToNeighbors({
      ignoreWallId: 'w2',
      rawX: 658,
      rawY: 206,
      wallPanels: walls,
    });
    expect(corner.snappedKind).toBe('CORNER');
    expect(corner.x).toBe(650);
    expect(corner.y).toBe(200);
    expect(corner.partnerWallId).toBe('w1');

    // Near mid-span of w1 -> T_JOINT
    const tJoint = snapWallEndpointToNeighbors({
      ignoreWallId: 'w2',
      rawX: 505,
      rawY: 212,
      wallPanels: walls,
    });
    expect(tJoint.snappedKind).toBe('T_JOINT');
    expect(tJoint.y).toBe(200);
  });

  it('snaps tables/props to equal-spacing row & column rhythm (A—B—[C])', () => {
    const peers = [
      { x: 300, y: 400 },
      { x: 500, y: 400 },
    ];
    // Expected equal-spacing next X is 700; dragging to 707 aligns Y=400 and snaps X=700!
    const res = snapPointToPeerRhythm({ rawX: 707, rawY: 404, peers, threshold: 14 });
    expect(res.snapY).toBe(400);
    expect(res.snapX).toBe(700);
    expect(res.rhythmSnapped).toBe(true);
  });
});
