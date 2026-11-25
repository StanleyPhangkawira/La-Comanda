import { describe, expect, it } from 'vitest';
import { hasDiscreteFloorUiChange } from '../../state/floorSimStore';
import { buildFloorTopologyContext, resolveTableSurfaceElevationY } from '../../engine/floorTopology';
import { createDefaultRoomCustomizationExtra } from '../roomCustomizationTypes';
import { CROSS_WORLD_MATERIAL_SWATCHES } from '../editor/crossWorldMaterials';
import { resolveContextualPaintSwatches } from '../editor/paintContextSwatches';
import { sculptUpperFloorAtCell } from '../editor/upperFloorSculpt';
import { isDeckWalkableUnderneath } from '../editor/cozyContextRules';
import { WORLD_WINDOW_STYLE_CATALOG } from '../editor/windowStyleCatalog';
import { snapCanonPointToEditorSurface } from '../../components/diorama3d/editor/surfaceRaycastSnap';
import { getDioramaThemeForWorld } from '../../components/diorama2d/diorama2dThemes';
import { getRoomBounds } from '../../components/diorama2d/dioramaPerspective';
import {
  computeWallItemOverlaps,
  getWorldWallItemSpecs,
} from '../../components/diorama3d/world1DecorZoneSync';
import { getWallSpecCanonPose } from '../editor/wallFixtureAttachment';
import { FloorSimState } from '../../engine/floorSimHelpers';

function makeMinimalSimState(startingPeriodSec: number): FloorSimState {
  return {
    slots: [],
    waitingQueue: [],
    pendingParties: [],
    pendingPhoneCalls: 0,
    totalTableParties: 0,
    angryDepartures: 0,
    coolerReady: true,
    podiumReady: true,
    podiumActiveSec: 0,
    vinylUsesRemaining: 0,
    vinylActiveSec: 0,
    vinylCooldownSec: 0,
    stylistAvailable: false,
    stylistUsedCount: 0,
    electricityOutage: false,
    hasIndoorPatio: false,
    patioWeather: 'CLEAR',
    awningExtendedSec: 0,
    awningCooldownSec: 0,
    startingPeriodSec,
    actionChain: { type: null, count: 0, visibleSec: 0 },
    activePhoneCall: null,
    packagingSlot: null,
    passSlots: [],
    chef: { state: 'IDLE', activeOrder: null, carryingOrder: null, orderQueue: [], targetPassSlot: null } as unknown as FloorSimState['chef'],
    server: {
      carryingDrink: false,
      carryingDessert: false,
      carryingTapas: false,
      heldTrays: [],
      activeTask: null,
      taskQueue: [],
      cameraFlashSec: 0,
    } as unknown as FloorSimState['server'],
  } as unknown as FloorSimState;
}

