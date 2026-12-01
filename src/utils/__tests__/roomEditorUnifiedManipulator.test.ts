import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { TableSlot } from '../../types/game';
import { createDefaultCustomRoomLayout } from '../../utils/customRoomLayout';
import { createDefaultRoomCustomizationExtra } from '../../utils/roomCustomizationTypes';
import { createRoomEditorInteractionStore } from '../../state/roomEditorInteractionStore';
import { resolveEditorTargetManipulatorBox } from '../../components/diorama3d/editor/editorObjectBoxResolver';
import {
  detectSilhouetteHaloHandle,
  evaluateSelectedObjectHover,
  raycastManipulatorBox,
} from '../../components/diorama3d/editor/editorManipulatorHoverSolver';
import {
  buildCameraFacingAxisPlane,
  projectRayOntoAxisDelta,
} from '../../components/diorama3d/editor/editorAxisDragMath';
import { createEditorCursor3D } from '../../components/diorama3d/editor/editorCursor3D';
import { createEditorShapeOutline3D } from '../../components/diorama3d/editor/editorShapeOutline3D';

function makeTestFixtures() {
  const layout = createDefaultCustomRoomLayout('STANDARD');
  const extra = createDefaultRoomCustomizationExtra();
  extra.wallPanels = [
    {
      id: 'w1',
      x: 720,
      y: 260,
      length: 300,
      rotationY: 0,
      bottomY: 0,
      height: 240,
      thickness: 24,
      openings: [
        {
          id: 'op_win',
          kind: 'WINDOW',
          offsetAlong: 0,
          sillY: 80,
          width: 100,
          height: 110,
        },
      ],
    },
  ];
  extra.elevationZones = [
    {
      id: 'deck_rect',
      label: 'Deck',
      x: 720,
      y: 436,
      w: 240,
      d: 180,
      elevation: 64,
      hasSteps: true,
      hasRailing: false,
      materialStyle: 'WOOD_DECK',
    },
    {
      id: 'deck_custom',
      label: 'Custom Deck',
      x: 900,
      y: 436,
      w: 200,
      d: 160,
      elevation: 64,
      hasSteps: true,
      hasRailing: false,
      materialStyle: 'WOOD_DECK',
      cells: ['12,6', '13,6', '12,7'],
    },
  ];
  extra.customProps = [
    {
      id: 'prop_1',
      kind: 'PLANTER',
      x: 600,
      y: 420,
      rotation: 0,
      scale: 1,
      surfaceElevationY: 0,
    },
  ];
  extra.staircases = [
    {
      id: 'stair_1',
      styleId: 'stair_w1',
      x: 820,
      y: 500,
      rotationY: Math.PI / 4,
      bottomY: 0,
      topY: 128,
      width: 96,
      run: 140,
    },
  ];
  extra.fences = [
    {
      id: 'fence_1',
      styleId: 'fence_wrought_iron',
      elevationY: 0,
      points: [
        { x: 500, y: 500 },
        { x: 700, y: 500 },
      ],
    },
  ];

  const slots: TableSlot[] = [
    {
      slotIndex: 0,
      tableNumber: 1,
      capacity: 4,
      x: 720,
      y: 436,
      seatColors: [null, null, null, null],
      seatStreaks: [0, 0, 0, 0],
      state: 'EMPTY',
      party: null,
      isDecorated: false,
      tableVariant: 'STANDARD',
    },
  ];

  return { layout, extra, slots };
}

