import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getDioramaThemeForWorld } from '../../components/diorama2d/diorama2dThemes';
import { computeWallTileRepeatX } from '../../components/diorama3d/wallTileTextureCache';
import { createWorld1WallPanelsManager } from '../../components/diorama3d/world1WallPanelsBuilder';
import {
  applyLockedPoseToCamera,
  applyOrbitPoseToCamera,
  createThreeFloorProjector,
} from '../../components/diorama3d/world1CameraMath';
import {
  evaluateEditorDragGuides,
  resolveEditorTargetAnchor3D,
} from '../../components/diorama3d/editor/editorDragSnapMath';
import {
  getWorldWallItemSpecs,
  syncArchPropsDecorZones,
} from '../../components/diorama3d/world1DecorZoneSync';
import {
  createDefaultCustomRoomLayout,
  WORKSPACE_BUILD_BOUNDS,
} from '../customRoomLayout';
import { loadNamedRoomPresets } from '../roomPresetsStorage';
import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  RoomWallPanel,
} from '../roomCustomizationTypes';
import {
  DEFAULT_WALL_HEIGHT,
  DEFAULT_WALL_THICKNESS,
  getCocinaHoodCanonPose,
  getWallSpecCanonPose,
  isFixtureSupportedByWallPanels,
  MIN_WALL_HEIGHT,
  MIN_WALL_LENGTH,
  resizeWallPanelByHandle,
  resolveWallPanelEndpoints,
  seedDefaultWallPanels,
} from '../editor/wallFixtureAttachment';

function buildFixtureMockArchGroup(): THREE.Group {
  const grp = new THREE.Group();
  const names = [
    'window_3d_0',
    'window_3d_1',
    'window_3d_2',
    'back_sconce_0',
    'back_sconce_1',
    'back_sconce_2',
    'back_sconce_3',
    'left_sconce_0',
    'left_sconce_1',
    'right_sconce_0',
    'right_sconce_1',
    'left_plaque_0',
    'left_plaque_1',
    'right_plaque_0',
    'right_plaque_1',
    'back_plate_0',
    'back_plate_1',
    'cocina_range_hood',
    'planter_3d_tl',
    'planter_3d_tr',
    'planter_3d_bl',
    'planter_3d_br',
    'entrance_door_3d',
  ];
  for (const name of names) {
    const child = new THREE.Group();
    child.name = name;
    grp.add(child);
  }
  return grp;
}

