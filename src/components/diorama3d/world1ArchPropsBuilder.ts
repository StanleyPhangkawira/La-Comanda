import * as THREE from 'three';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import type { CustomRoomLayout } from '../../utils/customRoomLayout';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import {
  getActive3DRoomDims,
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
} from './world1CameraMath';
import {
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import {
  ArchPropsBuildContext,
  buildArchWindowsAndSconces,
} from './world1ArchWindowsAndSconces';
import { buildArchPlantersAndDoor } from './world1ArchPlantersAndDoor';

export interface World1ArchPropsUpdateState {
  isDecorUpgraded: boolean;
  doorOpen: boolean;
  isOutage: boolean;
  elapsedSec: number;
}

export interface World1ArchPropsHandle {
  group: THREE.Group;
  update: (state: World1ArchPropsUpdateState) => void;
  dispose: () => void;
}

/**
 * Clean flat-bottomed trapezoidal range hood canopy extruded along +Z from the back wall.
 * Guarantees crisp rectangular underside strictly ABOVE the COCINA sign with zero downward spike.
 */
function createTrapezoidHoodGeo(
  bottomW: number,
  topW: number,
  height: number,
  depth: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-bottomW * 0.5, 0);
  shape.lineTo(bottomW * 0.5, 0);
  shape.lineTo(topW * 0.5, height);
  shape.lineTo(-topW * 0.5, height);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
}

/**
 * Builds color-faithful 3D architectural props across all 12 worlds + 5 extra themes:
 * - For INDOOR worlds: Back-Wall Windows, 8 Glowing Sconces, 4 Side-Wall Plaques,
 *   Porcelain Wall Plates, and Flat-Bottomed COCINA Range Hood
 * - For ALL worlds (INDOOR & OPEN_AIR): 4 World-Themed 3D Corner Planters & Entrance Door
 */
export interface BuildWorld1ArchPropsOptions {
  roomSize?: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
  customLayout?: CustomRoomLayout | null;
}

