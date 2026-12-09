import * as THREE from 'three';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { CookingTicket } from '../../../types/game';
import { ChibiFaceHandles, People3DGeometryPool } from './people3dGeometryPool';
import { buildChibiArmPivot, buildChibiLegPivot } from './people3dCustomerBuilder';
import { mergeStaticMeshesByMaterial } from '../geometryBatchHelper';

export {
  buildChefWorker3D,
  buildStylistWorker3D,
  type ChefWorker3DRig,
  type StylistWorker3DRig,
} from './people3dChefStylistBuilder';

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  return mesh;
}

export interface ServerWorker3DRig {
  root: THREE.Group;
  bodyGrp: THREE.Group;
  headGrp: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  face: ChibiFaceHandles;
  trayAnchor: THREE.Group;
  traySlotGroups: THREE.Group[];
  trayRimMats: THREE.MeshStandardMaterial[];
  drinkProp: THREE.Group;
  dessertProp: THREE.Group;
  tapasProp: THREE.Group;
  spongeProp: THREE.Group;
  cameraProp: THREE.Group;
  syncCarriedProps: (
    heldTrays: CookingTicket[],
    carryingDrink: boolean,
    carryingDessert: boolean,
    carryingTapas: boolean,
    isCleaning: boolean,
    isTakingPhoto: boolean
  ) => void;
}

/**
 * Builds the redesigned sculpted 3D Bistro Server (coral puffed-sleeve blouse, crisp tied
 * white waist apron with back bow, parted chestnut hair + ponytail + teal headband, and
 * color-coded stacked trays, iced drink, dessert cake, tapas dish, sponge & flash camera).
 */
