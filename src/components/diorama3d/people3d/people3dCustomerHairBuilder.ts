import * as THREE from 'three';
import { CustomerArchetype } from '../../../types/game';
import { CHARACTER_STYLES } from '../../characters/characterPalettes';
import { People3DGeometryPool } from './people3dGeometryPool';

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  return mesh;
}

function addSpectacles(
  pool: People3DGeometryPool,
  headGrp: THREE.Group,
  frameMat: THREE.Material,
  monocleOnly = false,
  square = false
): void {
  const xs = monocleOnly ? ([5.4] as const) : ([-5.4, 5.4] as const);
  xs.forEach((gx) => {
    const ring = noShadow(new THREE.Mesh(pool.glassesRingGeo, frameMat));
    ring.position.set(gx, 2.0, 14.8);
    if (square) ring.scale.set(1.08, 0.92, 0.9);
    headGrp.add(ring);
  });
  if (!monocleOnly) {
    const bridge = noShadow(new THREE.Mesh(pool.glassesBridgeGeo, frameMat));
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 2.2, 14.9);
    headGrp.add(bridge);
  }
}

/**
 * Attaches sculpted volumetric 3D hairstyles, hats, spectacles, and monocles
 * for all 9 Special Customer Archetypes and all Regular customer variants.
 */
