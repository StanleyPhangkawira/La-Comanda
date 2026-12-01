import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { STANDARD_ROOM_BOUNDS } from '../../components/diorama2d/dioramaPerspective';
import { applyStoryXRayFadeToScene } from '../../components/diorama3d/stage/stageStoryXRayHelper';
import { buildFloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { createRoomEditorInteractionStore } from '../../state/roomEditorInteractionStore';
import {
  buildPlatformOrPitSlab,
  deriveGroundWallsIfAutoWrapped,
  resolveSeededWallPanels,
} from '../../components/diorama2d/viewer/editor/floorSlabActionHelpers';
import { createRoomEditorStore } from '../../state/editor/roomEditorStore';
import { createDefaultCustomRoomLayout } from '../customRoomLayout';
import { syncRidersOnDeckDeleted } from '../editor/deckRiderSync';
import {
  floorSlabToElevationZone,
  isPointInSlab,
  queryFloorSurfaceAt,
  resolveCanonicalFloorSlabs,
  syncExtraWithFloorSlabs,
} from '../editor/floorSlabModel';
import { applyShapeToStorySlabs, sculptFloorSlabsAtPoint, translateFloorSlab } from '../editor/floorSlabSculpt';
import { hydrateExtraFromRoomPresetV2, parseAndMigrateRoomPreset, serializeRoomPresetV2 } from '../editor/roomPresetV2';
import { autoSnapStaircaseToFloors, findNeedsStairsBeacons } from '../editor/stairPlacementSolver';
import { seedDefaultWallPanels } from '../editor/wallFixtureAttachment';
import { deriveContourPerimeterWallPanels } from '../editor/wallGraphSolver';
import { createDefaultRoomCustomizationExtra, RoomStaircase } from '../roomCustomizationTypes';
import { loadNamedRoomPresets, saveNamedRoomPreset } from '../roomPresetsStorage';
import { createBlankTableSlot } from '../tableEditorLayout';

const STD_BOUNDS = {
  leftX: STANDARD_ROOM_BOUNDS.canonLeftX,
  rightX: STANDARD_ROOM_BOUNDS.canonRightX,
  topY: STANDARD_ROOM_BOUNDS.canonTopY,
  botY: STANDARD_ROOM_BOUNDS.canonBotY,
};

const originalWindow = (globalThis as { window?: unknown }).window;

afterEach(() => {
  if (originalWindow === undefined) delete (globalThis as { window?: unknown }).window;
  else (globalThis as { window?: unknown }).window = originalWindow;
});

describe('Unified FloorSlab System, Atomic Undo, Wall Preservation & Presets', () => {
  it('sculpts 64px 1F tiles with ZERO jump on STANDARD RECT and OCTAGON', () => {
    const rectSlabs = resolveCanonicalFloorSlabs(createDefaultRoomCustomizationExtra(), STD_BOUNDS, 'RECT');
    expect(rectSlabs).toHaveLength(1);
    expect(rectSlabs[0].contour).toEqual([[12, 74], [1428, 74], [1428, 798], [12, 798]]);

    const resRect = sculptFloorSlabsAtPoint({
      slabs: rectSlabs, canonX: 1450, canonY: 400, story: '1F', elevationY: 0, mode: 'ADD',
    });
    expect(resRect.changed).toBe(true);
    const groundRect = resRect.slabs.find((s) => s.kind === 'GROUND')!;
    expect(isPointInSlab(1450, 400, groundRect)).toBe(true);
    expect(isPointInSlab(1450, 200, groundRect)).toBe(false);
    expect(groundRect.contour.some(([x, y]) => x === 12 && y === 74)).toBe(true);
    expect(groundRect.contour.some(([x, y]) => x === 12 && y === 798)).toBe(true);
    expect(groundRect.contour.some(([x, y]) => x === 1428 && y === 74)).toBe(true);

    const octExtra = { ...createDefaultRoomCustomizationExtra(), roomShape: 'OCTAGON' as const };
    const octSlabs = resolveCanonicalFloorSlabs(octExtra, STD_BOUNDS, 'OCTAGON');
    expect(octSlabs[0].contour).toHaveLength(8);
    const chamferVertex = octSlabs[0].contour[0];

    const resOct = sculptFloorSlabsAtPoint({
      slabs: octSlabs, canonX: 1450, canonY: 400, story: '1F', elevationY: 0, mode: 'ADD',
    });
    expect(resOct.changed).toBe(true);
    const groundOct = resOct.slabs.find((s) => s.kind === 'GROUND')!;
    expect(isPointInSlab(1450, 400, groundOct)).toBe(true);
    expect(groundOct.contour.some(([x, y]) => x === chamferVertex[0] && y === chamferVertex[1])).toBe(true);
  });

  it('supports detached 1F & 2F islands and merges them cleanly when bridged', () => {
    let slabs = resolveCanonicalFloorSlabs(createDefaultRoomCustomizationExtra(), STD_BOUNDS, 'RECT');
    slabs = sculptFloorSlabsAtPoint({
      slabs, canonX: 1632, canonY: 416, story: '1F', elevationY: 0, mode: 'ADD',
    }).slabs;
    expect(slabs.filter((s) => s.kind === 'GROUND')).toHaveLength(2);

    for (const bx of [1440, 1504, 1568]) {
      slabs = sculptFloorSlabsAtPoint({
        slabs, canonX: bx, canonY: 416, story: '1F', elevationY: 0, mode: 'ADD',
      }).slabs;
    }
    expect(slabs.filter((s) => s.kind === 'GROUND')).toHaveLength(1);

    for (const bx of [224, 416]) {
      slabs = sculptFloorSlabsAtPoint({
        slabs, canonX: bx, canonY: 224, story: '2F', elevationY: 128, mode: 'ADD',
      }).slabs;
    }
    expect(slabs.filter((s) => s.story === '2F')).toHaveLength(2);

    for (const bx of [288, 352]) {
      slabs = sculptFloorSlabsAtPoint({
        slabs, canonX: bx, canonY: 224, story: '2F', elevationY: 128, mode: 'ADD',
      }).slabs;
    }
    expect(slabs.filter((s) => s.story === '2F')).toHaveLength(1);
    expect(queryFloorSurfaceAt(352, 224, slabs, 'TOP').elevationY).toBe(128);
  });

  it('carves true interior holes (slab.holes) and splits bridges into 2 islands', () => {
    const base = resolveCanonicalFloorSlabs(createDefaultRoomCustomizationExtra(), STD_BOUNDS, 'RECT');
    const carved = sculptFloorSlabsAtPoint({
      slabs: base, canonX: 672, canonY: 416, story: '1F', elevationY: 0, mode: 'CARVE',
    });
    expect(carved.changed).toBe(true);
    const ground = carved.slabs.find((s) => s.kind === 'GROUND')!;
    expect(ground.holes).toHaveLength(1);
    expect(isPointInSlab(672, 416, ground)).toBe(false);
    expect(queryFloorSurfaceAt(672, 416, carved.slabs, 'WALKABLE_BASE').slab).toBeNull();
    expect(isPointInSlab(600, 416, ground)).toBe(true);

    let bridgeSlabs = carved.slabs;
    for (const bx of [224, 288, 352]) {
      bridgeSlabs = sculptFloorSlabsAtPoint({
        slabs: bridgeSlabs, canonX: bx, canonY: 224, story: '2F', elevationY: 128, mode: 'ADD',
      }).slabs;
    }
    expect(bridgeSlabs.filter((s) => s.story === '2F')).toHaveLength(1);

    const split = sculptFloorSlabsAtPoint({
      slabs: bridgeSlabs, canonX: 288, canonY: 224, story: '2F', elevationY: 128, mode: 'CARVE',
    });
    expect(split.changed).toBe(true);
    expect(split.slabs.filter((s) => s.story === '2F')).toHaveLength(2);
  });

  it('queries SUNKEN pits below ground (Y=-24) and supports ground holes', () => {
    const base = resolveCanonicalFloorSlabs(createDefaultRoomCustomizationExtra(), STD_BOUNDS, 'RECT');
    const pit = buildPlatformOrPitSlab({
      kind: 'SUNKEN', rect: { x: 700, y: 400, w: 192, d: 128 }, elevationY: -24,
    });
    expect(pit.kind).toBe('SUNKEN');
    expect(pit.elevationY).toBe(-24);

    const slabs = [...base, pit];
    expect(queryFloorSurfaceAt(700, 400, slabs, 'WALKABLE_BASE')).toEqual({ slab: pit, elevationY: -24 });
    expect(queryFloorSurfaceAt(700, 400, slabs, 'TOP').elevationY).toBe(-24);

    const withLoft = sculptFloorSlabsAtPoint({
      slabs, canonX: 700, canonY: 400, story: '2F', elevationY: 128, mode: 'ADD',
    }).slabs;
    expect(queryFloorSurfaceAt(700, 400, withLoft, 'WALKABLE_BASE').elevationY).toBe(-24);
    expect(queryFloorSurfaceAt(700, 400, withLoft, 'TOP').elevationY).toBe(128);

    const groundWithHole = {
      ...base[0],
      holes: [[[796, 336], [796, 464], [604, 464], [604, 336]] as Array<[number, number]>],
    };
    expect(isPointInSlab(700, 400, groundWithHole)).toBe(false);
    expect(isPointInSlab(700, 400, pit)).toBe(true);
  });

  it('snaps 2F -> 3F staircases and tracks Needs Stairs beacons across stories', () => {
    let slabs = resolveCanonicalFloorSlabs(createDefaultRoomCustomizationExtra(), STD_BOUNDS, 'RECT');
    slabs = applyShapeToStorySlabs({
      slabs, shape: 'RECT', bounds: { leftX: 256, rightX: 768, topY: 192, botY: 512 }, story: '2F',
    });
    slabs = applyShapeToStorySlabs({
      slabs, shape: 'RECT', bounds: { leftX: 384, rightX: 640, topY: 192, botY: 384 }, story: '3F',
    });
    expect(findNeedsStairsBeacons(slabs, [])).toHaveLength(2);

    const snapped3F = autoSnapStaircaseToFloors({ x: 512, y: 384, rotationY: 0, zones: [], slabs });
    expect(snapped3F.bottomY).toBe(128);
    expect(snapped3F.topY).toBe(256);

    const stair1to2: RoomStaircase = {
      id: 'st_1_2', styleId: 'stair_w1', x: 512, y: 512, width: 96, run: 148,
      bottomY: 0, topY: 128, rotationY: 0,
    };
    const after1to2 = findNeedsStairsBeacons(slabs, [stair1to2]);
    expect(after1to2).toHaveLength(1);
    expect(after1to2[0].topY).toBe(256);

    const stair2to3: RoomStaircase = {
      id: 'st_2_3', styleId: 'stair_w1', x: snapped3F.x, y: snapped3F.y, width: 96,
      run: snapped3F.run, bottomY: snapped3F.bottomY, topY: snapped3F.topY, rotationY: snapped3F.rotationY,
    };
    expect(findNeedsStairsBeacons(slabs, [stair1to2, stair2to3])).toHaveLength(0);
  });

  it('preserves carved WINDOW and ARCHWAY openings and materials across 1F floor sculpting', () => {
    const baseWalls = seedDefaultWallPanels(STD_BOUNDS, 'w5_brick');
    baseWalls[0] = {
      ...baseWalls[0],
      wallMaterialId: 'w5_brick',
      openings: [
        { id: 'op_win', kind: 'WINDOW', offsetAlong: -180, width: 140, sillY: 110, height: 140 },
        { id: 'op_arch', kind: 'ARCHWAY', offsetAlong: 180, width: 120, sillY: 0, height: 220 },
      ],
    };
    const baseExtra = {
      ...createDefaultRoomCustomizationExtra(),
      wallPanels: baseWalls,
      activeMaterials: { wall: 'w5_brick' },
    };
    const slabs = resolveCanonicalFloorSlabs(baseExtra, STD_BOUNDS, 'RECT');
    const sculpted = sculptFloorSlabsAtPoint({
      slabs, canonX: 1450, canonY: 400, story: '1F', elevationY: 0, mode: 'ADD',
    }).slabs;

    const nextWalls = deriveGroundWallsIfAutoWrapped(baseExtra, sculpted)!;
    const backWall = nextWalls.find(
      (w) => Math.abs(w.rotationY) < 0.1 && Math.abs(w.y - (STD_BOUNDS.topY - 12)) < 24
    );
    expect(backWall).toBeDefined();
    expect(backWall!.wallMaterialId).toBe('w5_brick');
    expect(backWall!.openings?.map((o) => o.kind)).toEqual(['WINDOW', 'ARCHWAY']);

    const octWalls = resolveSeededWallPanels(
      { ...createDefaultRoomCustomizationExtra(), roomShape: 'OCTAGON' },
      'STANDARD',
      null
    );
    expect(octWalls.length).toBeGreaterThan(3);

    const withIsland = sculptFloorSlabsAtPoint({
      slabs: sculpted, canonX: 1632, canonY: 416, story: '1F', elevationY: 0, mode: 'ADD',
    }).slabs;
    const islandWalls = deriveContourPerimeterWallPanels(
      withIsland[0].contour,
      nextWalls,
      'w5_brick',
      withIsland.filter((s) => s.kind === 'GROUND').map((g) => ({ contour: g.contour, bottomY: 0 }))
    );
    expect(islandWalls.some((w) => w.openings?.length === 2)).toBe(true);
    expect(islandWalls.length).toBeGreaterThan(nextWalls.length);
  });

  it('keeps coalesced pushUndoSnapshot Redo parity and atomic rider deletion Undo/Redo', () => {
    const store = createRoomEditorStore('STANDARD');
    const s0 = createBlankTableSlot(0, 4, 400, 400);
    store.syncExternalSlots([s0]);

    store.pushUndoSnapshot(true, 'Move Table', ['table:0']);
    store.syncExternalSlots([{ ...s0, x: 432, y: 400 }]);
    store.pushUndoSnapshot(true, 'Move Table', ['table:0']);
    store.syncExternalSlots([{ ...s0, x: 480, y: 416 }]);

    expect(store.undo()?.slots[0]).toMatchObject({ x: 400, y: 400 });
    expect(store.redo()?.slots[0]).toMatchObject({ x: 480, y: 416 });

    const slab2f = buildPlatformOrPitSlab({
      kind: 'PLATFORM', rect: { x: 700, y: 360, w: 256, d: 192 }, elevationY: 128,
    });
    const baseSlabs = resolveCanonicalFloorSlabs(store.getExtra(), STD_BOUNDS, 'RECT');
    store.setExtra((prev) => ({
      ...syncExtraWithFloorSlabs(prev, [...baseSlabs, slab2f]),
      customProps: [
        { id: 'p_loft', kind: 'PLANTER', x: 700, y: 360, rotation: 0, scale: 1, surfaceElevationY: 128 },
      ],
    }));
    store.syncExternalSlots([{ ...s0, x: 700, y: 360, surfaceElevationY: 128 }]);

    store.commitAtomicDocumentEdit('Delete Floor', [`elev:${slab2f.id}`], (prevDoc) => {
      const riders = syncRidersOnDeckDeleted(
        prevDoc.slots, prevDoc.customizationExtra, floorSlabToElevationZone(slab2f)
      );
      const remaining = (prevDoc.customizationExtra.floorSlabs ?? []).filter((s) => s.id !== slab2f.id);
      return {
        ...prevDoc,
        slots: riders.nextSlots ?? prevDoc.slots,
        customizationExtra: syncExtraWithFloorSlabs(
          { ...prevDoc.customizationExtra, ...(riders.nextProps ? { customProps: riders.nextProps } : {}) },
          remaining
        ),
      };
    });

    expect(store.getExtra().floorSlabs?.some((s) => s.id === slab2f.id)).toBe(false);
    expect(store.getExtra().elevationZones).toHaveLength(0);
    expect(store.getSlots()[0].surfaceElevationY).toBeUndefined();
    expect(store.getExtra().customProps[0].surfaceElevationY).toBeUndefined();

    store.undo();
    expect(store.getExtra().floorSlabs?.some((s) => s.id === slab2f.id)).toBe(true);
    expect(store.getExtra().elevationZones).toHaveLength(1);
    expect(store.getSlots()[0].surfaceElevationY).toBe(128);
    expect(store.getExtra().customProps[0].surfaceElevationY).toBe(128);

    store.redo();
    expect(store.getExtra().floorSlabs?.some((s) => s.id === slab2f.id)).toBe(false);
    expect(store.getSlots()[0].surfaceElevationY).toBeUndefined();
    expect(store.getExtra().customProps[0].surfaceElevationY).toBeUndefined();
  });

  it('round-trips NamedRoomPreset & RoomPresetV2 with floorSlabs, STANDARD roomSize, holes, and staircases', () => {
    const storeMap = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => storeMap.get(k) ?? null,
        setItem: (k: string, v: string) => { storeMap.set(k, v); },
        removeItem: (k: string) => { storeMap.delete(k); },
      },
    };

    const layout = createDefaultCustomRoomLayout('STANDARD');
    let slabs = resolveCanonicalFloorSlabs(createDefaultRoomCustomizationExtra(), STD_BOUNDS, 'RECT');
    slabs = sculptFloorSlabsAtPoint({
      slabs, canonX: 672, canonY: 416, story: '1F', elevationY: 0, mode: 'CARVE',
    }).slabs;
    const loft = translateFloorSlab(
      buildPlatformOrPitSlab({ kind: 'PLATFORM', rect: { x: 400, y: 300, w: 192, d: 128 }, elevationY: 128 }),
      64,
      44
    );
    slabs = [...slabs, loft];

    const stair: RoomStaircase = {
      id: 'st_roundtrip', styleId: 'stair_w4', x: 464, y: 408, width: 96, run: 148,
      bottomY: 0, topY: 128, rotationY: 0,
    };
    const extra = {
      ...syncExtraWithFloorSlabs(createDefaultRoomCustomizationExtra(), slabs),
      staircases: [stair],
    };
    const tables = [{ capacity: 4 as const, x: 464, y: 344, surfaceElevationY: 128 }];

    const v2Payload = serializeRoomPresetV2({
      name: 'Courtyard Atrium', roomSize: 'STANDARD', room: layout, tables, extra,
    });
    const parsedV2 = parseAndMigrateRoomPreset(JSON.stringify(v2Payload), 'EXPANDED');
    expect(parsedV2.ok).toBe(true);
    if (!parsedV2.ok) return;
    expect(parsedV2.data.roomSize).toBe('STANDARD');

    const hydrated = hydrateExtraFromRoomPresetV2(parsedV2.data);
    expect(hydrated.floorSlabs).toHaveLength(2);
    expect(hydrated.floorSlabs?.[0].holes).toHaveLength(1);
    expect(hydrated.staircases).toHaveLength(1);
    expect(hydrated.staircases?.[0].id).toBe('st_roundtrip');

    saveNamedRoomPreset({ name: 'Atrium Loft', roomSize: 'STANDARD', room: layout, tables, extra });
    const loaded = loadNamedRoomPresets();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].roomSize).toBe('STANDARD');
    expect(loaded[0].extra.floorSlabs).toHaveLength(2);
    expect(loaded[0].extra.floorSlabs?.[0].holes).toHaveLength(1);
    expect(loaded[0].extra.staircases?.[0].styleId).toBe('stair_w4');
  });

  it('keeps floors opaque by default and never raises ground actors onto upper or stairless slabs', () => {
    const store = createRoomEditorInteractionStore();
    expect(store.getState().storyXRayFade).toBe(false);

    const upperGroup = new THREE.Group();
    const slabMesh = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: false, opacity: 1 })
    );
    const slabRoot = new THREE.Group();
    slabRoot.userData.storyElevY = 128;
    slabRoot.add(slabMesh);
    upperGroup.add(slabRoot);

    applyStoryXRayFadeToScene({
      active: true,
      activeStoryElevY: 0,
      storyXRayFade: store.getState().storyXRayFade,
      groups: [upperGroup],
    });
    expect(slabMesh.material.transparent).toBe(false);
    expect(slabMesh.material.opacity).toBe(1);

    const baseSlabs = resolveCanonicalFloorSlabs(createDefaultRoomCustomizationExtra(), STD_BOUNDS, 'RECT');
    const with2fAndNoStairDeck = [
      ...sculptFloorSlabsAtPoint({
        slabs: baseSlabs,
        canonX: 480,
        canonY: 360,
        story: '2F',
        elevationY: 128,
        mode: 'ADD',
      }).slabs,
      {
        ...buildPlatformOrPitSlab({
          kind: 'PLATFORM',
          rect: { x: 820, y: 420, w: 128, d: 128 },
          elevationY: 24,
        }),
        hasSteps: false,
      },
    ];
    const extra = syncExtraWithFloorSlabs(createDefaultRoomCustomizationExtra(), with2fAndNoStairDeck);
    const topo = buildFloorTopologyContext('STANDARD', extra, null, 'RECT');

    // Ground/NPC queries (includeUpperLofts = false) stay at 1F (Y=0) under both 2F slabs and stairless platforms
    expect(getFloorElevationAt(480, 360, topo, false)).toBe(0);
    expect(getFloorElevationAt(820, 420, topo, false)).toBe(0);
    expect(getFloorElevationAt(480, 360, topo, true)).toBe(128);
  });
});
