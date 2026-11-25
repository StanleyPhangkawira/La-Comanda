import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { getDioramaThemeForWorld } from '../../components/diorama2d/diorama2dThemes';
import {
  computeWallItemOverlaps,
  getWorldWallItemSpecs,
} from '../../components/diorama3d/world1DecorZoneSync';
import { createEditorShapeOutline3D } from '../../components/diorama3d/editor/editorShapeOutline3D';
import {
  ROOM_HEIGHT_MAX,
  ROOM_WIDTH_MAX,
  WORKSPACE_BUILD_BOUNDS,
} from '../customRoomCore';
import { STANDARD_ROOM_BOUNDS } from '../../components/diorama2d/dioramaPerspective';
import { DECK_ELEVATION_MAX, createDefaultRoomLighting } from '../roomCustomizationTypes';
import { MAX_WALL_TOP_Y } from '../editor/wallFixtureAttachment';
import { createWorld1ShadowCatcher3D } from '../../components/diorama3d/world1ShadowCatcher3D';
import * as THREE_MOD from 'three';

describe('Room Editor V2 Milestone 1 — zero default overlaps & shape-matched white outlines', () => {
  it('produces zero default wall decor overlaps on fresh load across rooms and upgrade states', () => {
    const worldIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    for (const worldId of worldIds) {
      const theme = getDioramaThemeForWorld(worldId);
      for (const roomSize of ['STANDARD', 'EXPANDED'] as const) {
        for (const isDecorUpgraded of [false, true]) {
          const specs = getWorldWallItemSpecs(theme, roomSize, null, isDecorUpgraded, false, null);
          const overlaps = computeWallItemOverlaps(specs, undefined);
          expect(
            Array.from(overlaps),
            `World ${worldId} (${roomSize}, upgraded=${isDecorUpgraded}) should have 0 default wall overlaps`
          ).toEqual([]);
        }
      }
    }
  });

  it('draws a smooth oval white outline for the oval center rug and crisp edge outlines for 3D props', () => {
    const outline = createEditorShapeOutline3D();
    const floorZonesGroup = new THREE.Group();
    const rugGrp = new THREE.Group();
    rugGrp.name = 'center_rug_3d';
    const rugPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 310),
      new THREE.MeshBasicMaterial({ color: '#883344' })
    );
    rugPlane.rotation.x = -Math.PI / 2;
    rugGrp.add(rugPlane);
    floorZonesGroup.add(rugGrp);

    const extrasGroup = new THREE.Group();
    const propGrp = new THREE.Group();
    propGrp.name = 'prop_3d_lamp1';
    propGrp.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(30, 60, 30),
        new THREE.MeshBasicMaterial({ color: '#AA6622' })
      )
    );
    extrasGroup.add(propGrp);

    // Hover center rug -> oval LineLoop / Line child
    outline.sync({
      active: true,
      hoveredTargetKey: 'decor:middleCarpet',
      selectedTargetKey: null,
      groups: { floorZonesGroup, extrasGroup },
    });
    expect(outline.group.visible).toBe(true);
    expect(outline.group.children.length).toBeGreaterThan(0);

    // Hover 3D prop -> edge segments matching box silhouette
    outline.sync({
      active: true,
      hoveredTargetKey: 'prop:lamp1',
      selectedTargetKey: null,
      groups: { floorZonesGroup, extrasGroup },
    });
    expect(outline.group.visible).toBe(true);
    expect(outline.group.children.length).toBeGreaterThan(0);

    // Inactive -> hidden
    outline.sync({
      active: false,
      hoveredTargetKey: 'prop:lamp1',
      selectedTargetKey: null,
      groups: { floorZonesGroup, extrasGroup },
    });
    expect(outline.group.visible).toBe(false);

    outline.dispose();
  });

  it('keeps starting STANDARD room cozy while expanding buildable workspace 300% in X, Y & Z', () => {
    const stdW = STANDARD_ROOM_BOUNDS.canonRightX - STANDARD_ROOM_BOUNDS.canonLeftX;
    const stdH = STANDARD_ROOM_BOUNDS.canonBotY - STANDARD_ROOM_BOUNDS.canonTopY;
    expect(stdW).toBe(1416);
    expect(stdH).toBe(724);
    expect(ROOM_WIDTH_MAX).toBeGreaterThanOrEqual(stdW * 3);
    expect(ROOM_HEIGHT_MAX).toBeGreaterThanOrEqual(stdH * 3);
    expect(WORKSPACE_BUILD_BOUNDS.maxX - WORKSPACE_BUILD_BOUNDS.minX).toBeGreaterThanOrEqual(stdW * 3);
    expect(WORKSPACE_BUILD_BOUNDS.maxY - WORKSPACE_BUILD_BOUNDS.minY).toBeGreaterThanOrEqual(stdH * 3);
    expect(DECK_ELEVATION_MAX).toBeGreaterThanOrEqual(1680);
    expect(MAX_WALL_TOP_Y).toBeGreaterThanOrEqual(3600);
  });

  it('enables color-faithful soft shadows by default and tags opaque meshes as shadow casters', () => {
    expect(createDefaultRoomLighting('DEFAULT').enableShadows).toBe(true);
    const catcher = createWorld1ShadowCatcher3D();
    const grp = new THREE_MOD.Group();
    const box = new THREE_MOD.Mesh(
      new THREE_MOD.BoxGeometry(40, 40, 40),
      new THREE_MOD.MeshBasicMaterial({ color: '#EE9A2E' })
    );
    const halo = new THREE_MOD.Mesh(
      new THREE_MOD.PlaneGeometry(80, 80),
      new THREE_MOD.MeshBasicMaterial({ color: '#FEF08A', blending: THREE_MOD.AdditiveBlending })
    );
    grp.add(box, halo);

    catcher.sync({
      active: true,
      dims: { leftX: 12, rightX: 1428, topY: 74, botY: 798 },
      elevationZones: [
        {
          id: 'slab1',
          label: 'Slab',
          x: 720,
          y: 400,
          w: 220,
          d: 160,
          elevation: 64,
          hasSteps: false,
          hasRailing: false,
          materialStyle: 'WOOD_DECK',
          isFreeFloor: true,
        },
      ],
      casterGroups: [grp],
    });
    expect(catcher.group.visible).toBe(true);
    expect(box.castShadow).toBe(true);
    expect(halo.castShadow).toBe(false);
    catcher.dispose();
  });
});
