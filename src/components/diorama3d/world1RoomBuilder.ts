import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import {
  FloorProjectorDelegate,
  getActiveFloorProjector,
  getUnifiedFloorCanonicalContour,
  setActiveFloorProjector,
  STANDARD_ROOM_BOUNDS,
} from '../diorama2d/dioramaPerspective';
import {
  canonToWorld3D,
  WORLD1_CANON_CX,
  WORLD1_PLINTH_H,
  WORLD1_ROOM_D,
  WORLD1_ROOM_W,
  WORLD1_WALL_H,
} from './world1CameraMath';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import { World1FlatFloorSvg } from './World1FloorAssetSvg';
import {
  World1FlatBackWallSvg,
  World1FlatSideWallSvg,
} from './World1WallAssetSvgs';
import {
  buildWorld1OpenAirPerimeter,
  World1OpenAirHandle,
} from './world1OpenAirBuilder';

export interface World1RoomMaterials {
  floorMat: THREE.MeshBasicMaterial;
  backWallMat: THREE.MeshBasicMaterial;
  leftWallMat: THREE.MeshBasicMaterial;
  rightWallMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export interface World1RoomBuildResult {
  group: THREE.Group;
  materials: World1RoomMaterials;
  updateOpenAir?: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

const FLAT_IDENTITY_PROJECTOR: FloorProjectorDelegate = {
  projectFloor: (x, y) => ({ x, y, scale: 1, p: 0.5, t: 0.5 }),
  unprojectFloor: (x, y) => ({ x, y }),
};

/**
 * Rasterizes an existing React SVG element into a crisp SRGB THREE.CanvasTexture
 * with max anisotropy. When `useFlatProjector` is true, temporarily swaps in a flat
 * identity projector (without bumping projector version) so DioramaProjectedFloorAndCarpetsSVG
 * renders completely un-warped canonical 2D artwork for Three.js to project in 3D.
 */
function rasterizeSvgElementToTexture(
  element: React.ReactElement,
  width: number,
  height: number,
  maxAnisotropy: number,
  onReady: (texture: THREE.CanvasTexture) => void,
  signal: { cancelled: boolean },
  useFlatProjector = false
): void {
  let markup: string;
  if (useFlatProjector) {
    const prev = getActiveFloorProjector();
    setActiveFloorProjector(FLAT_IDENTITY_PROJECTOR, false);
    try {
      markup = renderToStaticMarkup(element);
    } finally {
      setActiveFloorProjector(prev, false);
    }
  } else {
    markup = renderToStaticMarkup(element);
  }

  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    URL.revokeObjectURL(url);
    if (signal.cancelled) return;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
    texture.needsUpdate = true;
    onReady(texture);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

/**
 * Builds a THREE.Shape in (wx, -wz) space from the exact canonical floor contour
 * so rotating by -Math.PI/2 around X yields a flat XZ floor mesh at y = 0 facing +Y.
 */
function buildRoomContourShape(theme: Diorama2DThemeSpec): THREE.Shape {
  const b = STANDARD_ROOM_BOUNDS;
  const contour = getUnifiedFloorCanonicalContour(
    theme.roomShape,
    b.canonLeftX,
    b.canonRightX,
    b.canonTopY,
    b.canonBotY
  );
  const shape = new THREE.Shape();
  contour.forEach(([cx, cy], idx) => {
    const [wx, , wz] = canonToWorld3D(cx, cy, 0);
    if (idx === 0) shape.moveTo(wx, -wz);
    else shape.lineTo(wx, -wz);
  });
  shape.closePath();
  return shape;
}

/**
 * Builds the shaped floor geometry with exact planar UVs matching canonical bounds
 * [canonLeftX..canonRightX, canonTopY..canonBotY] so the baked 2D floor texture aligns 1:1.
 */
function createShapedFloorGeometry(shape: THREE.Shape): THREE.BufferGeometry {
  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);
  const halfW = WORLD1_ROOM_W * 0.5;
  const halfD = WORLD1_ROOM_D * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    uvs[i * 2] = (wx + halfW) / WORLD1_ROOM_W;
    uvs[i * 2 + 1] = 1 - (wz + halfD) / WORLD1_ROOM_D;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Builds the exact-color unlit 3D room shell across all 12 worlds + 5 extra worlds:
 * - Shaped 3D floor + extruded plinth + rim trim matching RECT, OCTAGON, or TERRACE
 * - For INDOOR worlds: full back/left/right walls + chamfered back corner walls & cutaway rims
 * - For OPEN_AIR worlds: omits enclosed walls and mounts low 3D balustrade, lantern poles,
 *   draped string lights, kitchen pergola, and world-matched panoramic sky/horizon backdrop.
 */
export function buildWorld1RoomShell(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1)
): World1RoomBuildResult {
  const { worldTheme, exterior, layoutMode, roomShape } = theme;
  const isOpenAir = layoutMode === 'OPEN_AIR';
  const group = new THREE.Group();
  group.name = `room_shell_${theme.id}`;

  const geometries: THREE.BufferGeometry[] = [];
  const staticMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    staticMaterials.push(m);
    return m;
  };

  const floorMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(worldTheme.floorBase),
    side: THREE.FrontSide,
  });
  const backWallMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(worldTheme.wallBg),
    side: THREE.FrontSide,
  });
  const leftWallMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(worldTheme.wallBg),
    side: THREE.FrontSide,
  });
  const rightWallMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(worldTheme.wallBg),
    side: THREE.FrontSide,
  });

  // 1. Shaped Floor Slab (Y = 0, exact RECT / OCTAGON / TERRACE silhouette)
  const roomShape2D = buildRoomContourShape(theme);
  const floorGeo = trackGeo(createShapedFloorGeometry(roomShape2D));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, 0, 0);
  floorMesh.name = 'room_floor';
  group.add(floorMesh);

  // 2. Extruded Shaped Plinth & Perimeter Rim Trim matching the roomShape contour
  const plinthMat = trackMat(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(exterior.plinthSide) })
  );
  const plinthGeo = trackGeo(
    new THREE.ExtrudeGeometry(roomShape2D, {
      depth: WORLD1_PLINTH_H,
      bevelEnabled: false,
    })
  );
  plinthGeo.rotateX(-Math.PI / 2);
  plinthGeo.translate(0, -WORLD1_PLINTH_H - 0.6, 0);
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.name = 'room_plinth';
  group.add(plinthMesh);

  const plinthTrimMat = trackMat(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(exterior.plinthTrim) })
  );
  const plinthTrimGeo = trackGeo(
    new THREE.ExtrudeGeometry(roomShape2D, {
      depth: 4.5,
      bevelEnabled: false,
    })
  );
  plinthTrimGeo.rotateX(-Math.PI / 2);
  plinthTrimGeo.scale(1.004, 1, 1.006);
  plinthTrimGeo.translate(0, -5.0, 0);
  const plinthTrimMesh = new THREE.Mesh(plinthTrimGeo, plinthTrimMat);
  group.add(plinthTrimMesh);

  // 3. Front Entrance Steps beneath entrance door (canonX = 106)
  const doorWorldX = 106 - WORLD1_CANON_CX;
  const stepTopMat = trackMat(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(exterior.plinthTop) })
  );
  const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(156, 14, 20)), stepTopMat);
  step1.position.set(doorWorldX, -7, WORLD1_ROOM_D * 0.5 + 10);
  group.add(step1);

  const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(176, 16, 26)), plinthMat);
  step2.position.set(doorWorldX, -20, WORLD1_ROOM_D * 0.5 + 16);
  group.add(step2);

  // 4. INDOOR Walls + Chamfered Corners OR OPEN_AIR Perimeter + Sky Panorama
  let openAirHandle: World1OpenAirHandle | null = null;

  if (isOpenAir) {
    openAirHandle = buildWorld1OpenAirPerimeter(mats, theme);
    group.add(openAirHandle.group);
  } else {
    const backInset = roomShape === 'OCTAGON' ? 76 : roomShape === 'TERRACE' ? 42 : 0;
    const sideDrop = roomShape === 'OCTAGON' ? 64 : roomShape === 'TERRACE' ? 38 : 0;
    const frontInset = roomShape === 'OCTAGON' ? 78 : roomShape === 'TERRACE' ? 44 : 0;

    // Back Wall Plane (Z = -ROOM_D/2)
    const backWallGeo = trackGeo(new THREE.PlaneGeometry(WORLD1_ROOM_W, WORLD1_WALL_H));
    const backWallMesh = new THREE.Mesh(backWallGeo, backWallMat);
    backWallMesh.position.set(0, WORLD1_WALL_H * 0.5, -WORLD1_ROOM_D * 0.5);
    backWallMesh.name = 'room_back_wall';
    group.add(backWallMesh);

    // Left & Right Side Wall Planes
    const sideSpanD = WORLD1_ROOM_D - sideDrop - frontInset * 0.6;
    const sideCenterZ = (-WORLD1_ROOM_D * 0.5 + sideDrop + (WORLD1_ROOM_D * 0.5 - frontInset * 0.6)) * 0.5;
    const sideWallGeo = trackGeo(new THREE.PlaneGeometry(sideSpanD, WORLD1_WALL_H));
    const leftWallMesh = new THREE.Mesh(sideWallGeo, leftWallMat);
    leftWallMesh.rotation.y = Math.PI / 2;
    leftWallMesh.position.set(-WORLD1_ROOM_W * 0.5, WORLD1_WALL_H * 0.5, sideCenterZ);
    leftWallMesh.name = 'room_left_wall';
    group.add(leftWallMesh);

    const rightWallMesh = new THREE.Mesh(sideWallGeo, rightWallMat);
    rightWallMesh.rotation.y = -Math.PI / 2;
    rightWallMesh.position.set(WORLD1_ROOM_W * 0.5, WORLD1_WALL_H * 0.5, sideCenterZ);
    rightWallMesh.name = 'room_right_wall';
    group.add(rightWallMesh);

    // Angled back corner chamfer walls for OCTAGON / TERRACE indoor worlds (W4, W6, W7, W12, underwater, futuristic)
    if (backInset > 0 && sideDrop > 0) {
      const chamferLen = Math.hypot(backInset, sideDrop) + 8;
      const chamferGeo = trackGeo(new THREE.PlaneGeometry(chamferLen, WORLD1_WALL_H));
      const chamferMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(worldTheme.wallBg),
          side: THREE.DoubleSide,
        })
      );
      const ang = Math.atan2(sideDrop, backInset);

      const leftChamfer = new THREE.Mesh(chamferGeo, chamferMat);
      leftChamfer.position.set(
        -WORLD1_ROOM_W * 0.5 + backInset * 0.5,
        WORLD1_WALL_H * 0.5,
        -WORLD1_ROOM_D * 0.5 + sideDrop * 0.5
      );
      leftChamfer.rotation.y = ang;
      group.add(leftChamfer);

      const rightChamfer = new THREE.Mesh(chamferGeo, chamferMat);
      rightChamfer.position.set(
        WORLD1_ROOM_W * 0.5 - backInset * 0.5,
        WORLD1_WALL_H * 0.5,
        -WORLD1_ROOM_D * 0.5 + sideDrop * 0.5
      );
      rightChamfer.rotation.y = -ang;
      group.add(rightChamfer);
    }

    // Cutaway Wall Rim Caps
    const rimThick = 24;
    const rimMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(worldTheme.wallOuterRim),
      })
    );
    const backRimMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(WORLD1_ROOM_W + rimThick * 2, rimThick, rimThick)),
      rimMat
    );
    backRimMesh.position.set(
      0,
      WORLD1_WALL_H + rimThick * 0.5,
      -WORLD1_ROOM_D * 0.5 - rimThick * 0.5
    );
    group.add(backRimMesh);

    const sideRimGeo = trackGeo(new THREE.BoxGeometry(rimThick, rimThick, sideSpanD + rimThick));
    const leftRimMesh = new THREE.Mesh(sideRimGeo, rimMat);
    leftRimMesh.position.set(
      -WORLD1_ROOM_W * 0.5 - rimThick * 0.5,
      WORLD1_WALL_H + rimThick * 0.5,
      sideCenterZ - rimThick * 0.5
    );
    group.add(leftRimMesh);

    const rightRimMesh = new THREE.Mesh(sideRimGeo, rimMat);
    rightRimMesh.position.set(
      WORLD1_ROOM_W * 0.5 + rimThick * 0.5,
      WORLD1_WALL_H + rimThick * 0.5,
      sideCenterZ - rimThick * 0.5
    );
    group.add(rightRimMesh);
  }

  const disposeMaterials = () => {
    for (const mat of [floorMat, backWallMat, leftWallMat, rightWallMat]) {
      mat.map?.dispose();
      mat.dispose();
    }
  };

  return {
    group,
    materials: {
      floorMat,
      backWallMat,
      leftWallMat,
      rightWallMat,
      dispose: disposeMaterials,
    },
    updateOpenAir: openAirHandle
      ? (elapsedSec, isOutage) => openAirHandle?.update(elapsedSec, isOutage)
      : undefined,
    dispose: () => {
      openAirHandle?.dispose();
      disposeMaterials();
      staticMaterials.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());
    },
  };
}

