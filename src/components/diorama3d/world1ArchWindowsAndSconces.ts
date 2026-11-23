import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import {
  createRoundedBlockGeo,
  createWallRoundedPanelGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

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
  frameMat: THREE.MeshBasicMaterial;
  creamMat: THREE.MeshBasicMaterial;
  goldMat: THREE.MeshBasicMaterial;
  leafDarkMat: THREE.MeshBasicMaterial;
  leafMidMat: THREE.MeshBasicMaterial;
  leafLightMat: THREE.MeshBasicMaterial;
  berryAMat: THREE.MeshBasicMaterial;
  berryBMat: THREE.MeshBasicMaterial;
  budDotGeo: THREE.BufferGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  sconceGlowMats: THREE.MeshBasicMaterial[];
  sconceBulbMats: THREE.MeshBasicMaterial[];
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
    windowBeamMats,
    windowHaloMats,
    trackGeo,
    trackMat,
  } = ctx;

  const { worldTheme } = theme;
  const shutterLightMat = mats.getSolid(worldTheme.shutterLight);
  const shutterDarkMat = mats.getSolid(worldTheme.shutterDark);
  const flowerBoxLightMat = mats.getSolid(worldTheme.flowerBoxLight);
  const flowerBoxDarkMat = mats.getSolid(worldTheme.flowerBoxDark);
  const skyGlassMat = trackMat(new THREE.MeshBasicMaterial({ map: mats.skyGlassTex }));

  const winStyle = worldTheme.windowStyle;
  const winW = 170;
  const winH = 316;
  const winCenterY = 298;

  const winFrameOuterGeo = trackGeo(createWallRoundedPanelGeo(winW, winH, 16, 14));
  const winGlassGeo = trackGeo(new THREE.PlaneGeometry(winW - 22, winH - 24));
  const portholeOuterGeo = trackGeo(new THREE.CylinderGeometry(86, 86, 16, 28));
  const portholeInnerGeo = trackGeo(new THREE.CircleGeometry(72, 26));
  const portholeRimGeo = trackGeo(new THREE.TorusGeometry(76, 8, 10, 28));
  const archCapGeo = trackGeo(
    new THREE.CylinderGeometry(winW * 0.5, winW * 0.5, 16, 24, 1, false, 0, Math.PI)
  );
  const mullionVGeo = trackGeo(new THREE.BoxGeometry(8, winH - 18, 6));
  const mullionHGeo = trackGeo(new THREE.BoxGeometry(winW - 18, 8, 6));
  const thinMullionVGeo = trackGeo(new THREE.BoxGeometry(5, winH - 20, 5));
  const thinMullionHGeo = trackGeo(new THREE.BoxGeometry(winW - 20, 5, 5));
  const shutterBodyGeo = trackGeo(createWallRoundedPanelGeo(20, winH - 12, 10, 5));
  const shutterSlatGeo = trackGeo(new THREE.BoxGeometry(14, 5, 3));
  const fBoxBodyGeo = trackGeo(createRoundedBlockGeo(winW + 4, 24, 26, 6));
  const fBoxLipGeo = trackGeo(createRoundedBlockGeo(winW + 12, 8, 30, 5));
  const winHaloGeo = trackGeo(new THREE.PlaneGeometry(winW * 1.48, winH * 1.24));
  const sunbeamGeo = trackGeo(new THREE.PlaneGeometry(winW * 1.02, 340));
  const bushLeafGeo = trackGeo(new THREE.SphereGeometry(10.5, 10, 8));

  const backChamfer =
    roomShape === 'OCTAGON' || roomShape === 'COURTYARD' ? 90 : roomShape === 'TERRACE' ? 56 : 0;
  // Anchor default window & hood positions to room bounds (independent of Chef's Table position)
  const kitchenBackWx = rightX - 154;
  const winSpanLeft = leftX + backChamfer + 150;
  const winSpanRight = Math.min(rightX - backChamfer - 150, kitchenBackWx - 190);
  const MAX_BACK_WINDOWS = 3;
  const winCount = winSpanRight - winSpanLeft >= 780 ? 3 : winSpanRight - winSpanLeft >= 450 ? 2 : 1;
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

    if (winStyle === 'porthole') {
      const outer = new THREE.Mesh(portholeOuterGeo, frameMat);
      outer.rotation.x = Math.PI / 2;
      outer.position.set(0, 12, 8);
      winGrp.add(outer);

      const glass = new THREE.Mesh(portholeInnerGeo, skyGlassMat);
      glass.position.set(0, 12, 16.5);
      winGrp.add(glass);

      const rim = new THREE.Mesh(portholeRimGeo, goldMat);
      rim.position.set(0, 12, 17);
      winGrp.add(rim);

      const barH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(144, 7, 5)), frameMat);
      barH.position.set(0, 12, 18);
      winGrp.add(barH);
      const barV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 144, 5)), frameMat);
      barV.position.set(0, 12, 18);
      winGrp.add(barV);
    } else {
      const frameMesh = new THREE.Mesh(winFrameOuterGeo, frameMat);
      winGrp.add(frameMesh);

      if (winStyle === 'arched' || winStyle === 'stained' || winStyle === 'greenhouse') {
        const arch = new THREE.Mesh(archCapGeo, frameMat);
        arch.rotation.z = Math.PI / 2;
        arch.rotation.x = Math.PI / 2;
        arch.position.set(0, winH * 0.5 - 6, 8);
        winGrp.add(arch);
      }

      const glassMesh = new THREE.Mesh(winGlassGeo, skyGlassMat);
      glassMesh.position.set(0, 0, 16.5);
      winGrp.add(glassMesh);

      if (winStyle === 'stained') {
        [-42, 0, 42].forEach((sx, si) => {
          const gem = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(24, 24, 2)),
            si % 2 === 0 ? berryAMat : berryBMat
          );
          gem.rotation.z = Math.PI / 4;
          gem.position.set(sx, 86, 17.6);
          winGrp.add(gem);
        });
      }

      if (winStyle === 'clockwork') {
        const gearRing = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(46, 5, 8, 22)),
          goldMat
        );
        gearRing.position.set(0, 12, 18.2);
        winGrp.add(gearRing);
        const hand1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 34, 4)), goldMat);
        hand1.position.set(0, 26, 19);
        winGrp.add(hand1);
        const hand2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 5, 4)), goldMat);
        hand2.position.set(10, 12, 19);
        winGrp.add(hand2);
      } else if (winStyle === 'loft' || winStyle === 'greenhouse') {
        [-38, 38].forEach((mx) => {
          const mv = new THREE.Mesh(thinMullionVGeo, frameMat);
          mv.position.set(mx, 0, 18.5);
          winGrp.add(mv);
        });
        [-70, 0, 70].forEach((my) => {
          const mh = new THREE.Mesh(thinMullionHGeo, frameMat);
          mh.position.set(0, my, 18.5);
          winGrp.add(mh);
        });
      } else {
        const mV = new THREE.Mesh(mullionVGeo, frameMat);
        mV.position.set(0, 0, 18.5);
        winGrp.add(mV);
        const mH = new THREE.Mesh(mullionHGeo, frameMat);
        mH.position.set(0, 8, 18.5);
        winGrp.add(mH);
      }

      if (winStyle === 'café' || winStyle === 'arched' || winStyle === 'stained' || winStyle === 'starry') {
        ([-1, 1] as const).forEach((dir) => {
          const shGrp = new THREE.Group();
          shGrp.position.set(dir * (winW * 0.5 + 11), 2, 4);
          shGrp.add(new THREE.Mesh(shutterBodyGeo, shutterLightMat));
          for (let s = 0; s < 5; s++) {
            const slat = new THREE.Mesh(shutterSlatGeo, shutterDarkMat);
            slat.position.set(0, -108 + s * 54, 10.5);
            shGrp.add(slat);
          }
          winGrp.add(shGrp);
        });
      }
    }

    const haloMat = mats.getAdditive(worldTheme.skyTop, 0.24, mats.windowGlowTex);
    windowHaloMats.push(haloMat);
    const haloMesh = new THREE.Mesh(winHaloGeo, haloMat);
    haloMesh.position.set(0, 0, 18.8);
    winGrp.add(haloMesh);

    const boxY = -winH * 0.5 - 6;
    const boxBody = new THREE.Mesh(fBoxBodyGeo, flowerBoxDarkMat);
    boxBody.position.set(0, boxY, 16);
    winGrp.add(boxBody);
    const boxLip = new THREE.Mesh(fBoxLipGeo, flowerBoxLightMat);
    boxLip.position.set(0, boxY + 19, 17);
    winGrp.add(boxLip);

    for (let i = -3; i <= 3; i++) {
      const bx = i * 21;
      const bush = new THREE.Mesh(bushLeafGeo, i % 2 === 0 ? leafMidMat : leafDarkMat);
      bush.scale.set(1.15, 0.9, 0.9);
      bush.position.set(bx, boxY + 29, 18);
      winGrp.add(bush);
      if (Math.abs(i) % 2 === 1 || i === 0) {
        const bud = new THREE.Mesh(budDotGeo, i % 2 === 0 ? berryBMat : berryAMat);
        bud.position.set(bx, boxY + 35, 24);
        winGrp.add(bud);
      }
    }

    const beamMat = mats.getAdditive('#FFFBEB', 0.15, mats.sunbeamTex);
    windowBeamMats.push(beamMat);
    const beamMesh = new THREE.Mesh(sunbeamGeo, beamMat);
    beamMesh.position.set(12, -winH * 0.36, 108);
    beamMesh.rotation.x = -0.78;
    beamMesh.rotation.z = -0.06;
    winGrp.add(beamMesh);

    group.add(winGrp);
  }

  // 2. EIGHT COMPACT GLOWING WALL SCONCES (4 Back Wall + 4 Side Walls)
  const sconceMountGeo = trackGeo(new THREE.BoxGeometry(10, 18, 8));
  const sconceShadeGeo = trackGeo(new THREE.CylinderGeometry(8, 15, 16, 12));
  const sconceBulbGeo = trackGeo(new THREE.SphereGeometry(6.5, 10, 8));
  const sconceHaloGeo = trackGeo(new THREE.PlaneGeometry(176, 148));
  const sideSconceHaloGeo = trackGeo(new THREE.PlaneGeometry(132, 110));
  const brassDarkMat = mats.getSolid('#B45309');
  const brassShadeMat = mats.getSolid('#F7BA55');

  const createSconce = (isSide: boolean): THREE.Group => {
    const sGrp = new THREE.Group();
    const glowMat = mats.getAdditive('#FEF08A', isSide ? 0.42 : 0.48, mats.warmGlowTex);
    sconceGlowMats.push(glowMat);
    const halo = new THREE.Mesh(isSide ? sideSconceHaloGeo : sconceHaloGeo, glowMat);
    halo.position.set(0, -18, 3);
    sGrp.add(halo);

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
    return sGrp;
  };

  const backSconceLeft = leftX + backChamfer + 70;
  const backSconceRight = rightX - backChamfer - 70;
  const backSconceXs: number[] = [];
  if (winWorldXs.length === 0) {
    [0.08, 0.34, 0.62, 0.88].forEach((u) => {
      backSconceXs.push(backSconceLeft + u * Math.max(200, backSconceRight - backSconceLeft));
    });
  } else {
    backSconceXs.push(Math.max(backSconceLeft, winWorldXs[0] - winW * 0.5 - 52));
    for (let i = 0; i < winWorldXs.length - 1; i++) {
      backSconceXs.push((winWorldXs[i] + winWorldXs[i + 1]) * 0.5);
    }
    backSconceXs.push(Math.min(backSconceRight, winWorldXs[winWorldXs.length - 1] + winW * 0.5 + 52));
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
  const sideSconceUs = isChamfered ? [0.22, 0.5] : [0.16, 0.52];
  const sidePlaqueUs = isChamfered ? [0.36, 0.64] : [0.34, 0.7];

  (['left', 'right'] as const).forEach((side) => {
    const wallX = side === 'left' ? leftX + 2 : rightX - 2;
    const rotY = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
    const maxZSpan = side === 'left' && roomShape === 'L_LOUNGE' ? roomD * 0.68 : roomD;
    sideSconceUs.forEach((u, idx) => {
      const wz = backZ + u * maxZSpan;
      const sconce = createSconce(true);
      sconce.name = `${side}_sconce_${idx}`;
      sconce.position.set(wallX, 280, wz);
      sconce.rotation.y = rotY;
      group.add(sconce);
    });
  });

  return { backChamfer, isChamfered, sidePlaqueUs, kitchenBackWx };
}
