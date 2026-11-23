import { describe, expect, it, vi } from 'vitest';
import { dispatchCombinedEditorMoveTarget } from '../../components/playtest/buildPlaytestFloorProps';
import { createDefaultCustomRoomLayout } from '../customRoomLayout';
import { createDefaultRoomCustomizationExtra } from '../roomCustomizationTypes';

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
});
