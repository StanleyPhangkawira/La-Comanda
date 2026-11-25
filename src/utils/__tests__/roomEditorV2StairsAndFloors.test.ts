import { describe, expect, it } from 'vitest';
import {
  autoSnapStaircaseToFloors,
  STAIRCASE_STYLE_CATALOG,
} from '../editor/stairPlacementSolver';
import { createWorld1StairsManager } from '../../components/diorama3d/world1StairsMeshBuilder';
import { buildFreeFloorSlabGroup3D } from '../../components/diorama3d/world1FreeFloorSlabBuilder';
import { buildFloorTopologyContext } from '../../engine/floorTopology';
import {
  createDefaultRoomCustomizationExtra,
  RoomElevationZone,
  RoomStaircase,
} from '../roomCustomizationTypes';
import { createDefaultCustomRoomLayout } from '../customRoomLayout';
import {
  hydrateExtraFromRoomPresetV2,
  serializeRoomPresetV2,
} from '../editor/roomPresetV2';

describe('Room Editor V2 Milestone 3 — Free Floors & 12 World Staircases', () => {
  it('exposes 12 distinct world-matched staircase designs and builds/pools all 12 in 3D', () => {
    expect(STAIRCASE_STYLE_CATALOG).toHaveLength(12);
    const mgr = createWorld1StairsManager();
    const stairs: RoomStaircase[] = STAIRCASE_STYLE_CATALOG.map((spec, idx) => ({
      id: `st_${idx + 1}`,
      styleId: spec.id,
      x: 300 + idx * 120,
      y: 400,
      width: 96,
      run: 148,
      bottomY: 0,
      topY: 128,
      rotationY: 0,
    }));

    mgr.sync(stairs, false);
    expect(mgr.group.children).toHaveLength(12);
    const firstChildRef = mgr.group.getObjectByName('stair_3d_st_1');
    expect(firstChildRef).toBeTruthy();

    // Moving a stair in-place preserves its 3D mesh group reference (zero rebuilds at 60fps)
    const moved = stairs.map((s, i) => (i === 0 ? { ...s, x: s.x + 64, rotationY: Math.PI / 2 } : s));
    mgr.sync(moved, false);
    expect(mgr.group.getObjectByName('stair_3d_st_1')).toBe(firstChildRef);

    mgr.dispose();
    expect(mgr.group.children).toHaveLength(0);
  });

  it('auto-snaps stairs to adjacent elevated free floor slabs and registers walkable stair portals', () => {
    const slab: RoomElevationZone = {
      id: 'floor_loft_1',
      label: 'Floor Slab',
      x: 720,
      y: 260,
      w: 320,
      d: 200,
      elevation: 128,
      hasSteps: false,
      hasRailing: false,
      materialStyle: 'WOOD_DECK',
      supportStyle: 'SOLID',
      isFreeFloor: true,
    };

    const builtSlab = buildFreeFloorSlabGroup3D(slab, false, undefined);
    expect(builtSlab.group.userData.isFreeFloor).toBe(true);
    builtSlab.dispose();

    const snapped = autoSnapStaircaseToFloors({
      x: 720,
      y: 420,
      rotationY: Math.PI,
      zones: [slab],
    });
    expect(snapped.bottomY).toBe(0);
    expect(snapped.topY).toBe(128);
    expect(snapped.rotationY).toBe(0);

    const stair: RoomStaircase = {
      id: 'st_auto_1',
      styleId: 'stair_w7',
      x: snapped.x,
      y: snapped.y,
      width: 96,
      run: snapped.run,
      bottomY: snapped.bottomY,
      topY: snapped.topY,
      rotationY: snapped.rotationY,
    };

    const extra = {
      ...createDefaultRoomCustomizationExtra(),
      elevationZones: [slab],
      staircases: [stair],
    };
    const topo = buildFloorTopologyContext('STANDARD', extra, null, null, null);
    const tier = topo.tiers.find((t) => t.id === slab.id);
    expect(tier).toBeDefined();
    expect(tier!.stairPortals.some((p) => p.id.includes('st_auto_1'))).toBe(true);

    // Preset v2 round-trip preserves both staircases and isFreeFloor slabs
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const preset = serializeRoomPresetV2({
      name: 'Two Story Bistro',
      roomSize: 'STANDARD',
      room: layout,
      tables: [],
      extra,
    });
    const hydrated = hydrateExtraFromRoomPresetV2(preset);
    expect(hydrated.staircases).toHaveLength(1);
    expect(hydrated.staircases?.[0].styleId).toBe('stair_w7');
    expect(hydrated.elevationZones[0]?.isFreeFloor).toBe(true);
  });
});
