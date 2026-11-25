import { describe, expect, it } from 'vitest';
import { createDefaultCustomRoomLayout } from '../customRoomLayout';
import { createEditorCommandStack } from '../editor/editorCommandStack';
import {
  CROSS_WORLD_MATERIAL_SWATCHES,
  getCrossWorldMaterialsByCategory,
} from '../editor/crossWorldMaterials';
import {
  CROSS_WORLD_PROP_REGISTRY,
  findCrossWorldProp,
  getCrossWorldPropsByCategory,
} from '../editor/crossWorldPropRegistry';
import {
  hydrateExtraFromRoomPresetV2,
  parseAndMigrateRoomPreset,
  serializeRoomPresetV2,
} from '../editor/roomPresetV2';
import { createDefaultRoomCustomizationExtra } from '../roomCustomizationTypes';
import { createRoomEditorStore } from '../../state/editor/roomEditorStore';
import { buildFloorTopologyContext } from '../../engine/floorTopology';
import { snapCanonPointToEditorSurface } from '../../components/diorama3d/editor/surfaceRaycastSnap';

describe('editorCommandStack, cross-world registries & v2 presets', () => {
  it('executes, undoes, redoes, caps history, and clears redo branch on new command', () => {
    const stack = createEditorCommandStack(3);
    let value = 0;

    stack.execute({
      id: 'c1',
      label: '+10',
      execute: () => { value += 10; },
      undo: () => { value -= 10; },
    });
    stack.execute({
      id: 'c2',
      label: '+5',
      execute: () => { value += 5; },
      undo: () => { value -= 5; },
    });
    expect(value).toBe(15);
    expect(stack.canUndo()).toBe(true);
    expect(stack.canRedo()).toBe(false);

    expect(stack.undo()).toBe(true);
    expect(value).toBe(10);
    expect(stack.canRedo()).toBe(true);

    expect(stack.redo()).toBe(true);
    expect(value).toBe(15);

    stack.undo();
    stack.execute({
      id: 'c3',
      label: '+2',
      execute: () => { value += 2; },
      undo: () => { value -= 2; },
    });
    expect(value).toBe(12);
    expect(stack.canRedo()).toBe(false);

    stack.execute({ id: 'c4', label: '+1', execute: () => { value += 1; }, undo: () => { value -= 1; } });
    stack.execute({ id: 'c5', label: '+1', execute: () => { value += 1; }, undo: () => { value -= 1; } });
    expect(stack.getHistorySummary().undoCount).toBe(3);

    stack.clear();
    expect(stack.canUndo()).toBe(false);
    expect(stack.canRedo()).toBe(false);
  });

  it('losslessly migrates v1 presets to v2 and round-trips v2 JSON presets', () => {
    const room = createDefaultCustomRoomLayout('STANDARD');
    const v1Json = JSON.stringify({
      version: 1,
      room,
      tables: [{ capacity: 4, x: 520, y: 420 }],
    });

    const migrated = parseAndMigrateRoomPreset(v1Json, 'STANDARD');
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;
    expect(migrated.migratedFromV1).toBe(true);
    expect(migrated.data.version).toBe(2);
    expect(migrated.data.zones).toHaveLength(1);
    expect(migrated.data.tables).toHaveLength(1);

    const v2Payload = serializeRoomPresetV2({
      name: 'Sunset Loft',
      roomSize: 'EXPANDED',
      room,
      tables: migrated.data.tables,
    });
    const parsedV2 = parseAndMigrateRoomPreset(JSON.stringify(v2Payload), 'STANDARD');
    expect(parsedV2.ok).toBe(true);
    if (!parsedV2.ok) return;
    expect(parsedV2.migratedFromV1).toBe(false);
    expect(parsedV2.data.roomSize).toBe('EXPANDED');
    expect(parsedV2.data.name).toBe('Sunset Loft');
  });

  it('provides cross-world material swatches across all 12 worlds + bonus themes and snaps props', () => {
    const worldNums = new Set(CROSS_WORLD_MATERIAL_SWATCHES.map((s) => s.sourceWorld));
    for (let w = 1; w <= 12; w++) {
      expect(worldNums.has(w)).toBe(true);
    }
    expect(getCrossWorldMaterialsByCategory('FLOOR').length).toBeGreaterThanOrEqual(12);
    expect(getCrossWorldPropsByCategory('BOTANICAL').length).toBeGreaterThanOrEqual(3);
    expect(findCrossWorldProp('w8-deco-partition')?.originWorldNumber).toBe(8);
    expect(CROSS_WORLD_PROP_REGISTRY.length).toBeGreaterThanOrEqual(12);

    const topo = buildFloorTopologyContext('STANDARD');
    const snap = snapCanonPointToEditorSurface({
      rawCanonX: 503,
      rawCanonY: 407,
      topology: topo,
      snapGrid: true,
    });
    expect(snap.kind).toBe('floor');
    expect(snap.canonX % 16).toBe(0);
    expect(snap.canonY % 16).toBe(0);
    expect(snap.valid).toBe(true);
  });

  it('groups transactions, coalesces matching keys, preserves labels/affectedKeys, and round-trips v2 contours & openings', () => {
    const stack = createEditorCommandStack(16);
    let count = 0;

    stack.beginTransaction('Paint Batch', ['table:0', 'table:1']);
    stack.execute({ id: 'a', label: 'A', execute: () => { count += 1; }, undo: () => { count -= 1; } });
    stack.execute({ id: 'b', label: 'B', execute: () => { count += 2; }, undo: () => { count -= 2; } });
    expect(stack.commitTransaction()).toBe(true);
    expect(count).toBe(3);
    expect(stack.getHistorySummary().undoCount).toBe(1);
    expect(stack.getHistorySummary().lastLabel).toBe('Paint Batch');

    const undone = stack.undoCommand();
    expect(undone?.label).toBe('Paint Batch');
    expect(undone?.affectedKeys).toEqual(['table:0', 'table:1']);
    expect(count).toBe(0);

    // RoomEditorStore exposes labeled undoWithMeta / redoWithMeta
    const store = createRoomEditorStore('STANDARD');
    store.setExtra(
      (prev) => ({
        ...prev,
        autoWrapContourWalls: false,
      }),
      { label: 'Decouple Contour Walls', affectedKeys: ['wall_panel:wall_back'] }
    );
    expect(store.getHistoryStatus().lastUndoLabel).toBe('Decouple Contour Walls');
    const tr = store.undoWithMeta();
    expect(tr?.label).toBe('Decouple Contour Walls');
    expect(tr?.affectedKeys).toEqual(['wall_panel:wall_back']);
    expect(store.getExtra().autoWrapContourWalls).toBeUndefined();

    // RoomPresetV2 preserves customContour, wallPanels openings, and autoWrapContourWalls
    const room = createDefaultCustomRoomLayout('STANDARD');
    const extra = createDefaultRoomCustomizationExtra();
    extra.customContour = [
      [128, 128],
      [896, 128],
      [896, 384],
      [640, 384],
      [640, 640],
      [128, 640],
    ];
    extra.autoWrapContourWalls = false;
    extra.wallPanels = [
      {
        id: 'w_arch',
        x: 520,
        y: 384,
        length: 280,
        bottomY: 0,
        height: 420,
        thickness: 24,
        rotationY: 0,
        openings: [
          { id: 'op1', kind: 'ARCHWAY', offsetAlong: 0, width: 112, sillY: 0, height: 220 },
        ],
      },
    ];
    const v2 = serializeRoomPresetV2({
      name: 'Arch Bistro',
      roomSize: 'STANDARD',
      room,
      tables: [{ capacity: 4, x: 480, y: 420 }],
      extra,
    });
    expect(v2.zones[0].contour).toHaveLength(6);
    const reparsed = parseAndMigrateRoomPreset(JSON.stringify(v2), 'STANDARD');
    expect(reparsed.ok).toBe(true);
    if (!reparsed.ok) return;
    const hydrated = hydrateExtraFromRoomPresetV2(reparsed.data);
    expect(hydrated.customContour).toHaveLength(6);
    expect(hydrated.autoWrapContourWalls).toBe(false);
    expect(hydrated.wallPanels?.[0].openings?.[0].kind).toBe('ARCHWAY');
  });
});