export function buildWorld1ArchProps(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1),
  options: BuildWorld1ArchPropsOptions = {}
): World1ArchPropsHandle {
  const { roomSize = 'STANDARD', customShape = null, customLayout = null } = options;
  const { worldTheme, layoutMode } = theme;
  const roomShape: CustomRoomShape = customShape ?? theme.roomShape;
  const isOpenAir = layoutMode === 'OPEN_AIR';
  const isAquatic = theme.id === 'underwater';
  const dims = getActive3DRoomDims(roomSize, customLayout);
  const group = new THREE.Group();
  group.name = `arch_props_${theme.id}`;

  const geometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTextures.push(t);
    return t;
  };

  const backZ = dims.topY - WORLD1_CANON_CY;
  const frontZ = dims.botY - WORLD1_CANON_CY;
  const leftX = dims.leftX - WORLD1_CANON_CX;
  const rightX = dims.rightX - WORLD1_CANON_CX;
  const roomW = dims.width;
  const roomD = dims.depth;

  const sconceGlowMats: THREE.MeshBasicMaterial[] = [];
  const sconceBulbMats: THREE.MeshBasicMaterial[] = [];
  const windowBeamMats: THREE.MeshBasicMaterial[] = [];
  const windowHaloMats: THREE.MeshBasicMaterial[] = [];
  const upgradedNodes: THREE.Object3D[] = [];

  const frameMat = mats.getSolid(worldTheme.windowFrame);
  const leafDarkMat = mats.getSolid(worldTheme.leafDark);
  const leafMidMat = mats.getSolid(worldTheme.leafMid);
  const leafLightMat = mats.getSolid(worldTheme.leafLight);
  const berryAMat = mats.getSolid(worldTheme.berryA);
  const berryBMat = mats.getSolid(worldTheme.berryB);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#F7BA55');
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  const budDotGeo = trackGeo(new THREE.SphereGeometry(3.4, 8, 6));

  const ctx: ArchPropsBuildContext = {
    group,
    mats,
    theme,
    roomSize,
    roomShape,
    isAquatic,
    backZ,
    frontZ,
    leftX,
    rightX,
    roomW,
    roomD,
    frameMat,
    creamMat,
    goldMat,
    leafDarkMat,
    leafMidMat,
    leafLightMat,
    berryAMat,
    berryBMat,
    budDotGeo,
    shadowMat,
    sconceGlowMats,
    sconceBulbMats,
    windowBeamMats,
    windowHaloMats,
    trackGeo,
    trackMat,
    trackTex,
  };

  // 1-5. INDOOR WALL FIXTURES (Omitted on OPEN_AIR worlds & bespoke Aquatic dome)
  if (!isOpenAir && !isAquatic) {
    const { backChamfer, sidePlaqueUs, kitchenBackWx, winWorldXs } = buildArchWindowsAndSconces(ctx);

    // 3. FOUR 3D SIDE-WALL FRAMED ART PLAQUES
    const plaqueOuterGeo = trackGeo(new THREE.BoxGeometry(156, 196, 12));
    const plaqueInnerGeo = trackGeo(new THREE.PlaneGeometry(126, 152));
    const awningAMat = mats.getSolid(worldTheme.awningA);
    const awningBMat = mats.getSolid(worldTheme.awningB);

    (['left', 'right'] as const).forEach((side) => {
      const wallX = side === 'left' ? leftX + 6 : rightX - 6;
      const rotY = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
      const maxZSpan = side === 'left' && roomShape === 'L_LOUNGE' ? roomD * 0.68 : roomD;
      sidePlaqueUs.forEach((uMid, idx) => {
        const wz = backZ + uMid * maxZSpan;
        const pGrp = new THREE.Group();
        pGrp.name = `${side}_plaque_${idx}`;
        pGrp.position.set(wallX, 248, wz);
        pGrp.rotation.y = rotY;

        pGrp.add(new THREE.Mesh(plaqueOuterGeo, frameMat));
        const inner = new THREE.Mesh(plaqueInnerGeo, idx === 0 ? awningBMat : awningAMat);
        inner.position.set(0, 0, 6.6);
        pGrp.add(inner);
        group.add(pGrp);
      });
    });

    // 4. DECORATIVE PORCELAIN WALL PLATES (Upgraded Decor Only — placed cleanly between windows)
    const plateGeo = trackGeo(new THREE.CylinderGeometry(24, 24, 6, 20));
    const plateRingGeo = trackGeo(new THREE.TorusGeometry(16, 2.2, 8, 20));
    const plateCenterGeo = trackGeo(new THREE.CylinderGeometry(7, 7, 7, 14));
    const backSconceLeft = leftX + backChamfer + 38;
    const plateXs =
      winWorldXs.length >= 3
        ? [(winWorldXs[0] + winWorldXs[1]) * 0.5, (winWorldXs[1] + winWorldXs[2]) * 0.5]
        : winWorldXs.length === 2
        ? [backSconceLeft + 6, (winWorldXs[0] + winWorldXs[1]) * 0.5]
        : [leftX + backChamfer + 72, rightX - backChamfer - 120];
    plateXs.forEach((px, idx) => {
      const plateGrp = new THREE.Group();
      plateGrp.name = `back_plate_${idx}`;
      plateGrp.position.set(px, 405, backZ + 5);
      const disc = new THREE.Mesh(plateGeo, creamMat);
      disc.rotation.x = Math.PI / 2;
      plateGrp.add(disc);
      const ring = new THREE.Mesh(plateRingGeo, awningAMat);
      ring.position.z = 3.2;
      plateGrp.add(ring);
      const ctr = new THREE.Mesh(plateCenterGeo, awningBMat);
      ctr.rotation.x = Math.PI / 2;
      ctr.position.z = 0.6;
      plateGrp.add(ctr);
      upgradedNodes.push(plateGrp);
      group.add(plateGrp);
    });

    // 5. FLAT-BOTTOMED TRAPEZOID COCINA RANGE HOOD & COPPER SKILLETS
    const hoodX = Math.max(leftX + 180, Math.min(rightX - 140, kitchenBackWx));
    const hoodGrp = new THREE.Group();
    hoodGrp.name = 'cocina_range_hood';
    hoodGrp.position.set(hoodX, 0, backZ + 2);

    const hoodDarkMat = mats.getSolid('#64748B');
    const hoodMidMat = mats.getSolid('#94A3B8');
    const hoodLipMat = mats.getSolid('#CBD5E1');

    const flue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(56, 650, 34)), hoodDarkMat);
    flue.position.set(0, 795, 17);
    hoodGrp.add(flue);

    const canopy = new THREE.Mesh(
      trackGeo(createTrapezoidHoodGeo(178, 108, 64, 44)),
      hoodMidMat
    );
    canopy.position.set(0, 408, 0);
    hoodGrp.add(canopy);

    const hoodLip = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(184, 12, 50, 5)),
      hoodLipMat
    );
    hoodLip.position.set(0, 398, 25);
    hoodGrp.add(hoodLip);

    const hoodGlowMat = mats.getAdditive('#FEF08A', 0.28, mats.warmGlowTex);
    sconceGlowMats.push(hoodGlowMat);
    const hoodUnderGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(148, 24)), hoodGlowMat);
    hoodUnderGlow.position.set(0, 386, 16);
    hoodGrp.add(hoodUnderGlow);

    const rackGrp = new THREE.Group();
    rackGrp.position.set(114, 372, 8);
    rackGrp.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 6, 6)), mats.getSolid('#92400E')));
    const pan1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11, 11, 4, 16)),
      mats.getSolid('#D97706')
    );
    pan1.rotation.x = Math.PI / 2;
    pan1.position.set(-9, -32, 3);
    rackGrp.add(pan1);
    const pan2 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 4, 16)),
      mats.getSolid('#B45309')
    );
    pan2.rotation.x = Math.PI / 2;
    pan2.position.set(10, -38, 3);
    rackGrp.add(pan2);
    hoodGrp.add(rackGrp);

    // 5b. DETACHED 3D COCINA TILED BACKSPLASH & AWNING ARCH
    const backsplashGrp = new THREE.Group();
    backsplashGrp.name = 'cocina_backsplash';
    const tileBgMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(worldTheme.kitchenTileB),
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      })
    );
    const tilePanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(204, 240, 4)), tileBgMat);
    tilePanel.position.set(0, 260, 2);
    backsplashGrp.add(tilePanel);

    const tileLineMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(worldTheme.kitchenBorder),
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    const vStripGeo = trackGeo(new THREE.BoxGeometry(2, 236, 1));
    [-76, -38, 0, 38, 76].forEach((tx) => {
      const strip = new THREE.Mesh(vStripGeo, tileLineMat);
      strip.position.set(tx, 260, 4.5);
      backsplashGrp.add(strip);
    });
    const hStripGeo = trackGeo(new THREE.BoxGeometry(200, 2, 1));
    [196, 260, 324].forEach((ty) => {
      const strip = new THREE.Mesh(hStripGeo, tileLineMat);
      strip.position.set(0, ty, 4.5);
      backsplashGrp.add(strip);
    });
    hoodGrp.add(backsplashGrp);

    const awningArchGrp = new THREE.Group();
    awningArchGrp.name = 'cocina_awning_arch';
    awningArchGrp.position.set(0, 330, 5);
    const alcoveOuterMesh = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(184, 72, 8, 10)),
      mats.getSolid(worldTheme.alcoveOuter)
    );
    awningArchGrp.add(alcoveOuterMesh);

    const alcoveInnerMesh = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(168, 56, 10, 8)),
      mats.getSolid(worldTheme.alcoveInner)
    );
    alcoveInnerMesh.position.z = 1;
    awningArchGrp.add(alcoveInnerMesh);

    const awningTabGeo = trackGeo(new THREE.BoxGeometry(26, 14, 12));
    for (let i = 0; i < 6; i++) {
      const tab = new THREE.Mesh(awningTabGeo, i % 2 === 0 ? awningAMat : awningBMat);
      tab.position.set(-70 + i * 28, 21, 2);
      awningArchGrp.add(tab);
    }

    const signMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        depthWrite: false,
      })
    );
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const c2d = canvas.getContext('2d');
      if (c2d) {
        c2d.clearRect(0, 0, 256, 64);
        c2d.fillStyle = '#FDE68A';
        c2d.font = '900 38px Fredoka, sans-serif';
        c2d.textAlign = 'center';
        c2d.textBaseline = 'middle';
        c2d.fillText('COCINA', 128, 34);
        const signTex = trackTex(new THREE.CanvasTexture(canvas));
        signTex.colorSpace = THREE.SRGBColorSpace;
        signTex.needsUpdate = true;
        signMat.map = signTex;
      }
    }
    const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(144, 36)), signMat);
    signMesh.name = 'cocina_sign_label';
    signMesh.position.set(0, -6, 7);
    awningArchGrp.add(signMesh);
    hoodGrp.add(awningArchGrp);

    group.add(hoodGrp);
  }

  // 6-7. CORNER PLANTERS & ENTRANCE DOOR
  const { openSignTex, closedSignTex, doorSignMat } = buildArchPlantersAndDoor(ctx, customLayout);

  let lastDoorOpen: boolean | null = null;

  const update = ({
    isDecorUpgraded,
    doorOpen,
    isOutage,
    elapsedSec,
  }: World1ArchPropsUpdateState) => {
    upgradedNodes.forEach((n) => {
      n.visible = isDecorUpgraded;
    });

    if (lastDoorOpen !== doorOpen) {
      lastDoorOpen = doorOpen;
      doorSignMat.map = doorOpen ? openSignTex : closedSignTex;
      doorSignMat.needsUpdate = true;
    }

    const sconcePulse = isOutage ? 0.06 : 0.44 + Math.sin(elapsedSec * 2.1) * 0.04;
    sconceGlowMats.forEach((m, idx) => {
      const localBreath = Math.sin(elapsedSec * 2.1 + idx * 0.9) * 0.03;
      m.opacity = isOutage ? 0.05 : Math.max(0.28, sconcePulse + localBreath);
    });
    const bulbHex = isOutage ? 0x6b5b4b : 0xfef9c3;
    sconceBulbMats.forEach((m) => m.color.setHex(bulbHex));

    const winPulse = 0.22 + Math.sin(elapsedSec * 0.8) * 0.03;
    windowHaloMats.forEach((m) => {
      m.opacity = winPulse;
    });
    windowBeamMats.forEach((m) => {
      m.opacity = isOutage ? 0.1 : 0.14 + Math.sin(elapsedSec * 0.7) * 0.02;
    });
  };

  const dispose = () => {
    group.traverse((obj) => {
      const fn = obj.userData?.disposeContent as (() => void) | undefined;
      if (typeof fn === 'function') fn();
    });
    geometries.forEach((g) => g.dispose());
    ownedMaterials.forEach((m) => m.dispose());
    ownedTextures.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
