import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import {
  World1SolidMaterial,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import { buildScenicWindowContent3D } from './world1ScenicWindowMesh';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

export interface ArchPropsBuildContext {
  group: THREE.Group;
  mats: World1UnlitMaterialPool;
  theme: Diorama2DThemeSpec;
  roomSize: DioramaRoomSize;
  roomShape: CustomRoomShape;
  isAquatic: boolean;
  backZ: number;
  frontZ: number;
  leftX: number;
  rightX: number;
  roomW: number;
  roomD: number;
  frameMat: World1SolidMaterial;
  creamMat: World1SolidMaterial;
  goldMat: World1SolidMaterial;
  leafDarkMat: World1SolidMaterial;
  leafMidMat: World1SolidMaterial;
  leafLightMat: World1SolidMaterial;
  berryAMat: World1SolidMaterial;
  berryBMat: World1SolidMaterial;
  budDotGeo: THREE.BufferGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  sconceGlowMats: THREE.MeshBasicMaterial[];
  sconceBulbMats: THREE.MeshBasicMaterial[];
  sconcePointLights: THREE.PointLight[];
  windowBeamMats: THREE.MeshBasicMaterial[];
  windowHaloMats: THREE.MeshBasicMaterial[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

export interface ArchWindowsResult {
  backChamfer: number;
  isChamfered: boolean;
  sidePlaqueUs: number[];
  kitchenBackWx: number;
  winWorldXs: number[];
}

/**
 * Builds 3D back-wall windows (Section 1) and 8 glowing sconces (Section 2)
 * for indoor non-aquatic worlds.
 */
export function buildArchWindowsAndSconces(ctx: ArchPropsBuildContext): ArchWindowsResult {
  const {
    group,
    mats,
    theme,
    roomShape,
    backZ,
    leftX,
    rightX,
    roomD,
    frameMat,
    goldMat,
    leafDarkMat,
    leafMidMat,
    berryAMat,
    berryBMat,
    budDotGeo,
    sconceGlowMats,
    sconceBulbMats,
    sconcePointLights,
    windowBeamMats,
    windowHaloMats,
    trackGeo,
    trackMat,
  } = ctx;

  const winW = 170;
  const winCenterY = 298;

  const backChamfer =
    roomShape === 'OCTAGON' || roomShape === 'COURTYARD' ? 90 : roomShape === 'TERRACE' ? 56 : 0;
  // Anchor default window & hood positions to room bounds (independent of Chef's Table position)
  const kitchenBackWx = rightX - 154;
  const winSpanLeft = leftX + backChamfer + 168;
  const winSpanRight = Math.min(rightX - backChamfer - 168, kitchenBackWx - 248);
  const MAX_BACK_WINDOWS = 3;
  const winCount = winSpanRight - winSpanLeft >= 760 ? 3 : winSpanRight - winSpanLeft >= 440 ? 2 : 1;
  const winWorldXs: number[] = [];
  for (let i = 0; i < winCount; i++) {
    const t = winCount === 1 ? 0.5 : i / (winCount - 1);
    winWorldXs.push(winSpanLeft + t * Math.max(0, winSpanRight - winSpanLeft));
  }

  for (let idx = 0; idx < MAX_BACK_WINDOWS; idx++) {
    const winWorldX = winWorldXs[idx] ?? winWorldXs[winWorldXs.length - 1] ?? 0;
    const winGrp = new THREE.Group();
    winGrp.name = `window_3d_${idx}`;
    winGrp.visible = idx < winWorldXs.length;
    winGrp.position.set(winWorldX, winCenterY, backZ + 2);

    const built = buildScenicWindowContent3D({
      mats,
      theme,
      usePbr: Boolean(mats.stylizedPbr),
    });
    winGrp.add(built.contentGroup);
    winGrp.userData.mats = mats;
    winGrp.userData.styleSig = '';
    winGrp.userData.disposeContent = built.dispose;
    windowHaloMats.push(built.haloMat);
    windowBeamMats.push(built.beamMat);

    group.add(winGrp);
  }

  // 2. EIGHT SCULPTED GLOWING WALL SCONCES (4 Back Wall + 4 Side Walls)
  const sconceMountGeo = trackGeo(new THREE.BoxGeometry(10, 18, 8));
  const sconceRosetteGeo = trackGeo(new THREE.CylinderGeometry(11, 12.5, 5, 16));
  const sconceArmGeo = trackGeo(new THREE.CylinderGeometry(2.4, 2.8, 16, 10));
  const sconceCollarGeo = trackGeo(new THREE.CylinderGeometry(6.5, 9.5, 7, 14));
  const sconceShadeGeo = trackGeo(new THREE.CylinderGeometry(8, 15, 16, 14));
  const sconceGlobeGeo = trackGeo(new THREE.SphereGeometry(11.5, 14, 12));
  const sconceBulbGeo = trackGeo(new THREE.SphereGeometry(6.5, 10, 8));
  const sconceHaloGeo = trackGeo(new THREE.PlaneGeometry(176, 148));
  const sideSconceHaloGeo = trackGeo(new THREE.PlaneGeometry(132, 110));
  const wallConeGeo = trackGeo(new THREE.PlaneGeometry(196, 224));
  const brassDarkMat = mats.stylizedPbr
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#9A5B22'),
          roughness: 0.3,
          metalness: 0.58,
          envMapIntensity: 0.95,
        })
      )
    : mats.getSolid('#B45309');
  const brassShadeMat = mats.stylizedPbr
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#EAB34A'),
          roughness: 0.24,
          metalness: 0.62,
          envMapIntensity: 1.05,
        })
      )
    : mats.getSolid('#F7BA55');

  const createSconce = (isSide: boolean): THREE.Group => {
    const sGrp = new THREE.Group();
    const glowOpacity = mats.stylizedPbr ? (isSide ? 0.56 : 0.62) : isSide ? 0.42 : 0.48;
    const glowMat = mats.getAdditive(
      mats.stylizedPbr ? '#FFB44A' : '#FFD97D',
      glowOpacity,
      mats.warmGlowTex
    );
    glowMat.userData.lookRole = 'sconceHalo';
    sconceGlowMats.push(glowMat);
    const halo = new THREE.Mesh(isSide ? sideSconceHaloGeo : sconceHaloGeo, glowMat);
    halo.userData.noMerge = true;
    if (mats.stylizedPbr) {
      halo.scale.setScalar(isSide ? 1.56 : 1.66);
      halo.position.set(0, -10, 5);
    } else {
      halo.position.set(0, -18, 3);
    }
    sGrp.add(halo);

    if (mats.stylizedPbr) {
      // Soft vertical scalloped amber wall-light cone painting warm light down wood wainscoting (0 fragment-shader PointLights!)
      const coneMat = mats.getAdditive('#FF9E2C', isSide ? 0.48 : 0.52, mats.warmGlowTex);
      coneMat.userData.lookRole = 'sconceCone';
      sconceGlowMats.push(coneMat);
      const coneMesh = new THREE.Mesh(wallConeGeo, coneMat);
      coneMesh.userData.noMerge = true;
      coneMesh.scale.set(1.22, 1.28, 1);
      coneMesh.position.set(0, -30, 3.8);
      sGrp.add(coneMesh);

      // Sculpted antique-brass rosette backplate + curved arm + collar + glowing frosted glass globe
      const brassGrp = new THREE.Group();
      brassGrp.scale.setScalar(1.26);

      const rosette = new THREE.Mesh(sconceRosetteGeo, brassDarkMat);
      rosette.rotation.x = Math.PI / 2;
      rosette.position.set(0, 10, 3);
      brassGrp.add(rosette);

      const arm = new THREE.Mesh(sconceArmGeo, brassShadeMat);
      arm.rotation.x = Math.PI / 2.6;
      arm.position.set(0, 6, 11);
      brassGrp.add(arm);

      const collar = new THREE.Mesh(sconceCollarGeo, brassShadeMat);
      collar.position.set(0, 2, 18);
      brassGrp.add(collar);
      mergeStaticMeshesByMaterial(brassGrp, trackGeo);

      // High-emissive frosted warm-cream glass globe (clean warm glow even without Bloom!)
      const bulbMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#FFF0AE').multiplyScalar(1.65),
        })
      );
      bulbMat.userData.lookRole = 'sconceBulb';
      sconceBulbMats.push(bulbMat);
      const globe = new THREE.Mesh(sconceGlobeGeo, bulbMat);
      globe.userData.noMerge = true;
      globe.scale.set(1.0, 1.08, 1.0);
      globe.position.set(0, -9, 18);
      brassGrp.add(globe);
      sGrp.add(brassGrp);
    } else {
      const mount = new THREE.Mesh(sconceMountGeo, brassDarkMat);
      mount.position.set(0, 6, 6);
      sGrp.add(mount);

      const shade = new THREE.Mesh(sconceShadeGeo, brassShadeMat);
      shade.position.set(0, 0, 14);
      sGrp.add(shade);

      const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#FEF9C3') }));
      sconceBulbMats.push(bulbMat);
      const bulb = new THREE.Mesh(sconceBulbGeo, bulbMat);
      bulb.position.set(0, -8, 14);
      sGrp.add(bulb);
    }
    return sGrp;
  };

  const backSconceLeft = leftX + backChamfer + 38;
  const backSconceRight = rightX - backChamfer - 42;
  const backSconceXs: number[] = [];
  if (winWorldXs.length === 0) {
    [0.08, 0.34, 0.62, 0.88].forEach((u) => {
      backSconceXs.push(backSconceLeft + u * Math.max(200, backSconceRight - backSconceLeft));
    });
  } else {
    const firstLeftClear = winWorldXs[0] - winW * 0.5 - 36;
    backSconceXs.push(Math.max(backSconceLeft, Math.min(firstLeftClear, backSconceLeft + 8)));
    for (let i = 0; i < winWorldXs.length - 1; i++) {
      backSconceXs.push((winWorldXs[i] + winWorldXs[i + 1]) * 0.5);
    }
    // Keep rightmost back sconce strictly on open wood between Window 3 & COCINA backsplash
    const kitchenLeftClear = kitchenBackWx - 104;
    const lastWinRight = winWorldXs[winWorldXs.length - 1] + winW * 0.5;
    if (kitchenLeftClear - lastWinRight >= 54) {
      backSconceXs.push((lastWinRight + kitchenLeftClear) * 0.5);
    }
  }
  const MAX_BACK_SCONCES = 4;
  for (let idx = 0; idx < MAX_BACK_SCONCES; idx++) {
    const sx = backSconceXs[idx] ?? backSconceXs[backSconceXs.length - 1] ?? 0;
    const sconce = createSconce(false);
    sconce.name = `back_sconce_${idx}`;
    sconce.visible = idx < backSconceXs.length;
    sconce.position.set(sx, 280, backZ + 2);
    group.add(sconce);
  }

  const isChamfered = roomShape !== 'RECT';
  const sideSconceUs = isChamfered ? [0.16, 0.8] : [0.14, 0.8];
  const sidePlaqueUs = isChamfered ? [0.36, 0.64] : [0.34, 0.62];

  (['left', 'right'] as const).forEach((side) => {
    const wallX = side === 'left' ? leftX + 2 : rightX - 2;
    const rotY = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
    const maxZSpan = side === 'left' && roomShape === 'L_LOUNGE' ? roomD * 0.68 : roomD;
    sideSconceUs.forEach((u, idx) => {
      const wz = backZ + u * maxZSpan;
      const sconce = createSconce(true);
      sconce.name = `${side}_sconce_${idx}`;
      sconce.position.set(wallX, 328, wz);
      sconce.rotation.y = rotY;
      group.add(sconce);
    });
  });

  return { backChamfer, isChamfered, sidePlaqueUs, kitchenBackWx, winWorldXs };
}
