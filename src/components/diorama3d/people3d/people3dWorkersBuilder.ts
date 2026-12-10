import * as THREE from 'three';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { CookingTicket } from '../../../types/game';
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

export {
  buildChefWorker3D,
  buildStylistWorker3D,
  type ChefWorker3DRig,
  type StylistWorker3DRig,
} from './people3dChefStylistBuilder';

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  mesh.userData.skipPbrShadowReceive = true;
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
  trayRimMats: THREE.MeshLambertMaterial[];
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
 * Builds the bright blocky voxel 3D Bistro Server with coral dress, crisp white voxel
 * apron + bow, pixel face, stepped chestnut ponytail + teal headband, and level voxel trays.
 */
export function buildServerWorker3D(
  pool: People3DGeometryPool,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T
): ServerWorker3DRig {
  const root = new THREE.Group();
  root.name = 'server_3d';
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

  const coralMat = pool.getClay('#EE6678');
  const tealMat = pool.getClay('#48B8B0');
  const hairMat = pool.getClay('#734232');
  const hairDarkMat = pool.getClay('#593124');
  const skinMat = pool.getSkinClay('#FFE2C6');

  const leftLeg = buildChibiLegPivot(pool, skinMat, pool.whiteMat, coralMat, trackGeo);
  leftLeg.position.set(-4.6, 26.0, 0);
  bodyGrp.add(leftLeg);
  const rightLeg = buildChibiLegPivot(pool, skinMat, pool.whiteMat, coralMat, trackGeo);
  rightLeg.position.set(4.6, 26.0, 0);
  bodyGrp.add(rightLeg);

  const torsoY = 26.0;
  const torsoStaticGrp = new THREE.Group();
  const torso = new THREE.Mesh(pool.torsoGeo, coralMat);
  torso.position.y = torsoY + 13.5;
  torsoStaticGrp.add(torso);

  const skirt = new THREE.Mesh(pool.skirtLowerGeo, coralMat);
  skirt.position.y = torsoY + 2.5;
  torsoStaticGrp.add(skirt);

  const collar = noShadow(new THREE.Mesh(pool.collarGeo, pool.whiteMat));
  collar.position.set(0, torsoY + 25.4, 0.2);
  torsoStaticGrp.add(collar);

  const apron = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.whiteMat));
  apron.scale.set(1.06, 0.95, 1.0);
  apron.position.set(0, torsoY + 6.5, 7.6);
  torsoStaticGrp.add(apron);

  const apronWaist = noShadow(new THREE.Mesh(pool.beltGeo, pool.whiteMat));
  apronWaist.scale.set(1.06, 1.05, 1.1);
  apronWaist.position.set(0, torsoY + 11.2, 0);
  torsoStaticGrp.add(apronWaist);

  ([-3.0, 3.0] as const).forEach((bx) => {
    const bow = noShadow(new THREE.Mesh(pool.bowWingGeo, pool.whiteMat));
    bow.position.set(bx, torsoY + 10.6, -8.2);
    torsoStaticGrp.add(bow);
  });
  const pad = noShadow(new THREE.Mesh(pool.pocketGeo, pool.getClay('#DCE6F5')));
  pad.position.set(-3.8, torsoY + 5.0, 8.6);
  torsoStaticGrp.add(pad);
  const pen = noShadow(new THREE.Mesh(pool.penGeo, tealMat));
  pen.position.set(1.6, torsoY + 7.2, 8.8);
  torsoStaticGrp.add(pen);

  const neck = noShadow(new THREE.Mesh(pool.neckGeo, skinMat));
  neck.position.set(0, torsoY + 28.8, 0);
  torsoStaticGrp.add(neck);
  mergeStaticMeshesByMaterial(torsoStaticGrp, trackGeo);
  bodyGrp.add(torsoStaticGrp);

  const leftArm = buildChibiArmPivot(pool, coralMat, skinMat, null, true, trackGeo);
  leftArm.position.set(-13.4, torsoY + 25.0, 0);
  leftArm.rotation.z = 0.08;
  bodyGrp.add(leftArm);

  const spongeProp = new THREE.Group();
  const spYellow = noShadow(new THREE.Mesh(pool.spongeGeo, pool.getClay('#FACC15')));
  const spGreen = noShadow(new THREE.Mesh(pool.spongeGeo, pool.getClay('#2E9E6B')));
  spGreen.scale.set(1.02, 0.34, 1.02);
  spGreen.position.y = -2.0;
  spongeProp.add(spYellow, spGreen);
  spongeProp.position.set(0, -22.2, 2.4);
  spongeProp.visible = false;
  leftArm.add(spongeProp);

  const rightArm = buildChibiArmPivot(pool, coralMat, skinMat, null, true, trackGeo);
  rightArm.position.set(13.4, torsoY + 25.0, 0);
  rightArm.rotation.z = -0.08;
  bodyGrp.add(rightArm);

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
    true
  );
  headGrp.add(face.neutralGrp, face.happyGrp, face.angryGrp, face.draggedGrp);

  // Crisp blocky voxel hair + clean side-part bangs + top headband + stepped ponytail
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

  const headband = noShadow(new THREE.Mesh(pool.headbandGeo, tealMat));
  headband.position.set(0, 15.6, 2.8);
  headStaticGrp.add(headband);

  // Stepped blocky ponytail (matching reference mom's crisp voxel ponytail!)
  const tieBlock = noShadow(new THREE.Mesh(pool.bunGeo, tealMat));
  tieBlock.scale.set(0.66, 0.56, 0.56);
  tieBlock.position.set(0, 7.6, -15.6);
  headStaticGrp.add(tieBlock);

  const ponyMain = new THREE.Mesh(pool.bunGeo, hairMat);
  ponyMain.scale.set(1.12, 1.4, 1.0);
  ponyMain.position.set(0, 4.2, -20.2);
  headStaticGrp.add(ponyMain);

  const ponyTip = noShadow(new THREE.Mesh(pool.bunGeo, hairDarkMat));
  ponyTip.scale.set(0.86, 0.82, 0.82);
  ponyTip.position.set(0, -3.6, -21.4);
  headStaticGrp.add(ponyTip);

  mergeStaticMeshesByMaterial(headStaticGrp, trackGeo);
  headGrp.add(headStaticGrp);
  bodyGrp.add(headGrp);

  const trayAnchor = new THREE.Group();
  trayAnchor.position.set(14.0, torsoY + 23.0, 15.0);
  const traySlotGroups: THREE.Group[] = [];
  const trayRimMats: THREE.MeshLambertMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const tGrp = new THREE.Group();
    const rimCol = new THREE.Color('#EE6678');
    const rimMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: rimCol.clone().multiplyScalar(0.24),
        emissive: rimCol,
        emissiveIntensity: 0.78,
        toneMapped: false,
      })
    );
    trayRimMats.push(rimMat);
    tGrp.add(noShadow(new THREE.Mesh(pool.trayGeo, rimMat)));
    const plate = noShadow(new THREE.Mesh(pool.plateGeo, pool.whiteMat));
    plate.position.y = 1.6;
    tGrp.add(plate);
    const food = noShadow(new THREE.Mesh(pool.foodMoundGeo, pool.getClay('#F5A242')));
    food.position.y = 3.8;
    tGrp.add(food);
    tGrp.visible = false;
    trayAnchor.add(tGrp);
    traySlotGroups.push(tGrp);
  }

  const drinkProp = new THREE.Group();
  drinkProp.add(noShadow(new THREE.Mesh(pool.plateGeo, pool.getClay('#E0F2FE'))));
  const cup = noShadow(new THREE.Mesh(pool.cupGeo, pool.getGloss('#38BDF8')));
  cup.position.y = 4.6;
  drinkProp.add(cup);
  const straw = noShadow(new THREE.Mesh(pool.strawGeo, pool.getClay('#F43F5E')));
  straw.rotation.z = -0.22;
  straw.position.set(1.4, 9.6, 0);
  drinkProp.add(straw);
  drinkProp.visible = false;
  trayAnchor.add(drinkProp);

  const dessertProp = new THREE.Group();
  dessertProp.add(noShadow(new THREE.Mesh(pool.plateGeo, pool.whiteMat)));
  const cake = noShadow(new THREE.Mesh(pool.cupGeo, pool.getClay('#FDE68A')));
  cake.scale.set(1.2, 0.65, 1.2);
  cake.position.y = 3.4;
  dessertProp.add(cake);
  const berry = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getGloss('#E11D48')));
  berry.scale.setScalar(1.6);
  berry.position.y = 6.8;
  dessertProp.add(berry);
  dessertProp.visible = false;
  trayAnchor.add(dessertProp);

  const tapasProp = new THREE.Group();
  tapasProp.add(noShadow(new THREE.Mesh(pool.plateGeo, pool.getClay('#D95B26'))));
  const bite = noShadow(new THREE.Mesh(pool.foodMoundGeo, pool.getClay('#F59E0B')));
  bite.scale.set(0.95, 0.72, 0.95);
  bite.position.y = 2.6;
  tapasProp.add(bite);
  tapasProp.visible = false;
  trayAnchor.add(tapasProp);
  bodyGrp.add(trayAnchor);

  const cameraProp = new THREE.Group();
  cameraProp.position.set(0, torsoY + 28.0, 16.5);
  cameraProp.add(noShadow(new THREE.Mesh(pool.cameraBodyGeo, pool.getClay('#273244'))));
  const camLens = noShadow(new THREE.Mesh(pool.cameraLensGeo, pool.getGloss('#38BDF8')));
  camLens.position.z = 2.8;
  cameraProp.add(camLens);
  const flashBlock = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getGloss('#FEF08A')));
  flashBlock.scale.setScalar(2.4);
  flashBlock.position.set(0, 5.4, 3.6);
  cameraProp.add(flashBlock);
  cameraProp.visible = false;
  bodyGrp.add(cameraProp);

  markVoxelHierarchyNoReceive(root);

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
        const hex = isToGo ? '#E0A35E' : BISTRO_COLOR_THEMES[tray.colorId]?.clothHex ?? '#EE6678';
        trayRimMats[idx].emissive.set(hex);
        trayRimMats[idx].color.set(hex).multiplyScalar(0.24);
        grp.position.y = stackY;
        stackY += 9.6;
      }
    });

    drinkProp.visible = !isTakingPhoto && carryingDrink;
    if (drinkProp.visible) {
      drinkProp.position.y = stackY;
      stackY += 10.4;
    }
    dessertProp.visible = !isTakingPhoto && carryingDessert;
    if (dessertProp.visible) {
      dessertProp.position.y = stackY;
      stackY += 9.2;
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
