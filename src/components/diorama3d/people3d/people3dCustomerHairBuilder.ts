import * as THREE from 'three';
import { CustomerArchetype } from '../../../types/game';
import { CHARACTER_STYLES } from '../../characters/characterPalettes';
import { People3DGeometryPool } from './people3dGeometryPool';

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  mesh.userData.skipPbrShadowReceive = true;
  return mesh;
}

function addVoxelSpectacles(
  pool: People3DGeometryPool,
  headGrp: THREE.Group,
  frameMat: THREE.Material,
  opts: {
    monocleOnly?: boolean;
    sunglassesLensMat?: THREE.Material | null;
  } = {}
): void {
  const { monocleOnly = false, sunglassesLensMat = null } = opts;
  const xs = monocleOnly ? ([5.6] as const) : ([-5.6, 5.6] as const);
  const frameZ = 9.5;
  xs.forEach((gx) => {
    // Open hollow 4-bar rectangular voxel frames so the eyes remain 100% visible inside
    const topBar = noShadow(new THREE.Mesh(pool.glassesFrameGeo, frameMat));
    topBar.position.set(gx, 3.0, frameZ);
    const botBar = noShadow(new THREE.Mesh(pool.glassesFrameGeo, frameMat));
    botBar.position.set(gx, -3.4, frameZ);
    const leftBar = noShadow(new THREE.Mesh(pool.glassesFrameGeo, frameMat));
    leftBar.scale.set(0.18, 4.7, 1.0);
    leftBar.position.set(gx - 3.4, -0.2, frameZ);
    const rightBar = noShadow(new THREE.Mesh(pool.glassesFrameGeo, frameMat));
    rightBar.scale.set(0.18, 4.7, 1.0);
    rightBar.position.set(gx + 3.4, -0.2, frameZ);
    headGrp.add(topBar, botBar, leftBar, rightBar);

    if (sunglassesLensMat) {
      const lens = noShadow(new THREE.Mesh(pool.glassesLensGeo, sunglassesLensMat));
      lens.position.set(gx, -0.2, frameZ - 0.15);
      headGrp.add(lens);
    }
  });
  if (!monocleOnly) {
    const bridge = noShadow(new THREE.Mesh(pool.glassesBridgeGeo, frameMat));
    bridge.position.set(0, 1.4, frameZ);
    headGrp.add(bridge);
  }
}