export function addCustomerHeadHairAndAccessories(params: {
  pool: People3DGeometryPool;
  headGrp: THREE.Group;
  archetype: CustomerArchetype;
  genderHint: 'man' | 'woman';
  hairStyle: (typeof CHARACTER_STYLES)[number]['hairStyle'];
  hairMat: THREE.Material;
  hairDarkMat: THREE.Material;
  trimMat: THREE.Material;
}): void {
  const { pool, headGrp, archetype, genderHint, hairStyle, hairMat, hairDarkMat, trimMat } = params;

  const addBaseDome = (mat: THREE.Material, yOff = 1.6) => {
    const dome = new THREE.Mesh(pool.hairDomeGeo, mat);
    dome.scale.set(1.03, 1.0, 1.02);
    dome.position.set(0, yOff, -1.2);
    headGrp.add(dome);
    const back = noShadow(new THREE.Mesh(pool.hairBackDropGeo, hairDarkMat));
    back.scale.set(0.98, 0.9, 0.65);
    back.position.set(0, -1.2, -5.8);
    headGrp.add(back);
  };

  if (archetype === 'OLD_MAN') {
    const silverHair = pool.getClay('#E2E8F0', 0.62);
    ([-12.4, 12.4] as const).forEach((sx) => {
      const puff = noShadow(new THREE.Mesh(pool.bunGeo, silverHair));
      puff.scale.set(0.82, 1.15, 0.95);
      puff.position.set(sx, 3.5, -1.5);
      headGrp.add(puff);
    });
    const backFluff = noShadow(new THREE.Mesh(pool.hairBackDropGeo, silverHair));
    backFluff.scale.set(0.95, 0.68, 0.6);
    backFluff.position.set(0, 1.2, -6.5);
    headGrp.add(backFluff);
    ([-3.2, 3.2] as const).forEach((mx) => {
      const mw = noShadow(new THREE.Mesh(pool.mustacheWingGeo, silverHair));
      mw.rotation.z = Math.PI / 2 + (mx < 0 ? 0.22 : -0.22);
      mw.position.set(mx, -2.0, 14.0);
      headGrp.add(mw);
    });
    addSpectacles(pool, headGrp, pool.getMetal('#64748B', 0.3));
    return;
  }

  if (archetype === 'TOURIST') {
    addBaseDome(hairMat, 0.6);
    const brim = new THREE.Mesh(pool.strawBrimGeo, pool.getClay('#F5C451', 0.72));
    brim.position.set(0, 10.6, -0.5);
    headGrp.add(brim);
    const crown = new THREE.Mesh(pool.strawCrownGeo, pool.getClay('#EAB308', 0.72));
    crown.position.set(0, 15.8, -0.5);
    headGrp.add(crown);
    const band = noShadow(new THREE.Mesh(pool.headbandGeo, pool.getClay('#0F766E', 0.55)));
    band.rotation.x = Math.PI / 2;
    band.scale.set(0.93, 0.93, 1.15);
    band.position.set(0, 12.2, -0.5);
    headGrp.add(band);
    const flower = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay('#F43F5E', 0.45)));
    flower.scale.setScalar(2.4);
    flower.position.set(9.2, 13.0, 9.8);
    headGrp.add(flower);
    return;
  }

  if (archetype === 'CRITIC') {
    addBaseDome(pool.getClay('#2A1824', 0.56), 0.5);
    const beretGrp = new THREE.Group();
    beretGrp.position.set(-1.5, 13.2, -0.8);
    beretGrp.rotation.z = 0.16;
    const beret = new THREE.Mesh(pool.beretGeo, pool.getClay('#881337', 0.68));
    beret.scale.set(1.18, 0.45, 1.12);
    beretGrp.add(beret);
    const stem = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
    stem.scale.set(1.1, 1.9, 1.1);
    stem.position.set(0, 7.2, 0);
    beretGrp.add(stem);
    headGrp.add(beretGrp);
    addSpectacles(pool, headGrp, pool.goldMat, true);
    return;
  }

  if (archetype === 'WRITER') {
    ([-12.5, 12.5] as const).forEach((lx) => {
      const curl = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
      curl.scale.set(0.85, 0.75, 0.85);
      curl.position.set(lx, 2.0, -0.5);
      headGrp.add(curl);
    });
    const beanie = new THREE.Mesh(pool.beanieGeo, pool.getClay('#D97706', 0.78));
    beanie.scale.set(1.02, 1.12, 1.02);
    beanie.position.set(0, 4.0, -0.6);
    headGrp.add(beanie);
    const cuff = noShadow(new THREE.Mesh(pool.beanieCuffGeo, pool.getClay('#F59E0B', 0.78)));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 6.2, -0.5);
    headGrp.add(cuff);
    const pom = noShadow(new THREE.Mesh(pool.bunGeo, pool.creamMat));
    pom.scale.setScalar(0.75);
    pom.position.set(0, 21.8, -1.2);
    headGrp.add(pom);
    addSpectacles(pool, headGrp, pool.getClay('#451A03', 0.32));
    return;
  }

  if (archetype === 'ARTIST') {
    addBaseDome(hairMat, 0.6);
    ([-13.2, 13.2] as const).forEach((lx) => {
      const lock = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
      lock.position.set(lx, -1.0, -0.5);
      headGrp.add(lock);
    });
    const beretGrp = new THREE.Group();
    beretGrp.position.set(1.8, 13.5, -0.8);
    beretGrp.rotation.z = -0.18;
    const beret = new THREE.Mesh(pool.beretGeo, pool.getClay('#DC2626', 0.68));
    beret.scale.set(1.22, 0.44, 1.14);
    beretGrp.add(beret);
    const stem = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay('#991B1B')));
    stem.scale.set(1.0, 1.8, 1.0);
    stem.position.set(0, 6.8, 0);
    beretGrp.add(stem);
    headGrp.add(beretGrp);
    return;
  }

  if (archetype === 'NERD') {
    addBaseDome(hairMat, 1.0);
    const cowlick = noShadow(new THREE.Mesh(pool.hairTuftGeo, hairMat));
    cowlick.rotation.z = -0.45;
    cowlick.position.set(2.5, 17.8, 1.5);
    headGrp.add(cowlick);
    addSpectacles(pool, headGrp, pool.getClay('#1E293B', 0.28), false, true);
    return;
  }

  if (archetype === 'BUSINESS_WOMAN') {
    const darkHair = pool.getClay('#3B2738', 0.48);
    addBaseDome(darkHair, 0.8);
    const chignon = new THREE.Mesh(pool.bunGeo, darkHair);
    chignon.scale.set(1.25, 1.1, 1.15);
    chignon.position.set(0, 17.5, -3.2);
    headGrp.add(chignon);
    const ribbon = noShadow(new THREE.Mesh(pool.collarRingGeo, pool.getClay('#F9A8D4', 0.46)));
    ribbon.rotation.x = Math.PI / 2;
    ribbon.scale.set(1.05, 1.05, 0.8);
    ribbon.position.set(0, 14.5, -3.2);
    headGrp.add(ribbon);
    return;
  }

  if (archetype === 'BUSINESSMAN') {
    const execHair = pool.getClay('#3D2B24', 0.48);
    addBaseDome(execHair, 1.0);
    const wave = noShadow(new THREE.Mesh(pool.bunGeo, execHair));
    wave.scale.set(1.9, 0.72, 1.3);
    wave.position.set(-2.5, 14.8, 4.5);
    headGrp.add(wave);
    return;
  }

  if (archetype === 'COUPLE') {
    addBaseDome(hairMat, 0.8);
    if (genderHint === 'woman') {
      ([-13.8, 13.8] as const).forEach((lx) => {
        const lock = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
        lock.scale.set(1.05, 1.45, 1.05);
        lock.position.set(lx, -4.5, -1.5);
        headGrp.add(lock);
        const stud = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
        stud.position.set(lx * 1.04, -2.5, 1.4);
        headGrp.add(stud);
      });
    } else {
      const sweep = noShadow(new THREE.Mesh(pool.bunGeo, hairMat));
      sweep.scale.set(1.85, 0.72, 1.25);
      sweep.position.set(-1.5, 14.8, 4.2);
      headGrp.add(sweep);
    }
    return;
  }

  // Regular Customer Hairstyles
  addBaseDome(hairMat, 1.0);
  if (hairStyle === 'buns') {
    ([-12.5, 12.5] as const).forEach((bx) => {
      const bun = new THREE.Mesh(pool.bunGeo, hairMat);
      bun.position.set(bx, 14.8, -1.8);
      headGrp.add(bun);
      const tie = noShadow(new THREE.Mesh(pool.collarRingGeo, trimMat));
      tie.scale.set(0.75, 0.75, 0.6);
      tie.rotation.y = bx < 0 ? 0.5 : -0.5;
      tie.position.set(bx * 0.86, 12.5, -1.8);
      headGrp.add(tie);
    });
  } else if (hairStyle === 'spiky') {
    [
      [-7.5, 16.5, 2, 0.38],
      [0, 18.2, 3.2, 0.05],
      [7.5, 16.2, 1.8, -0.35],
    ].forEach(([sx, sy, sz, rz]) => {
      const tuft = noShadow(new THREE.Mesh(pool.hairTuftGeo, hairMat));
      tuft.rotation.z = rz;
      tuft.rotation.x = 0.22;
      tuft.position.set(sx, sy, sz);
      headGrp.add(tuft);
    });
  } else if (hairStyle === 'afro') {
    const offsets: Array<[number, number, number, number]> = [
      [0, 14.5, -2.5, 2.25],
      [-10.5, 10.5, -2.5, 1.5],
      [10.5, 10.5, -2.5, 1.5],
      [0, 9.5, -10.5, 1.7],
    ];
    offsets.forEach(([ax, ay, az, sc]) => {
      const puff = new THREE.Mesh(pool.bunGeo, hairMat);
      puff.scale.setScalar(sc);
      puff.position.set(ax, ay, az);
      headGrp.add(puff);
    });
  } else if (hairStyle === 'bob') {
    ([-13.5, 13.5] as const).forEach((lx) => {
      const sideBob = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
      sideBob.scale.set(1.12, 1.22, 1.15);
      sideBob.position.set(lx, -2.5, -1.5);
      headGrp.add(sideBob);
    });
  } else if (hairStyle === 'cap') {
    const capCrown = new THREE.Mesh(pool.beanieGeo, trimMat);
    capCrown.scale.set(1.03, 1.0, 1.03);
    capCrown.position.set(0, 3.2, -0.4);
    headGrp.add(capCrown);
    const brim = noShadow(new THREE.Mesh(pool.capBrimGeo, trimMat));
    brim.position.set(0, 8.2, 7.6);
    headGrp.add(brim);
  } else if (hairStyle === 'glasses') {
    addSpectacles(pool, headGrp, pool.getClay('#1E293B', 0.3));
  } else if (hairStyle === 'beret' || hairStyle === 'beanie') {
    const hat = new THREE.Mesh(pool.beretGeo, trimMat);
    hat.scale.set(1.12, 0.46, 1.08);
    hat.position.set(0, 13.5, -1);
    headGrp.add(hat);
  }
}
