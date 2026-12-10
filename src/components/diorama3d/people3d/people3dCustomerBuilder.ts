import * as THREE from 'three';
import { BistroColor, CustomerArchetype } from '../../../types/game';
import { CHARACTER_STYLES } from '../../characters/characterPalettes';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import {
  ChibiFaceHandles,
  PEOPLE3D_HEAD_TILT_X,
  PEOPLE3D_SEATED_TILT_X,
  PEOPLE3D_STAND_TILT_X,
  People3DGeometryPool,
} from './people3dGeometryPool';
import { addCustomerHeadHairAndAccessories } from './people3dCustomerHairBuilder';
import { addCustomerTorsoOutfitDetails } from './people3dCustomerOutfits';
import { mergeStaticMeshesByMaterial } from '../geometryBatchHelper';

export interface PersonRig {
  key: string;
  root: THREE.Group;
  bodyGrp: THREE.Group;
  headGrp: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  face: ChibiFaceHandles;
  menuBookGrp: THREE.Group;
  forkProp: THREE.Group;
  shadowMesh: THREE.Mesh | null;
  seated: boolean;
  disposables: THREE.BufferGeometry[];
}

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  mesh.userData.skipPbrShadowReceive = true;
  return mesh;
}

/**
 * Skips shadow-map receiving & casting on 3D character sub-meshes so characters stay bright
 * and never bloat directional shadow passes (every actor uses its own 0-cost floor contact shadow).
 */
export function markVoxelHierarchyNoReceive(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.userData.skipPbrShadowReceive = true;
      mesh.userData.skipPbrShadowCast = true;
    }
  });
}

/** Builds a shoulder-pivoted blocky voxel arm (sleeve + forearm + boxy hand). */
export function buildChibiArmPivot(
  pool: People3DGeometryPool,
  sleeveMat: THREE.Material,
  skinMat: THREE.Material,
  cuffMat?: THREE.Material | null,
  shortSleeve = false,
  trackLocal?: (g: THREE.BufferGeometry) => void
): THREE.Group {
  const pivot = new THREE.Group();

  const upper = new THREE.Mesh(pool.armSleeveGeo, sleeveMat);
  upper.position.set(0, shortSleeve ? -3.6 : -5.5, 0);
  if (shortSleeve) upper.scale.set(1.06, 0.64, 1.06);
  pivot.add(upper);

  const lower = new THREE.Mesh(pool.forearmGeo, shortSleeve ? skinMat : sleeveMat);
  lower.position.set(0, shortSleeve ? -13.2 : -14.8, 0);
  if (shortSleeve) lower.scale.set(1.0, 1.24, 1.0);
  pivot.add(lower);

  if (cuffMat && !shortSleeve) {
    const cuff = noShadow(new THREE.Mesh(pool.handGeo, cuffMat));
    cuff.scale.set(1.1, 0.45, 1.1);
    cuff.position.set(0, -18.8, 0);
    pivot.add(cuff);
  }

  const hand = noShadow(new THREE.Mesh(pool.handGeo, skinMat));
  hand.position.set(0, -21.4, 0.2);
  pivot.add(hand);
  mergeStaticMeshesByMaterial(pivot, trackLocal);
  return pivot;
}

/** Builds a hip-pivoted voxel leg + shoe whose sole rests cleanly at y = -27.0 (zero floor clip). */
export function buildChibiLegPivot(
  pool: People3DGeometryPool,
  pantsMat: THREE.Material,
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
  trackLocal?: (g: THREE.BufferGeometry) => void
): THREE.Group {
  const pivot = new THREE.Group();
  const leg = new THREE.Mesh(pool.legGeo, pantsMat);
  leg.position.set(0, -10.5, 0);
  pivot.add(leg);

  const shoe = noShadow(new THREE.Mesh(pool.shoeGeo, shoeMat));
  shoe.position.set(0, -23.0, 1.4);
  pivot.add(shoe);

  const sole = noShadow(new THREE.Mesh(pool.shoeSoleGeo, soleMat));
  sole.position.set(0, -26.1, 1.4);
  pivot.add(sole);
  mergeStaticMeshesByMaterial(pivot, trackLocal);
  return pivot;
}

/** Builds a clean 90°-bent blocky voxel seated leg (forward thigh + vertical calf + shoe). */
function buildSeatedLegPivot(
  pool: People3DGeometryPool,
  pantsMat: THREE.Material,
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
  trackLocal?: (g: THREE.BufferGeometry) => void
): THREE.Group {
  const pivot = new THREE.Group();
  const thigh = new THREE.Mesh(pool.seatedThighGeo, pantsMat);
  thigh.position.set(0, 0, 6.8);
  pivot.add(thigh);

  const calf = new THREE.Mesh(pool.seatedCalfGeo, pantsMat);
  calf.position.set(0, -9.8, 13.4);
  pivot.add(calf);

  const shoe = noShadow(new THREE.Mesh(pool.shoeGeo, shoeMat));
  shoe.scale.set(0.95, 0.95, 0.94);
  shoe.position.set(0, -19.6, 14.8);
  pivot.add(shoe);

  const sole = noShadow(new THREE.Mesh(pool.shoeSoleGeo, soleMat));
  sole.scale.set(0.95, 1.0, 0.94);
  sole.position.set(0, -22.2, 14.8);
  pivot.add(sole);
  mergeStaticMeshesByMaterial(pivot, trackLocal);
  return pivot;
}

