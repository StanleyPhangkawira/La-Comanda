import * as THREE from 'three';
import { People3DGeometryPool } from './people3dGeometryPool';
import { buildChibiArmPivot, buildChibiLegPivot } from './people3dCustomerBuilder';
import { mergeStaticMeshesByMaterial } from '../geometryBatchHelper';

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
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
  trayRimMat: THREE.MeshStandardMaterial | null;
  skilletGrp: THREE.Group;
}

export interface StylistWorker3DRig {
  root: THREE.Group;
  bodyGrp: THREE.Group;
  headGrp: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  candleFlame: THREE.Mesh;
}

/**
 * Builds the redesigned sculpted 3D Bistro Chef (double-breasted white coat with buttons,
 * crimson neckerchief, chestnut mustache, tall pleated puffy toque hat, and delivery plate).
 */
export function buildChefWorker3D(
  pool: People3DGeometryPool,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T
): ChefWorker3DRig {
  const root = new THREE.Group();
  root.name = 'chef_3d';
  root.scale.setScalar(1.28);
  const bodyGrp = new THREE.Group();
  root.add(bodyGrp);

  const sh = noShadow(new THREE.Mesh(pool.shadowGeo, pool.shadowMat));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.85;
  root.add(sh);

  const skinMat = pool.getClay('#FFE0C4', 0.54);
  const redMat = pool.getClay('#DC2626', 0.48);
  const hairMat = pool.getClay('#4A2C20', 0.52);
  const pantsMat = pool.getClay('#283142', 0.64);
  const btnMat = pool.getClay('#334155', 0.4);

  const leftLeg = buildChibiLegPivot(pool, pantsMat, pool.darkShoeMat, pool.getClay('#1E293B'), trackGeo);
  leftLeg.position.set(-4.6, 10.6, 0);
  bodyGrp.add(leftLeg);
  const rightLeg = buildChibiLegPivot(pool, pantsMat, pool.darkShoeMat, pool.getClay('#1E293B'), trackGeo);
  rightLeg.position.set(4.6, 10.6, 0);
  bodyGrp.add(rightLeg);

  const torsoY = 8.8;
  const torsoStaticGrp = new THREE.Group();
  const torso = new THREE.Mesh(pool.torsoGeo, pool.whiteMat);
  torso.scale.set(1.06, 1.0, 1.04);
  torso.position.y = torsoY;
  torsoStaticGrp.add(torso);

  ([-3.0, 3.0] as const).forEach((bx) => {
    [15.0, 10.8, 6.8].forEach((by) => {
      const btn = noShadow(new THREE.Mesh(pool.buttonGeo, btnMat));
      btn.position.set(bx, torsoY + by, 10.7);
      torsoStaticGrp.add(btn);
    });
  });
  const scarf = noShadow(new THREE.Mesh(pool.scarfRingGeo, redMat));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, torsoY + 20.2, 0.6);
  torsoStaticGrp.add(scarf);
  const scarfTail = noShadow(new THREE.Mesh(pool.tieGeo, redMat));
  scarfTail.rotation.x = Math.PI;
  scarfTail.scale.set(1.05, 0.55, 0.85);
  scarfTail.position.set(0, torsoY + 16.8, 10.8);
  torsoStaticGrp.add(scarfTail);

  const neck = noShadow(new THREE.Mesh(pool.neckGeo, skinMat));
  neck.position.set(0, torsoY + 22.5, 0);
  torsoStaticGrp.add(neck);
  mergeStaticMeshesByMaterial(torsoStaticGrp, trackGeo);
  bodyGrp.add(torsoStaticGrp);

  const leftArm = buildChibiArmPivot(pool, pool.whiteMat, skinMat, pool.creamMat, false, trackGeo);
  leftArm.position.set(-11.8, torsoY + 18.2, 0.5);
  leftArm.rotation.z = 0.14;
  bodyGrp.add(leftArm);

  const rightArm = buildChibiArmPivot(pool, pool.whiteMat, skinMat, pool.creamMat, false, trackGeo);
  rightArm.position.set(11.8, torsoY + 18.2, 0.5);
  rightArm.rotation.z = -0.14;
  bodyGrp.add(rightArm);

  const skilletGrp = new THREE.Group();
  const ladle = noShadow(new THREE.Mesh(pool.penGeo, pool.getClay('#A46434', 0.55)));
  ladle.scale.set(1.5, 2.2, 1.5);
  ladle.rotation.x = Math.PI / 2.2;
  ladle.position.set(0, -12.5, 5.5);
  skilletGrp.add(ladle);
  skilletGrp.visible = false;
  rightArm.add(skilletGrp);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, torsoY + 35.8, 0);
  headGrp.rotation.x = -0.24;
  const headStaticGrp = new THREE.Group();
  const headSphere = new THREE.Mesh(pool.headGeo, skinMat);
  headSphere.scale.set(1.05, 0.94, 0.98);
  headStaticGrp.add(headSphere);
  const face = pool.addSculptedFace(headStaticGrp, '#F28482', '#FFE0C4', '#4A2C20', trackGeo);
  headGrp.add(face.neutralGrp, face.happyGrp, face.angryGrp);

  ([-12.5, 12.5] as const).forEach((hx) => {
    const tuft = noShadow(new THREE.Mesh(pool.bunGeo, hairMat));
    tuft.scale.set(0.68, 0.85, 0.78);
    tuft.position.set(hx, 5.2, -1.5);
    headStaticGrp.add(tuft);
  });
  ([-3.4, 3.4] as const).forEach((mx) => {
    const mw = noShadow(new THREE.Mesh(pool.mustacheWingGeo, hairMat));
    mw.rotation.z = Math.PI / 2 + (mx < 0 ? 0.25 : -0.25);
    mw.position.set(mx, -1.8, 14.2);
    headStaticGrp.add(mw);
  });

  const toqueBand = new THREE.Mesh(pool.toqueBandGeo, pool.whiteMat);
  toqueBand.position.set(0, 14.8, -0.4);
  headStaticGrp.add(toqueBand);
  [
    [-7.4, 21.8, -0.4, 1.25],
    [7.4, 21.8, -0.4, 1.25],
    [0, 24.4, -0.4, 1.48],
    [0, 21.2, -6.4, 1.22],
    [0, 21.4, 5.2, 1.15],
  ].forEach(([tx, ty, tz, sc]) => {
    const puff = new THREE.Mesh(pool.bunGeo, pool.whiteMat);
    puff.scale.setScalar(sc);
    puff.position.set(tx, ty, tz);
    headStaticGrp.add(puff);
  });
  mergeStaticMeshesByMaterial(headStaticGrp, trackGeo);
  headGrp.add(headStaticGrp);
  bodyGrp.add(headGrp);

  const trayGrp = new THREE.Group();
  trayGrp.position.set(0, torsoY + 13.5, 17.5);
  const trayRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.36, metalness: 0.14 })
  );
  trayGrp.add(noShadow(new THREE.Mesh(pool.trayGeo, trayRimMat)));
  const cloche = noShadow(new THREE.Mesh(pool.clocheGeo, pool.silverMat));
  cloche.position.y = 1.4;
  trayGrp.add(cloche);
  trayGrp.visible = false;
  bodyGrp.add(trayGrp);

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
 * Builds the redesigned sculpted 3D Bistro Stylist (terracotta linen blouse, cream apron
 * dress with gold buckle, top chignon bun with gold hairpin, and brass candle tray).
 */
