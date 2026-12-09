import * as THREE from 'three';
import { createRoundedBlockGeo } from './world1LightingAndMats';
import type { ArchPropsBuildContext } from './world1ArchWindowsAndSconces';
import { createStylizedBacksplashPbrMaps } from './world1StylizedWallPbrMaps';
import type { StylizedPbrTextureSet } from './world1StylizedPbrMaps';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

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
 * Builds the 3D COCINA range hood, brushed bronze/steel canopy, brass valance, hanging copper
 * skillets, glossy beveled subway-tile kitchen backsplash (in Stylized PBR mode), and awning arch.
 */
export function buildArchKitchenRangeHood(
  ctx: ArchPropsBuildContext,
  kitchenBackWx: number
): { dispose: () => void } {
  const {
    group,
    mats,
    theme,
    backZ,
    leftX,
    rightX,
    sconceGlowMats,
    sconcePointLights,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;
  const { worldTheme } = theme;
  const awningAMat = mats.getSolid(worldTheme.awningA);
  const awningBMat = mats.getSolid(worldTheme.awningB);

  let stylizedBacksplashSet: StylizedPbrTextureSet | null = null;

  const hoodX = Math.max(leftX + 180, Math.min(rightX - 140, kitchenBackWx));
  const hoodGrp = new THREE.Group();
  hoodGrp.name = 'cocina_range_hood';
  hoodGrp.position.set(hoodX, 0, backZ + 2);

  const hoodDarkMat = mats.stylizedPbr
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#6F584A'),
          roughness: 0.34,
          metalness: 0.52,
          envMapIntensity: 0.92,
        })
      )
    : mats.getSolid('#64748B');
  if (mats.stylizedPbr) hoodDarkMat.userData.lookRole = 'hoodDark';
  const hoodMidMat = mats.stylizedPbr
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#967B68'),
          roughness: 0.28,
          metalness: 0.56,
          envMapIntensity: 0.98,
        })
      )
    : mats.getSolid('#94A3B8');
  if (mats.stylizedPbr) hoodMidMat.userData.lookRole = 'hoodBody';
  const hoodLipMat = mats.stylizedPbr
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#C89B54'),
          roughness: 0.24,
          metalness: 0.64,
          envMapIntensity: 1.05,
        })
      )
    : mats.getSolid('#CBD5E1');
  if (mats.stylizedPbr) hoodLipMat.userData.lookRole = 'hoodBrass';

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

  const hoodGlowMat = mats.getAdditive('#FEF08A', mats.stylizedPbr ? 0.42 : 0.28, mats.warmGlowTex);
  hoodGlowMat.userData.lookRole = 'sconceHalo';
  sconceGlowMats.push(hoodGlowMat);
  const hoodUnderGlow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(mats.stylizedPbr ? 178 : 148, mats.stylizedPbr ? 72 : 24)),
    hoodGlowMat
  );
  hoodUnderGlow.position.set(0, mats.stylizedPbr ? 366 : 386, 16);
  hoodUnderGlow.userData.noMerge = true;
  hoodGrp.add(hoodUnderGlow);

  const rackGrp = new THREE.Group();
  rackGrp.position.set(114, 372, 8);
  rackGrp.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 6, 6)), mats.getSolid('#92400E')));
  const panCopperMat = mats.stylizedPbr
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#D97836'),
          roughness: 0.22,
          metalness: 0.72,
          envMapIntensity: 1.1,
        })
      )
    : mats.getSolid('#D97706');
  const pan1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11, 11, 4, 16)), panCopperMat);
  pan1.rotation.x = Math.PI / 2;
  pan1.position.set(-9, -32, 3);
  rackGrp.add(pan1);
  const pan2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 4, 16)), panCopperMat);
  pan2.rotation.x = Math.PI / 2;
  pan2.position.set(10, -38, 3);
  rackGrp.add(pan2);
  hoodGrp.add(rackGrp);

  // Detached 3D COCINA tiled backsplash & awning arch
  const backsplashGrp = new THREE.Group();
  backsplashGrp.name = 'cocina_backsplash';
  if (mats.stylizedPbr) {
    stylizedBacksplashSet = createStylizedBacksplashPbrMaps(4);
    stylizedBacksplashSet.map.repeat.set(2.4, 2.8);
    stylizedBacksplashSet.normalMap.repeat.set(2.4, 2.8);
    stylizedBacksplashSet.roughnessMap.repeat.set(2.4, 2.8);
    const subwayMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#D9EFEA'),
        map: stylizedBacksplashSet.map,
        normalMap: stylizedBacksplashSet.normalMap,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: stylizedBacksplashSet.roughnessMap,
        roughness: 1.0,
        metalness: 0.05,
        envMapIntensity: 0.78,
      })
    );
    subwayMat.userData.lookRole = 'backsplash';
    const tilePanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(208, 236, 5)), subwayMat);
    tilePanel.position.set(0, 260, 2.5);
    tilePanel.receiveShadow = true;
    tilePanel.userData.skipPbrShadowCast = true;
    backsplashGrp.add(tilePanel);
  } else {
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
  }
  hoodGrp.add(backsplashGrp);

  const awningArchGrp = new THREE.Group();
  awningArchGrp.name = 'cocina_awning_arch';
  if (mats.stylizedPbr) {
    // Sleek dark-walnut & antique-brass COCINA nameplate mounted cleanly on the FRONT lip of
    // the range hood canopy (y=402, z=51) so it stays 100% unobstructed from the diorama camera!
    awningArchGrp.position.set(0, 405, 50);
    const plaqueFrame = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(164, 30, 6, 4)),
      hoodLipMat
    );
    plaqueFrame.position.y = -15;
    awningArchGrp.add(plaqueFrame);
    const plaqueBody = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(154, 24, 7.5, 3.5)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#2B1710'),
          roughness: 0.42,
          metalness: 0.14,
        })
      )
    );
    plaqueBody.position.set(0, -12, 0.5);
    awningArchGrp.add(plaqueBody);
  } else {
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
      c2d.fillStyle = '#FFE499';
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
  const signMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(mats.stylizedPbr ? 132 : 144, mats.stylizedPbr ? 24 : 34)),
    signMat
  );
  signMesh.name = 'cocina_sign_label';
  signMesh.position.set(0, mats.stylizedPbr ? 0 : -6, mats.stylizedPbr ? 4.8 : 7);
  awningArchGrp.add(signMesh);
  hoodGrp.add(awningArchGrp);
  mergeStaticMeshesByMaterial(hoodGrp, trackGeo);

  group.add(hoodGrp);

  return {
    dispose: () => {
      stylizedBacksplashSet?.dispose();
    },
  };
}