describe('Room Editor V2 Polish & Unification + Starting-Level Diff', () => {
  it('fires discrete UI notifications on EVERY 0.5s pulse step during level-start comparison', () => {
    const timestamps = [3.0, 2.49, 1.99, 1.49, 0.99, 0.49, 0.0];
    for (let i = 1; i < timestamps.length; i++) {
      const prev = makeMinimalSimState(timestamps[i - 1]);
      const next = makeMinimalSimState(timestamps[i]);
      expect(hasDiscreteFloorUiChange(prev, next)).toBe(true);
    }
    // Staying within the same 0.5s beat does not cause unnecessary re-renders
    expect(hasDiscreteFloorUiChange(makeMinimalSimState(2.9), makeMinimalSimState(2.6))).toBe(false);
  });

  it('sculpts custom L-shaped 2nd floors, merges touching clusters, carves cleanly, and never teleports ground items', () => {
    // 1. Paint first 2F tile
    const s1 = sculptUpperFloorAtCell({
      zones: [],
      canonX: 500,
      canonY: 400,
      elevationY: 128,
      mode: 'ADD',
    });
    expect(s1.changed).toBe(true);
    expect(s1.zones).toHaveLength(1);
    expect(s1.zones[0].isFreeFloor).toBe(true);
    expect(s1.zones[0].cells).toHaveLength(1);
    expect(s1.zones[0].contour?.length).toBeGreaterThanOrEqual(4);
    expect(isDeckWalkableUnderneath(s1.zones[0])).toBe(true);

    // 2. Extend east + south into an L-shape
    const s2 = sculptUpperFloorAtCell({
      zones: s1.zones,
      canonX: 628,
      canonY: 400,
      elevationY: 128,
      mode: 'ADD',
    });
    const s3 = sculptUpperFloorAtCell({
      zones: s2.zones,
      canonX: 628,
      canonY: 528,
      elevationY: 128,
      mode: 'ADD',
    });
    expect(s3.zones).toHaveLength(1);
    expect(s3.zones[0].cells).toHaveLength(3);
    expect(s3.zones[0].contour?.length).toBe(6); // True 6-vertex L-shape polygon!

    // 3. Verify ground table beneath the 2nd floor stays at Y=0 (zero teleport!)
    const extra = { ...createDefaultRoomCustomizationExtra(), elevationZones: s3.zones };
    const topo = buildFloorTopologyContext('STANDARD', extra);
    expect(resolveTableSurfaceElevationY({ x: 500, y: 400 }, topo)).toBe(0);
    // And an upper-floor table explicitly at Y=128 stays at Y=128
    expect(resolveTableSurfaceElevationY({ x: 500, y: 400, surfaceElevationY: 128 }, topo)).toBe(128);

    // 4. Carve tile back off
    const s4 = sculptUpperFloorAtCell({
      zones: s3.zones,
      canonX: 628,
      canonY: 528,
      elevationY: 128,
      mode: 'CARVE',
    });
    expect(s4.changed).toBe(true);
    expect(s4.zones[0].cells).toHaveLength(2);
  });

  it('exposes all 24+ Base and Upgraded world floor designs in Paint mode', () => {
    const floorSwatches = CROSS_WORLD_MATERIAL_SWATCHES.filter((s) => s.category === 'FLOOR');
    const baseWorlds = floorSwatches.filter((s) => s.sourceWorld >= 1 && s.sourceWorld <= 12 && !s.isUpgraded);
    const upgWorlds = floorSwatches.filter((s) => s.sourceWorld >= 1 && s.sourceWorld <= 12 && s.isUpgraded);
    expect(baseWorlds).toHaveLength(12);
    expect(upgWorlds).toHaveLength(12);
    expect(floorSwatches.length).toBeGreaterThanOrEqual(26);

    const extra = createDefaultRoomCustomizationExtra();
    const palette = resolveContextualPaintSwatches({ kind: 'FLOOR_MAIN', canonX: 720, canonY: 436 }, [], extra);
    expect(palette).not.toBeNull();
    expect(palette!.outer.length).toBeGreaterThanOrEqual(14);
    expect(palette!.inner).toHaveLength(12);
  });

  it('unifies all 8 World Window Styles on both Scenic Windows and carved Wall Windows', () => {
    expect(WORLD_WINDOW_STYLE_CATALOG).toHaveLength(8);
    const extra = {
      ...createDefaultRoomCustomizationExtra(),
      wallPanels: [
        {
          id: 'wall_back',
          x: 720,
          y: 80,
          length: 1200,
          bottomY: 0,
          height: 360,
          thickness: 20,
          rotationY: 0,
          openings: [
            { id: 'op_win', kind: 'WINDOW' as const, offsetAlong: 0, width: 140, sillY: 110, height: 140 },
            { id: 'op_arch', kind: 'ARCHWAY' as const, offsetAlong: 240, width: 120, sillY: 0, height: 200 },
          ],
        },
      ],
    };

    const scenicPal = resolveContextualPaintSwatches(
      { kind: 'OBJECT', target: { kind: 'WALL_ITEM', itemId: 'window_3d_0', wall: 'back' }, canonX: 400, canonY: 80 },
      [],
      extra
    );
    const wallWinPal = resolveContextualPaintSwatches(
      { kind: 'OBJECT', target: { kind: 'WALL_OPENING', wallId: 'wall_back', openingId: 'op_win' }, canonX: 720, canonY: 80 },
      [],
      extra
    );
    const archPal = resolveContextualPaintSwatches(
      { kind: 'OBJECT', target: { kind: 'WALL_OPENING', wallId: 'wall_back', openingId: 'op_arch' }, canonX: 960, canonY: 80 },
      [],
      extra
    );

    expect(scenicPal?.outer).toHaveLength(8);
    expect(wallWinPal?.outer).toHaveLength(8);
    expect(scenicPal?.inner.length).toBeGreaterThanOrEqual(7);
    expect(wallWinPal?.inner.length).toBeGreaterThanOrEqual(7);
    expect(archPal?.outer.length).toBeGreaterThanOrEqual(7);
  });

  it('allows furnishing floors built anywhere in the 300% expanded yard without clamping to starting bounds', () => {
    const farFloor = sculptUpperFloorAtCell({
      zones: [],
      canonX: 2400,
      canonY: 1200,
      elevationY: 128,
      mode: 'ADD',
    });
    const extra = { ...createDefaultRoomCustomizationExtra(), elevationZones: farFloor.zones };
    const topo = buildFloorTopologyContext('STANDARD', extra);
    const snapped = snapCanonPointToEditorSurface({
      rawCanonX: 2400,
      rawCanonY: 1200,
      topology: topo,
      snapGrid: true,
      elevationOverride: 128,
    });
    expect(snapped.canonX).toBe(2400);
    expect(snapped.canonY).toBe(1200);
    expect(snapped.elevationY).toBe(128);
    expect(snapped.valid).toBe(true);
  });

  it('painting an unmoved Scenic Window preserves its original wall position without jumping or overlapping', () => {
    const theme = getDioramaThemeForWorld(1);
    const specs = getWorldWallItemSpecs(theme, 'STANDARD', null, false, false, null);
    const rightWin = specs.find((s) => s.id === 'window_3d_2');
    expect(rightWin).toBeTruthy();

    const paintedWallItems = {
      window_3d_2: { wall: 'back' as const, windowStyle: 'stained' as const, hidden: false },
    };
    const bounds = getRoomBounds('STANDARD', null);
    const pose = getWallSpecCanonPose(rightWin!, bounds, paintedWallItems);
    expect(pose.x).toBe(rightWin!.defaultAlong);
    expect(pose.elevationY).toBe(rightWin!.defaultHeight);

    const overlaps = computeWallItemOverlaps(specs, paintedWallItems);
    expect(overlaps.size).toBe(0);
  });
});
