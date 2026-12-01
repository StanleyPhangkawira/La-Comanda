import * as THREE from 'three';
import type { WorldWindowStyle } from '../../data/themes/types';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  createRoundedBlockGeo,
  createWallRoundedPanelGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

export interface BuiltScenicWindowContent {
  contentGroup: THREE.Group;
  haloMat: THREE.MeshBasicMaterial;
  beamMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

const WIN_W = 170;
const WIN_H = 316;

/**
 * Builds the 3D architectural geometry for a single Scenic Window in any of the 8 World
 * Window Styles (`café`, `arched`, `clockwork`, `stained`, `porthole`, `loft`, `greenhouse`,
 * `starry`), supporting live per-window Paint style, frame color, shutter color, and PBR parity.
 */
export function buildScenicWindowContent3D(params: {
  mats: World1UnlitMaterialPool;
  theme: Diorama2DThemeSpec;
  windowStyle?: WorldWindowStyle;
  frameColor?: string;
  shutterColor?: string;
  usePbr?: boolean;
}): BuiltScenicWindowContent {
  const { mats, theme, frameColor, shutterColor, usePbr = false } = params;
  const { worldTheme } = theme;
  const winStyle: WorldWindowStyle = params.windowStyle ?? worldTheme.windowStyle;

  const contentGroup = new THREE.Group();
  contentGroup.name = 'scenic_window_content';

  const geos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const makeSolid = (hex: string, roughness = 0.58, metalness = 0.14) => {
    const m = usePbr
      ? new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness, metalness })
      : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) });
    ownedMats.push(m);
    return m;
  };

  const frameMat = makeSolid(frameColor ?? worldTheme.windowFrame);
  const goldMat = makeSolid('#EAB308', 0.32, 0.72);
  const shutterLightMat = makeSolid(shutterColor ?? worldTheme.shutterLight);
  const shutterDarkMat = makeSolid(
    shutterColor ? new THREE.Color(shutterColor).multiplyScalar(0.76).getStyle() : worldTheme.shutterDark
  );
  const flowerBoxLightMat = makeSolid(worldTheme.flowerBoxLight, 0.7, 0.04);
  const flowerBoxDarkMat = makeSolid(worldTheme.flowerBoxDark, 0.74, 0.04);
  const leafDarkMat = makeSolid('#2E6B34', 0.72, 0.02);
  const leafMidMat = makeSolid('#428C47', 0.7, 0.02);
  const berryAMat = makeSolid('#F43F5E', 0.65, 0.02);
  const berryBMat = makeSolid('#FBBF24', 0.65, 0.02);

  const skyGlassMat = usePbr
    ? new THREE.MeshStandardMaterial({ map: mats.skyGlassTex, roughness: 0.2, metalness: 0.05 })
    : new THREE.MeshBasicMaterial({ map: mats.skyGlassTex });
  ownedMats.push(skyGlassMat);

  if (winStyle === 'porthole') {
    const outer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(86, 86, 16, 28)), frameMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.set(0, 12, 8);
    contentGroup.add(outer);

    const glass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(72, 26)), skyGlassMat);
    glass.position.set(0, 12, 16.5);
    contentGroup.add(glass);

    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(76, 8, 10, 28)), goldMat);
    rim.position.set(0, 12, 17);
    contentGroup.add(rim);

    const barH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(144, 7, 5)), frameMat);
    barH.position.set(0, 12, 18);
    contentGroup.add(barH);
    const barV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 144, 5)), frameMat);
    barV.position.set(0, 12, 18);
    contentGroup.add(barV);
  } else {
    contentGroup.add(
      new THREE.Mesh(trackGeo(createWallRoundedPanelGeo(WIN_W, WIN_H, 16, 14)), frameMat)
    );

    if (winStyle === 'arched' || winStyle === 'stained' || winStyle === 'greenhouse') {
      const arch = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(WIN_W * 0.5, WIN_W * 0.5, 16, 24, 1, false, Math.PI / 2, Math.PI)),
        frameMat
      );
      arch.rotation.x = Math.PI / 2;
      arch.rotation.z = 0;
      arch.position.set(0, WIN_H * 0.5 - 6, 8);
      contentGroup.add(arch);
    }

    const glassMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(WIN_W - 22, WIN_H - 24)),
      skyGlassMat
    );
    glassMesh.position.set(0, 0, 16.5);
    contentGroup.add(glassMesh);

    if (winStyle === 'stained') {
      [-42, 0, 42].forEach((sx, si) => {
        const gem = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(24, 24, 2)),
          si % 2 === 0 ? berryAMat : berryBMat
        );
        gem.rotation.z = Math.PI / 4;
        gem.position.set(sx, 86, 17.6);
        contentGroup.add(gem);
      });
    } else if (winStyle === 'starry') {
      const starCoords: Array<[number, number, number]> = [
        [-40, 88, 6],
        [34, 62, 5],
        [-18, -32, 4.5],
        [44, -68, 5.5],
      ];
      for (const [sx, sy, sr] of starCoords) {
        const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(sr, 0)), berryBMat);
        star.position.set(sx, sy, 18);
        contentGroup.add(star);
      }
    }

    if (winStyle === 'clockwork') {
      const gearRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(46, 5, 8, 22)), goldMat);
      gearRing.position.set(0, 12, 18.2);
      contentGroup.add(gearRing);
      const hand1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 34, 4)), goldMat);
      hand1.position.set(0, 26, 19);
      contentGroup.add(hand1);
      const hand2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 5, 4)), goldMat);
      hand2.position.set(10, 12, 19);
      contentGroup.add(hand2);
    } else if (winStyle === 'loft' || winStyle === 'greenhouse') {
      const vGeo = trackGeo(new THREE.BoxGeometry(5, WIN_H - 20, 5));
      const hGeo = trackGeo(new THREE.BoxGeometry(WIN_W - 20, 5, 5));
      [-38, 38].forEach((mx) => {
        const mv = new THREE.Mesh(vGeo, frameMat);
        mv.position.set(mx, 0, 18.5);
        contentGroup.add(mv);
      });
      [-70, 0, 70].forEach((my) => {
        const mh = new THREE.Mesh(hGeo, frameMat);
        mh.position.set(0, my, 18.5);
        contentGroup.add(mh);
      });
    } else {
      const mV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, WIN_H - 18, 6)), frameMat);
      mV.position.set(0, 0, 18.5);
      contentGroup.add(mV);
      const mH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(WIN_W - 18, 8, 6)), frameMat);
      mH.position.set(0, 8, 18.5);
      contentGroup.add(mH);
    }

    if (
      winStyle === 'café' ||
      winStyle === 'arched' ||
      winStyle === 'stained' ||
      winStyle === 'starry'
    ) {
      const shGeo = trackGeo(createWallRoundedPanelGeo(20, WIN_H - 12, 10, 5));
      const slatGeo = trackGeo(new THREE.BoxGeometry(14, 5, 3));
      ([-1, 1] as const).forEach((dir) => {
        const shGrp = new THREE.Group();
        shGrp.position.set(dir * (WIN_W * 0.5 + 11), 2, 4);
        shGrp.add(new THREE.Mesh(shGeo, shutterLightMat));
        for (let s = 0; s < 5; s++) {
          const slat = new THREE.Mesh(slatGeo, shutterDarkMat);
          slat.position.set(0, -108 + s * 54, 10.5);
          shGrp.add(slat);
        }
        contentGroup.add(shGrp);
      });
    }
  }

  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(worldTheme.skyTop),
    map: mats.windowGlowTex,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  ownedMats.push(haloMat);
  const haloMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(WIN_W * 1.48, WIN_H * 1.24)), haloMat);
  haloMesh.position.set(0, 0, 18.8);
  haloMesh.userData.skipEditorOutline = true;
  contentGroup.add(haloMesh);

  const boxY = -WIN_H * 0.5 - 6;
  const boxBody = new THREE.Mesh(trackGeo(createRoundedBlockGeo(WIN_W + 4, 24, 26, 6)), flowerBoxDarkMat);
  boxBody.position.set(0, boxY, 16);
  contentGroup.add(boxBody);
  const boxLip = new THREE.Mesh(trackGeo(createRoundedBlockGeo(WIN_W + 12, 8, 30, 5)), flowerBoxLightMat);
  boxLip.position.set(0, boxY + 19, 17);
  contentGroup.add(boxLip);

  const bushGeo = trackGeo(new THREE.SphereGeometry(10.5, 10, 8));
  const budGeo = trackGeo(new THREE.SphereGeometry(3.4, 8, 6));
  for (let i = -3; i <= 3; i++) {
    const bx = i * 21;
    const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? leafMidMat : leafDarkMat);
    bush.scale.set(1.15, 0.9, 0.9);
    bush.position.set(bx, boxY + 29, 18);
    contentGroup.add(bush);
    if (Math.abs(i) % 2 === 1 || i === 0) {
      const bud = new THREE.Mesh(budGeo, i % 2 === 0 ? berryBMat : berryAMat);
      bud.position.set(bx, boxY + 35, 24);
      contentGroup.add(bud);
    }
  }

  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFFBEB'),
    map: mats.sunbeamTex,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  ownedMats.push(beamMat);
  const beamMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(WIN_W * 1.02, 340)), beamMat);
  beamMesh.position.set(12, -WIN_H * 0.36, 108);
  beamMesh.rotation.x = -0.78;
  beamMesh.userData.skipEditorOutline = true;
  contentGroup.add(beamMesh);

  return {
    contentGroup,
    haloMat,
    beamMat,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
    },
  };
}
