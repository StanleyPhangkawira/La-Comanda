import * as THREE from 'three';
import { BistroColor, CustomerArchetype } from '../../../types/game';
import { CHARACTER_STYLES } from '../../characters/characterPalettes';
import { BISTRO_COLOR_THEMES } from '../../../engine/tableProgression';
import { ChibiFaceHandles, People3DGeometryPool } from './people3dGeometryPool';
import { addCustomerHeadHairAndAccessories } from './people3dCustomerHairBuilder';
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
  seated: boolean;
  disposables: THREE.BufferGeometry[];
}

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  return mesh;
}

/** Builds a shoulder-pivoted sculpted toy-clay arm (sleeve + forearm + rounded hand). */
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
  upper.position.set(0, -4.0, 0);
  if (shortSleeve) upper.scale.set(1.12, 0.72, 1.12);
  pivot.add(upper);

  const lower = new THREE.Mesh(pool.forearmGeo, shortSleeve ? skinMat : sleeveMat);
  lower.position.set(0, -8.2, 0.3);
  pivot.add(lower);

  if (cuffMat && !shortSleeve) {
    const cuff = noShadow(new THREE.Mesh(pool.collarRingGeo, cuffMat));
    cuff.scale.set(0.46, 0.46, 0.5);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -10.4, 0.3);
    pivot.add(cuff);
  }

  const hand = noShadow(new THREE.Mesh(pool.handGeo, skinMat));
  hand.position.set(0, -12.0, 0.5);
  pivot.add(hand);
  mergeStaticMeshesByMaterial(pivot, trackLocal);
  return pivot;
}

/** Builds a hip-pivoted sculpted leg + chunky rounded bistro shoe with crisp sole. */
export function buildChibiLegPivot(
  pool: People3DGeometryPool,
  pantsMat: THREE.Material,
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
  trackLocal?: (g: THREE.BufferGeometry) => void
): THREE.Group {
  const pivot = new THREE.Group();
  const leg = new THREE.Mesh(pool.legGeo, pantsMat);
  leg.position.set(0, -4.4, 0);
  pivot.add(leg);

  const shoe = noShadow(new THREE.Mesh(pool.shoeGeo, shoeMat));
  shoe.rotation.x = Math.PI / 2;
  shoe.scale.set(1.05, 1.0, 0.85);
  shoe.position.set(0, -8.4, 2.2);
  pivot.add(shoe);

  const sole = noShadow(new THREE.Mesh(pool.shoeSoleGeo, soleMat));
  sole.scale.set(0.95, 1.0, 1.35);
  sole.position.set(0, -10.2, 2.2);
  pivot.add(sole);
  mergeStaticMeshesByMaterial(pivot, trackLocal);
  return pivot;
}

function addBowTie(
  pool: People3DGeometryPool,
  parent: THREE.Group,
  y: number,
  mat: THREE.Material
): void {
  ([-1, 1] as const).forEach((s) => {
    const wing = noShadow(new THREE.Mesh(pool.bowWingGeo, mat));
    wing.rotation.z = s * (Math.PI / 2);
    wing.position.set(s * 2.4, y, 10.2);
    parent.add(wing);
  });
  const knot = noShadow(new THREE.Mesh(pool.buttonGeo, mat));
  knot.scale.setScalar(1.3);
  knot.position.set(0, y, 10.6);
  parent.add(knot);
}

