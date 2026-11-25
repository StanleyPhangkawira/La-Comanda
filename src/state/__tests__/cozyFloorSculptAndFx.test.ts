import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { getDioramaThemeForWorld } from '../../components/diorama2d/diorama2dThemes';
import { getActive3DRoomDims, WORLD1_CANON_CX, WORLD1_CANON_CY } from '../../components/diorama3d/world1CameraMath';
import {
  buildRoomContourShape,
  createShapedFloorGeometry,
} from '../../components/diorama3d/world1FloorGeometry';
import { buildWorld1RoomShell } from '../../components/diorama3d/world1RoomBuilder';
import { getSeamlessFloorTileSpec } from '../../components/diorama3d/World1FloorAssetSvg';
import type { World1UnlitMaterialPool } from '../../components/diorama3d/world1LightingAndMats';
import { createEditorTactileFx3D } from '../../components/diorama3d/editor/editorTactileFx3D';

function createMockMatPool(): World1UnlitMaterialPool {
  const dummyTex = new THREE.Texture() as THREE.CanvasTexture;
  const dummyMat = new THREE.MeshBasicMaterial();
  return {
    getSolid: () => dummyMat,
    getAdditive: () => dummyMat,
    warmGlowTex: dummyTex,
    windowGlowTex: dummyTex,
    sunbeamTex: dummyTex,
    softShadowTex: dummyTex,
    sparkGlowTex: dummyTex,
    skyGlassTex: dummyTex,
    dispose: () => {
      dummyMat.dispose();
      dummyTex.dispose();
    },
  };
}

