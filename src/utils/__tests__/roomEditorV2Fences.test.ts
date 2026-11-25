import { describe, expect, it } from 'vitest';
import {
  buildFenceObstacles,
  FENCE_STYLE_CATALOG,
  snapFenceVertexToNeighbors,
  solveFenceRepeatingBays,
  updatePaintedFenceStroke,
} from '../editor/fencePathSolver';
import { createWorld1FencesManager } from '../../components/diorama3d/world1FencesBuilder';
import {
  createDefaultRoomCustomizationExtra,
  RoomFenceRun,
} from '../roomCustomizationTypes';
import { createDefaultCustomRoomLayout } from '../customRoomLayout';
import {
  hydrateExtraFromRoomPresetV2,
  serializeRoomPresetV2,
} from '../editor/roomPresetV2';

describe('Room Editor V2 Milestone 5 — 12 Paint-to-Draw Repeating Restaurant Fences', () => {
  it('provides all 12 restaurant fence designs and builds repeating non-stretched 3D bays', () => {
    expect(FENCE_STYLE_CATALOG).toHaveLength(12);
    const mgr = createWorld1FencesManager();
    const runs: RoomFenceRun[] = FENCE_STYLE_CATALOG.map((spec, idx) => ({
      id: `fc_${idx + 1}`,
      styleId: spec.id,
      points: [
        { x: 160, y: 180 + idx * 48 },
        { x: 400, y: 180 + idx * 48 }, // 240u span -> 3 repeating bays, NEVER stretched!
      ],
      elevationY: 0,
    }));

    mgr.sync(runs, false);
    expect(mgr.group.children).toHaveLength(12);

    // Check repeating bay subdivision
    const solved = solveFenceRepeatingBays(runs[0]);
    expect(solved.bays.length).toBeGreaterThanOrEqual(3);
    expect(solved.posts.length).toBe(solved.bays.length + 1);
    for (const bay of solved.bays) {
      expect(bay.length).toBeLessThanOrEqual(96);
    }

    // Re-sync with identical runs preserves every pooled group reference
    const firstRef = mgr.group.getObjectByName('fence_3d_fc_1');
    mgr.sync(runs, false);
    expect(mgr.group.getObjectByName('fence_3d_fc_1')).toBe(firstRef);

    // Real pathfinding obstacles emitted for fences
    const obstacles = buildFenceObstacles([runs[0]]);
    expect(obstacles.length).toBeGreaterThan(0);

    mgr.dispose();
    expect(mgr.group.children).toHaveLength(0);
  });

  it('paints smoothly with drag strokes, snaps corners to existing posts, and round-trips in presets', () => {
    const existing: RoomFenceRun = {
      id: 'fc_base',
      styleId: 'fence_vip_velvet',
      points: [
        { x: 400, y: 300 },
        { x: 560, y: 300 },
      ],
      elevationY: 0,
    };

    // Smart endpoint snapping connects within 28u to existing post
    const snapped = snapFenceVertexToNeighbors({
      rawX: 572,
      rawY: 310,
      existingFences: [existing],
    });
    expect(snapped.snapped).toBe(true);
    expect(snapped.x).toBe(560);
    expect(snapped.y).toBe(300);

    // Continuous paint stroke commits corners cleanly without duplicate clutter
    let committed = [{ x: 560, y: 300 }];
    const step1 = updatePaintedFenceStroke({
      committedPoints: committed,
      rawX: 560,
      rawY: 392,
      bayWidth: 80,
      existingFences: [existing],
    });
    committed = step1.nextCommitted;
    expect(committed.length).toBe(2);

    const step2 = updatePaintedFenceStroke({
      committedPoints: committed,
      rawX: 660,
      rawY: 392,
      bayWidth: 80,
      existingFences: [existing],
    });
    expect(step2.nextCommitted.length).toBe(3);

    // Preset v2 round-trip preserves fences losslessly
    const extra = {
      ...createDefaultRoomCustomizationExtra(),
      fences: [
        existing,
        {
          id: 'fc_painted',
          styleId: 'fence_bistro_glow' as const,
          points: step2.nextCommitted,
          elevationY: 28,
        },
      ],
    };
    const preset = serializeRoomPresetV2({
      name: 'Patio Bistro',
      roomSize: 'STANDARD',
      room: createDefaultCustomRoomLayout('STANDARD'),
      tables: [],
      extra,
    });
    const hydrated = hydrateExtraFromRoomPresetV2(preset);
    expect(hydrated.fences).toHaveLength(2);
    expect(hydrated.fences?.[1].styleId).toBe('fence_bistro_glow');
    expect(hydrated.fences?.[1].points).toHaveLength(3);
  });
});
