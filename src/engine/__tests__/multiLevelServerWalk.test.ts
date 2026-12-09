import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildFloorTopologyContext,
  computeMultiLevelPath,
} from '../floorTopology';
import {
  computeServerWaypoints,
  createInitialServer,
} from '../floorSimHelpers';
import { stepServerAlongWaypoints } from '../floor/server/serverMovement';
import { resolveWalkableFloorPointAtElevation } from '../topology/stairPortalRouting';
import {
  createDefaultRoomCustomizationExtra,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import { createBlankTableSlot } from '../../utils/tableEditorLayout';
import { getShiftNumber } from '../../data/curriculum/worldScale';
import {
  buildWorld2CourtyardLoftExtra,
  hasWorld2CourtyardLoftForLevel,
} from '../world2CourtyardLoft';
import { buildInitialTableSlots, getLayoutForShiftNumber } from '../progression/shiftTableLayouts';
import { resolveTableSurfaceElevationY } from '../floorTopology';
import {
  applyOrbitPoseToCamera,
  canonToWorld3D,
} from '../../components/diorama3d/world1CameraMath';
import {
  raycastEditorSurfaceFromNdc,
  raycastGameplaySurfaceFromNdc,
} from '../../components/diorama3d/editor/surfaceRaycastSnap';
import { findFloorDropTarget } from '../../hooks/dragFeedbackHelpers';

function makeLoftExtra() {
  const loft: RoomElevationZone = {
    id: 'loft-1',
    label: 'Upper Loft',
    x: 520,
    y: 260,
    w: 320,
    d: 200,
    elevation: 480,
    hasSteps: true,
    hasRailing: true,
    materialStyle: 'WOOD_DECK',
    supportStyle: 'AUTO',
  };
  const extra = createDefaultRoomCustomizationExtra();
  extra.elevationZones = [loft];
  return { loft, extra };
}

describe('Milestone 4: Multi-level stair-climbing server pathfinding & loft clicking', () => {
  it('syncs StairPortal runLength with 3D stair geometry and routes ground <-> loft via stairs without jumping', () => {
    const { extra } = makeLoftExtra();
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');
    const portal = topo.tiers[0].stairPortals[0];
    // world1DeckMeshBuilder: h=480 -> steps=10, treadDepth=18 -> runLen=180
    expect(portal.runLength).toBe(180);

    // Ground -> Loft (0 -> 480)
    const upWps = computeServerWaypoints(300, 600, 520, 260, [], [], 'STANDARD', false, topo, 0, 480);
    expect(upWps.length).toBeGreaterThanOrEqual(5);
    expect(upWps[0].elevationY).toBe(0);
    const lastUp = upWps[upWps.length - 1];
    expect(lastUp.x).toBe(520);
    expect(lastUp.y).toBe(260);
    expect(lastUp.elevationY).toBe(480);

    // Every intermediate elevation step must be monotonic and accompanied by horizontal stair travel
    for (let i = 1; i < upWps.length; i++) {
      const prev = upWps[i - 1];
      const curr = upWps[i];
      expect(curr.elevationY ?? 0).toBeGreaterThanOrEqual(prev.elevationY ?? 0);
      if (Math.abs((curr.elevationY ?? 0) - (prev.elevationY ?? 0)) > 1) {
        expect(Math.hypot(curr.x - prev.x, curr.y - prev.y)).toBeGreaterThan(1);
      }
    }

    // Loft -> Ground (480 -> 0)
    const downWps = computeServerWaypoints(520, 260, 300, 600, [], [], 'STANDARD', false, topo, 480, 0);
    expect(downWps.length).toBeGreaterThanOrEqual(5);
    expect(downWps[0].elevationY).toBe(480);
    const lastDown = downWps[downWps.length - 1];
    expect(lastDown.x).toBe(300);
    expect(lastDown.y).toBe(600);
    expect(lastDown.elevationY).toBe(0);
    for (let i = 1; i < downWps.length; i++) {
      expect(downWps[i].elevationY ?? 0).toBeLessThanOrEqual(downWps[i - 1].elevationY ?? 0);
    }
  });

  it('keeps ground walks under a loft overhang at elevationY=0 and isolates obstacles by elevation', () => {
    const { extra } = makeLoftExtra();
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');

    // Loft table directly above ground walk corridor (420, 260) -> (620, 260)
    const loftTable = { ...createBlankTableSlot(0, 4, 520, 260), surfaceElevationY: 480 };
    const groundTable = { ...createBlankTableSlot(1, 4, 520, 260), surfaceElevationY: 0 };

    const groundUnderOverhang = computeServerWaypoints(
      420,
      260,
      620,
      260,
      [loftTable],
      [],
      'STANDARD',
      false,
      topo,
      0,
      0
    );
    expect(groundUnderOverhang.length).toBeGreaterThanOrEqual(1);
    for (const wp of groundUnderOverhang) {
      expect(wp.elevationY).toBe(0);
    }
    // Should walk straight across without detouring around the 480-elevated loft table
    expect(groundUnderOverhang).toHaveLength(1);

    // Elevation-aware click resolution ignores tables on other levels
    const resolvedGround = resolveWalkableFloorPointAtElevation(
      520,
      260,
      [loftTable],
      [],
      'STANDARD',
      false,
      topo,
      0
    );
    expect(resolvedGround).toEqual({ x: 520, y: 260, elevationY: 0 });

    const resolvedLoft = resolveWalkableFloorPointAtElevation(
      520,
      260,
      [groundTable],
      [],
      'STANDARD',
      false,
      topo,
      480
    );
    expect(resolvedLoft).toEqual({ x: 520, y: 260, elevationY: 480 });
  });

  it('handles mid-climb stair interruption smoothly without teleporting', () => {
    const { extra } = makeLoftExtra();
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');
    const graph = topo.zoneGraph!;
    const portal = graph.portals[0];
    const midX = (portal.fromPoint.x + portal.toPoint.x) * 0.5;
    const midY = (portal.fromPoint.y + portal.toPoint.y) * 0.5;

    // Redirected back to ground while halfway up stairs (elev = 240 -> 0)
    const abortToGround = computeMultiLevelPath({
      fromX: midX,
      fromY: midY,
      toX: 300,
      toY: 600,
      graph,
      slots: [],
      topology: topo,
      fromElevationY: 240,
      toElevationY: 0,
    });
    expect(abortToGround.length).toBeGreaterThanOrEqual(3);
    expect(abortToGround[0].elevationY).toBeLessThan(240);
    expect(abortToGround[0].elevationY).toBeGreaterThan(0);
    const groundReachedIdx = abortToGround.findIndex((wp) => wp.elevationY === 0);
    expect(groundReachedIdx).toBeGreaterThanOrEqual(1);
    expect(abortToGround[abortToGround.length - 1]).toMatchObject({ x: 300, y: 600, elevationY: 0 });

    // Redirected to loft while halfway up stairs (elev = 240 -> 480)
    const finishToLoft = computeMultiLevelPath({
      fromX: midX,
      fromY: midY,
      toX: 560,
      toY: 240,
      graph,
      slots: [],
      topology: topo,
      fromElevationY: 240,
      toElevationY: 480,
    });
    expect(finishToLoft.length).toBeGreaterThanOrEqual(3);
    expect(finishToLoft[0].elevationY).toBeGreaterThan(240);
    expect(finishToLoft[finishToLoft.length - 1]).toMatchObject({ x: 560, y: 240, elevationY: 480 });
  });

  it('linearly interpolates server.elevationY across frames in stepServerAlongWaypoints', () => {
    const { extra } = makeLoftExtra();
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');
    const server = createInitialServer('STANDARD');
    server.x = 300;
    server.y = 600;
    server.elevationY = 0;
    server.waypoints = computeServerWaypoints(300, 600, 520, 260, [], [], 'STANDARD', false, topo, 0, 480);

    const elevSamples: number[] = [server.elevationY];
    let guard = 0;
    while (guard++ < 600) {
      const arrived = stepServerAlongWaypoints(server, 1 / 60);
      elevSamples.push(server.elevationY);
      if (arrived) break;
    }

    expect(server.x).toBe(520);
    expect(server.y).toBe(260);
    expect(server.elevationY).toBe(480);
    const midSamples = elevSamples.filter((e) => e > 10 && e < 470);
    expect(midSamples.length).toBeGreaterThanOrEqual(5);

    // Bounded per-frame elevation delta (no single-frame vertical jump)
    for (let i = 1; i < elevSamples.length; i++) {
      expect(elevSamples[i]).toBeGreaterThanOrEqual(elevSamples[i - 1] - 1e-6);
      expect(elevSamples[i] - elevSamples[i - 1]).toBeLessThan(60);
    }
  });

  it('raycasts loft top at elevationY=480 without wall-snap and keeps ground under overhang at elevationY=0', () => {
    const cam = new THREE.PerspectiveCamera(35, 16 / 9, 10, 8000);
    applyOrbitPoseToCamera(cam, 1280, 720);
    cam.updateMatrixWorld(true);

    const { extra } = makeLoftExtra();
    extra.elevationZones.push({
      id: 'pit-1',
      label: 'Sunken Lounge',
      x: 900,
      y: 480,
      w: 220,
      d: 160,
      elevation: -32,
      hasSteps: true,
      hasRailing: false,
      materialStyle: 'STONE_TERRACE',
    });
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');

    // 1. Clicking near the top-left of the loft (elevation 480) hits 480 without editor wall-snapping
    const [loftWx, , loftWz] = canonToWorld3D(376, 174, 0);
    const loftNdc = new THREE.Vector3(loftWx, 480, loftWz).project(cam);
    const loftHit = raycastGameplaySurfaceFromNdc({
      ndcX: loftNdc.x,
      ndcY: loftNdc.y,
      camera: cam,
      topology: topo,
    });
    expect(loftHit?.kind).toBe('elevated');
    expect(loftHit?.elevationY).toBe(480);
    expect(loftHit?.canonX).toBeCloseTo(376, 1);
    expect(loftHit?.canonY).toBeCloseTo(174, 1);

    // 2. Clicking ground underneath the loft front overhang (520, 340, y=0) stays at elevationY=0
    const [underWx, , underWz] = canonToWorld3D(520, 340, 0);
    const underNdc = new THREE.Vector3(underWx, 0, underWz).project(cam);
    const underHit = raycastGameplaySurfaceFromNdc({
      ndcX: underNdc.x,
      ndcY: underNdc.y,
      camera: cam,
      topology: topo,
    });
    expect(underHit?.kind).toBe('floor');
    expect(underHit?.elevationY).toBe(0);

    // Editor fallback also respects elevationY=0 under overhang
    const editorUnderHit = raycastEditorSurfaceFromNdc({
      ndcX: underNdc.x,
      ndcY: underNdc.y,
      camera: cam,
      topology: topo,
      snapGrid: false,
    });
    expect(editorUnderHit?.elevationY).toBe(0);

    // 3. Sunken bay click hits elevationY=-32
    const [pitWx, , pitWz] = canonToWorld3D(900, 480, 0);
    const pitNdc = new THREE.Vector3(pitWx, -32, pitWz).project(cam);
    const pitHit = raycastGameplaySurfaceFromNdc({
      ndcX: pitNdc.x,
      ndcY: pitNdc.y,
      camera: cam,
      topology: topo,
    });
    expect(pitHit?.elevationY).toBe(-32);
  });

  it('filters drag-drop table hit-testing by surface elevation', () => {
    const groundTable = { ...createBlankTableSlot(0, 4, 520, 260), surfaceElevationY: 0 };
    const loftTable = { ...createBlankTableSlot(1, 4, 520, 260), surfaceElevationY: 480 };
    const packagingHit = { x: 605, y: 674, halfW: 82, halfH: 56 };
    const waitingHit = { x: 114, slotY: [184, 280], halfW: 88, halfH: 48 };

    const loftDrop = findFloorDropTarget(
      520,
      260,
      [groundTable, loftTable],
      [],
      false,
      packagingHit,
      waitingHit,
      480
    );
    expect(loftDrop).toEqual({ kind: 'TABLE', slot: loftTable });

    const groundDrop = findFloorDropTarget(
      520,
      260,
      [groundTable, loftTable],
      [],
      false,
      packagingHit,
      waitingHit,
      0
    );
    expect(groundDrop).toEqual({ kind: 'TABLE', slot: groundTable });
  });

  it('keeps elevated loft routes strictly inside loft bounds when avoiding loft tables', () => {
    const { loft, extra } = makeLoftExtra();
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');
    const blockingLoftTable = { ...createBlankTableSlot(0, 4, 520, 260), surfaceElevationY: 480 };
    const wps = computeServerWaypoints(
      400,
      260,
      640,
      260,
      [blockingLoftTable],
      [],
      'STANDARD',
      false,
      topo,
      480,
      480
    );
    expect(wps.length).toBeGreaterThanOrEqual(2);
    for (const wp of wps) {
      expect(wp.elevationY).toBe(480);
      expect(wp.x).toBeGreaterThanOrEqual(loft.x - loft.w * 0.5);
      expect(wp.x).toBeLessThanOrEqual(loft.x + loft.w * 0.5);
      expect(wp.y).toBeGreaterThanOrEqual(loft.y - loft.d * 0.5);
      expect(wp.y).toBeLessThanOrEqual(loft.y + loft.d * 0.5);
    }
  });

  it('activates World 2 Patio Andaluz courtyard walls, wrap-around loft, and accessible stairs strictly on Shifts 2-18..2-32', () => {
    const shift2_17 = getShiftNumber(2, 17);
    const shift2_18 = getShiftNumber(2, 18);
    const shift2_25 = getShiftNumber(2, 25);
    const shift2_32 = getShiftNumber(2, 32);
    const shift3_1 = getShiftNumber(3, 1);

    expect(hasWorld2CourtyardLoftForLevel(shift2_17)).toBe(false);
    expect(hasWorld2CourtyardLoftForLevel(shift2_18)).toBe(true);
    expect(hasWorld2CourtyardLoftForLevel(shift2_32)).toBe(true);
    expect(hasWorld2CourtyardLoftForLevel(shift3_1)).toBe(false);
    expect(hasWorld2CourtyardLoftForLevel(shift2_18, true)).toBe(false); // custom session

    const extra = buildWorld2CourtyardLoftExtra(shift2_18);
    expect(extra).not.toBeNull();
    expect(extra!.wallPanels?.length).toBe(3);
    expect(extra!.staircases?.length).toBe(2);

    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');
    expect(topo.tiers.length).toBeGreaterThanOrEqual(1);
    const loftTier = topo.tiers.find((t) => t.elevation === 108);
    expect(loftTier).toBeDefined();
    expect(loftTier!.stairPortals.length).toBeGreaterThanOrEqual(2);
    // Stair portals must sit on the actual staircase top landing (y≈272), not the outer U-shape bounding box (y=390)
    for (const sp of loftTier!.stairPortals) {
      expect(sp.y).toBeLessThan(290);
      expect(sp.y).toBeGreaterThan(255);
    }

    // Verify server walks 3x slower on stairs than on flat ground
    const flatServer = createInitialServer('STANDARD');
    flatServer.x = 500;
    flatServer.y = 400;
    flatServer.elevationY = 0;
    flatServer.waypoints = [{ x: 500, y: 300, elevationY: 0 }];
    stepServerAlongWaypoints(flatServer, 0.1);
    const flatDist = Math.abs(400 - flatServer.y);

    const stairServer = createInitialServer('STANDARD');
    stairServer.x = 500;
    stairServer.y = 368;
    stairServer.elevationY = 0;
    stairServer.waypoints = [{ x: 500, y: 272, elevationY: 108 }];
    stepServerAlongWaypoints(stairServer, 0.1);
    const stairDist = Math.abs(368 - stairServer.y);
    expect(stairDist).toBeCloseTo(flatDist / 3, 2);

    // Verify both 6-table (2-18) and 7-table (2-25) layouts route cleanly from Kitchen Pass (y=0) to every upper & lower table
    for (const shiftNum of [shift2_18, shift2_25]) {
      const slots = buildInitialTableSlots(getLayoutForShiftNumber(shiftNum), {
        levelNumber: shiftNum,
        roomSize: 'STANDARD',
      });
      const elevatedTables = slots.filter((s) => resolveTableSurfaceElevationY(s, topo) === 108);
      const groundTables = slots.filter((s) => resolveTableSurfaceElevationY(s, topo) === 0);
      expect(elevatedTables.length).toBe(3);
      expect(groundTables.length).toBe(slots.length - 3);

      for (const tbl of elevatedTables) {
        const wps = computeServerWaypoints(
          1124,
          390,
          tbl.x,
          tbl.y,
          slots,
          [],
          'STANDARD',
          false,
          topo,
          0,
          108
        );
        expect(wps.length).toBeGreaterThanOrEqual(3);
        expect(wps[wps.length - 1].elevationY).toBe(108);
      }
    }
  });
});