describe('Milestone 1: Zero-Reload Floor Sculpting & Calm Big Structural FX', () => {
  it('emits unstretched world-space UVs when repeating and normalized UVs when nonRepeating', () => {
    const dims = getActive3DRoomDims('STANDARD');
    const shape = buildRoomContourShape('RECT', dims, null);

    const repGeo = createShapedFloorGeometry(shape, dims, {
      tileW: 108,
      tileH: 96,
      nonRepeating: false,
    });
    expect(repGeo.userData.uvTileW).toBe(108);
    expect(repGeo.userData.uvTileH).toBe(96);
    expect(repGeo.userData.nonRepeating).toBe(false);
    const repPos = repGeo.getAttribute('position') as THREE.BufferAttribute;
    const repUv = repGeo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < repPos.count; i++) {
      expect(repUv.getX(i)).toBeCloseTo(repPos.getX(i) / 108, 5);
      expect(repUv.getY(i)).toBeCloseTo(-repPos.getZ(i) / 96, 5);
    }
    repGeo.dispose();

    const nonRepGeo = createShapedFloorGeometry(shape, dims, {
      tileW: 216,
      tileH: 192,
      nonRepeating: true,
    });
    expect(nonRepGeo.userData.nonRepeating).toBe(true);
    const nonRepPos = nonRepGeo.getAttribute('position') as THREE.BufferAttribute;
    const nonRepUv = nonRepGeo.getAttribute('uv') as THREE.BufferAttribute;
    const minWx = dims.leftX - WORLD1_CANON_CX;
    const minWz = dims.topY - WORLD1_CANON_CY;
    for (let i = 0; i < nonRepPos.count; i++) {
      expect(nonRepUv.getX(i)).toBeCloseTo((nonRepPos.getX(i) - minWx) / dims.width, 5);
      expect(nonRepUv.getY(i)).toBeCloseTo(1 - (nonRepPos.getZ(i) - minWz) / dims.depth, 5);
    }
    nonRepGeo.dispose();
  });

  it('swaps floor/fascia/plinth/plinthTrim geometries in-place without re-baking floorMat.map, disposes old geos, leaves walls untouched, and reverts on null', () => {
    const mats = createMockMatPool();
    const theme = getDioramaThemeForWorld(1);
    const tileSpec = getSeamlessFloorTileSpec(theme, false);
    const room = buildWorld1RoomShell(mats, theme, { roomSize: 'STANDARD' });

    const floorTransform = room.group.getObjectByName('room_floor_transform') as THREE.Group;
    const floorMesh = room.group.getObjectByName('room_floor') as THREE.Mesh;
    const fasciaMesh = room.group.getObjectByName('room_floor_fascia') as THREE.Mesh;
    const plinthMesh = room.group.getObjectByName('room_plinth') as THREE.Mesh;
    const plinthTrimMesh = room.group.getObjectByName('room_plinth_trim') as THREE.Mesh;
    const backWall = room.group.getObjectByName('room_back_wall') as THREE.Mesh;
    const leftWall = room.group.getObjectByName('room_left_wall') as THREE.Mesh;
    const rightWall = room.group.getObjectByName('room_right_wall') as THREE.Mesh;

    expect(floorTransform).toBeTruthy();
    expect(floorMesh).toBeTruthy();
    expect(fasciaMesh).toBeTruthy();
    expect(plinthMesh).toBeTruthy();
    expect(plinthTrimMesh).toBeTruthy();
    expect(room.materials.floorMesh).toBe(floorMesh);

    const floorTex = new THREE.Texture();
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    const texDisposeSpy = vi.spyOn(floorTex, 'dispose');
    const origFloorMat = room.materials.floorMat;
    origFloorMat.map = floorTex;

    const prevGeos = [
      floorMesh.geometry,
      fasciaMesh.geometry,
      plinthMesh.geometry,
      plinthTrimMesh.geometry,
    ];
    const disposeSpies = prevGeos.map((g) => vi.spyOn(g, 'dispose'));
    const origWallGeos = [backWall.geometry, leftWall.geometry, rightWall.geometry];

    // Simulate a prior dims update scaling floorTransformGroup before sculpting
    const expandedDims = getActive3DRoomDims('EXPANDED');
    room.updateDimsInPlace?.(expandedDims, 'EXPANDED', null);

    // Sculpt an expanded L-shaped contour in-place
    const lContour: Array<[number, number]> = [
      [128, 128],
      [1024, 128],
      [1024, 384],
      [768, 384],
      [768, 768],
      [128, 768],
    ];
    room.updateFloorContourInPlace?.(lContour);

    expect(floorTransform.scale.x).toBe(1);
    expect(floorTransform.scale.y).toBe(1);
    expect(floorTransform.scale.z).toBe(1);
    expect(floorTransform.position.x).toBe(0);
    expect(floorTransform.position.z).toBe(0);

    // Zero texture re-bake or material replacement
    expect(room.materials.floorMat).toBe(origFloorMat);
    expect(room.materials.floorMat.map).toBe(floorTex);
    expect(texDisposeSpy).not.toHaveBeenCalled();
    expect(floorTex.repeat.x).toBe(1);
    expect(floorTex.repeat.y).toBe(1);

    // All 4 floor/plinth geometries swapped and prior ones disposed exactly once
    const sculptedGeos = [
      floorMesh.geometry,
      fasciaMesh.geometry,
      plinthMesh.geometry,
      plinthTrimMesh.geometry,
    ];
    sculptedGeos.forEach((g, idx) => {
      expect(g).not.toBe(prevGeos[idx]);
      expect(disposeSpies[idx]).toHaveBeenCalledTimes(1);
    });

    // Walls remained 100% untouched
    expect(backWall.geometry).toBe(origWallGeos[0]);
    expect(leftWall.geometry).toBe(origWallGeos[1]);
    expect(rightWall.geometry).toBe(origWallGeos[2]);

    // Unstretched world-space UVs across sculpted contour
    const pos = floorMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const uv = floorMesh.geometry.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      expect(uv.getX(i)).toBeCloseTo(pos.getX(i) / tileSpec.tileW, 5);
      expect(uv.getY(i)).toBeCloseTo(-pos.getZ(i) / tileSpec.tileH, 5);
    }

    // Undo back to base shape by passing null
    const sculptedSpies = sculptedGeos.map((g) => vi.spyOn(g, 'dispose'));
    room.updateFloorContourInPlace?.(null);

    const revertedGeos = [
      floorMesh.geometry,
      fasciaMesh.geometry,
      plinthMesh.geometry,
      plinthTrimMesh.geometry,
    ];
    revertedGeos.forEach((g, idx) => {
      expect(g).not.toBe(sculptedGeos[idx]);
      expect(sculptedSpies[idx]).toHaveBeenCalledTimes(1);
    });

    floorMesh.geometry.computeBoundingBox();
    const bb = floorMesh.geometry.boundingBox!;
    expect(bb.min.x).toBeCloseTo(expandedDims.leftX - WORLD1_CANON_CX, 3);
    expect(bb.max.x).toBeCloseTo(expandedDims.rightX - WORLD1_CANON_CX, 3);
    expect(bb.min.z).toBeCloseTo(expandedDims.topY - WORLD1_CANON_CY, 3);
    expect(bb.max.z).toBeCloseTo(expandedDims.botY - WORLD1_CANON_CY, 3);
    expect(texDisposeSpy).not.toHaveBeenCalled();

    room.dispose();
    mats.dispose();
  });

  it('keeps elev_3d_* and wall_panel_3d_* at scale=1 and liftY=0 when hovered in editorTactileFx3D', () => {
    const fx = createEditorTactileFx3D();
    const extrasGroup = new THREE.Group();
    const wallPanelsGroup = new THREE.Group();

    const propObj = new THREE.Group();
    propObj.name = 'prop_3d_p1';
    propObj.position.y = 0;
    propObj.userData.baseY = 0;

    const elevObj = new THREE.Group();
    elevObj.name = 'elev_3d_deck1';
    elevObj.position.y = 24;
    elevObj.userData.baseY = 24;

    const wallInExtras = new THREE.Group();
    wallInExtras.name = 'wall_panel_3d_w1';
    wallInExtras.position.y = 12;
    wallInExtras.userData.baseY = 12;

    const wallInPanelsGroup = new THREE.Group();
    wallInPanelsGroup.name = 'wall_panel_3d_w2';
    wallInPanelsGroup.position.y = 0;
    wallInPanelsGroup.userData.baseY = 0;

    extrasGroup.add(propObj, elevObj, wallInExtras);
    wallPanelsGroup.add(wallInPanelsGroup);

    // Hover elev_3d_deck1 -> zero lift, zero scale bounce
    fx.applyTargetTransforms(null, extrasGroup, 1.0, { hoveredTargetKey: 'elev:deck1' }, true, {
      wallPanelsGroup,
    });
    expect(elevObj.position.y).toBe(24);
    expect(elevObj.scale.x).toBe(1);
    expect(elevObj.scale.y).toBe(1);
    expect(elevObj.scale.z).toBe(1);

    // Hover wall_panel_3d_w1 (both wall_panel: and wallpanel: key forms) -> zero lift, zero scale bounce
    fx.applyTargetTransforms(
      null,
      extrasGroup,
      1.1,
      { hoveredTargetKey: 'wall_panel:w1' },
      true,
      { wallPanelsGroup }
    );
    expect(wallInExtras.position.y).toBe(12);
    expect(wallInExtras.scale.x).toBe(1);
    expect(wallInExtras.scale.y).toBe(1);
    expect(wallInExtras.scale.z).toBe(1);

    fx.applyTargetTransforms(
      null,
      extrasGroup,
      1.2,
      { hoveredTargetKey: 'wallpanel:w2' },
      true,
      { wallPanelsGroup }
    );
    expect(wallInPanelsGroup.position.y).toBe(0);
    expect(wallInPanelsGroup.scale.x).toBe(1);
    expect(wallInPanelsGroup.scale.y).toBe(1);
    expect(wallInPanelsGroup.scale.z).toBe(1);

    // Hovering a small prop produces ZERO hover lift/bounce (only crisp white outline handles hover)
    fx.applyTargetTransforms(null, extrasGroup, 1.3, { hoveredTargetKey: 'prop:p1' }, true, {
      wallPanelsGroup,
    });
    expect(propObj.position.y).toBe(0);
    expect(propObj.scale.x).toBe(1);
    expect(propObj.scale.y).toBe(1);
    expect(propObj.scale.z).toBe(1);

    // Clicking to select a small prop triggers a lively pop/bounce spring
    fx.applyTargetTransforms(null, extrasGroup, 1.4, { selectedTargetKey: 'prop:p1' }, true, {
      wallPanelsGroup,
    });
    fx.applyTargetTransforms(null, extrasGroup, 1.46, { selectedTargetKey: 'prop:p1' }, true, {
      wallPanelsGroup,
    });
    expect(propObj.scale.x).not.toBe(1);

    fx.dispose();
  });
});
