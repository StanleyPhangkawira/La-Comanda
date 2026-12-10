import * as THREE from 'three';
import {
  ChibiFaceHandles,
  PEOPLE3D_STAND_TILT_X,
  People3DGeometryPool,
} from './people3dGeometryPool';
import {
  buildChibiArmPivot,
  buildChibiLegPivot,
  markVoxelHierarchyNoReceive,
} from './people3dCustomerBuilder';
import { mergeStaticMeshesByMaterial } from '../geometryBatchHelper';

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  mesh.userData.skipPbrShadowReceive = true;
  return mesh;
}

export interface ChefWorker3DRig {
  root: THREE.Group;
  bodyGrp: THREE.Group;
  headGrp: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  trayGrp: THREE.Group;
  trayRimMat: THREE.MeshLambertMaterial | null;
  skilletGrp: THREE.Group;
}

export interface StylistWorker3DRig {
  root: THREE.Group;
  bodyGrp: THREE.Group;
  headGrp: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  face: ChibiFaceHandles;
  shadowMesh: THREE.Mesh;
  candleFlame: THREE.Mesh;
}

/**
 * Builds the bright blocky voxel 3D Bistro Chef with double-breasted white coat,
 * crimson neckerchief, pixel face, voxel mustache, stepped white toque, and cloche.
 */