function addTorsoArchetypeDetails(params: {
  pool: People3DGeometryPool;
  bodyGrp: THREE.Group;
  torsoY: number;
  archetype: CustomerArchetype;
  genderHint: 'man' | 'woman';
  accentMat: THREE.Material;
  trimMat: THREE.Material;
}): void {
  const { pool, bodyGrp, torsoY, archetype, genderHint, accentMat, trimMat } = params;
  const collar = noShadow(new THREE.Mesh(pool.collarRingGeo, pool.whiteMat));
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, torsoY + 20.6, 0.4);
  bodyGrp.add(collar);

  if (archetype === 'REGULAR') {
    [14.5, 9.5].forEach((by) => {
      const btn = noShadow(new THREE.Mesh(pool.buttonGeo, accentMat));
      btn.position.set(0, torsoY + by, 10.2);
      bodyGrp.add(btn);
    });
    const pkt = noShadow(new THREE.Mesh(pool.pocketGeo, trimMat));
    pkt.position.set(4.5, torsoY + 12.2, 9.8);
    bodyGrp.add(pkt);
  } else if (archetype === 'BUSINESSMAN') {
    const tie = noShadow(new THREE.Mesh(pool.tieGeo, pool.getClay('#DC2626', 0.42)));
    tie.rotation.x = Math.PI;
    tie.position.set(0, torsoY + 13.5, 10.3);
    bodyGrp.add(tie);
    const sq = noShadow(new THREE.Mesh(pool.pocketGeo, pool.whiteMat));
    sq.scale.set(0.8, 0.42, 0.8);
    sq.position.set(4.8, torsoY + 14.5, 9.9);
    bodyGrp.add(sq);
  } else if (archetype === 'BUSINESS_WOMAN') {
    ([-3.6, 3.6] as const).forEach((lx) => {
      const lapel = noShadow(new THREE.Mesh(pool.pocketGeo, pool.whiteMat));
      lapel.scale.set(0.6, 1.7, 0.9);
      lapel.rotation.z = lx < 0 ? 0.36 : -0.36;
      lapel.position.set(lx, torsoY + 15.8, 9.6);
      bodyGrp.add(lapel);
    });
    ([-2.6, 0, 2.6] as const).forEach((px, idx) => {
      const pearl = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
      pearl.position.set(px, torsoY + (idx === 1 ? 16.5 : 17.6), 10.3);
      bodyGrp.add(pearl);
    });
  } else if (archetype === 'OLD_MAN') {
    const vest = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.creamMat));
    vest.scale.set(0.92, 1.1, 0.95);
    vest.position.set(0, torsoY + 10.5, 0.5);
    bodyGrp.add(vest);
    [15, 11, 7].forEach((by) => {
      const btn = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay('#5C4A3A')));
      btn.position.set(0, torsoY + by, 10.5);
      bodyGrp.add(btn);
    });
  } else if (archetype === 'TOURIST') {
    const strap = noShadow(new THREE.Mesh(pool.scarfRingGeo, pool.getClay('#1E293B', 0.55)));
    strap.rotation.x = Math.PI / 2.2;
    strap.scale.set(1.02, 1.15, 0.65);
    strap.position.set(0, torsoY + 18.2, 2.2);
    bodyGrp.add(strap);
    const camBody = noShadow(new THREE.Mesh(pool.cameraBodyGeo, pool.getClay('#1E293B', 0.36)));
    camBody.position.set(0, torsoY + 11.2, 11.6);
    bodyGrp.add(camBody);
    const lens = noShadow(new THREE.Mesh(pool.cameraLensGeo, pool.getGloss('#38BDF8')));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, torsoY + 11.2, 14.3);
    bodyGrp.add(lens);
  } else if (archetype === 'CRITIC') {
    addBowTie(pool, bodyGrp, torsoY + 18.2, pool.getClay('#F59E0B', 0.36));
    const star = noShadow(new THREE.Mesh(pool.starPinGeo, pool.goldMat));
    star.position.set(5.4, torsoY + 13.8, 10.5);
    bodyGrp.add(star);
  } else if (archetype === 'WRITER') {
    const scarfMat = pool.getClay('#EA580C', 0.72);
    const scarf = noShadow(new THREE.Mesh(pool.scarfRingGeo, scarfMat));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, torsoY + 19.6, 0.8);
    bodyGrp.add(scarf);
    const tail = noShadow(new THREE.Mesh(pool.pocketGeo, scarfMat));
    tail.scale.set(0.85, 1.75, 1.3);
    tail.position.set(3.2, torsoY + 13.5, 10.4);
    bodyGrp.add(tail);
    const book = noShadow(new THREE.Mesh(pool.pocketGeo, pool.getClay('#3B2F2F')));
    book.position.set(-4.6, torsoY + 11.5, 10.0);
    bodyGrp.add(book);
    const pen = noShadow(new THREE.Mesh(pool.penGeo, pool.goldMat));
    pen.position.set(-3.4, torsoY + 15.2, 10.4);
    bodyGrp.add(pen);
  } else if (archetype === 'NERD') {
    addBowTie(pool, bodyGrp, torsoY + 18.4, pool.getClay('#E11D48', 0.4));
    const prot = noShadow(new THREE.Mesh(pool.pocketGeo, pool.getClay('#E0F2FE')));
    prot.position.set(4.6, torsoY + 12.2, 10.0);
    bodyGrp.add(prot);
    const penA = noShadow(new THREE.Mesh(pool.penGeo, pool.getClay('#0284C7')));
    penA.position.set(3.8, torsoY + 15.5, 10.3);
    const penB = noShadow(new THREE.Mesh(pool.penGeo, pool.getClay('#E11D48')));
    penB.position.set(5.4, torsoY + 15.2, 10.3);
    bodyGrp.add(penA, penB);
  } else if (archetype === 'ARTIST') {
    const smock = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.creamMat));
    smock.position.set(0, torsoY + 9.2, 0.6);
    bodyGrp.add(smock);
    const kerchief = noShadow(new THREE.Mesh(pool.scarfRingGeo, pool.getClay('#E11D48', 0.45)));
    kerchief.rotation.x = Math.PI / 2;
    kerchief.scale.set(0.95, 0.95, 0.75);
    kerchief.position.set(0, torsoY + 19.8, 0.8);
    bodyGrp.add(kerchief);
    const dabs: Array<[number, number, string]> = [
      [-4.0, 12.0, '#3B82F6'],
      [3.5, 8.6, '#F59E0B'],
      [-1.0, 6.8, '#EC4899'],
    ];
    dabs.forEach(([dx, dy, col]) => {
      const d = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay(col)));
      d.scale.setScalar(1.3);
      d.position.set(dx, torsoY + dy, 11.4);
      bodyGrp.add(d);
    });
    const brush = noShadow(new THREE.Mesh(pool.penGeo, pool.getClay('#78350F')));
    brush.rotation.z = -0.25;
    brush.position.set(4.5, torsoY + 14.5, 11.2);
    bodyGrp.add(brush);
  } else if (archetype === 'COUPLE') {
    if (genderHint === 'man') {
      const tie = noShadow(new THREE.Mesh(pool.tieGeo, pool.getClay('#BE123C', 0.38)));
      tie.rotation.x = Math.PI;
      tie.position.set(0, torsoY + 13.5, 10.3);
      bodyGrp.add(tie);
    } else {
      const pendant = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
      pendant.scale.setScalar(1.55);
      pendant.position.set(0, torsoY + 16.4, 10.5);
      bodyGrp.add(pendant);
    }
  }
}