/**
 * Bakes exact 2D SVG floor/carpet/wall artwork into crisp CanvasTextures
 * and applies them unlit onto the 3D room shell across all 17 themes.
 */
export function bakeWorld1RoomTextures(options: {
  theme?: Diorama2DThemeSpec;
  materials: World1RoomMaterials;
  isFloorUpgraded: boolean;
  isCarpetUpgraded: boolean;
  isDecorUpgraded: boolean;
  waitingSlotY?: readonly number[];
  maxAnisotropy: number;
  onTextureApplied: () => void;
}): () => void {
  const {
    theme = getDioramaThemeForWorld(1),
    materials,
    isFloorUpgraded,
    isCarpetUpgraded,
    isDecorUpgraded,
    waitingSlotY,
    maxAnisotropy,
    onTextureApplied,
  } = options;
  const signal = { cancelled: false };

  const assignTexture = (mat: THREE.MeshBasicMaterial, tex: THREE.CanvasTexture) => {
    if (signal.cancelled) {
      tex.dispose();
      return;
    }
    const prev = mat.map;
    mat.map = tex;
    mat.color.setHex(0xffffff);
    mat.needsUpdate = true;
    prev?.dispose();
    onTextureApplied();
  };

  // Floor texture uses scoped flat-identity projector so DioramaProjectedFloorAndCarpetsSVG bakes 1:1
  rasterizeSvgElementToTexture(
    React.createElement(World1FlatFloorSvg, {
      theme,
      isFloorUpgraded,
      isCarpetUpgraded,
      waitingSlotY,
    }),
    2048,
    1048,
    maxAnisotropy,
    (tex) => assignTexture(materials.floorMat, tex),
    signal,
    true
  );

  // Skip baking indoor wall textures for OPEN_AIR worlds
  if (theme.layoutMode !== 'OPEN_AIR') {
    rasterizeSvgElementToTexture(
      React.createElement(World1FlatBackWallSvg, {
        theme,
        isDecorUpgraded,
        hide3DReplacedFixtures: true,
      }),
      2048,
      1024,
      maxAnisotropy,
      (tex) => assignTexture(materials.backWallMat, tex),
      signal
    );

    rasterizeSvgElementToTexture(
      React.createElement(World1FlatSideWallSvg, {
        theme,
        side: 'left',
        hide3DReplacedFixtures: true,
      }),
      1024,
      1024,
      maxAnisotropy,
      (tex) => assignTexture(materials.leftWallMat, tex),
      signal
    );

    rasterizeSvgElementToTexture(
      React.createElement(World1FlatSideWallSvg, {
        theme,
        side: 'right',
        hide3DReplacedFixtures: true,
      }),
      1024,
      1024,
      maxAnisotropy,
      (tex) => assignTexture(materials.rightWallMat, tex),
      signal
    );
  }

  return () => {
    signal.cancelled = true;
  };
}