/**
 * Builds a bright, crisp 100% blocky voxel 3D customer rig with Option 1 2.5D upright lean
 * for all regular variants and all 9 special customer archetypes.
 */
export function buildChibiCustomerRig3D(params: {
  pool: People3DGeometryPool;
  key: string;
  variant: number;
  archetype: CustomerArchetype;
  colorId: BistroColor | null;
  genderHint?: 'man' | 'woman';
  seated: boolean;
}): PersonRig {
  const { pool, key, variant, archetype, colorId, genderHint = 'man', seated } = params;
  const style = CHARACTER_STYLES[Math.abs(variant) % CHARACTER_STYLES.length];
  const colorTheme = colorId ? BISTRO_COLOR_THEMES[colorId] : null;

  let shirtHex = colorTheme ? colorTheme.clothHex : style.shirtTop;
  let trimHex = colorTheme ? colorTheme.trimHex : style.shirtShadow;
  const accentHex = colorTheme ? colorTheme.badgeBg : style.shirtAccent;
  if (!colorTheme) {
    if (archetype === 'OLD_MAN') { shirtHex = '#B3926A'; trimHex = '#7C6244'; }
    else if (archetype === 'BUSINESS_WOMAN') { shirtHex = '#5B6B82'; trimHex = '#2D3A4F'; }
    else if (archetype === 'BUSINESSMAN') { shirtHex = '#384659'; trimHex = '#1F2937'; }
    else if (archetype === 'TOURIST') { shirtHex = '#39B8D6'; trimHex = '#1D849E'; }
    else if (archetype === 'CRITIC') { shirtHex = '#9B3863'; trimHex = '#521A34'; }
    else if (archetype === 'WRITER') { shirtHex = '#489E82'; trimHex = '#235947'; }
    else if (archetype === 'NERD') { shirtHex = '#5D6FA3'; trimHex = '#323D5E'; }
    else if (archetype === 'ARTIST') { shirtHex = '#6EA653'; trimHex = '#385C28'; }
    else if (archetype === 'COUPLE') {
      shirtHex = genderHint === 'woman' ? '#DC5884' : '#435882';
      trimHex = genderHint === 'woman' ? '#8C2D4D' : '#23314D';
    }
  }

  const root = new THREE.Group();
  root.scale.setScalar(seated ? 1.12 : 1.24);
  const tiltGrp = new THREE.Group();
  tiltGrp.rotation.x = seated ? PEOPLE3D_SEATED_TILT_X : PEOPLE3D_STAND_TILT_X;
  root.add(tiltGrp);
  const bodyGrp = new THREE.Group();
  tiltGrp.add(bodyGrp);

  const disposables: THREE.BufferGeometry[] = [];
  const trackLocal = (g: THREE.BufferGeometry) => {
    disposables.push(g);
  };

  let shadowMesh: THREE.Mesh | null = null;
  if (!seated) {
    shadowMesh = noShadow(new THREE.Mesh(pool.shadowGeo, pool.shadowMat));
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.85;
    root.add(shadowMesh);
  }

  const skinMat = pool.getSkinClay(style.skinTop);
  const shirtMat = pool.getClay(shirtHex);
  const trimMat = pool.getClay(trimHex);
  const accentMat = pool.getClay(accentHex);
  const pantsPalette = ['#3D4B63', '#495A75', '#614D44', '#38526B', '#544061'];
  const pantsHex =
    archetype === 'BUSINESSMAN' || archetype === 'CRITIC'
      ? '#343D4D'
      : archetype === 'TOURIST'
      ? '#D6B784'
      : pantsPalette[Math.abs(variant) % pantsPalette.length];
  const pantsMat = pool.getClay(pantsHex);
  const hairMat = pool.getClay(style.hairTop);
  const hairDarkMat = pool.getClay(style.hairFront);

  const isFeminine =
    genderHint === 'woman' ||
    archetype === 'BUSINESS_WOMAN' ||
    (archetype === 'REGULAR' && (style.hairStyle === 'buns' || style.hairStyle === 'bob'));
  const legMat = isFeminine ? skinMat : pantsMat;

  const legY = seated ? 4.2 : 27.0;
  const buildLeg = seated ? buildSeatedLegPivot : buildChibiLegPivot;
  const leftLeg = buildLeg(pool, legMat, isFeminine ? trimMat : pool.darkShoeMat, pool.creamMat, trackLocal);
  leftLeg.position.set(-5.2, legY, 0);
  bodyGrp.add(leftLeg);

  const rightLeg = buildLeg(pool, legMat, isFeminine ? trimMat : pool.darkShoeMat, pool.creamMat, trackLocal);
  rightLeg.position.set(5.2, legY, 0);
  bodyGrp.add(rightLeg);

  const torsoY = seated ? 2.2 : 27.0;
  const torsoStaticGrp = new THREE.Group();
  const torso = new THREE.Mesh(pool.torsoGeo, shirtMat);
  torso.position.y = torsoY + 14.5;
  torsoStaticGrp.add(torso);

  if (isFeminine) {
    const skirt = new THREE.Mesh(
      seated ? pool.seatedSkirtLowerGeo : pool.skirtLowerGeo,
      shirtMat
    );
    skirt.position.y = seated ? torsoY + 4.8 : torsoY + 2.8;
    torsoStaticGrp.add(skirt);
  }

  const neck = noShadow(new THREE.Mesh(pool.neckGeo, skinMat));
  neck.position.set(0, torsoY + 30.8, 0);
  torsoStaticGrp.add(neck);

  addCustomerTorsoOutfitDetails({
    pool,
    bodyGrp: torsoStaticGrp,
    torsoY,
    archetype,
    genderHint,
    accentMat,
    trimMat,
  });
  mergeStaticMeshesByMaterial(torsoStaticGrp, trackLocal);
  bodyGrp.add(torsoStaticGrp);

  const shortSleeve = archetype === 'TOURIST' || isFeminine;
  const leftArm = buildChibiArmPivot(pool, shirtMat, skinMat, accentMat, shortSleeve, trackLocal);
  leftArm.position.set(-15.6, torsoY + 26.6, 0);
  leftArm.rotation.z = 0.16;
  bodyGrp.add(leftArm);

  const rightArm = buildChibiArmPivot(pool, shirtMat, skinMat, accentMat, shortSleeve, trackLocal);
  rightArm.position.set(15.6, torsoY + 26.6, 0);
  rightArm.rotation.z = -0.16;
  bodyGrp.add(rightArm);

  // Crisp silver voxel fork held in right hand while EATING / EATING_DESSERT
  const forkProp = new THREE.Group();
  const forkHandle = noShadow(new THREE.Mesh(pool.forkHandleGeo, pool.silverMat));
  forkHandle.position.set(0, 0, 4.2);
  const forkHead = noShadow(new THREE.Mesh(pool.forkHeadGeo, pool.silverMat));
  forkHead.position.set(0, 0, 9.8);
  forkProp.add(forkHandle, forkHead);
  mergeStaticMeshesByMaterial(forkProp, trackLocal);
  forkProp.position.set(-0.6, -21.6, 1.4);
  forkProp.visible = false;
  rightArm.add(forkProp);

  // Open voxel menu book held at chest level while READING_MENU
  const menuBookGrp = new THREE.Group();
  menuBookGrp.position.set(0, torsoY + 19.5, 16.0);
  const coverMat = pool.getClay('#8C344D');
  ([-1, 1] as const).forEach((s) => {
    const page = noShadow(new THREE.Mesh(pool.bookHalfGeo, pool.creamMat));
    page.position.set(s * 3.8, 0, 0);
    page.rotation.y = -s * 0.32;
    menuBookGrp.add(page);
    const cov = noShadow(new THREE.Mesh(pool.bookHalfGeo, coverMat));
    cov.scale.set(1.06, 1.06, 0.6);
    cov.position.set(s * 3.9, 0, 0.7);
    cov.rotation.y = -s * 0.32;
    menuBookGrp.add(cov);
  });
  mergeStaticMeshesByMaterial(menuBookGrp, trackLocal);
  menuBookGrp.visible = false;
  bodyGrp.add(menuBookGrp);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, torsoY + (seated ? 42.5 : 43.5), 0);
  headGrp.rotation.x = PEOPLE3D_HEAD_TILT_X;

  const headStaticGrp = new THREE.Group();
  const headCube = new THREE.Mesh(pool.headGeo, skinMat);
  headCube.userData.skipPbrShadowReceive = true;
  headStaticGrp.add(headCube);
  const face = pool.addSculptedFace(
    headStaticGrp,
    style.cheek,
    style.skinTop,
    archetype === 'OLD_MAN' ? '#CBD5E1' : style.hairFront,
    trackLocal,
    Boolean(style.hasFreckles),
    isFeminine
  );
  headGrp.add(
    face.neutralGrp,
    face.happyGrp,
    face.angryGrp,
    face.draggedGrp,
    face.blinkGrp,
    face.eatingGrp
  );
  addCustomerHeadHairAndAccessories({
    pool,
    headGrp: headStaticGrp,
    archetype,
    genderHint,
    hairStyle: style.hairStyle,
    hairMat,
    hairDarkMat,
    trimMat,
  });
  mergeStaticMeshesByMaterial(headStaticGrp, trackLocal);
  headGrp.add(headStaticGrp);
  bodyGrp.add(headGrp);

  markVoxelHierarchyNoReceive(root);

  return {
    key,
    root,
    bodyGrp,
    headGrp,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    face,
    menuBookGrp,
    forkProp,
    shadowMesh,
    seated,
    disposables,
  };
}