describe('detached thick 3D walls, UV tiling, 4-way resize & auto-breaking fixtures', () => {
  it('computes repeating wall UV repeat.x = length / 280', () => {
    expect(computeWallTileRepeatX(280)).toBe(1);
    expect(computeWallTileRepeatX(560)).toBe(2);
    expect(computeWallTileRepeatX(140)).toBe(0.5);
    expect(computeWallTileRepeatX(1464)).toBeCloseTo(1464 / 280, 5);
  });

  it('seeds 3 independent thick wall panels flush with room bounds and preserves undefined vs []', () => {
    const seeded = seedDefaultWallPanels(
      { leftX: 12, rightX: 1428, topY: 74, botY: 798 },
      'w3-wall'
    );
    expect(seeded).toHaveLength(3);
    const back = seeded.find((w) => w.id === 'wall_back')!;
    const left = seeded.find((w) => w.id === 'wall_left')!;
    const right = seeded.find((w) => w.id === 'wall_right')!;

    expect(back.thickness).toBe(DEFAULT_WALL_THICKNESS);
    expect(back.height).toBe(DEFAULT_WALL_HEIGHT);
    expect(back.y + back.thickness * 0.5).toBe(74); // Inner face flush with topY
    expect(back.length).toBe(1416 + DEFAULT_WALL_THICKNESS * 2);
    expect(left.x + left.thickness * 0.5).toBe(12); // Inner face flush with leftX
    expect(right.x - right.thickness * 0.5).toBe(1428); // Inner face flush with rightX
    expect(back.wallMaterialId).toBe('w3-wall');

    const undefExtra = createDefaultRoomCustomizationExtra();
    expect(undefExtra.wallPanels).toBeUndefined();
    expect(cloneRoomCustomizationExtra(undefExtra).wallPanels).toBeUndefined();

    const deletedAllExtra = { ...undefExtra, wallPanels: [] };
    expect(cloneRoomCustomizationExtra(deletedAllExtra).wallPanels).toEqual([]);
  });

  it('supports 4-way wall resizing anchoring opposite edge/endpoint and clamping minimums', () => {
    const wall: RoomWallPanel = {
      id: 'w1',
      x: 500,
      y: 100,
      length: 400,
      bottomY: 0,
      height: 600,
      thickness: 24,
      rotationY: 0,
    };
    const origEnds = resolveWallPanelEndpoints(wall);
    expect(origEnds.a).toEqual({ x: 300, y: 100 });
    expect(origEnds.b).toEqual({ x: 700, y: 100 });

    // Resize left endpoint outward by pulling to x=200 (right endpoint stays anchored at 700)
    const leftGrown = resizeWallPanelByHandle(wall, 'left', { x: 200, y: 100 });
    expect(resolveWallPanelEndpoints(leftGrown).b).toEqual({ x: 700, y: 100 });
    expect(resolveWallPanelEndpoints(leftGrown).a).toEqual({ x: 200, y: 100 });
    expect(leftGrown.length).toBe(500);

    // Resize right endpoint inward past min length (clamped to MIN_WALL_LENGTH, left end anchored)
    const rightMin = resizeWallPanelByHandle(wall, 'right', { x: 310, y: 100 });
    expect(rightMin.length).toBe(MIN_WALL_LENGTH);
    expect(resolveWallPanelEndpoints(rightMin).a).toEqual({ x: 300, y: 100 });

    // Resize top height (bottomY anchored at 0)
    const loweredTop = resizeWallPanelByHandle(wall, 'top', -700);
    expect(loweredTop.bottomY).toBe(0);
    expect(loweredTop.height).toBe(MIN_WALL_HEIGHT);

    // Resize bottom elevation upward (top edge anchored at 600)
    const raisedBottom = resizeWallPanelByHandle(wall, 'bottom', 200);
    expect(raisedBottom.bottomY).toBe(200);
    expect(raisedBottom.height).toBe(400);
    expect(raisedBottom.bottomY + raisedBottom.height).toBe(600);
  });

  it('auto-breaks windows, sconces, plaques, plates & COCINA hood when backing wall is deleted, moved, shortened, or lowered', () => {
    const theme = getDioramaThemeForWorld(1);
    const layout = createDefaultCustomRoomLayout('STANDARD');
    const bounds = {
      canonLeftX: 12,
      canonRightX: 1428,
      canonTopY: 74,
      canonBotY: 798,
    };
    const panels = seedDefaultWallPanels({
      leftX: bounds.canonLeftX,
      rightX: bounds.canonRightX,
      topY: bounds.canonTopY,
      botY: bounds.canonBotY,
    });
    const specs = getWorldWallItemSpecs(theme, 'STANDARD', null, true, false, layout);
    const hoodPose = getCocinaHoodCanonPose(bounds);

    // 1. All fixtures & hood are supported on seeded default walls
    for (const spec of specs) {
      const pose = getWallSpecCanonPose(spec, bounds, layout.wallItems);
      expect(isFixtureSupportedByWallPanels(pose, spec.halfW, spec.halfH, panels)).toBe(true);
    }
    expect(isFixtureSupportedByWallPanels(hoodPose, hoodPose.halfW, hoodPose.halfH, panels)).toBe(
      true
    );

    // 2. Deleted all walls ([]) -> every fixture & hood loses support and hides in 3D sync
    const archGroup = buildFixtureMockArchGroup();
    syncArchPropsDecorZones(archGroup, 'STANDARD', theme, null, true, false, layout, []);
    expect(archGroup.getObjectByName('window_3d_0')!.visible).toBe(false);
    expect(archGroup.getObjectByName('left_sconce_0')!.visible).toBe(false);
    expect(archGroup.getObjectByName('cocina_range_hood')!.visible).toBe(false);

    // 3. Back wall moved away by 120u -> back fixtures & hood break, side wall fixtures stay intact
    const movedBackPanels = panels.map((w) =>
      w.id === 'wall_back' ? { ...w, y: w.y - 120 } : w
    );
    syncArchPropsDecorZones(
      archGroup,
      'STANDARD',
      theme,
      null,
      true,
      false,
      layout,
      movedBackPanels
    );
    expect(archGroup.getObjectByName('window_3d_0')!.visible).toBe(false);
    expect(archGroup.getObjectByName('cocina_range_hood')!.visible).toBe(false);
    expect(archGroup.getObjectByName('left_sconce_0')!.visible).toBe(true);
    expect(archGroup.getObjectByName('right_plaque_0')!.visible).toBe(true);

    // 4. Back wall shortened from right end -> right-side COCINA hood & plate break, left window survives
    const shortenedBackPanels = panels.map((w) =>
      w.id === 'wall_back' ? resizeWallPanelByHandle(w, 'right', { x: 800, y: w.y }) : w
    );
    syncArchPropsDecorZones(
      archGroup,
      'STANDARD',
      theme,
      null,
      true,
      false,
      layout,
      shortenedBackPanels
    );
    expect(archGroup.getObjectByName('window_3d_0')!.visible).toBe(true);
    expect(archGroup.getObjectByName('cocina_range_hood')!.visible).toBe(false);

    // 5. Back wall lowered to height 200 -> tall windows (top 456) & hood break
    const loweredBackPanels = panels.map((w) =>
      w.id === 'wall_back' ? { ...w, height: 200 } : w
    );
    syncArchPropsDecorZones(
      archGroup,
      'STANDARD',
      theme,
      null,
      true,
      false,
      layout,
      loweredBackPanels
    );
    expect(archGroup.getObjectByName('window_3d_0')!.visible).toBe(false);
    expect(archGroup.getObjectByName('back_sconce_0')!.visible).toBe(false);
    expect(archGroup.getObjectByName('cocina_range_hood')!.visible).toBe(false);

    // 6. Restoring full panels brings back fixtures & hood
    syncArchPropsDecorZones(archGroup, 'STANDARD', theme, null, true, false, layout, panels);
    expect(archGroup.getObjectByName('window_3d_0')!.visible).toBe(true);
    expect(archGroup.getObjectByName('cocina_range_hood')!.visible).toBe(true);
  });

  it('builds thick 3D wall panels with body userData, cutaway ducking, and preserves undefined vs [] in presets storage', () => {
    const theme = getDioramaThemeForWorld(1);
    const panels = seedDefaultWallPanels({ leftX: 12, rightX: 1428, topY: 74, botY: 798 });
    const mgr = createWorld1WallPanelsManager();
    mgr.sync({ panels, theme, usePbr: false });

    const backPivot = mgr.group.getObjectByName('wall_panel_3d_wall_back')!;
    expect(backPivot).toBeTruthy();
    let foundBody = false;
    backPivot.traverse((obj) => {
      if (obj.userData?.isWallPanelBody && obj.userData?.wallPanelId === 'wall_back') {
        foundBody = true;
      }
    });
    expect(foundBody).toBe(true);

    // Camera orbiting behind the back wall smoothly ducks scale.y toward 0.14
    const camBehind = new THREE.PerspectiveCamera(45, 1, 10, 5000);
    camBehind.position.set(0, 600, -1200);
    for (let i = 0; i < 20; i++) {
      mgr.updateWallCutaways(camBehind, true, 0.05, 0, 0);
    }
    expect(backPivot.scale.y).toBeLessThan(0.5);

    // Removing all panels clears the 3D group cleanly
    mgr.sync({ panels: [], theme, usePbr: false });
    expect(mgr.group.children).toHaveLength(0);
    mgr.dispose();

    // Presets storage preserves undefined vs []
    const prevWin = (globalThis as { window?: unknown }).window;
    const storeMap = new Map<string, string>();
    storeMap.set(
      'la_comanda_room_presets_v1',
      JSON.stringify([
        {
          id: 'p_legacy',
          name: 'Legacy',
          updatedAt: 1,
          roomSize: 'STANDARD',
          room: createDefaultCustomRoomLayout('STANDARD'),
          tables: [],
          extra: {
            ...createDefaultRoomCustomizationExtra(),
          },
        },
        {
          id: 'p_nowalls',
          name: 'Open',
          updatedAt: 2,
          roomSize: 'STANDARD',
          room: createDefaultCustomRoomLayout('STANDARD'),
          tables: [],
          extra: {
            ...createDefaultRoomCustomizationExtra(),
            wallPanels: [],
          },
        },
      ])
    );
    (globalThis as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => storeMap.get(k) ?? null,
        setItem: (k: string, v: string) => storeMap.set(k, v),
      },
    };
    try {
      const loaded = loadNamedRoomPresets();
      expect(loaded).toHaveLength(2);
      expect(loaded[0].extra.wallPanels).toBeUndefined();
      expect(loaded[1].extra.wallPanels).toEqual([]);
    } finally {
      if (prevWin === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window: unknown }).window = prevWin;
    }
  });

  it('unprojects tall wall left/right handles on midY without perspective jump and supports WALL_PANEL anchor & drag-toss', () => {
    const lockedCam = new THREE.PerspectiveCamera();
    applyLockedPoseToCamera(lockedCam);
    const orbitCam = new THREE.PerspectiveCamera();
    applyOrbitPoseToCamera(orbitCam, 1280, 720);
    const projector = createThreeFloorProjector(
      lockedCam,
      orbitCam,
      () => false,
      () => ({ width: 1280, height: 720 }),
      () => null
    );

    const panels = seedDefaultWallPanels({ leftX: 12, rightX: 1428, topY: 74, botY: 798 });
    const back = panels.find((w) => w.id === 'wall_back')!;
    const ends = resolveWallPanelEndpoints(back);
    const midY = back.bottomY + Math.min(220, back.height * 0.5); // visible wall band (220)

    // Projecting right endpoint at midY and unprojecting at midY recovers the exact endpoint (zero jump)
    const rightHandleSvg = projector.projectPoint3D!(ends.b.x, ends.b.y, midY, 'STANDARD');
    const recoveredOnMidY = projector.unprojectFloorAtHeight!(
      rightHandleSvg.x,
      rightHandleSvg.y,
      midY,
      'STANDARD'
    );
    expect(recoveredOnMidY.x).toBeCloseTo(ends.b.x, 1);
    expect(recoveredOnMidY.y).toBeCloseTo(ends.b.y, 1);

    // Extending wall well beyond room bounds (> rightX + 160) is preserved at midY
    const extendedTarget = { x: 1850, y: ends.b.y };
    const extSvg = projector.projectPoint3D!(extendedTarget.x, extendedTarget.y, midY, 'STANDARD');
    const extUnproj = projector.unprojectFloorAtHeight!(extSvg.x, extSvg.y, midY, 'STANDARD');
    expect(extUnproj.x).toBeCloseTo(1850, 1);
    const extendedWall = resizeWallPanelByHandle(back, 'right', extUnproj);
    expect(resolveWallPanelEndpoints(extendedWall).b.x).toBeCloseTo(1850, 0);

    // WALL_PANEL radial anchor uses visible wall midY and drag-toss activates outside room bounds
    const extra = { ...createDefaultRoomCustomizationExtra(), wallPanels: panels };
    const anchor = resolveEditorTargetAnchor3D(
      { kind: 'WALL_PANEL', wallId: 'wall_back' },
      [],
      extra,
      'STANDARD',
      null
    );
    expect(anchor).toEqual({ canonX: back.x, canonY: back.y, height: midY });

    // Inside 300% expanded workspace -> walls can be freely placed outside the starting room
    const expandedBuildEval = evaluateEditorDragGuides({
      target: { kind: 'WALL_PANEL', wallId: 'wall_back' },
      rawX: 720,
      rawY: -80,
      slots: [],
      extra,
      roomSize: 'STANDARD',
      customLayout: null,
      freeform: false,
    });
    expect(expandedBuildEval.isTossReady).toBe(false);

    // Past the 300% expanded workspace outer boundary -> drag-toss activates cleanly
    const tossEval = evaluateEditorDragGuides({
      target: { kind: 'WALL_PANEL', wallId: 'wall_back' },
      rawX: 720,
      rawY: WORKSPACE_BUILD_BOUNDS.minY - 80,
      slots: [],
      extra,
      roomSize: 'STANDARD',
      customLayout: null,
      freeform: false,
    });
    expect(tossEval.isTossReady).toBe(true);
  });
});