export function buildChefWorker3D(
  pool: People3DGeometryPool,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T
): ChefWorker3DRig {
  const root = new THREE.Group();
  root.name = 'chef_3d';
  root.scale.setScalar(1.18);
  const tiltGrp = new THREE.Group();
  tiltGrp.rotation.x = PEOPLE3D_STAND_TILT_X;
  root.add(tiltGrp);
  const bodyGrp = new THREE.Group();
  tiltGrp.add(bodyGrp);

  const sh = noShadow(new THREE.Mesh(pool.shadowGeo, pool.shadowMat));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.85;
  root.add(sh);

  const skinMat = pool.getSkinClay('#FFE2C6');
  const redMat = pool.getClay('#E63946');
  const hairMat = pool.getClay('#613B2C');
  const pantsMat = pool.getClay('#384459');
  const btnMat = pool.getClay('#475569');

  const leftLeg = buildChibiLegPivot(pool, pantsMat, pool.darkShoeMat, pool.getClay('#273244'), trackGeo);
  leftLeg.position.set(-4.6, 26.0, 0);
  bodyGrp.add(leftLeg);
  const rightLeg = buildChibiLegPivot(pool, pantsMat, pool.darkShoeMat, pool.getClay('#273244'), trackGeo);
  rightLeg.position.set(4.6, 26.0, 0);
  bodyGrp.add(rightLeg);

  const torsoY = 26.0;
  const torsoStaticGrp = new THREE.Group();
  const torso = new THREE.Mesh(pool.torsoGeo, pool.whiteMat);
  torso.scale.set(1.06, 1.0, 1.04);
  torso.position.y = torsoY + 13.5;
  torsoStaticGrp.add(torso);

  ([-3.4, 3.4] as const).forEach((bx) => {
    [21.0, 15.5, 10.0, 4.5].forEach((by) => {
      const btn = noShadow(new THREE.Mesh(pool.buttonGeo, btnMat));
      btn.position.set(bx, torsoY + by, 6.9);
      torsoStaticGrp.add(btn);
    });
  });
  const scarf = noShadow(new THREE.Mesh(pool.beltGeo, redMat));
  scarf.scale.set(1.02, 1.25, 1.08);
  scarf.position.set(0, torsoY + 25.0, 0.2);
  torsoStaticGrp.add(scarf);
  const scarfTail = noShadow(new THREE.Mesh(pool.tieGeo, redMat));
  scarfTail.scale.set(1.1, 0.55, 1.0);
  scarfTail.position.set(0, torsoY + 20.5, 6.9);
  torsoStaticGrp.add(scarfTail);

  const neck = noShadow(new THREE.Mesh(pool.neckGeo, skinMat));
  neck.position.set(0, torsoY + 28.8, 0);
  torsoStaticGrp.add(neck);
  mergeStaticMeshesByMaterial(torsoStaticGrp, trackGeo);
  bodyGrp.add(torsoStaticGrp);

  const leftArm = buildChibiArmPivot(pool, pool.whiteMat, skinMat, pool.creamMat, false, trackGeo);
  leftArm.position.set(-14.0, torsoY + 25.0, 0);
  leftArm.rotation.z = 0.08;
  bodyGrp.add(leftArm);

  const rightArm = buildChibiArmPivot(pool, pool.whiteMat, skinMat, pool.creamMat, false, trackGeo);
  rightArm.position.set(14.0, torsoY + 25.0, 0);
  rightArm.rotation.z = -0.08;
  bodyGrp.add(rightArm);

  const skilletGrp = new THREE.Group();
  const ladle = noShadow(new THREE.Mesh(pool.penGeo, pool.getClay('#B8743E')));
  ladle.scale.set(1.6, 2.5, 1.6);
  ladle.rotation.x = Math.PI / 2.2;
  ladle.position.set(0, -22.0, 5.4);
  skilletGrp.add(ladle);
  skilletGrp.visible = false;
  rightArm.add(skilletGrp);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, torsoY + 41.5, 0);
  headGrp.rotation.x = -0.04;

  const headCube = new THREE.Mesh(pool.headGeo, skinMat);
  headCube.userData.skipPbrShadowReceive = true;
  headGrp.add(headCube);

  const headStaticGrp = new THREE.Group();
  const face = pool.addSculptedFace(
    headStaticGrp,
    '#F28482',
    '#FFE2C6',
    '#523026',
    trackGeo,
    false,
    false
  );
  headGrp.add(face.neutralGrp, face.happyGrp, face.angryGrp, face.draggedGrp);

  ([-13.6, 13.6] as const).forEach((hx) => {
    const tuft = noShadow(new THREE.Mesh(pool.hairSideGeo, hairMat));
    tuft.scale.set(1.0, 0.72, 0.78);
    tuft.position.set(hx, 3.8, -2.0);
    headStaticGrp.add(tuft);
  });
  ([-3.6, 3.6] as const).forEach((mx) => {
    const mw = noShadow(new THREE.Mesh(pool.mustacheWingGeo, hairMat));
    mw.position.set(mx, -4.6, 12.8);
    headStaticGrp.add(mw);
  });

  // Stepped blocky voxel chef toque
  const toqueBand = new THREE.Mesh(pool.toqueBandGeo, pool.whiteMat);
  toqueBand.position.set(0, 14.5, -0.4);
  headStaticGrp.add(toqueBand);
  const toqueCrown = new THREE.Mesh(pool.beanieGeo, pool.whiteMat);
  toqueCrown.scale.set(1.06, 1.1, 1.04);
  toqueCrown.position.set(0, 22.8, -0.4);
  headStaticGrp.add(toqueCrown);
  const toqueTop = new THREE.Mesh(pool.toqueBandGeo, pool.whiteMat);
  toqueTop.scale.set(0.84, 0.7, 0.84);
  toqueTop.position.set(0, 29.8, -0.4);
  headStaticGrp.add(toqueTop);

  mergeStaticMeshesByMaterial(headStaticGrp, trackGeo);
  headGrp.add(headStaticGrp);
  bodyGrp.add(headGrp);

  const trayGrp = new THREE.Group();
  trayGrp.position.set(0, torsoY + 19.5, 17.5);
  const rimCol = new THREE.Color('#F59E0B');
  const trayRimMat = trackMat(
    new THREE.MeshLambertMaterial({
      color: rimCol.clone().multiplyScalar(0.24),
      emissive: rimCol,
      emissiveIntensity: 0.78,
      toneMapped: false,
    })
  );
  trayGrp.add(noShadow(new THREE.Mesh(pool.trayGeo, trayRimMat)));
  const cloche = noShadow(new THREE.Mesh(pool.clocheGeo, pool.silverMat));
  cloche.position.y = 4.6;
  trayGrp.add(cloche);
  trayGrp.visible = false;
  bodyGrp.add(trayGrp);

  markVoxelHierarchyNoReceive(root);

  return {
    root,
    bodyGrp,
    headGrp,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    trayGrp,
    trayRimMat,
    skilletGrp,
  };
}

