import * as THREE from 'three';
import { ArchPropsBuildContext } from './world1ArchWindowsAndSconces';
import { buildStylizedSideWallArtPlaque3D } from './world1StylizedWallArt3D';

/**
 * Builds the 4 indoor side-wall framed art plaques (mitered wood frames + cached JPG art /
 * cached kitchen chalkboard in Stylized PBR mode, zero unused procedural fallback canvases)
 * and the 2 x17 upgraded decorative porcelain wall plates.
 */
export function buildArchPlaquesAndPlates(params: {
  ctx: ArchPropsBuildContext;
  backChamfer: number;
  sidePlaqueUs: number[];
  winWorldXs: number[];
  upgradedNodes: THREE.Object3D[];
  stylizedArtDisposables: Array<() => void>;
}): void {
  const { ctx, backChamfer, sidePlaqueUs, winWorldXs, upgradedNodes, stylizedArtDisposables } =
    params;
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
    creamMat,
    goldMat,
    shadowMat,
    trackGeo,
    trackMat,
  } = ctx;
  const { worldTheme } = theme;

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
      if (mats.stylizedPbr) {
        const builtArt = buildStylizedSideWallArtPlaque3D({
          name: `${side}_plaque_${idx}`,
          side,
          idx,
          wallX,
          wz,
          rotY,
          shadowMat,
        });
        stylizedArtDisposables.push(builtArt.dispose);
        if (idx === 1) upgradedNodes.push(builtArt.group);
        group.add(builtArt.group);
        return;
      }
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

  // Decorative porcelain wall plates (x17 upgraded decor beat)
  const plateGeo = trackGeo(new THREE.CylinderGeometry(24, 24, 6, 20));
  const plateRingGeo = trackGeo(new THREE.TorusGeometry(16, 2.2, 8, 20));
  const plateOuterRimGeo = mats.stylizedPbr
    ? trackGeo(new THREE.TorusGeometry(23.5, 1.8, 8, 24))
    : null;
  const plateCenterGeo = trackGeo(new THREE.CylinderGeometry(7, 7, 7, 14));
  const plateBaseMat = mats.stylizedPbr
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#FFFBF2'),
          roughness: 0.18,
          metalness: 0.04,
          envMapIntensity: 0.85,
        })
      )
    : creamMat;
  const plateBrassMat = mats.stylizedPbr
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#EAB34A'),
          roughness: 0.24,
          metalness: 0.62,
          envMapIntensity: 1.0,
        })
      )
    : goldMat;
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
    const disc = new THREE.Mesh(plateGeo, plateBaseMat);
    disc.rotation.x = Math.PI / 2;
    plateGrp.add(disc);
    if (plateOuterRimGeo) {
      const outerRim = new THREE.Mesh(plateOuterRimGeo, plateBrassMat);
      outerRim.position.z = 2.8;
      plateGrp.add(outerRim);
    }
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
}