/**
 * Builds a complete sculpted toy-clay 3D chibi customer rig for any regular variant or
 * special archetype (`WRITER`, `NERD`, `OLD_MAN`, `BUSINESS_WOMAN`, `BUSINESSMAN`,
 * `TOURIST`, `ARTIST`, `COUPLE`, `CRITIC`) with exact color-matching readability.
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
    if (archetype === 'OLD_MAN') { shirtHex = '#A3835D'; trimHex = '#755A3B'; }
    else if (archetype === 'BUSINESS_WOMAN') { shirtHex = '#475569'; trimHex = '#1E293B'; }
    else if (archetype === 'BUSINESSMAN') { shirtHex = '#264975'; trimHex = '#10223B'; }
    else if (archetype === 'TOURIST') { shirtHex = '#18B8A8'; trimHex = '#0F7F75'; }
    else if (archetype === 'CRITIC') { shirtHex = '#7C2D50'; trimHex = '#3B0F24'; }
    else if (archetype === 'WRITER') { shirtHex = '#3B8A70'; trimHex = '#1A4537'; }
    else if (archetype === 'NERD') { shirtHex = '#4F5D8C'; trimHex = '#242B47'; }
    else if (archetype === 'ARTIST') { shirtHex = '#5F8F47'; trimHex = '#2B471E'; }
    else if (archetype === 'COUPLE') {
      shirtHex = genderHint === 'woman' ? '#BE3E6A' : '#37486B';
      trimHex = genderHint === 'woman' ? '#631934' : '#151E33';
    }
  }

  const root = new THREE.Group();
  root.scale.setScalar(seated ? 1.2 : 1.26);
  const bodyGrp = new THREE.Group();
  root.add(bodyGrp);

  const disposables: THREE.BufferGeometry[] = [];
  const trackLocal = (g: THREE.BufferGeometry) => {
    disposables.push(g);
  };

  if (!seated) {
    const sh = noShadow(new THREE.Mesh(pool.shadowGeo, pool.shadowMat));
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.85;
    root.add(sh);
  }

  const skinMat = pool.getClay(style.skinTop, 0.54);
  const shirtMat = pool.getClay(shirtHex, 0.62);
  const trimMat = pool.getClay(trimHex, 0.58);
  const accentMat = pool.getClay(accentHex, 0.58);
  const pantsMat = pool.getClay(
    archetype === 'BUSINESSMAN' || archetype === 'CRITIC' ? '#2B2430' : '#3E3645',
    0.66
  );
  const hairMat = pool.getClay(style.hairTop, 0.52);
  const hairDarkMat = pool.getClay(style.hairFront, 0.56);

  const legY = seated ? 7.5 : 10.6;
  const leftLeg = buildChibiLegPivot(pool, pantsMat, pool.darkShoeMat, pool.creamMat, trackLocal);
  leftLeg.position.set(-4.6, legY, seated ? 3.5 : 0);
  if (seated) leftLeg.rotation.x = -Math.PI * 0.44;
  bodyGrp.add(leftLeg);

  const rightLeg = buildChibiLegPivot(pool, pantsMat, pool.darkShoeMat, pool.creamMat, trackLocal);
  rightLeg.position.set(4.6, legY, seated ? 3.5 : 0);
  if (seated) rightLeg.rotation.x = -Math.PI * 0.44;
  bodyGrp.add(rightLeg);

  const torsoY = seated ? 4.5 : 8.8;
  const torsoStaticGrp = new THREE.Group();
  const useSkirt =
    (archetype === 'COUPLE' && genderHint === 'woman') ||
    archetype === 'BUSINESS_WOMAN' ||
    (archetype === 'REGULAR' && (style.hairStyle === 'buns' || style.hairStyle === 'bob'));
  const torso = new THREE.Mesh(useSkirt ? pool.skirtTorsoGeo : pool.torsoGeo, shirtMat);
  torso.position.y = torsoY;
  torsoStaticGrp.add(torso);

  const neck = noShadow(new THREE.Mesh(pool.neckGeo, skinMat));
  neck.position.set(0, torsoY + 22.5, 0);
  torsoStaticGrp.add(neck);

  addTorsoArchetypeDetails({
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

  const shortSleeve = archetype === 'TOURIST';
  const leftArm = buildChibiArmPivot(pool, shirtMat, skinMat, accentMat, shortSleeve, trackLocal);
  leftArm.position.set(-11.2, torsoY + 18.2, 0.5);
  leftArm.rotation.z = 0.14;
  bodyGrp.add(leftArm);

  const rightArm = buildChibiArmPivot(pool, shirtMat, skinMat, accentMat, shortSleeve, trackLocal);
  rightArm.position.set(11.2, torsoY + 18.2, 0.5);
  rightArm.rotation.z = -0.14;
  bodyGrp.add(rightArm);

  // Cute open bistro menu book (toggled visible while READING_MENU)
  const menuBookGrp = new THREE.Group();
  menuBookGrp.position.set(0, torsoY + 14.2, 13.8);
  const coverMat = pool.getClay('#7C2D43', 0.5);
  ([-1, 1] as const).forEach((s) => {
    const page = noShadow(new THREE.Mesh(pool.bookHalfGeo, pool.creamMat));
    page.position.set(s * 3.8, 0, 0);
    page.rotation.y = -s * 0.34;
    menuBookGrp.add(page);
    const cov = noShadow(new THREE.Mesh(pool.bookHalfGeo, coverMat));
    cov.scale.set(1.06, 1.06, 0.6);
    cov.position.set(s * 3.9, 0, 0.7);
    cov.rotation.y = -s * 0.34;
    menuBookGrp.add(cov);
  });
  mergeStaticMeshesByMaterial(menuBookGrp, trackLocal);
  menuBookGrp.visible = false;
  bodyGrp.add(menuBookGrp);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, torsoY + 35.8, 0);
  headGrp.rotation.x = -0.26;

  const headStaticGrp = new THREE.Group();
  const headSphere = new THREE.Mesh(pool.headGeo, skinMat);
  headSphere.scale.set(1.05, 0.94, 0.98);
  headStaticGrp.add(headSphere);

  const face = pool.addSculptedFace(
    headStaticGrp,
    style.cheek,
    style.skinTop,
    archetype === 'OLD_MAN' ? '#CBD5E1' : style.hairFront,
    trackLocal
  );
  // Lift dynamic face groups out to headGrp BEFORE merging static head shell + hair + hat + glasses!
  headGrp.add(face.neutralGrp, face.happyGrp, face.angryGrp);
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
    seated,
    disposables,
  };
}
