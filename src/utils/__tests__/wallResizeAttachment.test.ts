import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getDioramaThemeForWorld } from '../../components/diorama2d/diorama2dThemes';
import { RoomProjectionProvider } from '../../components/diorama2d/perspective/RoomProjectionContext';
import { canonToWorld3D } from '../../components/diorama3d/world1CameraMath';
import {
  getWorldWallItemSpecs,
  syncArchPropsDecorZones,
} from '../../components/diorama3d/world1DecorZoneSync';
import { World1FlatBackWallSvg } from '../../components/diorama3d/World1WallAssetSvgs';
import {
  createDefaultCustomRoomLayout,
  getCustomRoomCanonicalExtents,
  resizeCustomRoomEdge,
  resizeCustomRoomLayout,
} from '../customRoomLayout';

function buildMockArchPropsGroup(): THREE.Group {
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

describe('wall decorations & fixtures stay attached on room resize', () => {
  it('updates Z/X wall-normal coordinates for all indoor wall fixtures, range hood, planters, and door when resizing all 4 edges', () => {
    const theme = getDioramaThemeForWorld(1);
    const archGroup = buildMockArchPropsGroup();

    let layout = createDefaultCustomRoomLayout('STANDARD');
    layout = resizeCustomRoomEdge(layout, 'back', -40, 1);
    layout = resizeCustomRoomEdge(layout, 'left', -120, 1);
    layout = resizeCustomRoomEdge(layout, 'right', 1680, 1);
    layout = resizeCustomRoomEdge(layout, 'front', 920, 1);

    const ext = getCustomRoomCanonicalExtents(layout);
    const [leftWx, , backWz] = canonToWorld3D(ext.canonLeftX, ext.canonTopY, 0);
    const [rightWx, , frontWz] = canonToWorld3D(ext.canonRightX, ext.canonBotY, 0);

    syncArchPropsDecorZones(archGroup, 'STANDARD', theme, null, true, false, layout);

    // Back-wall fixtures stay flush on the resized back wall
    expect(archGroup.getObjectByName('window_3d_0')!.position.z).toBe(backWz + 2);
    expect(archGroup.getObjectByName('back_sconce_0')!.position.z).toBe(backWz + 2);
    expect(archGroup.getObjectByName('back_plate_0')!.position.z).toBe(backWz + 5);

    // Side-wall sconces & plaques stay flush on resized left/right walls
    expect(archGroup.getObjectByName('left_sconce_0')!.position.x).toBe(leftWx + 2);
    expect(archGroup.getObjectByName('left_plaque_0')!.position.x).toBe(leftWx + 6);
    expect(archGroup.getObjectByName('right_sconce_0')!.position.x).toBe(rightWx - 2);
    expect(archGroup.getObjectByName('right_plaque_0')!.position.x).toBe(rightWx - 6);

    // Range hood follows back + right walls
    const hoodPos = archGroup.getObjectByName('cocina_range_hood')!.position;
    expect(hoodPos.z).toBe(backWz + 2);
    expect(hoodPos.x).toBe(Math.max(leftWx + 180, Math.min(rightWx - 140, rightWx - 154)));

    // Planters stay inside resized corner bounds
    const trPlanter = archGroup.getObjectByName('planter_3d_tr')!.position;
    expect(trPlanter.x).toBeLessThanOrEqual(rightWx - 48);
    expect(trPlanter.z).toBeGreaterThanOrEqual(backWz + 44);
    const blPlanter = archGroup.getObjectByName('planter_3d_bl')!.position;
    expect(blPlanter.x).toBeGreaterThanOrEqual(leftWx + 48);
    expect(blPlanter.z).toBeLessThanOrEqual(frontWz - 36);
  });

  it('hides extra windows/sconces when room shrinks and reveals them when room expands, and syncs open-air planters & door', () => {
    const theme = getDioramaThemeForWorld(1);
    const archGroup = buildMockArchPropsGroup();

    const compactLayout = resizeCustomRoomLayout(
      createDefaultCustomRoomLayout('STANDARD'),
      1040,
      640
    );
    syncArchPropsDecorZones(archGroup, 'STANDARD', theme, null, false, false, compactLayout);
    const compactSpecs = getWorldWallItemSpecs(
      theme,
      'STANDARD',
      null,
      false,
      false,
      compactLayout
    );
    const compactWinCount = compactSpecs.filter((s) => s.id.startsWith('window_3d_')).length;
    expect(compactWinCount).toBe(2);
    expect(archGroup.getObjectByName('window_3d_2')!.visible).toBe(false);
    expect(archGroup.getObjectByName('back_sconce_3')!.visible).toBe(false);

    const wideLayout = resizeCustomRoomLayout(compactLayout, 1900, 840);
    syncArchPropsDecorZones(archGroup, 'STANDARD', theme, null, false, false, wideLayout);
    expect(archGroup.getObjectByName('window_3d_2')!.visible).toBe(true);
    expect(archGroup.getObjectByName('back_sconce_3')!.visible).toBe(true);

    // Open-air world still updates corner planters and entrance door on resize
    const openAirTheme = getDioramaThemeForWorld(6);
    const resizedOpen = resizeCustomRoomEdge(createDefaultCustomRoomLayout('STANDARD'), 'front', 960, 1);
    syncArchPropsDecorZones(archGroup, 'STANDARD', openAirTheme, null, false, false, resizedOpen);
    const [expectedDoorWx, , expectedDoorWz] = canonToWorld3D(
      resizedOpen.stations.door.x,
      resizedOpen.stations.door.y,
      0
    );
    expect(archGroup.getObjectByName('entrance_door_3d')!.position.x).toBe(expectedDoorWx);
    expect(archGroup.getObjectByName('entrance_door_3d')!.position.z).toBe(expectedDoorWz);
  });

  it('clamps custom wallItems, keeps wall-mounted panel & threshold door attached on edge resize, and shifts baked COCINA arch', () => {
    const base = createDefaultCustomRoomLayout('STANDARD');
    const baseExt = getCustomRoomCanonicalExtents(base);
    const rightPanelOffset = baseExt.canonRightX - base.stations.panel.x;
    const frontDoorOffset = baseExt.canonBotY - base.stations.door.y;

    const withWallItems = {
      ...base,
      wallItems: {
        window_3d_0: { wall: 'back' as const, along: 1380, height: 300 },
        right_plaque_0: { wall: 'right' as const, along: 740, height: 270 },
      },
    };

    // Expand right & front edges, then shrink to compact bounds
    const expanded = resizeCustomRoomEdge(
      resizeCustomRoomEdge(withWallItems, 'right', 1760, 1),
      'front',
      940,
      1
    );
    const expExt = getCustomRoomCanonicalExtents(expanded);
    expect(expExt.canonRightX - expanded.stations.panel.x).toBe(rightPanelOffset);
    expect(expExt.canonBotY - expanded.stations.door.y).toBe(frontDoorOffset);

    const shrunk = resizeCustomRoomLayout(expanded, 1080, 620);
    const shrunkExt = getCustomRoomCanonicalExtents(shrunk);
    expect(shrunk.wallItems!.window_3d_0.along).toBeLessThanOrEqual(shrunkExt.canonRightX - 103);
    expect(shrunk.wallItems!.right_plaque_0.along).toBeLessThanOrEqual(shrunkExt.canonBotY - 95);

    // Baked flat back wall SVG positions the COCINA arch cleanly at the resized right wall
    const expectedArchX = Math.max(
      expExt.canonLeftX + 180,
      Math.min(expExt.canonRightX - 140, expExt.canonRightX - 154)
    );
    const markup = renderToStaticMarkup(
      React.createElement(
        RoomProjectionProvider,
        { env: { customLayout: expanded }, children: null },
        React.createElement(World1FlatBackWallSvg, {
          theme: getDioramaThemeForWorld(1),
          roomSize: 'STANDARD',
          isDecorUpgraded: true,
          hide3DReplacedFixtures: true,
        })
      )
    );
    expect(markup).toContain(`translate(${expectedArchX}, -56)`);
  });
});
