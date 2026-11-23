import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createRoomEditorStore } from '../editor/roomEditorStore';
import { createBlankTableSlot } from '../../utils/tableEditorLayout';
import { buildFloorTopologyContext } from '../../engine/floorTopology';
import {
  computeAutoJoinedDeckEdges,
  resolveCozyPropPlacement,
} from '../../utils/editor/cozyContextRules';
import { createWorld1CustomPropsAndElevations } from '../../components/diorama3d/world1CustomPropsAndElevations';
import { pickEditorTarget3DFromNdc } from '../../components/diorama3d/editor/threeEditorRaycaster';
import { raycastEditorSurfaceFromNdc } from '../../components/diorama3d/editor/surfaceRaycastSnap';
import {
  applyOrbitPoseToCamera,
  canonToWorld3D,
} from '../../components/diorama3d/world1CameraMath';
import type { ActiveStageHandles } from '../../components/diorama3d/stage/stageTypes';
import type { RoomCustomizationExtra, RoomElevationZone } from '../../utils/roomCustomizationTypes';
import { createDefaultRoomCustomizationExtra } from '../../utils/roomCustomizationTypes';

describe('RoomEditorStore (Phase 3 unified document & atomic undo/redo)', () => {
  it('undoes and redoes atomically across tables, room layout, and customization extra', () => {
    const store = createRoomEditorStore('STANDARD');
    const slot0 = createBlankTableSlot(0, 4, 520, 420);
    store.syncExternalSlots([slot0]);

    // Step 1: mutate prop via store.setExtra (auto pushes snapshot)
    store.setExtra((prev) => ({
      ...prev,
      customProps: [
        { id: 'p1', kind: 'PLANTER', x: 540, y: 400, rotation: 0, scale: 1, surfaceElevationY: 0 },
      ],
    }));
    expect(store.getExtra().customProps).toHaveLength(1);
    expect(store.getHistoryStatus().canUndo).toBe(true);

    // Step 2: resize room layout + move table with explicit snapshot
    store.pushUndoSnapshot(false);
    store.syncExternalSlots([{ ...slot0, x: 640, y: 460 }]);
    store.setLayout({ ...store.getLayout(), roomWidth: 1620 });
    expect(store.getLayout().roomWidth).toBe(1620);

    // Undo Step 2 restores layout AND table slot while keeping Step 1's prop
    const afterUndo1 = store.undo();
    expect(afterUndo1).not.toBeNull();
    expect(afterUndo1!.slots[0].x).toBe(520);
    expect(afterUndo1!.customRoomLayout.roomWidth).toBeLessThan(1620);
    expect(afterUndo1!.customizationExtra.customProps).toHaveLength(1);

    // Undo Step 1 removes prop
    const afterUndo2 = store.undo();
    expect(afterUndo2!.customizationExtra.customProps).toHaveLength(0);
    expect(store.getHistoryStatus().canUndo).toBe(false);
    expect(store.getHistoryStatus().canRedo).toBe(true);

    // Redo twice brings everything back atomically
    store.redo();
    const redone2 = store.redo();
    expect(redone2!.slots[0].x).toBe(640);
    expect(redone2!.customRoomLayout.roomWidth).toBe(1620);
    expect(redone2!.customizationExtra.customProps).toHaveLength(1);
  });
});

