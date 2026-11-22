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
  parseAndMigrateRoomPreset,
  serializeRoomPresetV2,
} from '../editor/roomPresetV2';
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
});