/**
 * Builds crisp 100% blocky voxel hairstyles, stepped bangs, ponytails, buns, straw hats,
 * berets, beanies, caps, and spectacles sized flush for the 26x23x24 voxel head cube.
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

  const addBaseVoxelHair = (mat: THREE.Material, withPartBangs = true) => {
    const top = new THREE.Mesh(pool.hairTopGeo, mat);
    top.position.set(0, 12.0, -0.3);
    headGrp.add(top);

    const back = noShadow(new THREE.Mesh(pool.hairBackGeo, hairDarkMat));
    back.position.set(0, 1.6, -8.6);
    headGrp.add(back);

    ([-13.0, 13.0] as const).forEach((sx) => {
      const side = noShadow(new THREE.Mesh(pool.hairSideGeo, mat));
      side.position.set(sx, 4.8, -1.8);
      headGrp.add(side);
    });

    if (withPartBangs) {
      const bangL = noShadow(new THREE.Mesh(pool.hairBangGeo, mat));
      bangL.position.set(-6.8, 10.6, 9.2);
      headGrp.add(bangL);

      const bangR = noShadow(new THREE.Mesh(pool.hairBangGeo, mat));
      bangR.scale.set(0.84, 0.85, 1.0);
      bangR.position.set(8.0, 11.0, 9.2);
      headGrp.add(bangR);
    }
  };

  if (archetype === 'OLD_MAN') {
    const silverHair = pool.getClay('#EEF2F6');
    ([-13.0, 13.0] as const).forEach((sx) => {
      const side = noShadow(new THREE.Mesh(pool.hairSideGeo, silverHair));
      side.scale.set(1.1, 0.82, 0.86);
      side.position.set(sx, 2.2, -1.6);
      headGrp.add(side);
    });
    const backFluff = noShadow(new THREE.Mesh(pool.hairBackGeo, silverHair));
    backFluff.scale.set(1.0, 0.66, 1.0);
    backFluff.position.set(0, 0.5, -8.6);
    headGrp.add(backFluff);
    ([-3.6, 3.6] as const).forEach((mx) => {
      const mw = noShadow(new THREE.Mesh(pool.mustacheWingGeo, silverHair));
      mw.position.set(mx, -4.4, 9.8);
      headGrp.add(mw);
    });
    addVoxelSpectacles(pool, headGrp, pool.silverMat);
    return;
  }

  if (archetype === 'TOURIST') {
    // Classic stepped voxel straw hat with teal ribbon seated cleanly above brows
    addBaseVoxelHair(hairMat, false);
    const brim = new THREE.Mesh(pool.strawBrimGeo, pool.getClay('#FFD452'));
    brim.position.set(0, 14.4, -0.3);
    headGrp.add(brim);
    const band = noShadow(new THREE.Mesh(pool.strawBandGeo, pool.getClay('#22B8A6')));
    band.position.set(0, 16.8, -0.3);
    headGrp.add(band);
    const crown = new THREE.Mesh(pool.strawCrownGeo, pool.getClay('#F7C43B'));
    crown.position.set(0, 20.6, -0.3);
    headGrp.add(crown);
    addVoxelSpectacles(pool, headGrp, pool.getClay('#0F766E'), {
      sunglassesLensMat: pool.getGloss('#155E63'),
    });
    return;
  }

  if (archetype === 'CRITIC') {
    addBaseVoxelHair(pool.getClay('#33202E'), false);
    const beret = new THREE.Mesh(pool.beretGeo, pool.getClay('#B8234C'));
    beret.position.set(-1.6, 16.8, -0.5);
    headGrp.add(beret);
    const stem = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
    stem.scale.set(1.4, 2.0, 1.4);
    stem.position.set(-1.6, 20.8, -0.5);
    headGrp.add(stem);
    addVoxelSpectacles(pool, headGrp, pool.goldMat, {
      monocleOnly: true,
    });
    return;
  }

  if (archetype === 'WRITER') {
    ([-13.0, 13.0] as const).forEach((lx) => {
      const side = noShadow(new THREE.Mesh(pool.hairSideGeo, hairDarkMat));
      side.scale.set(1.0, 0.85, 0.9);
      side.position.set(lx, 1.4, -1.6);
      headGrp.add(side);
    });
    const cuff = noShadow(new THREE.Mesh(pool.beanieCuffGeo, pool.getClay('#F59E0B')));
    cuff.position.set(0, 11.8, -0.3);
    headGrp.add(cuff);
    const beanie = new THREE.Mesh(pool.beanieGeo, pool.getClay('#D97706'));
    beanie.position.set(0, 17.8, -0.3);
    headGrp.add(beanie);
    const pom = noShadow(new THREE.Mesh(pool.bunGeo, pool.creamMat));
    pom.scale.setScalar(0.64);
    pom.position.set(0, 24.0, -0.3);
    headGrp.add(pom);
    addVoxelSpectacles(pool, headGrp, pool.getClay('#2B1D16'));
    return;
  }

  if (archetype === 'ARTIST') {
    addBaseVoxelHair(hairMat, true);
    ([-13.2, 13.2] as const).forEach((lx) => {
      const lock = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
      lock.position.set(lx, -3.5, -3.4);
      headGrp.add(lock);
    });
    const beret = new THREE.Mesh(pool.beretGeo, pool.getClay('#EF4444'));
    beret.position.set(1.8, 17.0, -0.5);
    headGrp.add(beret);
    const stem = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay('#991B1B')));
    stem.scale.set(1.3, 1.9, 1.3);
    stem.position.set(1.8, 21.0, -0.5);
    headGrp.add(stem);
    return;
  }

  if (archetype === 'NERD') {
    addBaseVoxelHair(hairMat, true);
    const tuft1 = noShadow(new THREE.Mesh(pool.hairTuftGeo, hairMat));
    tuft1.position.set(3.2, 17.4, 0.4);
    headGrp.add(tuft1);
    const tuft2 = noShadow(new THREE.Mesh(pool.hairTuftGeo, hairMat));
    tuft2.scale.set(0.8, 0.78, 0.8);
    tuft2.position.set(-2.6, 16.6, 0.2);
    headGrp.add(tuft2);
    addVoxelSpectacles(pool, headGrp, pool.getClay('#1E293B'));
    return;
  }

  if (archetype === 'BUSINESS_WOMAN') {
    const darkHair = pool.getClay('#463042');
    addBaseVoxelHair(darkHair, true);
    const chignon = new THREE.Mesh(pool.bunGeo, darkHair);
    chignon.scale.set(1.15, 1.0, 1.05);
    chignon.position.set(0, 18.8, -2.6);
    headGrp.add(chignon);
    const ribbon = noShadow(new THREE.Mesh(pool.headbandGeo, pool.getClay('#F472B6')));
    ribbon.scale.set(0.42, 0.85, 2.4);
    ribbon.position.set(0, 15.6, -2.6);
    headGrp.add(ribbon);
    return;
  }

  if (archetype === 'BUSINESSMAN') {
    const execHair = pool.getClay('#D4A74A');
    addBaseVoxelHair(execHair, false);
    const crest = noShadow(new THREE.Mesh(pool.hairBangGeo, execHair));
    crest.scale.set(2.0, 1.0, 1.8);
    crest.position.set(-1.2, 15.6, 2.8);
    headGrp.add(crest);
    return;
  }

  if (archetype === 'COUPLE') {
    addBaseVoxelHair(hairMat, true);
    if (genderHint === 'woman') {
      ([-13.2, 13.2] as const).forEach((lx) => {
        const lock = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
        lock.scale.set(1.0, 1.15, 1.0);
        lock.position.set(lx, -5.0, -3.4);
        headGrp.add(lock);
      });
      const band = noShadow(new THREE.Mesh(pool.headbandGeo, pool.getClay('#F43F5E')));
      band.position.set(0, 15.4, 1.8);
      headGrp.add(band);
    } else {
      const crest = noShadow(new THREE.Mesh(pool.hairBangGeo, hairMat));
      crest.scale.set(1.9, 1.0, 1.7);
      crest.position.set(-1.2, 15.6, 2.6);
      headGrp.add(crest);
    }
    return;
  }

  // Regular Customer Voxel Hairstyles
  addBaseVoxelHair(hairMat, hairStyle !== 'cap' && hairStyle !== 'afro');
  if (hairStyle === 'buns') {
    ([-12.2, 12.2] as const).forEach((bx) => {
      const bun = new THREE.Mesh(pool.bunGeo, hairMat);
      bun.scale.setScalar(0.92);
      bun.position.set(bx, 17.6, -1.6);
      headGrp.add(bun);
    });
  } else if (hairStyle === 'spiky') {
    [
      [-8.2, 17.2, 1.6],
      [0, 18.6, 2.2],
      [8.2, 17.2, 1.6],
      [-4.0, 17.8, -3.4],
      [4.0, 17.8, -3.4],
    ].forEach(([sx, sy, sz]) => {
      const tuft = noShadow(new THREE.Mesh(pool.hairTuftGeo, hairMat));
      tuft.position.set(sx, sy, sz);
      headGrp.add(tuft);
    });
  } else if (hairStyle === 'afro') {
    const afroMain = new THREE.Mesh(pool.beanieGeo, hairMat);
    afroMain.scale.set(1.2, 1.32, 1.18);
    afroMain.position.set(0, 14.8, -1.2);
    headGrp.add(afroMain);
  } else if (hairStyle === 'bob') {
    ([-13.2, 13.2] as const).forEach((lx) => {
      const sideBob = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
      sideBob.position.set(lx, -3.8, -3.2);
      headGrp.add(sideBob);
    });
    const band = noShadow(new THREE.Mesh(pool.headbandGeo, trimMat));
    band.position.set(0, 15.4, 1.8);
    headGrp.add(band);
  } else if (hairStyle === 'cap') {
    const capCrown = new THREE.Mesh(pool.beanieGeo, trimMat);
    capCrown.scale.set(1.02, 0.92, 1.02);
    capCrown.position.set(0, 15.6, -0.3);
    headGrp.add(capCrown);
    const brim = noShadow(new THREE.Mesh(pool.capBrimGeo, trimMat));
    brim.position.set(0, 12.4, 12.0);
    headGrp.add(brim);
  } else if (hairStyle === 'glasses') {
    addVoxelSpectacles(pool, headGrp, pool.getClay('#1E293B'));
  } else if (hairStyle === 'beret' || hairStyle === 'beanie') {
    const hat = new THREE.Mesh(pool.beretGeo, trimMat);
    hat.position.set(0, 16.6, -0.3);
    headGrp.add(hat);
  }
}
