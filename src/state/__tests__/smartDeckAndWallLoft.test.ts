import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildFloorTopologyContext,
  getFloorElevationAt,
} from '../../engine/floorTopology';
import {
  resolveCozyPropPlacement,
  resolveSmartDeckContext,
} from '../../utils/editor/cozyContextRules';
import {
  createDefaultRoomCustomizationExtra,
  DECK_ELEVATION_MAX,
  RoomElevationZone,
} from '../../utils/roomCustomizationTypes';
import { raycastRoomWallFromNdc } from '../../components/diorama3d/editor/threeEditorRaycaster';
import { computeLiveDeckDragRect } from '../../components/diorama3d/editor/editorDragSessionTypes';
import {
  applyOrbitPoseToCamera,
  canonToWorld3D,
  WORLD1_WALL_H,
} from '../../components/diorama3d/world1CameraMath';

describe('Smart Deck Context & Walkable High Lofts (Phases A & B)', () => {
  const roomBounds = { leftX: 12, rightX: 1428, topY: 74, botY: 798 };

  it('adapts support style, wall railings, wall brackets, and walkable-underneath across height tiers', () => {
    const lowStage: RoomElevationZone = {
      id: 'stage_1',
      label: 'Stage',
      x: 700,
      y: 420,
      w: 220,
      d: 150,
      elevation: 28,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
      supportStyle: 'AUTO',
    };
    const stageCtx = resolveSmartDeckContext(lowStage, [lowStage], roomBounds);
    expect(stageCtx.tierState).toBe('STAGE');
    expect(stageCtx.resolvedSupport).toBe('SOLID');
    expect(stageCtx.walkableUnderneath).toBe(false);
    expect(stageCtx.stairSide).toBe('front');

    // High loft above windows (Y=480) flush against back wall
    const highLoft: RoomElevationZone = {
      id: 'loft_1',
      label: 'Loft Floor',
      x: 700,
      y: 164, // top = 164 - 80 = 84 <= topY(74) + 28
      w: 320,
      d: 160,
      elevation: 480,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
      supportStyle: 'AUTO',
    };
    const loftCtx = resolveSmartDeckContext(highLoft, [highLoft], roomBounds);
    expect(loftCtx.tierState).toBe('LOFT');
    expect(loftCtx.resolvedSupport).toBe('SUPPORTS');
    expect(loftCtx.walkableUnderneath).toBe(true);
    expect(loftCtx.touchingWalls.back).toBe(true);
    expect(loftCtx.suppressBackRailing).toBe(true);
    expect(loftCtx.hasWallBrackets).toBe(true);

    // Manual SOLID override disables walkableUnderneath
    const solidLoft = resolveSmartDeckContext(
      { ...highLoft, supportStyle: 'SOLID' },
      [highLoft],
      roomBounds
    );
    expect(solidLoft.resolvedSupport).toBe('SOLID');
    expect(solidLoft.walkableUnderneath).toBe(false);
  });

  it('keeps ground floor walkable underneath high supported lofts while letting props stack at Y=480+', () => {
    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones = [
      {
        id: 'loft_upper',
        label: 'Loft Floor',
        x: 700,
        y: 260,
        w: 300,
        d: 180,
        elevation: 480,
        hasSteps: true,
        hasRailing: true,
        materialStyle: 'WOOD_DECK',
        supportStyle: 'AUTO',
      },
    ];
    const topo = buildFloorTopologyContext('STANDARD', extra);

    // Ground-floor actors stay at y=0 and have ZERO perimeter blocking walls under the loft
    expect(topo.solidObstacles).toHaveLength(0);
    expect(getFloorElevationAt(700, 260, topo)).toBe(0);

    // Decorating on top of the loft resolves elevationY = 480 (above back windows Y=456)
    expect(getFloorElevationAt(700, 260, topo, true)).toBe(480);
    const propHit = resolveCozyPropPlacement({
      kind: 'PLANTER',
      rawX: 700,
      rawY: 260,
      baseRotation: 0,
      topology: topo,
      snapGrid: false,
    });
    expect(propHit.elevationY).toBe(480);
  });

  it('raycasts the back wall above the windows and extrudes a wall-anchored loft rect live', () => {
    const cam = new THREE.PerspectiveCamera(35, 16 / 9, 10, 8000);
    applyOrbitPoseToCamera(cam, 1280, 720);
    cam.updateMatrixWorld(true);

    const roomGrp = new THREE.Group();
    const [cx, , backWz] = canonToWorld3D(720, 74, 0);
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(1416, WORLD1_WALL_H),
      new THREE.MeshBasicMaterial()
    );
    backWall.name = 'room_back_wall';
    backWall.position.set(cx, WORLD1_WALL_H * 0.5, backWz);
    roomGrp.add(backWall);
    roomGrp.updateMatrixWorld(true);

    // Project a point slightly above the windows (Y = 480) on the back wall
    const wallPt = new THREE.Vector3(cx, 480, backWz).project(cam);
    const hit = raycastRoomWallFromNdc({
      ndcX: wallPt.x,
      ndcY: wallPt.y,
      camera: cam,
      roomGroup: roomGrp,
    });
    expect(hit).not.toBeNull();
    expect(hit!.wall).toBe('back');
    expect(hit!.elevationY).toBeGreaterThanOrEqual(464);
    expect(hit!.elevationY).toBeLessThanOrEqual(DECK_ELEVATION_MAX);

    // Extruding inward from the back wall keeps the back edge glued to roomTopY
    const rect = computeLiveDeckDragRect({
      kind: 'PAINT_DECK',
      pointerId: 1,
      startX: 720,
      startY: 74,
      currX: 860,
      currY: 274,
      anchorWall: 'back',
      elevationY: hit!.elevationY,
      roomLeftX: 12,
      roomRightX: 1428,
      roomTopY: 74,
      roomBotY: 798,
    });
    expect(rect.y - rect.d * 0.5).toBe(74);
    expect(rect.w).toBe(280);
    expect(rect.d).toBe(200);
  });
});
