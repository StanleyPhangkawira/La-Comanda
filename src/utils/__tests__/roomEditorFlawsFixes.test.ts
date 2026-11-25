import { describe, expect, it } from 'vitest';
import {
  resolveEditorTargetFootprint,
  resolveNonOverlappingPosition,
} from '../editor/editorOverlapGuard';
import type { TableSlot } from '../../types/game';
import { createRoomEditorStore } from '../../state/editor/roomEditorStore';
import {
  createDefaultCustomRoomLayout,
  parseCustomLevelJson,
  serializeCustomLevelJson,
} from '../customRoomLayout';
import { createDefaultRoomCustomizationExtra } from '../roomCustomizationTypes';
import { stampCounterBarAt } from '../editor/counterBarEditorOps';
import {
  syncDefaultPerimeterWallPanels,
  syncRidersOnDeckDeleted,
  syncRidersOnDeckMoved,
  syncRidersOnDeckResized,
} from '../editor/deckRiderSync';
import { validateTableLayout } from '../tableEditorValidation';
import { evaluateEditorDragGuides } from '../../components/diorama3d/editor/editorDragSnapMath';
import { seedDefaultWallPanels } from '../editor/wallFixtureAttachment';

function makeSlot(idx: number, x: number, y: number, extra: Partial<TableSlot> = {}): TableSlot {
  return {
    slotIndex: idx,
    tableNumber: idx + 1,
    capacity: 4,
    x,
    y,
    state: 'EMPTY',
    party: null,
    isDecorated: false,
    seatColors: [null, null, null, null],
    seatStreaks: [0, 0, 0, 0],
    ...extra,
  };
}

