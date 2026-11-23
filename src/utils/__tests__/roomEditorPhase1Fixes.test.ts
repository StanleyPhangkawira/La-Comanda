import { describe, expect, it, vi } from 'vitest';
import { dispatchCombinedEditorMoveTarget } from '../../components/playtest/buildPlaytestFloorProps';
import {
  evaluateEditorDragGuides,
  resolveEditorTargetAnchor3D,
} from '../../components/diorama3d/editor/editorDragSnapMath';
import { buildEditorRadialPetals } from '../../components/diorama3d/editor/editorRadialPetalsBuilder';
import { buildFloorTopologyContext } from '../../engine/floorTopology';
import { resolveWalkableFloorPoint } from '../../engine/floorPathfinding';
import { createDefaultCustomRoomLayout } from '../customRoomLayout';
import { createDefaultRoomCustomizationExtra } from '../roomCustomizationTypes';
import { clampTablePosition, createBlankTableSlot, validateTableLayout } from '../tableEditorLayout';
import { resolveCozyPropPlacement } from '../editor/cozyContextRules';

function makeMockRoomEditor(overrides: Record<string, unknown> = {}) {
  return {
    roomSize: 'STANDARD' as const,
    editorSnapGrid: true,
    customRoomLayout: createDefaultCustomRoomLayout('STANDARD'),
    handleEditorMoveTarget: vi.fn(),
    ...overrides,
  };
}

function makeMockRoomCustomization(overrides: Record<string, unknown> = {}) {
  return {
    extra: createDefaultRoomCustomizationExtra(),
    handleUpdateCustomProp: vi.fn(),
    handleUpdateElevationZone: vi.fn(),
    handleMoveFloorZone: vi.fn(),
    ...overrides,
  };
}