export function buildStylistWorker3D(
  pool: People3DGeometryPool,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T
): StylistWorker3DRig {
  const root = new THREE.Group();
  root.name = 'stylist_3d';
  root.scale.setScalar(1.26);
  const bodyGrp = new THREE.Group();
  root.add(bodyGrp);

  const sh = noShadow(new THREE.Mesh(pool.shadowGeo, pool.shadowMat));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.85;
  root.add(sh);

  const terraMat = pool.getClay('#C86A4F', 0.58);
  const skinMat = pool.getClay('#FFE2CC', 0.54);
  const hairMat = pool.getClay('#6B392E', 0.48);
  const hairDarkMat = pool.getClay('#4F281F', 0.54);
  const shoeMat = pool.getClay('#72362B', 0.48);

  const leftLeg = buildChibiLegPivot(pool, skinMat, shoeMat, pool.creamMat, trackGeo);
  leftLeg.position.set(-4.6, 10.6, 0);
  bodyGrp.add(leftLeg);
  const rightLeg = buildChibiLegPivot(pool, skinMat, shoeMat, pool.creamMat, trackGeo);
  rightLeg.position.set(4.6, 10.6, 0);
  bodyGrp.add(rightLeg);

  const torsoY = 8.8;
  const torsoStaticGrp = new THREE.Group();
  const torso = new THREE.Mesh(pool.skirtTorsoGeo, terraMat);
  torso.position.y = torsoY;
  torsoStaticGrp.add(torso);

  const apron = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.whiteMat));
  apron.position.set(0, torsoY + 8.8, 0.7);
  torsoStaticGrp.add(apron);

  const belt = noShadow(new THREE.Mesh(pool.scarfRingGeo, pool.getClay('#D97706', 0.5)));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.36, 1.32, 0.5);
  belt.position.set(0, torsoY + 14.0, 0);
  torsoStaticGrp.add(belt);
  const buckle = noShadow(new THREE.Mesh(pool.pocketGeo, pool.goldMat));
  buckle.scale.set(0.65, 0.65, 1.0);
  buckle.position.set(0, torsoY + 14.0, 10.8);
  torsoStaticGrp.add(buckle);

  const neck = noShadow(new THREE.Mesh(pool.neckGeo, skinMat));
  neck.position.set(0, torsoY + 22.5, 0);
  torsoStaticGrp.add(neck);
  mergeStaticMeshesByMaterial(torsoStaticGrp, trackGeo);
  bodyGrp.add(torsoStaticGrp);

  const leftArm = buildChibiArmPivot(pool, terraMat, skinMat, pool.creamMat, false, trackGeo);
  leftArm.position.set(-11.4, torsoY + 18.2, 0.5);
  leftArm.rotation.z = 0.25;
  bodyGrp.add(leftArm);

  const rightArm = buildChibiArmPivot(pool, terraMat, skinMat, pool.creamMat, false, trackGeo);
  rightArm.position.set(11.4, torsoY + 18.2, 0.5);
  rightArm.rotation.x = -0.78;
  bodyGrp.add(rightArm);

  const candleTray = new THREE.Group();
  candleTray.position.set(1.5, -11.5, 6.5);
  candleTray.rotation.x = 0.78;
  candleTray.add(noShadow(new THREE.Mesh(pool.plateGeo, pool.goldMat)));
  const cloth = noShadow(new THREE.Mesh(pool.pocketGeo, pool.getClay('#E11D48', 0.6)));
  cloth.scale.set(1.15, 0.55, 2.2);
  cloth.position.set(-3.0, 2.2, 0);
  candleTray.add(cloth);
  const candle = noShadow(new THREE.Mesh(pool.candleGeo, pool.creamMat));
  candle.position.set(3.0, 5.4, 0);
  candleTray.add(candle);
  const candleFlame = noShadow(new THREE.Mesh(pool.flameGeo, pool.getGloss('#F97316')));
  candleFlame.position.set(3.0, 12.2, 0);
  candleTray.add(candleFlame);
  rightArm.add(candleTray);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, torsoY + 35.8, 0);
  headGrp.rotation.x = -0.26;
  const headStaticGrp = new THREE.Group();
  const headSphere = new THREE.Mesh(pool.headGeo, skinMat);
  headSphere.scale.set(1.05, 0.94, 0.98);
  headStaticGrp.add(headSphere);
  const face = pool.addSculptedFace(headStaticGrp, '#F28482', '#FFE2CC', '#4F281F', trackGeo);
  headGrp.add(face.neutralGrp, face.happyGrp, face.angryGrp);

  const dome = new THREE.Mesh(pool.hairDomeGeo, hairMat);
  dome.scale.set(1.04, 1.0, 1.02);
  dome.position.set(0, 1.6, -1.2);
  headStaticGrp.add(dome);
  ([-13.2, 13.2] as const).forEach((lx) => {
    const lock = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
    lock.scale.set(0.85, 0.95, 0.85);
    lock.position.set(lx, -1.2, -1.2);
    headStaticGrp.add(lock);
    const hoop = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
    hoop.scale.setScalar(1.3);
    hoop.position.set(lx * 1.08, -2.5, 1.0);
    headStaticGrp.add(hoop);
  });
  const topBun = new THREE.Mesh(pool.bunGeo, hairMat);
  topBun.scale.set(1.18, 1.05, 1.15);
  topBun.position.set(0, 18.2, -1.6);
  headStaticGrp.add(topBun);
  const pin = noShadow(new THREE.Mesh(pool.penGeo, pool.goldMat));
  pin.scale.set(1.15, 3.6, 1.15);
  pin.rotation.z = Math.PI / 2 - 0.24;
  pin.position.set(0, 18.5, -1.6);
  headStaticGrp.add(pin);
  mergeStaticMeshesByMaterial(headStaticGrp, trackGeo);
  headGrp.add(headStaticGrp);
  bodyGrp.add(headGrp);

  return { root, bodyGrp, headGrp, leftArm, rightArm, candleFlame };
}
