import * as THREE from 'three';
import type { WorldWindowStyle } from '../../data/themes/types';
import type { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  createRoundedBlockGeo,
  createWallRoundedPanelGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { getWorldVisualDefinition } from '../../worlds/worldVisualRegistry';

export interface BuiltScenicWindowContent {
  contentGroup: THREE.Group;
  haloMat: THREE.MeshBasicMaterial;
  beamMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

const WIN_W = 170;
const WIN_H = 316;

/** Shared curved botanical teardrop leaf geometry for lush window-boxes & corner planters. */
export function createCurvedBotanicalLeafGeo(length = 22, width = 12): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.72, length * 0.28, width * 0.56, length * 0.74, 0, length);
  shape.bezierCurveTo(-width * 0.56, length * 0.74, -width * 0.72, length * 0.28, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.6,
    bevelEnabled: false,
    curveSegments: 3,
  });
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const ly = pos.getY(i);
    const lx = pos.getX(i);
    const t = Math.max(0, Math.min(1, ly / Math.max(1, length)));
    const archZ = -t * t * length * 0.28 + Math.abs(lx) * 0.14;
    pos.setZ(i, pos.getZ(i) + archZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

const sharedWindowMatCache = new Map<string, THREE.Material>();

function getSharedWindowSolidMat(
  hex: string,
  usePbr: boolean,
  roughness = 0.58,
  metalness = 0.14
): THREE.Material {
  const key = usePbr
    ? `pbr|${hex.toLowerCase()}|${roughness.toFixed(2)}|${metalness.toFixed(2)}`
    : `bas|${hex.toLowerCase()}`;
  const existing = sharedWindowMatCache.get(key);
  if (existing) return existing;
  const m = usePbr
    ? new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness, metalness })
    : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) });
  sharedWindowMatCache.set(key, m);
  return m;
}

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
  const makeSolid = (hex: string, roughness = 0.58, metalness = 0.14) =>
    getSharedWindowSolidMat(hex, usePbr, roughness, metalness);

  const pbrPal = mats.stylizedPbr
    ? getWorldVisualDefinition(theme.id, mats.experimentalWorldMode ?? true).pbrPalette
    : undefined;
  const frameMat = makeSolid(
    frameColor ?? pbrPal?.windowFrame ?? worldTheme.windowFrame,
    mats.stylizedPbr ? 0.4 : 0.58,
    mats.stylizedPbr ? 0.05 : 0.14
  );
  const frameAccentMat = makeSolid(
    pbrPal?.windowFrameAccent ?? worldTheme.windowFrame,
    0.34,
    0.05
  );
  const innerJambMat = makeSolid('#502912', 0.52, 0.03);
  const goldMat = makeSolid('#EAB308', 0.32, 0.72);
  const shutterLightMat = makeSolid(shutterColor ?? worldTheme.shutterLight);
  const shutterDarkMat = makeSolid(
    shutterColor ? new THREE.Color(shutterColor).multiplyScalar(0.76).getStyle() : worldTheme.shutterDark
  );
  const flowerBoxLightMat = makeSolid(
    pbrPal?.flowerBoxLight ?? worldTheme.flowerBoxLight,
    mats.stylizedPbr ? 0.4 : 0.7,
    0.04
  );
  const flowerBoxDarkMat = makeSolid(
    pbrPal?.flowerBoxDark ?? worldTheme.flowerBoxDark,
    mats.stylizedPbr ? 0.44 : 0.74,
    0.04
  );
  const leafDarkMat = makeSolid(pbrPal?.windowLeafDark ?? worldTheme.leafDark, 0.48, 0.02);
  const leafMidMat = makeSolid(pbrPal?.windowLeafMid ?? worldTheme.leafMid, 0.44, 0.02);
  const leafLightMat = makeSolid(pbrPal?.windowLeafLight ?? worldTheme.leafLight, 0.38, 0.02);
  const berryAMat = makeSolid('#F43F5E', 0.42, 0.02);
  const berryBMat = makeSolid('#FACC15', 0.42, 0.02);
  const berryCMat = makeSolid('#FFF7E0', 0.42, 0.02);

  // Translucent glassy window pane revealing the pierced outer world behind it
  const skyGlassMat = usePbr
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color('#E2F3FF'),
        map: mats.skyGlassTex,
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.14,
        envMapIntensity: 1.4,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshBasicMaterial({
        color: new THREE.Color('#E2F3FF'),
        map: mats.skyGlassTex,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
  skyGlassMat.userData.lookRole = 'windowGlass';
  ownedMats.push(skyGlassMat);

  const useStylizedCafeBox = Boolean(mats.stylizedPbr) && winStyle === 'café';
  const effWinW = useStylizedCafeBox ? 176 : WIN_W;
  const effWinH = useStylizedCafeBox ? 260 : WIN_H;

  if (winStyle === 'porthole') {
    const outer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(86, 86, 16, 28)), frameMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.set(0, 12, 8);
    contentGroup.add(outer);

    const glass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(72, 26)), skyGlassMat);
    glass.position.set(0, 12, 16.5);
    glass.renderOrder = 2;
    glass.userData.noMerge = true;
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
  } else if (useStylizedCafeBox) {
    // Deep recessed 3D cottage window casing (real perimeter rails + recessed inner jamb shadow box)
    const railW = 14;
    const casingD = 18;
    const hRailGeo = trackGeo(new THREE.BoxGeometry(effWinW, railW, casingD));
    const vRailGeo = trackGeo(new THREE.BoxGeometry(railW, effWinH - railW * 2, casingD));

    const topCasing = new THREE.Mesh(hRailGeo, frameMat);
    topCasing.position.set(0, (effWinH - railW) * 0.5, casingD * 0.5);
    const botCasing = new THREE.Mesh(hRailGeo, frameMat);
    botCasing.position.set(0, -(effWinH - railW) * 0.5, casingD * 0.5);
    const leftCasing = new THREE.Mesh(vRailGeo, frameMat);
    leftCasing.position.set(-(effWinW - railW) * 0.5, 0, casingD * 0.5);
    const rightCasing = new THREE.Mesh(vRailGeo, frameMat);
    rightCasing.position.set((effWinW - railW) * 0.5, 0, casingD * 0.5);
    contentGroup.add(topCasing, botCasing, leftCasing, rightCasing);

    // Header cornice molding cap & inner recessed shadow jamb bevel
    const headerCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(effWinW + 16, 10, casingD + 6)),
      frameAccentMat
    );
    headerCap.position.set(0, effWinH * 0.5 + 4, casingD * 0.5 + 2);
    contentGroup.add(headerCap);

    const innerJambH = trackGeo(new THREE.BoxGeometry(effWinW - railW * 2, 5, 14));
    const innerJambV = trackGeo(new THREE.BoxGeometry(5, effWinH - railW * 2, 14));
    const jTop = new THREE.Mesh(innerJambH, innerJambMat);
    jTop.position.set(0, effWinH * 0.5 - railW - 2, 10);
    const jLeft = new THREE.Mesh(innerJambV, innerJambMat);
    jLeft.position.set(-(effWinW * 0.5 - railW - 2), 0, 10);
    const jRight = new THREE.Mesh(innerJambV, innerJambMat);
    jRight.position.set(effWinW * 0.5 - railW - 2, 0, 10);
    contentGroup.add(jTop, jLeft, jRight);

    // Protruding warm wooden windowsill ledge
    const sillMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(effWinW + 22, 12, 34)),
      frameAccentMat
    );
    sillMesh.position.set(0, -effWinH * 0.5 - 2, 16);
    sillMesh.receiveShadow = true;
    contentGroup.add(sillMesh);

    // Recessed glassy pane inside the shadow box (see-through to pierced outer world)
    const glassMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(effWinW - railW * 2 + 2, effWinH - railW * 2 + 2)),
      skyGlassMat
    );
    glassMesh.position.set(0, 0, 5.2);
    glassMesh.renderOrder = 2;
    glassMesh.userData.noMerge = true;
    contentGroup.add(glassMesh);

    // Crisp 2x3 satin-wood cottage mullions protruding forward of the recessed glass
    const mV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.5, effWinH - railW * 2 + 2, 9)),
      frameMat
    );
    mV.position.set(0, 0, 10.5);
    contentGroup.add(mV);
    ([-effWinH * 0.14, effWinH * 0.16] as const).forEach((my) => {
      const mH = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(effWinW - railW * 2 + 2, 7, 9)),
        frameMat
      );
      mH.position.set(0, my, 10.5);
      contentGroup.add(mH);
    });
  } else {
    // Hollow perimeter rails so the pierced wall & glassy pane reveal the outer world
    const railW = 14;
    const hRailGeo = trackGeo(new THREE.BoxGeometry(WIN_W, railW, 16));
    const vRailGeo = trackGeo(new THREE.BoxGeometry(railW, WIN_H - railW * 2, 16));
    const topRail = new THREE.Mesh(hRailGeo, frameMat);
    topRail.position.set(0, (WIN_H - railW) * 0.5, 8);
    const botRail = new THREE.Mesh(hRailGeo, frameMat);
    botRail.position.set(0, -(WIN_H - railW) * 0.5, 8);
    const leftRail = new THREE.Mesh(vRailGeo, frameMat);
    leftRail.position.set(-(WIN_W - railW) * 0.5, 0, 8);
    const rightRail = new THREE.Mesh(vRailGeo, frameMat);
    rightRail.position.set((WIN_W - railW) * 0.5, 0, 8);
    contentGroup.add(topRail, botRail, leftRail, rightRail);

    if (winStyle === 'arched' || winStyle === 'stained' || winStyle === 'greenhouse') {
      const arch = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(WIN_W * 0.5 - 7, 7, 8, 24, Math.PI)),
        frameMat
      );
      arch.position.set(0, WIN_H * 0.5 - 6, 8);
      contentGroup.add(arch);
    }

    const glassMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(WIN_W - 22, WIN_H - 24)),
      skyGlassMat
    );
    glassMesh.position.set(0, 0, 8.5);
    glassMesh.renderOrder = 2;
    glassMesh.userData.noMerge = true;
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
      !mats.stylizedPbr &&
      (winStyle === 'café' ||
        winStyle === 'arched' ||
        winStyle === 'stained' ||
        winStyle === 'starry')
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
    color: new THREE.Color(mats.stylizedPbr ? '#FFE7A8' : worldTheme.skyTop),
    map: mats.stylizedPbr ? mats.warmGlowTex : mats.windowGlowTex,
    transparent: true,
    opacity: mats.stylizedPbr ? 0.2 : 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  ownedMats.push(haloMat);
  const haloMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(effWinW * 1.56, effWinH * 1.28)),
    haloMat
  );
  haloMesh.position.set(0, 12, 19.5);
  haloMesh.userData.skipEditorOutline = true;
  haloMesh.userData.noMerge = true;
  haloMat.userData.lookRole = 'windowHalo';
  contentGroup.add(haloMesh);

  const boxY = mats.stylizedPbr ? -effWinH * 0.5 - 20 : -WIN_H * 0.5 - 6;
  const boxBody = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(effWinW + 4, 24, 26, 6)),
    flowerBoxDarkMat
  );
  boxBody.position.set(0, boxY, 18);
  contentGroup.add(boxBody);
  const boxLip = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(effWinW + 12, 8, 30, 5)),
    flowerBoxLightMat
  );
  boxLip.position.set(0, boxY + 19, 19);
  contentGroup.add(boxLip);

  if (mats.stylizedPbr) {
    // Organic lush overflowing window-box foliage (soft leafy core tufts + varied draped blades + blooms)
    const leafGeo = trackGeo(createCurvedBotanicalLeafGeo(26, 15));
    const coreBushGeo = trackGeo(new THREE.SphereGeometry(11, 10, 8));
    const budGeo = trackGeo(new THREE.SphereGeometry(4.4, 8, 6));
    const leafMats = [leafDarkMat, leafMidMat, leafLightMat];
    for (let i = -3; i <= 3; i++) {
      const bx = i * 23 + Math.sin(i * 2.1) * 3.5;
      // Soft dark-green leafy volume core so there are zero bare gaps between leaves
      const tuft = new THREE.Mesh(coreBushGeo, i % 2 === 0 ? leafDarkMat : leafMidMat);
      tuft.scale.set(1.25, 0.82, 0.95);
      tuft.position.set(bx, boxY + 26 + (Math.abs(i) % 2) * 2, 20);
      contentGroup.add(tuft);
    }
    for (let i = -4; i <= 4; i++) {
      const jitterX = Math.sin(i * 3.7) * 5;
      const bx = i * 18.2 + jitterX;
      for (let tier = 0; tier < 3; tier++) {
        const seed = i * 7 + tier * 13;
        const leaf = new THREE.Mesh(leafGeo, leafMats[Math.abs(seed) % leafMats.length]);
        const yaw = (tier - 1) * 0.72 + Math.sin(seed) * 0.42;
        const tilt = tier === 0 ? 1.02 : tier === 1 ? 0.58 : 0.24;
        leaf.position.set(
          bx + Math.cos(seed) * 5,
          boxY + 24 + tier * 3.2,
          21 + (tier === 0 ? 6 : tier * 2)
        );
        leaf.rotation.set(tilt + Math.sin(seed * 1.3) * 0.14, yaw, Math.cos(seed) * 0.38);
        leaf.scale.setScalar(0.82 + ((Math.abs(seed) % 4) * 0.11));
        contentGroup.add(leaf);
      }
      if (Math.abs(i) % 2 === 1 || i === 0) {
        const budMat =
          Math.abs(i) % 3 === 0 ? berryBMat : Math.abs(i) % 2 === 1 ? berryAMat : berryCMat;
        const bud = new THREE.Mesh(budGeo, budMat);
        bud.position.set(bx + Math.sin(i * 5) * 4, boxY + 35 + (Math.abs(i) % 3) * 3.5, 29);
        contentGroup.add(bud);
      }
    }
  } else {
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
  }

  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(mats.stylizedPbr ? '#FFE4A0' : '#FFFBEB'),
    map: mats.sunbeamTex,
    transparent: true,
    opacity: mats.stylizedPbr ? 0.13 : 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  ownedMats.push(beamMat);
  const beamMesh = new THREE.Mesh(
    trackGeo(
      new THREE.PlaneGeometry(
        effWinW * (mats.stylizedPbr ? 1.12 : 1.02),
        mats.stylizedPbr ? 410 : 340
      )
    ),
    beamMat
  );
  if (mats.stylizedPbr) {
    beamMesh.position.set(34, -effWinH * 0.42, 152);
    beamMesh.rotation.x = -0.84;
    beamMesh.rotation.z = -0.18;
  } else {
    beamMesh.position.set(12, -WIN_H * 0.36, 108);
    beamMesh.rotation.x = -0.78;
  }
  beamMesh.userData.skipEditorOutline = true;
  beamMesh.userData.noMerge = true;
  beamMat.userData.lookRole = 'windowBeam';
  contentGroup.add(beamMesh);

  // Batch ~45 static casing, mullion, flowerbox, leaf & blossom meshes into ~7 draw calls per window
  mergeStaticMeshesByMaterial(contentGroup, trackGeo);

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