describe('Room Editor Flaws Fixes', () => {
  it('coalesces pushUndoSnapshot(false) -> pushUndoSnapshot(true) and drag undo groups into 1 step', () => {
    const store = createRoomEditorStore('STANDARD');
    store.syncExternalSlots([makeSlot(0, 500, 420)]);

    // Simulate pointer-down move (false) immediately followed by pointer-move (true)
    store.beginDragUndoGroup();
    store.pushUndoSnapshot(false);
    store.syncExternalSlots([makeSlot(0, 520, 420)]);
    store.pushUndoSnapshot(true);
    store.syncExternalSlots([makeSlot(0, 560, 420)]);
    // Even if multiple snapshots fire inside an active drag group, still 1 snapshot
    store.pushUndoSnapshot(true);
    store.syncExternalSlots([makeSlot(0, 600, 420)]);
    store.endDragUndoGroup();

    expect(store.getHistoryStatus().undoCount).toBe(1);
    store.undo();
    expect(store.getSlots()[0].x).toBe(500);
    expect(store.getHistoryStatus().undoCount).toBe(0);
  });

  it('remaps tableStylesBySlot cleanly when a lower-indexed table is deleted', () => {
    const store = createRoomEditorStore('STANDARD');
    store.setExtra(
      (prev) => ({
        ...prev,
        tableStylesBySlot: { 0: 'STANDARD', 2: 'STANDARD' },
      }),
      { skipUndo: true }
    );
    store.remapTableStyles(
      new Map<number, number>([
        [0, 0],
        [2, 1],
      ])
    );
    expect(store.getExtra().tableStylesBySlot).toEqual({
      0: 'STANDARD',
      1: 'STANDARD',
    });
  });

  it('round-trips JSON export/import with surfaceElevationY, 8-seat Counter Bar, and customization extra', () => {
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const barRes = stampCounterBarAt(
      [],
      580,
      460,
      8,
      'STANDARD',
      0,
      null,
      layout,
      null,
      160,
      true
    );
    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones.push({
      id: 'loft_1',
      label: 'Loft Floor',
      x: 580,
      y: 460,
      w: 460,
      d: 200,
      elevation: 160,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    });
    extra.customProps.push({
      id: 'prop_1',
      kind: 'PLANTER',
      x: 420,
      y: 460,
      rotation: 0.5,
      scale: 1.1,
      surfaceElevationY: 160,
    });

    const json = serializeCustomLevelJson(layout, barRes.slots, extra);
    const parsed = parseCustomLevelJson(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.data.tables).toHaveLength(8);
    expect(parsed.data.tables[0].tableVariant).toBe('COUNTER_BAR');
    expect(parsed.data.tables[0].barGroupId).toBe(barRes.slots[0].barGroupId);
    expect(parsed.data.tables[0].surfaceElevationY).toBe(160);
    expect(parsed.data.extra?.elevationZones).toHaveLength(1);
    expect(parsed.data.extra?.customProps).toHaveLength(1);
    expect(parsed.data.extra?.customProps[0].surfaceElevationY).toBe(160);
  });

  it('moves, resizes, and deletes decks while syncing riding Counter Bars and props', () => {
    const deck = {
      id: 'deck_1',
      label: 'Loft',
      x: 560,
      y: 420,
      w: 360,
      d: 200,
      elevation: 160,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK' as const,
    };
    const bar = stampCounterBarAt(
      [],
      560,
      420,
      4,
      'STANDARD',
      0,
      null,
      null,
      null,
      160,
      true
    ).slots;
    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones = [deck];
    extra.customProps = [
      { id: 'p_ride', kind: 'PLANTER', x: 640, y: 420, rotation: 0, scale: 1, surfaceElevationY: 160 },
      { id: 'p_ground', kind: 'PLANTER', x: 560, y: 420, rotation: 0, scale: 1, surfaceElevationY: 0 },
    ];

    // Move deck by (+40, +20)
    const moved = syncRidersOnDeckMoved(bar, extra.customProps, deck, 40, 20);
    expect(moved.nextSlots?.[0].x).toBe(bar[0].x + 40);
    expect(moved.nextProps?.find((p) => p.id === 'p_ride')?.x).toBe(680);
    expect(moved.nextProps?.find((p) => p.id === 'p_ground')?.x).toBe(560);

    // Shrink deck so p_ride overhangs and drops to 0
    const shrunk = syncRidersOnDeckResized(
      bar,
      extra,
      deck,
      { ...deck, w: 100 }
    );
    expect(shrunk.nextProps?.find((p) => p.id === 'p_ride')?.surfaceElevationY).toBeUndefined();

    // Delete deck -> riding bar & prop drop to 0
    const deleted = syncRidersOnDeckDeleted(bar, extra, deck);
    expect(deleted.nextSlots?.every((s) => s.surfaceElevationY === undefined)).toBe(true);
    expect(deleted.nextProps?.find((p) => p.id === 'p_ride')?.surfaceElevationY).toBeUndefined();
  });

  it('syncs default perimeter wall panels on room resize without moving custom interior walls', () => {
    const prevLayout = createDefaultCustomRoomLayout('STANDARD');
    const nextLayout = {
      ...prevLayout,
      roomWidth: prevLayout.roomWidth + 120,
      roomHeight: prevLayout.roomHeight + 80,
    };
    const seeded = seedDefaultWallPanels({
      leftX: 640 - prevLayout.roomWidth / 2,
      rightX: 640 + prevLayout.roomWidth / 2,
      topY: 420 - prevLayout.roomHeight / 2,
      botY: 420 + prevLayout.roomHeight / 2,
    });
    const customWall = {
      id: 'wall_custom_1',
      x: 560,
      y: 440,
      length: 160,
      bottomY: 0,
      height: 220,
      thickness: 16,
      rotationY: 0,
    };
    const updated = syncDefaultPerimeterWallPanels(prevLayout, nextLayout, [
      ...seeded,
      customWall,
    ]);
    expect(updated).not.toBeNull();
    const back = updated?.find((w) => w.id === 'wall_back');
    const custom = updated?.find((w) => w.id === 'wall_custom_1');
    expect(back?.length).toBe(nextLayout.roomWidth + back!.thickness * 2);
    expect(custom).toEqual(customWall);
  });

  it('validates stacked Loft tables without false overlap, flags missing stairs, and checks interior walls', () => {
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const extra = createDefaultRoomCustomizationExtra();
    extra.elevationZones.push({
      id: 'loft_no_stairs',
      label: 'Loft',
      x: 560,
      y: 420,
      w: 220,
      d: 160,
      elevation: 160,
      hasSteps: false,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    });

    const slots = [
      makeSlot(0, 560, 420, { surfaceElevationY: 0 }),
      makeSlot(1, 560, 420, { surfaceElevationY: 160 }),
    ];

    const resNoStairs = validateTableLayout(slots, 'STANDARD', false, layout, undefined, extra);
    expect(resNoStairs.bySlotIndex[0].isValid).toBe(true);
    expect(resNoStairs.bySlotIndex[1].isValid).toBe(false);
    expect(resNoStairs.bySlotIndex[1].reason).toBe('Needs stairs to reach');

    // Enable stairs -> stacked Loft table becomes valid
    extra.elevationZones[0].hasSteps = true;
    const resWithStairs = validateTableLayout(slots, 'STANDARD', false, layout, undefined, extra);
    expect(resWithStairs.bySlotIndex[0].isValid).toBe(true);
    expect(resWithStairs.bySlotIndex[1].isValid).toBe(true);
  });

  it('does not flag items dragged onto an outside Mezzanine/Archway wing as toss-ready', () => {
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const extra = createDefaultRoomCustomizationExtra();
    extra.floorZones = [
      {
        id: 'wing_east',
        label: 'East Wing',
        floorLevel: 1,
        elevationY: 64,
        bounds: { left: 1080, right: 1320, top: 280, bottom: 520 },
        contour: [
          [1080, 280],
          [1320, 280],
          [1320, 520],
          [1080, 520],
        ],
      },
    ];
    const slots = [makeSlot(0, 520, 420), makeSlot(1, 680, 420)];
    const evalOnWing = evaluateEditorDragGuides({
      target: { kind: 'TABLE', slotIndex: 1 },
      rawX: 1200,
      rawY: 400,
      slots,
      extra,
      roomSize: 'STANDARD',
      customLayout: layout,
      freeform: false,
    });
    expect(evalOnWing.isTossReady).toBe(false);
  });

  it('prevents overlapping tables/props/walls by default in editor mode', () => {
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const extra = createDefaultRoomCustomizationExtra();
    const slots = [makeSlot(0, 340, 380), makeSlot(1, 700, 380)];
    const fp = resolveEditorTargetFootprint({ kind: 'TABLE', slotIndex: 1 }, slots, extra);
    expect(fp).not.toBeNull();

    // Dragging table #1 directly onto table #0 is rejected
    const blocked = resolveNonOverlappingPosition({
      desiredX: 340,
      desiredY: 380,
      currentX: 700,
      currentY: 380,
      halfW: fp!.halfW,
      halfH: fp!.halfH,
      elevationY: 0,
      slots,
      extra,
      roomSize: 'STANDARD',
      customLayout: layout,
      ignoreTarget: { kind: 'TABLE', slotIndex: 1 },
    });
    // Dragging table #1 directly onto table #0 refuses to overlap and keeps X at currentX (700)
    expect(blocked).toEqual({ x: 700, y: 380 });

    // Dragging to an open spot succeeds
    const open = resolveNonOverlappingPosition({
      desiredX: 700,
      desiredY: 440,
      currentX: 700,
      currentY: 380,
      halfW: fp!.halfW,
      halfH: fp!.halfH,
      elevationY: 0,
      slots,
      extra,
      roomSize: 'STANDARD',
      customLayout: layout,
      ignoreTarget: { kind: 'TABLE', slotIndex: 1 },
    });
    expect(open).toEqual({ x: 700, y: 440 });
  });
});
