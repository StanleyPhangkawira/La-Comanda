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
    lensMat?: THREE.Material | null;
  } = {}
): void {
  const { monocleOnly = false, lensMat = null } = opts;
  const xs = monocleOnly ? ([5.6] as const) : ([-5.6, 5.6] as const);
  xs.forEach((gx) => {
    const frame = noShadow(new THREE.Mesh(pool.glassesFrameGeo, frameMat));
    frame.position.set(gx, -0.4, 12.6);
    headGrp.add(frame);

    if (lensMat) {
      const lens = noShadow(new THREE.Mesh(pool.glassesLensGeo, lensMat));
      lens.position.set(gx, -0.4, 12.7);
      headGrp.add(lens);
    }
  });
  if (!monocleOnly) {
    const bridge = noShadow(new THREE.Mesh(pool.glassesBridgeGeo, frameMat));
    bridge.position.set(0, 0.2, 12.7);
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
    top.position.set(0, 11.4, -0.4);
    headGrp.add(top);

    const back = noShadow(new THREE.Mesh(pool.hairBackGeo, hairDarkMat));
    back.position.set(0, 1.5, -11.4);
    headGrp.add(back);

    ([-13.6, 13.6] as const).forEach((sx) => {
      const side = noShadow(new THREE.Mesh(pool.hairSideGeo, mat));
      side.position.set(sx, 4.6, -2.4);
      headGrp.add(side);
    });

    if (withPartBangs) {
      const bangL = noShadow(new THREE.Mesh(pool.hairBangGeo, mat));
      bangL.position.set(-7.0, 9.6, 12.0);
      headGrp.add(bangL);

      const bangR = noShadow(new THREE.Mesh(pool.hairBangGeo, mat));
      bangR.scale.set(0.84, 0.85, 1.0);
      bangR.position.set(8.2, 10.0, 12.0);
      headGrp.add(bangR);
    }
  };

  if (archetype === 'OLD_MAN') {
    const silverHair = pool.getClay('#EEF2F6');
    ([-13.6, 13.6] as const).forEach((sx) => {
      const side = noShadow(new THREE.Mesh(pool.hairSideGeo, silverHair));
      side.scale.set(1.1, 0.82, 0.86);
      side.position.set(sx, 2.2, -2.2);
      headGrp.add(side);
    });
    const backFluff = noShadow(new THREE.Mesh(pool.hairBackGeo, silverHair));
    backFluff.scale.set(1.0, 0.66, 1.0);
    backFluff.position.set(0, 0.5, -11.4);
    headGrp.add(backFluff);
    ([-3.6, 3.6] as const).forEach((mx) => {
      const mw = noShadow(new THREE.Mesh(pool.mustacheWingGeo, silverHair));
      mw.position.set(mx, -4.6, 12.8);
      headGrp.add(mw);
    });
    addVoxelSpectacles(pool, headGrp, pool.silverMat);
    return;
  }

  if (archetype === 'TOURIST') {
    // Classic stepped voxel straw hat with teal ribbon (matching reference tourist!)
    addBaseVoxelHair(hairMat, false);
    const brim = new THREE.Mesh(pool.strawBrimGeo, pool.getClay('#FFD452'));
    brim.position.set(0, 13.8, -0.4);
    headGrp.add(brim);
    const band = noShadow(new THREE.Mesh(pool.strawBandGeo, pool.getClay('#22B8A6')));
    band.position.set(0, 16.4, -0.4);
    headGrp.add(band);
    const crown = new THREE.Mesh(pool.strawCrownGeo, pool.getClay('#F7C43B'));
    crown.position.set(0, 20.4, -0.4);
    headGrp.add(crown);
    addVoxelSpectacles(pool, headGrp, pool.getClay('#0F766E'), {
      lensMat: pool.getGloss('#155E63'),
    });
    return;
  }

  if (archetype === 'CRITIC') {
    addBaseVoxelHair(pool.getClay('#33202E'), false);
    const beret = new THREE.Mesh(pool.beretGeo, pool.getClay('#B8234C'));
    beret.position.set(-1.6, 16.6, -0.6);
    headGrp.add(beret);
    const stem = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
    stem.scale.set(1.4, 2.0, 1.4);
    stem.position.set(-1.6, 20.8, -0.6);
    headGrp.add(stem);
    addVoxelSpectacles(pool, headGrp, pool.goldMat, {
      monocleOnly: true,
      lensMat: pool.getGloss('#FEF3C7'),
    });
    return;
  }

  if (archetype === 'WRITER') {
    ([-13.6, 13.6] as const).forEach((lx) => {
      const side = noShadow(new THREE.Mesh(pool.hairSideGeo, hairDarkMat));
      side.scale.set(1.0, 0.85, 0.9);
      side.position.set(lx, 1.2, -2.0);
      headGrp.add(side);
    });
    const cuff = noShadow(new THREE.Mesh(pool.beanieCuffGeo, pool.getClay('#F59E0B')));
    cuff.position.set(0, 10.8, -0.4);
    headGrp.add(cuff);
    const beanie = new THREE.Mesh(pool.beanieGeo, pool.getClay('#D97706'));
    beanie.position.set(0, 17.6, -0.4);
    headGrp.add(beanie);
    const pom = noShadow(new THREE.Mesh(pool.bunGeo, pool.creamMat));
    pom.scale.setScalar(0.68);
    pom.position.set(0, 24.4, -0.4);
    headGrp.add(pom);
    addVoxelSpectacles(pool, headGrp, pool.getClay('#78350F'), {
      lensMat: pool.getGloss('#FEF9C3'),
    });
    return;
  }

  if (archetype === 'ARTIST') {
    addBaseVoxelHair(hairMat, true);
    ([-13.8, 13.8] as const).forEach((lx) => {
      const lock = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
      lock.position.set(lx, -3.5, -4.5);
      headGrp.add(lock);
    });
    const beret = new THREE.Mesh(pool.beretGeo, pool.getClay('#EF4444'));
    beret.position.set(1.8, 16.8, -0.6);
    headGrp.add(beret);
    const stem = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay('#991B1B')));
    stem.scale.set(1.3, 1.9, 1.3);
    stem.position.set(1.8, 21.0, -0.6);
    headGrp.add(stem);
    return;
  }

  if (archetype === 'NERD') {
    addBaseVoxelHair(hairMat, true);
    const tuft1 = noShadow(new THREE.Mesh(pool.hairTuftGeo, hairMat));
    tuft1.position.set(3.2, 17.6, 0.8);
    headGrp.add(tuft1);
    const tuft2 = noShadow(new THREE.Mesh(pool.hairTuftGeo, hairMat));
    tuft2.scale.set(0.8, 0.78, 0.8);
    tuft2.position.set(-2.6, 16.8, 0.4);
    headGrp.add(tuft2);
    addVoxelSpectacles(pool, headGrp, pool.getClay('#1E293B'), {
      lensMat: pool.getGloss('#BAE6FD'),
    });
    return;
  }

  if (archetype === 'BUSINESS_WOMAN') {
    const darkHair = pool.getClay('#463042');
    addBaseVoxelHair(darkHair, true);
    const chignon = new THREE.Mesh(pool.bunGeo, darkHair);
    chignon.scale.set(1.15, 1.0, 1.05);
    chignon.position.set(0, 18.8, -3.5);
    headGrp.add(chignon);
    const ribbon = noShadow(new THREE.Mesh(pool.headbandGeo, pool.getClay('#F472B6')));
    ribbon.scale.set(0.42, 0.85, 2.6);
    ribbon.position.set(0, 15.6, -3.5);
    headGrp.add(ribbon);
    return;
  }

  if (archetype === 'BUSINESSMAN') {
    const execHair = pool.getClay('#D4A74A');
    addBaseVoxelHair(execHair, false);
    const crest = noShadow(new THREE.Mesh(pool.hairBangGeo, execHair));
    crest.scale.set(2.1, 1.05, 2.2);
    crest.position.set(-1.4, 15.6, 4.0);
    headGrp.add(crest);
    return;
  }

  if (archetype === 'COUPLE') {
    addBaseVoxelHair(hairMat, true);
    if (genderHint === 'woman') {
      ([-14.0, 14.0] as const).forEach((lx) => {
        const lock = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
        lock.scale.set(1.0, 1.15, 1.0);
        lock.position.set(lx, -5.0, -4.5);
        headGrp.add(lock);
      });
      const band = noShadow(new THREE.Mesh(pool.headbandGeo, pool.getClay('#F43F5E')));
      band.position.set(0, 15.6, 2.6);
      headGrp.add(band);
    } else {
      const crest = noShadow(new THREE.Mesh(pool.hairBangGeo, hairMat));
      crest.scale.set(2.0, 1.0, 2.0);
      crest.position.set(-1.2, 15.6, 3.8);
      headGrp.add(crest);
    }
    return;
  }

  // Regular Customer Voxel Hairstyles
  addBaseVoxelHair(hairMat, hairStyle !== 'cap' && hairStyle !== 'afro');
  if (hairStyle === 'buns') {
    ([-12.5, 12.5] as const).forEach((bx) => {
      const bun = new THREE.Mesh(pool.bunGeo, hairMat);
      bun.scale.setScalar(0.92);
      bun.position.set(bx, 17.6, -2.0);
      headGrp.add(bun);
    });
  } else if (hairStyle === 'spiky') {
    [
      [-8.5, 17.2, 2.2],
      [0, 18.6, 3.0],
      [8.5, 17.2, 2.2],
      [-4.2, 17.8, -4.5],
      [4.2, 17.8, -4.5],
    ].forEach(([sx, sy, sz]) => {
      const tuft = noShadow(new THREE.Mesh(pool.hairTuftGeo, hairMat));
      tuft.position.set(sx, sy, sz);
      headGrp.add(tuft);
    });
  } else if (hairStyle === 'afro') {
    const afroMain = new THREE.Mesh(pool.beanieGeo, hairMat);
    afroMain.scale.set(1.22, 1.35, 1.18);
    afroMain.position.set(0, 14.5, -1.6);
    headGrp.add(afroMain);
  } else if (hairStyle === 'bob') {
    ([-14.0, 14.0] as const).forEach((lx) => {
      const sideBob = noShadow(new THREE.Mesh(pool.hairSideLockGeo, hairDarkMat));
      sideBob.position.set(lx, -3.8, -4.2);
      headGrp.add(sideBob);
    });
    const band = noShadow(new THREE.Mesh(pool.headbandGeo, trimMat));
    band.position.set(0, 15.6, 2.6);
    headGrp.add(band);
  } else if (hairStyle === 'cap') {
    const capCrown = new THREE.Mesh(pool.beanieGeo, trimMat);
    capCrown.scale.set(1.02, 0.92, 1.02);
    capCrown.position.set(0, 15.2, -0.4);
    headGrp.add(capCrown);
    const brim = noShadow(new THREE.Mesh(pool.capBrimGeo, trimMat));
    brim.position.set(0, 11.4, 15.2);
    headGrp.add(brim);
  } else if (hairStyle === 'glasses') {
    addVoxelSpectacles(pool, headGrp, pool.getClay('#1E293B'), {
      lensMat: pool.getGloss('#E0F2FE'),
    });
  } else if (hairStyle === 'beret' || hairStyle === 'beanie') {
    const hat = new THREE.Mesh(pool.beretGeo, trimMat);
    hat.position.set(0, 16.4, -0.4);
    headGrp.add(hat);
  }
}