export function buildServerWorker3D(
  pool: People3DGeometryPool,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T
): ServerWorker3DRig {
  const root = new THREE.Group();
  root.name = 'server_3d';
  root.scale.setScalar(1.28);
  const bodyGrp = new THREE.Group();
  root.add(bodyGrp);

  const sh = noShadow(new THREE.Mesh(pool.shadowGeo, pool.shadowMat));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.85;
  root.add(sh);

  const coralMat = pool.getClay('#E65B6E', 0.56);
  const tealMat = pool.getClay('#43A7A1', 0.48);
  const hairMat = pool.getClay('#593326', 0.48);
  const hairDarkMat = pool.getClay('#3E2118', 0.54);
  const skinMat = pool.getClay('#FFE0C4', 0.54);

  const leftLeg = buildChibiLegPivot(pool, skinMat, pool.whiteMat, coralMat, trackGeo);
  leftLeg.position.set(-4.6, 10.6, 0);
  bodyGrp.add(leftLeg);
  const rightLeg = buildChibiLegPivot(pool, skinMat, pool.whiteMat, coralMat, trackGeo);
  rightLeg.position.set(4.6, 10.6, 0);
  bodyGrp.add(rightLeg);

  const torsoY = 8.8;
  const torsoStaticGrp = new THREE.Group();
  const torso = new THREE.Mesh(pool.skirtTorsoGeo, coralMat);
  torso.position.y = torsoY;
  torsoStaticGrp.add(torso);

  const collar = noShadow(new THREE.Mesh(pool.collarRingGeo, pool.whiteMat));
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, torsoY + 20.6, 0.3);
  torsoStaticGrp.add(collar);

  const apron = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.whiteMat));
  apron.position.set(0, torsoY + 8.6, 0.7);
  torsoStaticGrp.add(apron);

  const apronWaist = noShadow(new THREE.Mesh(pool.scarfRingGeo, pool.whiteMat));
  apronWaist.rotation.x = Math.PI / 2;
  apronWaist.scale.set(1.36, 1.32, 0.52);
  apronWaist.position.set(0, torsoY + 13.8, 0);
  torsoStaticGrp.add(apronWaist);

  ([-1, 1] as const).forEach((s) => {
    const bow = noShadow(new THREE.Mesh(pool.bowWingGeo, pool.whiteMat));
    bow.rotation.z = s * (Math.PI / 2);
    bow.position.set(s * 2.8, torsoY + 13.2, -10.8);
    torsoStaticGrp.add(bow);
  });
  const pad = noShadow(new THREE.Mesh(pool.pocketGeo, pool.getClay('#DCE4F2')));
  pad.position.set(-3.2, torsoY + 8.8, 11.6);
  torsoStaticGrp.add(pad);
  const pen = noShadow(new THREE.Mesh(pool.penGeo, tealMat));
  pen.position.set(1.4, torsoY + 10.6, 11.7);
  torsoStaticGrp.add(pen);

  const neck = noShadow(new THREE.Mesh(pool.neckGeo, skinMat));
  neck.position.set(0, torsoY + 22.5, 0);
  torsoStaticGrp.add(neck);
  mergeStaticMeshesByMaterial(torsoStaticGrp, trackGeo);
  bodyGrp.add(torsoStaticGrp);

  const leftArm = buildChibiArmPivot(pool, coralMat, skinMat, null, true, trackGeo);
  leftArm.position.set(-11.4, torsoY + 18.2, 0.5);
  leftArm.rotation.z = 0.14;
  bodyGrp.add(leftArm);

  const spongeProp = new THREE.Group();
  const spYellow = noShadow(new THREE.Mesh(pool.spongeGeo, pool.getClay('#FACC15', 0.78)));
  const spGreen = noShadow(new THREE.Mesh(pool.spongeGeo, pool.getClay('#2E9E6B', 0.82)));
  spGreen.scale.set(1.02, 0.34, 1.02);
  spGreen.position.y = -2.2;
  spongeProp.add(spYellow, spGreen);
  spongeProp.position.set(0, -13.5, 2.5);
  spongeProp.visible = false;
  leftArm.add(spongeProp);

  const rightArm = buildChibiArmPivot(pool, coralMat, skinMat, null, true, trackGeo);
  rightArm.position.set(11.4, torsoY + 18.2, 0.5);
  rightArm.rotation.z = -0.14;
  bodyGrp.add(rightArm);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, torsoY + 35.8, 0);
  headGrp.rotation.x = -0.26;
  const headStaticGrp = new THREE.Group();
  const headSphere = new THREE.Mesh(pool.headGeo, skinMat);
  headSphere.scale.set(1.05, 0.94, 0.98);
  headStaticGrp.add(headSphere);
  const face = pool.addSculptedFace(headStaticGrp, '#F28482', '#FFE0C4', '#4A2B22', trackGeo);
  headGrp.add(face.neutralGrp, face.happyGrp, face.angryGrp);

  const dome = new THREE.Mesh(pool.hairDomeGeo, hairMat);
  dome.scale.set(1.04, 1.0, 1.02);
  dome.position.set(0, 1.6, -1.2);
  headStaticGrp.add(dome);
  const hairBack = noShadow(new THREE.Mesh(pool.hairBackDropGeo, hairDarkMat));
  hairBack.scale.set(0.98, 0.88, 0.66);
  hairBack.position.set(0, -1.0, -6.0);
  headStaticGrp.add(hairBack);

  const headband = noShadow(new THREE.Mesh(pool.headbandGeo, tealMat));
  headband.rotation.x = Math.PI / 2 - 0.36;
  headband.position.set(0, 5.2, 1.0);
  headStaticGrp.add(headband);

  const pony = new THREE.Mesh(pool.bunGeo, hairMat);
  pony.scale.set(1.08, 1.38, 1.12);
  pony.position.set(0, 2.5, -16.8);
  headStaticGrp.add(pony);
  const scrunch = noShadow(new THREE.Mesh(pool.collarRingGeo, tealMat));
  scrunch.scale.set(0.68, 0.68, 0.72);
  scrunch.position.set(0, 4.2, -13.2);
  headStaticGrp.add(scrunch);
  mergeStaticMeshesByMaterial(headStaticGrp, trackGeo);
  headGrp.add(headStaticGrp);
  bodyGrp.add(headGrp);

  const trayAnchor = new THREE.Group();
  trayAnchor.position.set(10.8, torsoY + 13.8, 12.8);
  const traySlotGroups: THREE.Group[] = [];
  const trayRimMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const tGrp = new THREE.Group();
    const rimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#E65B6E', roughness: 0.4, metalness: 0.12 })
    );
    trayRimMats.push(rimMat);
    tGrp.add(noShadow(new THREE.Mesh(pool.trayGeo, rimMat)));
    const plate = noShadow(new THREE.Mesh(pool.plateGeo, pool.whiteMat));
    plate.position.y = 1.6;
    tGrp.add(plate);
    const food = noShadow(new THREE.Mesh(pool.foodMoundGeo, pool.getClay('#E9973E', 0.46)));
    food.scale.set(1.1, 0.62, 1.1);
    food.position.y = 3.6;
    tGrp.add(food);
    tGrp.visible = false;
    trayAnchor.add(tGrp);
    traySlotGroups.push(tGrp);
  }

  const drinkProp = new THREE.Group();
  drinkProp.add(noShadow(new THREE.Mesh(pool.plateGeo, pool.getClay('#E0F2FE', 0.3))));
  const cup = noShadow(new THREE.Mesh(pool.cupGeo, pool.getGloss('#38BDF8')));
  cup.position.y = 5.2;
  drinkProp.add(cup);
  const straw = noShadow(new THREE.Mesh(pool.strawGeo, pool.getClay('#F43F5E')));
  straw.rotation.z = -0.25;
  straw.position.set(1.5, 10.5, 0);
  drinkProp.add(straw);
  drinkProp.visible = false;
  trayAnchor.add(drinkProp);

  const dessertProp = new THREE.Group();
  dessertProp.add(noShadow(new THREE.Mesh(pool.plateGeo, pool.whiteMat)));
  const cake = noShadow(new THREE.Mesh(pool.cupGeo, pool.getClay('#FDE68A', 0.56)));
  cake.scale.set(1.3, 0.7, 1.3);
  cake.position.y = 3.8;
  dessertProp.add(cake);
  const berry = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getGloss('#E11D48')));
  berry.scale.setScalar(2.0);
  berry.position.y = 7.6;
  dessertProp.add(berry);
  dessertProp.visible = false;
  trayAnchor.add(dessertProp);

  const tapasProp = new THREE.Group();
  tapasProp.add(noShadow(new THREE.Mesh(pool.plateGeo, pool.getClay('#C2410C', 0.5))));
  const bite = noShadow(new THREE.Mesh(pool.foodMoundGeo, pool.getClay('#F59E0B', 0.52)));
  bite.scale.set(1.05, 0.55, 1.05);
  bite.position.y = 2.6;
  tapasProp.add(bite);
  tapasProp.visible = false;
  trayAnchor.add(tapasProp);
  bodyGrp.add(trayAnchor);

  const cameraProp = new THREE.Group();
  cameraProp.position.set(0, torsoY + 24, 15.5);
  cameraProp.add(noShadow(new THREE.Mesh(pool.cameraBodyGeo, pool.getClay('#1E293B', 0.35))));
  const camLens = noShadow(new THREE.Mesh(pool.cameraLensGeo, pool.getGloss('#38BDF8')));
  camLens.rotation.x = Math.PI / 2;
  camLens.position.z = 3.0;
  cameraProp.add(camLens);
  const flashSphere = noShadow(new THREE.Mesh(pool.foodMoundGeo, pool.getGloss('#FEF08A')));
  flashSphere.scale.setScalar(1.35);
  flashSphere.position.set(0, 6.5, 4.5);
  cameraProp.add(flashSphere);
  cameraProp.visible = false;
  bodyGrp.add(cameraProp);

  const syncCarriedProps: ServerWorker3DRig['syncCarriedProps'] = (
    heldTrays,
    carryingDrink,
    carryingDessert,
    carryingTapas,
    isCleaning,
    isTakingPhoto
  ) => {
    spongeProp.visible = isCleaning;
    cameraProp.visible = isTakingPhoto;

    let stackY = 0;
    traySlotGroups.forEach((grp, idx) => {
      const tray = !isTakingPhoto ? heldTrays[idx] : undefined;
      grp.visible = Boolean(tray);
      if (tray) {
        const isToGo = tray.targetType === 'PACKAGING' || tray.tableNumber === 0;
        const hex = isToGo ? '#D99B58' : BISTRO_COLOR_THEMES[tray.colorId]?.clothHex ?? '#E65B6E';
        trayRimMats[idx].color.set(hex);
        grp.position.y = stackY;
        stackY += 10.5;
      }
    });

    drinkProp.visible = !isTakingPhoto && carryingDrink;
    if (drinkProp.visible) {
      drinkProp.position.y = stackY;
      stackY += 11.5;
    }
    dessertProp.visible = !isTakingPhoto && carryingDessert;
    if (dessertProp.visible) {
      dessertProp.position.y = stackY;
      stackY += 10.0;
    }
    tapasProp.visible = !isTakingPhoto && carryingTapas;
    if (tapasProp.visible) {
      tapasProp.position.y = stackY;
    }
  };

  return {
    root,
    bodyGrp,
    headGrp,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    face,
    trayAnchor,
    traySlotGroups,
    trayRimMats,
    drinkProp,
    dessertProp,
    tapasProp,
    spongeProp,
    cameraProp,
    syncCarriedProps,
  };
}