describe('Room Editor Phase 1 fixes (dispatchCombinedEditorMoveTarget)', () => {
  it('forwards freeform Shift drag as overrideSnapStep=0 to base room targets', () => {
    const roomEditor = makeMockRoomEditor();
    const roomCustomization = makeMockRoomCustomization();

    dispatchCombinedEditorMoveTarget(
      { kind: 'TABLE', slotIndex: 0 },
      513,
      407,
      roomEditor as never,
      roomCustomization as never,
      { freeform: true, isInitialDrag: false }
    );
    expect(roomEditor.handleEditorMoveTarget).toHaveBeenCalledWith(
      { kind: 'TABLE', slotIndex: 0 },
      513,
      407,
      0
    );

    dispatchCombinedEditorMoveTarget(
      { kind: 'TABLE', slotIndex: 0 },
      513,
      407,
      roomEditor as never,
      roomCustomization as never,
      { freeform: false, isInitialDrag: false }
    );
    expect(roomEditor.handleEditorMoveTarget).toHaveBeenLastCalledWith(
      { kind: 'TABLE', slotIndex: 0 },
      513,
      407,
      undefined
    );
  });

  it('coalesces undo snapshots on continuous PROP drags and starts a fresh entry on initial drag', () => {
    const roomEditor = makeMockRoomEditor();
    const roomCustomization = makeMockRoomCustomization();

    dispatchCombinedEditorMoveTarget(
      { kind: 'PROP', propId: 'prop_1' },
      520,
      410,
      roomEditor as never,
      roomCustomization as never,
      { freeform: false, isInitialDrag: true }
    );
    expect(roomCustomization.handleUpdateCustomProp).toHaveBeenCalledWith(
      'prop_1',
      expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }),
      false
    );

    dispatchCombinedEditorMoveTarget(
      { kind: 'PROP', propId: 'prop_1' },
      536,
      410,
      roomEditor as never,
      roomCustomization as never,
      { freeform: false, isInitialDrag: false }
    );
    expect(roomCustomization.handleUpdateCustomProp).toHaveBeenLastCalledWith(
      'prop_1',
      expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }),
      true
    );
  });

  it('coalesces undo snapshots on continuous ELEVATION zone and floor-zone drags', () => {
    const roomEditor = makeMockRoomEditor();
    const extra = createDefaultRoomCustomizationExtra();
    extra.floorZones = [
      {
        id: 'fz_1',
        label: 'Mezzanine',
        floorLevel: 1,
        elevationY: 36,
        bounds: { left: 400, right: 640, top: 280, bottom: 440 },
        contour: [
          [400, 280],
          [640, 280],
          [640, 440],
          [400, 440],
        ],
      },
    ];
    const roomCustomization = makeMockRoomCustomization({ extra });

    dispatchCombinedEditorMoveTarget(
      { kind: 'ELEVATION', zoneId: 'elev_1' },
      510,
      390,
      roomEditor as never,
      roomCustomization as never,
      { freeform: true, isInitialDrag: false }
    );
    expect(roomCustomization.handleUpdateElevationZone).toHaveBeenCalledWith(
      'elev_1',
      { x: 510, y: 390 },
      true
    );

    dispatchCombinedEditorMoveTarget(
      { kind: 'ELEVATION', zoneId: 'fz_1' },
      515,
      395,
      roomEditor as never,
      roomCustomization as never,
      { freeform: true, isInitialDrag: true }
    );
    expect(roomCustomization.handleMoveFloorZone).toHaveBeenCalledWith('fz_1', 515, 395, false);

    dispatchCombinedEditorMoveTarget(
      { kind: 'ELEVATION', zoneId: 'fz_1' },
      525,
      395,
      roomEditor as never,
      roomCustomization as never,
      { freeform: true, isInitialDrag: false }
    );
    expect(roomCustomization.handleMoveFloorZone).toHaveBeenLastCalledWith('fz_1', 525, 395, true);
  });

  it('allows placing, dragging, and walking on expanded customContour room tiles without clamping back or tossing', () => {
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const extra = createDefaultRoomCustomizationExtra();
    // Expand room rightward (+512px beyond standard right edge) in an L-extension
    const expandedContour: Array<[number, number]> = [
      [0, 0],
      [1920, 0],
      [1920, 768],
      [0, 768],
    ];
    extra.customContour = expandedContour;

    const placed = clampTablePosition(1680, 380, 2, 'STANDARD', 0, layout, expandedContour);
    expect(placed.x).toBeGreaterThan(1500);
    expect(placed.y).toBe(380);

    const slot = createBlankTableSlot(0, 2, placed.x, placed.y);
    const validation = validateTableLayout([slot], 'STANDARD', true, layout, expandedContour);
    expect(validation.bySlotIndex[0].outOfBounds).toBe(false);
    expect(validation.bySlotIndex[0].isValid).toBe(true);

    const topo = buildFloorTopologyContext('STANDARD', extra, null, null, layout);
    const prop = resolveCozyPropPlacement({
      kind: 'PLANTER',
      rawX: 1700,
      rawY: 360,
      baseRotation: 0,
      topology: topo,
      snapGrid: false,
    });
    expect(prop.x).toBe(1700);

    const dragGuides = evaluateEditorDragGuides({
      target: { kind: 'PROP', propId: 'prop_exp' },
      rawX: 1720,
      rawY: 380,
      slots: [slot],
      extra,
      roomSize: 'STANDARD',
      customLayout: layout,
      freeform: false,
    });
    expect(dragGuides.isTossReady).toBe(false);

    const walkable = resolveWalkableFloorPoint(1720, 380, [slot], [], 'STANDARD', false, topo);
    expect(walkable).not.toBeNull();
    expect(walkable!.x).toBeGreaterThan(1600);
  });

  it('exposes full settings petals and visible-band 3D anchor when selecting a WALL_PANEL', () => {
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const extra = createDefaultRoomCustomizationExtra();
    extra.wallPanels = [
      {
        id: 'wall_back',
        x: 720,
        y: 36,
        length: 1416,
        bottomY: 0,
        height: 1120,
        thickness: 24,
        rotationY: 0,
      },
    ];

    const anchor3D = resolveEditorTargetAnchor3D(
      { kind: 'WALL_PANEL', wallId: 'wall_back' },
      [],
      extra,
      'STANDARD',
      layout
    );
    expect(anchor3D).not.toBeNull();
    expect(anchor3D!.height).toBeLessThanOrEqual(240);

    const { title, actions } = buildEditorRadialPetals({
      anchor: { target: { kind: 'WALL_PANEL', wallId: 'wall_back' }, screenX: 400, screenY: 200 },
      slots: [],
      extra,
      onClose: vi.fn(),
      onUpdateCapacity: vi.fn(),
      onSetTableSeatingStyle: vi.fn(),
      onSetSeatColor: vi.fn(),
      onToggleDecorated: vi.fn(),
      onDuplicateTable: vi.fn(),
      onDeleteTable: vi.fn(),
      onRotateProp: vi.fn(),
      onScaleProp: vi.fn(),
      onNudgePropElev: vi.fn(),
      onCloneProp: vi.fn(),
      onDeleteProp: vi.fn(),
      onNudgeZoneElev: vi.fn(),
      onCycleZoneMaterial: vi.fn(),
      onToggleZoneSteps: vi.fn(),
      onToggleZoneRail: vi.fn(),
      onCloneZone: vi.fn(),
      onDeleteZone: vi.fn(),
      onFlipKitchenPass: vi.fn(),
      onStepWaitingSpacing: vi.fn(),
      onHideWallItem: vi.fn(),
      onResetTarget: vi.fn(),
    });
    expect(title).toBe('Wall');
    expect(actions.map((a) => a.id)).toEqual([
      'rot',
      'paint',
      'taller',
      'shorter',
      'up',
      'dn',
      'clone',
      'del',
    ]);
  });
});
