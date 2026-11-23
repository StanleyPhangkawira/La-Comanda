import { describe, expect, it, vi } from 'vitest';
import { createRoomEditorInteractionStore } from '../roomEditorInteractionStore';
import { createWorld1CustomPropsAndElevations } from '../../components/diorama3d/world1CustomPropsAndElevations';
import type { RoomCustomProp, RoomElevationZone } from '../../utils/roomCustomizationTypes';

describe('RoomEditorInteractionStore (Phase 2 zero-re-render 60fps interaction)', () => {
  it('triggers zero hovered/whisper/toss discrete notifications during 60fps ghost & drag guide streams', () => {
    const store = createRoomEditorInteractionStore();
    const hoveredSpy = vi.fn();
    const whisperSpy = vi.fn();
    const tossSpy = vi.fn();
    const frameSpy = vi.fn();

    store.subscribeHoveredTargetKey(hoveredSpy);
    store.subscribeHoverWhisper(whisperSpy);
    store.subscribeIsTossReady(tossSpy);
    store.subscribeFrame(frameSpy);

    // Simulate 60fps floor hover ghost movement + drag alignment updates + tactile FX
    for (let i = 0; i < 30; i++) {
      store.setLiveGhost({
        visible: true,
        kind: 'PROP',
        x: 400 + i * 4,
        y: 350 + i * 2,
        elevationY: 0,
        w: 64,
        d: 64,
        valid: true,
      });
      store.setDragGuides({
        draggingTargetKey: 'prop:p1',
        snapX: 400 + i * 4,
        isTossReady: false,
      });
    }
    store.pushTactileFx({
      id: 1,
      kind: 'STAMP',
      canonX: 520,
      canonY: 410,
      elevY: 0,
      colorHex: '#FDE68A',
      targetKey: 'prop:p1',
    });

    expect(hoveredSpy).toHaveBeenCalledTimes(0);
    expect(whisperSpy).toHaveBeenCalledTimes(0);
    expect(tossSpy).toHaveBeenCalledTimes(0);
    expect(frameSpy).toHaveBeenCalledTimes(61);

    // Flipping toss-ready fires toss subscriber exactly once
    store.setDragGuides({ draggingTargetKey: 'prop:p1', isTossReady: true });
    store.setDragGuides({ draggingTargetKey: 'prop:p1', isTossReady: true, snapX: 100 });
    expect(tossSpy).toHaveBeenCalledTimes(1);
    expect(store.getIsTossReady()).toBe(true);

    // Hovering a target updates activeDragGuides and fires hover/whisper subscribers
    store.setHoveredTarget('table:0', {
      target: { kind: 'TABLE', slotIndex: 0 },
      label: 'Table #1',
      sublabel: 'Drag',
      clientX: 300,
      clientY: 200,
      accentHex: '#FDE68A',
    });
    expect(hoveredSpy).toHaveBeenCalledTimes(1);
    expect(whisperSpy).toHaveBeenCalledTimes(1);
    expect(store.getActiveDragGuides()?.hoveredTargetKey).toBe('table:0');

    // Reset clears transient state cleanly
    store.reset();
    expect(store.getState().liveGhost).toBeNull();
    expect(store.getHoveredTargetKey()).toBeNull();
    expect(store.getIsTossReady()).toBe(false);
  });
});

describe('createWorld1CustomPropsAndElevations (Phase 2 per-ID 3D mesh pooling)', () => {
  it('mutates prop and deck transforms in-place across drag frames with zero geometry rebuilds', () => {
    const mgr = createWorld1CustomPropsAndElevations();
    const baseZone: RoomElevationZone = {
      id: 'elev_1',
      label: 'Raised Deck',
      x: 500,
      y: 380,
      w: 240,
      d: 160,
      elevation: 24,
      hasSteps: true,
      hasRailing: true,
      materialStyle: 'WOOD_DECK',
    };
    const baseProp: RoomCustomProp = {
      id: 'prop_1',
      kind: 'PLANTER',
      x: 520,
      y: 400,
      rotation: 0,
      scale: 1,
      surfaceElevationY: 24,
    };

    mgr.sync([baseZone], [baseProp], false, 1);
    const initialPropMesh = mgr.group.getObjectByName('prop_3d_prop_1');
    const initialZoneMesh = mgr.group.getObjectByName('elev_3d_elev_1');
    expect(initialPropMesh).toBeTruthy();
    expect(initialZoneMesh).toBeTruthy();
    expect(mgr.getPoolStats?.()).toEqual({
      propRebuilds: 1,
      elevRebuilds: 1,
      multiFloorRebuilds: 0,
    });

    // Simulate 20 drag/rotate/scale frames bumping customizationRev every frame
    for (let frame = 2; frame <= 21; frame++) {
      mgr.sync(
        [{ ...baseZone, x: 500 + frame * 5, y: 380 + frame * 3 }],
        [
          {
            ...baseProp,
            x: 520 + frame * 5,
            y: 400 + frame * 3,
            rotation: frame * 0.25,
            scale: 1 + frame * 0.01,
            surfaceElevationY: frame % 2 === 0 ? 24 : 0,
          },
        ],
        false,
        frame
      );
    }

    // Same THREE.Group instances preserved in-place with ZERO rebuilds
    expect(mgr.group.getObjectByName('prop_3d_prop_1')).toBe(initialPropMesh);
    expect(mgr.group.getObjectByName('elev_3d_elev_1')).toBe(initialZoneMesh);
    expect(mgr.getPoolStats?.()).toEqual({
      propRebuilds: 1,
      elevRebuilds: 1,
      multiFloorRebuilds: 0,
    });
    expect(initialPropMesh!.rotation.y).toBeCloseTo(21 * 0.25, 5);
    expect(initialPropMesh!.position.y).toBe(0);

    // Changing deck geometry (height/style) rebuilds ONLY the deck, not the prop
    mgr.sync([{ ...baseZone, elevation: 40 }], [baseProp], false, 22);
    expect(mgr.getPoolStats?.()).toEqual({
      propRebuilds: 1,
      elevRebuilds: 2,
      multiFloorRebuilds: 0,
    });

    mgr.dispose();
  });
});