describe('Unified 3D Room Editor Manipulator', () => {
  it('resolves valid 3D OBBs & expected handle capabilities for every target kind', () => {
    const { layout, extra, slots } = makeTestFixtures();
    const base = { slots, extra, roomSize: 'STANDARD' as const, customLayout: layout };

    const wallBox = resolveEditorTargetManipulatorBox({ ...base, target: { kind: 'WALL_PANEL', wallId: 'w1' } });
    expect(wallBox?.hasResizableHandles).toBe(true);
    expect(wallBox?.supportsShiftVerticalMove).toBe(true);
    expect(wallBox?.faces.filter((f) => f.resizable).map((f) => f.handleId).sort()).toEqual([
      'bottom',
      'left',
      'right',
      'top',
    ]);

    const openBox = resolveEditorTargetManipulatorBox({
      ...base,
      target: { kind: 'WALL_OPENING', wallId: 'w1', openingId: 'op_win' },
    });
    expect(openBox?.hasResizableHandles).toBe(true);
    expect(openBox?.faces.filter((f) => f.resizable).length).toBe(4);

    const deckRect = resolveEditorTargetManipulatorBox({
      ...base,
      target: { kind: 'ELEVATION', zoneId: 'deck_rect' },
    });
    expect(deckRect?.hasResizableHandles).toBe(true);
    expect(deckRect?.supportsShiftVerticalMove).toBe(true);
    expect(deckRect?.faces.filter((f) => f.resizable).map((f) => f.handleId).sort()).toEqual([
      'back',
      'front',
      'left',
      'right',
      'top',
    ]);

    const deckCustom = resolveEditorTargetManipulatorBox({
      ...base,
      target: { kind: 'ELEVATION', zoneId: 'deck_custom' },
    });
    expect(deckCustom?.faces.filter((f) => f.resizable).map((f) => f.handleId)).toEqual(['top']);

    const tableBox = resolveEditorTargetManipulatorBox({
      ...base,
      target: { kind: 'TABLE', slotIndex: 0 },
    });
    expect(tableBox?.faces.filter((f) => f.resizable).map((f) => f.handleId).sort()).toEqual([
      'left',
      'right',
    ]);

    const propBox = resolveEditorTargetManipulatorBox({
      ...base,
      target: { kind: 'PROP', propId: 'prop_1' },
    });
    expect(propBox?.faces.some((f) => f.handleKind === 'PROP_SCALE')).toBe(true);
    expect(propBox?.faces.some((f) => f.handleKind === 'PROP_ROTATE' && f.cursorMode === 'rotate')).toBe(true);

    const stairBox = resolveEditorTargetManipulatorBox({
      ...base,
      target: { kind: 'STAIR', stairId: 'stair_1' },
    });
    expect(stairBox?.faces.filter((f) => f.resizable).length).toBe(6);

    const fenceBox = resolveEditorTargetManipulatorBox({
      ...base,
      target: { kind: 'FENCE', fenceId: 'fence_1' },
    });
    expect(fenceBox?.faces.map((f) => f.handleId)).toEqual(['start', 'end']);

    for (const moveOnlyTarget of [
      { kind: 'STATION', stationId: 'cooler' } as const,
      { kind: 'WAITING_LINE' } as const,
      { kind: 'KITCHEN' } as const,
      { kind: 'DECOR_ZONE', decorId: 'middleCarpet' } as const,
    ]) {
      const box = resolveEditorTargetManipulatorBox({ ...base, target: moveOnlyTarget });
      expect(box).not.toBeNull();
      expect(box?.hasResizableHandles).toBe(false);
    }
  });

  it('distinguishes center move vs outer rim arrow and detects 56px silhouette halo handles', () => {
    const { layout, extra, slots } = makeTestFixtures();
    const deckBox = resolveEditorTargetManipulatorBox({
      slots,
      extra,
      roomSize: 'STANDARD',
      customLayout: layout,
      target: { kind: 'ELEVATION', zoneId: 'deck_rect' },
    })!;

    const camera = new THREE.PerspectiveCamera(35, 16 / 9, 10, 10000);
    camera.position.set(0, 900, 900);
    camera.lookAt(deckBox.centerWorld);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    const rect = { width: 1280, height: 720 };

    // 1. Direct ray at exact center of deck top -> MOVE_SELECTED
    const centerRay = new THREE.Ray(
      camera.position.clone(),
      deckBox.centerWorld.clone().add(new THREE.Vector3(0, deckBox.halfV, 0)).sub(camera.position).normalize()
    );
    const centerHit = raycastManipulatorBox(centerRay, deckBox);
    expect(centerHit).not.toBeNull();
    expect(centerHit!.faceRadius).toBeLessThan(0.2);

    const centerEval = evaluateSelectedObjectHover({
      ray: centerRay,
      pointerPx: { x: 640, y: 360 },
      camera,
      rect,
      box: deckBox,
    });
    expect(centerEval?.cursor3D.mode).toBe('move');
    expect(centerEval?.action.kind).toBe('MOVE_SELECTED');

    // 2. Ray near outer right rim of deck -> HANDLE_DRAG ('right' arrow) + faceHighlight
    const rimPoint = deckBox.centerWorld.clone().add(new THREE.Vector3(deckBox.halfU * 0.92, deckBox.halfV, 0));
    const rimRay = new THREE.Ray(
      camera.position.clone(),
      rimPoint.clone().sub(camera.position).normalize()
    );
    const rimEval = evaluateSelectedObjectHover({
      ray: rimRay,
      pointerPx: { x: 760, y: 360 },
      camera,
      rect,
      box: deckBox,
    });
    expect(rimEval?.cursor3D.mode).toBe('arrow');
    expect(rimEval?.cursor3D.faceHighlight).not.toBeNull();
    expect(rimEval?.action.kind).toBe('HANDLE_DRAG');
    if (rimEval?.action.kind === 'HANDLE_DRAG') {
      expect(rimEval.action.handle.face.handleId).toBe('right');
    }

    // 3. Silhouette halo 24px outside projected right edge (ray misses OBB completely) -> still picks 'right' arrow!
    const rightEdgeWorld = deckBox.centerWorld.clone().add(new THREE.Vector3(deckBox.halfU, 0, 0));
    const rightNdc = rightEdgeWorld.clone().project(camera);
    const rightPxX = (rightNdc.x * 0.5 + 0.5) * rect.width;
    const rightPxY = (-rightNdc.y * 0.5 + 0.5) * rect.height;

    const haloMatch = detectSilhouetteHaloHandle({
      pointerPx: { x: rightPxX + 24, y: rightPxY },
      camera,
      rect,
      box: deckBox,
    });
    expect(haloMatch).not.toBeNull();
    expect(haloMatch?.face.handleId).toBe('right');

    // Far away outside 56px halo -> null
    const farMatch = detectSilhouetteHaloHandle({
      pointerPx: { x: rightPxX + 180, y: rightPxY },
      camera,
      rect,
      box: deckBox,
    });
    expect(farMatch).toBeNull();
  });

  it('computes exact 1:1 signed world deltas along camera-facing 3D axis drag planes', () => {
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 1, 10000);
    camera.position.set(600, 700, 800);
    camera.lookAt(0, 100, 0);
    camera.updateMatrixWorld(true);

    const grab = new THREE.Vector3(100, 80, 0);
    const axisY = new THREE.Vector3(0, 1, 0);
    const plane = buildCameraFacingAxisPlane(camera, axisY, grab);

    // Ray aiming at grab + 128 along +Y should return delta === +128
    const targetPt = grab.clone().addScaledVector(axisY, 128);
    const ray = new THREE.Ray(camera.position.clone(), targetPt.sub(camera.position).normalize());
    const delta = projectRayOntoAxisDelta(ray, plane, grab, axisY);
    expect(delta).not.toBeNull();
    expect(delta!).toBeCloseTo(128, 3);
  });

  it('keeps RoomEditorInteractionStore discrete subscribers quiet on 60fps cursor updates and toggles OS cursor over HUD', () => {
    const store = createRoomEditorInteractionStore();
    let hoveredCalls = 0;
    let badgeCalls = 0;
    let hideCursorCalls = 0;

    store.subscribeHoveredTargetKey(() => {
      hoveredCalls += 1;
    });
    store.subscribeDragBadge(() => {
      badgeCalls += 1;
    });
    store.subscribeHideOsCursor(() => {
      hideCursorCalls += 1;
    });

    store.setCursor3D({ mode: 'ground', worldPos: [0, 2, 0], normal: [0, 1, 0] });
    expect(store.getHideOsCursor()).toBe(true);
    expect(hideCursorCalls).toBe(1);

    // 50 rapid 60fps cursor moves should trigger 0 discrete re-renders
    for (let i = 1; i <= 50; i++) {
      store.setCursor3D({ mode: 'ground', worldPos: [i * 4, 2, i * 2], normal: [0, 1, 0] });
    }
    expect(hoveredCalls).toBe(0);
    expect(badgeCalls).toBe(0);
    expect(hideCursorCalls).toBe(1);

    // Hovering HUD immediately restores OS cursor
    store.setOverHud(true);
    expect(store.getHideOsCursor()).toBe(false);
    expect(hideCursorCalls).toBe(2);

    store.setOverHud(false);
    expect(store.getHideOsCursor()).toBe(true);
    expect(hideCursorCalls).toBe(3);
  });

  it('syncs createEditorCursor3D and dual-layer createEditorShapeOutline3D cleanly across all modes and disposes safely', () => {
    const cursor = createEditorCursor3D();
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 1, 5000);
    camera.position.set(0, 1000, 1000);

    for (const mode of ['ground', 'surface-circle', 'move', 'arrow', 'rotate'] as const) {
      cursor.sync(
        {
          mode,
          worldPos: [10, 20, 30],
          normal: [0, 1, 0],
          isDragging: mode === 'arrow',
          faceHighlight:
            mode === 'arrow'
              ? {
                  worldCenter: [10, 20, 30],
                  normal: [1, 0, 0],
                  uAxis: [0, 0, 1],
                  vAxis: [0, 1, 0],
                  width: 80,
                  height: 60,
                }
              : null,
          axisGuide:
            mode === 'arrow'
              ? { worldCenter: [10, 20, 30], dir: [1, 0, 0], halfLen: 120 }
              : null,
        },
        1 / 60,
        1.2,
        camera
      );
    }
    expect(cursor.group.children.length).toBeGreaterThanOrEqual(3);
    cursor.sync(null, 0.05, 1.5, camera);
    cursor.dispose();

    const outline = createEditorShapeOutline3D();
    const tablesGroup = new THREE.Group();
    const t0 = new THREE.Group();
    t0.name = 'table_3d_0';
    t0.add(new THREE.Mesh(new THREE.BoxGeometry(80, 40, 80), new THREE.MeshBasicMaterial()));
    const t1 = new THREE.Group();
    t1.name = 'table_3d_1';
    t1.add(new THREE.Mesh(new THREE.BoxGeometry(80, 40, 80), new THREE.MeshBasicMaterial()));
    tablesGroup.add(t0, t1);

    outline.sync({
      active: true,
      selectedTargetKey: 'table:0',
      hoveredTargetKey: 'table:1',
      dt: 1 / 60,
      elapsedSec: 0.5,
      groups: { tablesGroup },
    });
    expect(outline.group.visible).toBe(true);
    outline.dispose();
  });
});