/**
 * Builds the bright blocky voxel 3D Bistro Stylist with terracotta linen dress, crisp
 * white apron + gold buckle, pixel face, stepped top bun, and glowing candle tray.
 */
export function buildStylistWorker3D(
  pool: People3DGeometryPool,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T
): StylistWorker3DRig {
  const root = new THREE.Group();
  root.name = 'stylist_3d';
  root.scale.setScalar(1.16);
  const tiltGrp = new THREE.Group();
  tiltGrp.rotation.x = PEOPLE3D_STAND_TILT_X;
  root.add(tiltGrp);
  const bodyGrp = new THREE.Group();
  tiltGrp.add(bodyGrp);

  const shadowMesh = noShadow(new THREE.Mesh(pool.shadowGeo, pool.shadowMat));
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.85;
  root.add(shadowMesh);

  const terraMat = pool.getClay('#D8785B');
  const skinMat = pool.getSkinClay('#FFE4CE');
  const hairMat = pool.getClay('#7C463A');
  const hairDarkMat = pool.getClay('#5E3328');
  const shoeMat = pool.getClay('#8A4236');

  const leftLeg = buildChibiLegPivot(pool, skinMat, shoeMat, pool.creamMat, trackGeo);
  leftLeg.position.set(-4.6, 26.0, 0);
  bodyGrp.add(leftLeg);
  const rightLeg = buildChibiLegPivot(pool, skinMat, shoeMat, pool.creamMat, trackGeo);
  rightLeg.position.set(4.6, 26.0, 0);
  bodyGrp.add(rightLeg);

  const torsoY = 26.0;
  const torsoStaticGrp = new THREE.Group();
  const torso = new THREE.Mesh(pool.torsoGeo, terraMat);
  torso.position.y = torsoY + 13.5;
  torsoStaticGrp.add(torso);

  const skirt = new THREE.Mesh(pool.skirtLowerGeo, terraMat);
  skirt.position.y = torsoY + 2.5;
  torsoStaticGrp.add(skirt);

  const apron = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.whiteMat));
  apron.scale.set(1.04, 0.94, 1.0);
  apron.position.set(0, torsoY + 6.5, 7.6);
  torsoStaticGrp.add(apron);

  const belt = noShadow(new THREE.Mesh(pool.beltGeo, pool.getClay('#E08A1E')));
  belt.scale.set(1.06, 1.05, 1.1);
  belt.position.set(0, torsoY + 11.2, 0);
  torsoStaticGrp.add(belt);
  const buckle = noShadow(new THREE.Mesh(pool.pocketGeo, pool.goldMat));
  buckle.scale.set(0.8, 0.72, 1.0);
  buckle.position.set(0, torsoY + 11.2, 8.2);
  torsoStaticGrp.add(buckle);

  const neck = noShadow(new THREE.Mesh(pool.neckGeo, skinMat));
  neck.position.set(0, torsoY + 28.8, 0);
  torsoStaticGrp.add(neck);
  mergeStaticMeshesByMaterial(torsoStaticGrp, trackGeo);
  bodyGrp.add(torsoStaticGrp);

  const leftArm = buildChibiArmPivot(pool, terraMat, skinMat, pool.creamMat, true, trackGeo);
  leftArm.position.set(-13.4, torsoY + 25.0, 0);
  leftArm.rotation.z = 0.14;
  bodyGrp.add(leftArm);

  const rightArm = buildChibiArmPivot(pool, terraMat, skinMat, pool.creamMat, true, trackGeo);
  rightArm.position.set(13.4, torsoY + 25.0, 0);
  rightArm.rotation.x = -0.8;
  bodyGrp.add(rightArm);

  const candleTray = new THREE.Group();
  candleTray.position.set(1.4, -21.2, 6.4);
  candleTray.rotation.x = 0.8;
  candleTray.add(noShadow(new THREE.Mesh(pool.plateGeo, pool.goldMat)));
  const cloth = noShadow(new THREE.Mesh(pool.pocketGeo, pool.getClay('#F43F5E')));
  cloth.scale.set(1.16, 0.56, 2.2);
  cloth.position.set(-2.6, 1.8, 0);
  candleTray.add(cloth);
  const candle = noShadow(new THREE.Mesh(pool.candleGeo, pool.creamMat));
  candle.position.set(2.6, 5.0, 0);
  candleTray.add(candle);
  const candleFlame = noShadow(new THREE.Mesh(pool.flameGeo, pool.getGloss('#FB923C')));
  candleFlame.position.set(2.6, 11.4, 0);
  candleTray.add(candleFlame);
  rightArm.add(candleTray);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, torsoY + 41.5, 0);
  headGrp.rotation.x = -0.04;

  const headCube = new THREE.Mesh(pool.headGeo, skinMat);
  headCube.userData.skipPbrShadowReceive = true;
  headGrp.add(headCube);

  const headStaticGrp = new THREE.Group();
  const face = pool.addSculptedFace(
    headStaticGrp,
    '#F28482',
    '#FFE4CE',
    '#5E3328',
    trackGeo,
    false,
    true
  );
  headGrp.add(face.neutralGrp, face.happyGrp, face.angryGrp, face.draggedGrp);

  const topHair = new THREE.Mesh(pool.hairTopGeo, hairMat);
  topHair.position.set(0, 11.4, -0.4);
  headStaticGrp.add(topHair);
  const backHair = noShadow(new THREE.Mesh(pool.hairBackGeo, hairDarkMat));
  backHair.position.set(0, 1.5, -11.4);
  headStaticGrp.add(backHair);
  ([-13.6, 13.6] as const).forEach((sx) => {
    const side = noShadow(new THREE.Mesh(pool.hairSideGeo, hairMat));
    side.position.set(sx, 4.6, -2.4);
    headStaticGrp.add(side);
  });
  const bangL = noShadow(new THREE.Mesh(pool.hairBangGeo, hairMat));
  bangL.position.set(-7.0, 9.6, 12.0);
  headStaticGrp.add(bangL);
  const bangR = noShadow(new THREE.Mesh(pool.hairBangGeo, hairMat));
  bangR.scale.set(0.84, 0.85, 1.0);
  bangR.position.set(8.2, 10.0, 12.0);
  headStaticGrp.add(bangR);

  const topBun = new THREE.Mesh(pool.bunGeo, hairMat);
  topBun.scale.set(1.18, 1.05, 1.12);
  topBun.position.set(0, 19.2, -2.4);
  headStaticGrp.add(topBun);
  const pin = noShadow(new THREE.Mesh(pool.penGeo, pool.goldMat));
  pin.scale.set(1.2, 3.6, 1.2);
  pin.rotation.z = Math.PI / 2 - 0.16;
  pin.position.set(0, 19.4, -2.4);
  headStaticGrp.add(pin);

  mergeStaticMeshesByMaterial(headStaticGrp, trackGeo);
  headGrp.add(headStaticGrp);
  bodyGrp.add(headGrp);

  markVoxelHierarchyNoReceive(root);

  return {
    root,
    bodyGrp,
    headGrp,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    face,
    shadowMesh,
    candleFlame,
  };
}