describe('Three.js 3D raycast picking & elevated-deck surface snapping', () => {
  it('picks 3D prop meshes by raycast and hits raised deck planes before ground floor', () => {
    const cam = new THREE.PerspectiveCamera(35, 16 / 9, 10, 8000);
    applyOrbitPoseToCamera(cam, 1280, 720);
    cam.updateMatrixWorld(true);

    const extra: RoomCustomizationExtra = createDefaultRoomCustomizationExtra();
    extra.elevationZones = [
      {
        id: 'deck_1',
        label: 'Raised Deck',
        x: 720,
        y: 436,
        w: 320,
        d: 220,
        elevation: 32,
        hasSteps: true,
        hasRailing: true,
        materialStyle: 'WOOD_DECK',
      },
    ];
    extra.customProps = [
      {
        id: 'lamp_1',
        kind: 'LAMP_POST',
        x: 720,
        y: 436,
        rotation: 0,
        scale: 1,
        surfaceElevationY: 32,
      },
    ];

    const extrasMgr = createWorld1CustomPropsAndElevations();
    extrasMgr.sync(extra.elevationZones, extra.customProps, false, 1);
    extrasMgr.group.updateMatrixWorld(true);

    // Project the lamp's elevated head (world y = 120) to NDC and raycast it
    const [wx, , wz] = canonToWorld3D(720, 436, 0);
    const targetPt = new THREE.Vector3(wx, 120, wz).project(cam);
    const handles = { customExtrasMgr: extrasMgr } as ActiveStageHandles;

    const picked = pickEditorTarget3DFromNdc({
      ndcX: targetPt.x,
      ndcY: targetPt.y,
      camera: cam,
      handles,
      slots: [],
      extra,
      roomSize: 'STANDARD',
      customLayout: null,
    });
    expect(picked?.target).toEqual({ kind: 'PROP', propId: 'lamp_1' });

    // Surface raycast on top of deck hits y = 32 elevated deck plane
    const topo = buildFloorTopologyContext('STANDARD', extra);
    const deckTopPt = new THREE.Vector3(wx, 32, wz).project(cam);
    const surfaceHit = raycastEditorSurfaceFromNdc({
      ndcX: deckTopPt.x,
      ndcY: deckTopPt.y,
      camera: cam,
      topology: topo,
      snapGrid: false,
    });
    expect(surfaceHit?.kind).toBe('elevated');
    expect(surfaceHit?.elevationY).toBe(32);

    extrasMgr.dispose();
  });
});

describe('Tiny Glade cozyContextRules (wall snap, deck stacking, deck auto-join)', () => {
  it('snaps directional props flush to walls with aligned rotation and stacks on raised decks', () => {
    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones = [
      {
        id: 'deck_a',
        label: 'Raised Deck',
        x: 700,
        y: 440,
        w: 240,
        d: 180,
        elevation: 28,
        hasSteps: true,
        hasRailing: true,
        materialStyle: 'WOOD_DECK',
      },
    ];
    const topo = buildFloorTopologyContext('STANDARD', extra);

    // Near left wall -> snaps flush and rotates +PI/2
    const leftSnap = resolveCozyPropPlacement({
      kind: 'LOUNGE_SOFA',
      rawX: topo.leftX + 12,
      rawY: 420,
      baseRotation: 0,
      topology: topo,
      snapGrid: true,
    });
    expect(leftSnap.snappedWall).toBe('left');
    expect(leftSnap.rotation).toBeCloseTo(Math.PI / 2, 2);

    // Shift freeform skips wall snapping
    const freeform = resolveCozyPropPlacement({
      kind: 'LOUNGE_SOFA',
      rawX: topo.leftX + 20,
      rawY: 420,
      baseRotation: 0.5,
      topology: topo,
      snapGrid: true,
      freeform: true,
    });
    expect(freeform.snappedWall).toBeNull();
    expect(freeform.rotation).toBe(0.5);

    // Placing on top of raised deck seats at deck elevationY = 28
    const onDeck = resolveCozyPropPlacement({
      kind: 'PLANTER',
      rawX: 700,
      rawY: 440,
      baseRotation: 0,
      topology: topo,
      snapGrid: false,
    });
    expect(onDeck.elevationY).toBe(28);
  });

  it('auto-joins touching raised decks by suppressing shared interior railings and blocked steps', () => {
    const deckLeft: RoomElevationZone = {
      id: 'd_left',
      label: 'Left',
      x: 400,
      y: 400,
      w: 200,
      d: 160,
      elevation: 24,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    };
    const deckRight: RoomElevationZone = {
      id: 'd_right',
      label: 'Right',
      x: 600,
      y: 400,
      w: 200,
      d: 160,
      elevation: 24,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    };
    const deckFront: RoomElevationZone = {
      id: 'd_front',
      label: 'Front',
      x: 400,
      y: 560,
      w: 200,
      d: 160,
      elevation: 24,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    };
    const all = [deckLeft, deckRight, deckFront];

    expect(computeAutoJoinedDeckEdges(deckLeft, all)).toEqual({
      suppressBack: false,
      suppressLeft: false,
      suppressRight: true,
      suppressSteps: true,
    });
    expect(computeAutoJoinedDeckEdges(deckRight, all)).toEqual({
      suppressBack: false,
      suppressLeft: true,
      suppressRight: false,
      suppressSteps: false,
    });
    expect(computeAutoJoinedDeckEdges(deckFront, all)).toEqual({
      suppressBack: true,
      suppressLeft: false,
      suppressRight: false,
      suppressSteps: false,
    });
  });
});
