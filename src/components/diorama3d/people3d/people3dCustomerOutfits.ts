import * as THREE from 'three';
import { CustomerArchetype } from '../../../types/game';
import { People3DGeometryPool } from './people3dGeometryPool';

function noShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.skipPbrShadowCast = true;
  mesh.userData.skipPbrShadowReceive = true;
  return mesh;
}

function addVoxelBowTie(
  pool: People3DGeometryPool,
  parent: THREE.Group,
  y: number,
  mat: THREE.Material
): void {
  ([-3.0, 3.0] as const).forEach((bx) => {
    const wing = noShadow(new THREE.Mesh(pool.bowWingGeo, mat));
    wing.position.set(bx, y, 8.1);
    parent.add(wing);
  });
  const knot = noShadow(new THREE.Mesh(pool.buttonGeo, mat));
  knot.scale.setScalar(1.25);
  knot.position.set(0, y, 8.5);
  parent.add(knot);
}

/**
 * Attaches crisp boxy voxel outfit details (suit shirt/tie, lapels, vests, cameras,
 * scarves, smock/palette, nerd suspenders, couple accents) flush onto the voxel torso.
 */
export function addCustomerTorsoOutfitDetails(params: {
  pool: People3DGeometryPool;
  bodyGrp: THREE.Group;
  torsoY: number;
  archetype: CustomerArchetype;
  genderHint: 'man' | 'woman';
  accentMat: THREE.Material;
  trimMat: THREE.Material;
}): void {
  const { pool, bodyGrp, torsoY, archetype, genderHint, accentMat, trimMat } = params;

  const collar = noShadow(new THREE.Mesh(pool.collarGeo, pool.whiteMat));
  collar.position.set(0, torsoY + 27.4, 0.2);
  bodyGrp.add(collar);

  const belt = noShadow(new THREE.Mesh(pool.beltGeo, trimMat));
  belt.position.set(0, torsoY + 2.4, 0);
  bodyGrp.add(belt);

  if (archetype === 'REGULAR') {
    // Layered open-jacket / crisp undershirt contrast so regular diners read with cozy depth
    const innerShirt = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.creamMat));
    innerShirt.scale.set(genderHint === 'woman' ? 0.36 : 0.44, 0.94, 0.72);
    innerShirt.position.set(0, torsoY + 16.4, 7.5);
    bodyGrp.add(innerShirt);
    if (genderHint === 'woman') {
      const pendant = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
      pendant.scale.setScalar(1.3);
      pendant.position.set(0, torsoY + 23.2, 8.3);
      bodyGrp.add(pendant);
    } else {
      [21.4, 15.0, 8.8].forEach((by) => {
        const btn = noShadow(new THREE.Mesh(pool.buttonGeo, accentMat));
        btn.position.set(0, torsoY + by, 8.3);
        bodyGrp.add(btn);
      });
    }
    const pkt = noShadow(new THREE.Mesh(pool.pocketGeo, trimMat));
    pkt.position.set(6.2, torsoY + 18.8, 7.9);
    bodyGrp.add(pkt);
  } else if (archetype === 'BUSINESSMAN') {
    const shirtFront = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.whiteMat));
    shirtFront.scale.set(0.46, 0.96, 0.8);
    shirtFront.position.set(0, torsoY + 16.8, 7.5);
    bodyGrp.add(shirtFront);
    const tie = noShadow(new THREE.Mesh(pool.tieGeo, pool.getClay('#334155')));
    tie.position.set(0, torsoY + 17.6, 8.1);
    bodyGrp.add(tie);
    const sq = noShadow(new THREE.Mesh(pool.pocketGeo, pool.whiteMat));
    sq.scale.set(0.85, 0.42, 0.85);
    sq.position.set(6.4, torsoY + 21.0, 7.9);
    bodyGrp.add(sq);
  } else if (archetype === 'BUSINESS_WOMAN') {
    const vShirt = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.whiteMat));
    vShirt.scale.set(0.42, 0.74, 0.8);
    vShirt.position.set(0, torsoY + 19.4, 7.5);
    bodyGrp.add(vShirt);
    ([-3.4, 0, 3.4] as const).forEach((px, idx) => {
      const pearl = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
      pearl.position.set(px, torsoY + (idx === 1 ? 23.2 : 24.4), 8.2);
      bodyGrp.add(pearl);
    });
  } else if (archetype === 'OLD_MAN') {
    const vest = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.creamMat));
    vest.scale.set(0.92, 0.96, 1.0);
    vest.position.set(0, torsoY + 15.0, 7.5);
    bodyGrp.add(vest);
    [22.4, 16.6, 10.8].forEach((by) => {
      const btn = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay('#5C4A3A')));
      btn.position.set(0, torsoY + by, 8.4);
      bodyGrp.add(btn);
    });
  } else if (archetype === 'TOURIST') {
    const camBody = noShadow(new THREE.Mesh(pool.cameraBodyGeo, pool.getClay('#273244')));
    camBody.position.set(0, torsoY + 15.4, 9.5);
    bodyGrp.add(camBody);
    const lens = noShadow(new THREE.Mesh(pool.cameraLensGeo, pool.getGloss('#38BDF8')));
    lens.position.set(0, torsoY + 15.4, 11.9);
    bodyGrp.add(lens);
  } else if (archetype === 'CRITIC') {
    addVoxelBowTie(pool, bodyGrp, torsoY + 24.8, pool.goldMat);
    const star = noShadow(new THREE.Mesh(pool.starPinGeo, pool.goldMat));
    star.position.set(6.0, torsoY + 19.2, 8.1);
    bodyGrp.add(star);
  } else if (archetype === 'WRITER') {
    const innerShirt = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.creamMat));
    innerShirt.scale.set(0.42, 0.94, 0.72);
    innerShirt.position.set(0, torsoY + 16.0, 7.5);
    bodyGrp.add(innerShirt);
    const scarfMat = pool.getClay('#F97316');
    const scarf = noShadow(new THREE.Mesh(pool.beltGeo, scarfMat));
    scarf.scale.set(1.02, 1.3, 1.06);
    scarf.position.set(0, torsoY + 26.2, 0.2);
    bodyGrp.add(scarf);
    const tail = noShadow(new THREE.Mesh(pool.tieGeo, scarfMat));
    tail.scale.set(1.3, 0.85, 1.1);
    tail.position.set(4.2, torsoY + 17.8, 8.1);
    bodyGrp.add(tail);
    const book = noShadow(new THREE.Mesh(pool.pocketGeo, pool.getClay('#4A3832')));
    book.scale.set(1.2, 1.3, 1.2);
    book.position.set(-5.6, torsoY + 15.6, 8.1);
    bodyGrp.add(book);
  } else if (archetype === 'NERD') {
    addVoxelBowTie(pool, bodyGrp, torsoY + 24.8, pool.getClay('#F43F5E'));
    const suspMat = pool.getClay('#273244');
    ([-5.2, 5.2] as const).forEach((sx) => {
      const str = noShadow(new THREE.Mesh(pool.tieGeo, suspMat));
      str.scale.set(0.6, 1.5, 0.8);
      str.position.set(sx, torsoY + 14.5, 7.8);
      bodyGrp.add(str);
    });
    const prot = noShadow(new THREE.Mesh(pool.pocketGeo, pool.getClay('#E0F2FE')));
    prot.position.set(5.8, torsoY + 17.0, 8.0);
    bodyGrp.add(prot);
    const penA = noShadow(new THREE.Mesh(pool.penGeo, pool.getClay('#0284C7')));
    penA.position.set(5.0, torsoY + 20.4, 8.2);
    const penB = noShadow(new THREE.Mesh(pool.penGeo, pool.getClay('#E11D48')));
    penB.position.set(6.6, torsoY + 20.0, 8.2);
    bodyGrp.add(penA, penB);
  } else if (archetype === 'ARTIST') {
    const smock = noShadow(new THREE.Mesh(pool.apronFrontGeo, pool.creamMat));
    smock.position.set(0, torsoY + 13.2, 7.7);
    bodyGrp.add(smock);
    const kerchief = noShadow(new THREE.Mesh(pool.beltGeo, pool.getClay('#EF4444')));
    kerchief.scale.set(0.98, 1.15, 1.04);
    kerchief.position.set(0, torsoY + 26.2, 0.2);
    bodyGrp.add(kerchief);
    const pal = noShadow(new THREE.Mesh(pool.paletteGeo, pool.getClay('#D49B6A')));
    pal.position.set(-4.2, torsoY + 13.8, 8.9);
    bodyGrp.add(pal);
    const dabs: Array<[number, number, string]> = [
      [-6.4, 15.4, '#3B82F6'],
      [-2.2, 15.0, '#F59E0B'],
      [-5.2, 12.2, '#EC4899'],
      [-2.2, 12.4, '#22C55E'],
    ];
    dabs.forEach(([dx, dy, col]) => {
      const d = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay(col)));
      d.scale.setScalar(1.05);
      d.position.set(dx, torsoY + dy, 9.9);
      bodyGrp.add(d);
    });
  } else if (archetype === 'COUPLE') {
    if (genderHint === 'man') {
      const tie = noShadow(new THREE.Mesh(pool.tieGeo, pool.getClay('#E11D48')));
      tie.position.set(0, torsoY + 17.6, 8.1);
      bodyGrp.add(tie);
      const rose = noShadow(new THREE.Mesh(pool.buttonGeo, pool.getClay('#FB7185')));
      rose.scale.setScalar(1.3);
      rose.position.set(5.8, torsoY + 21.0, 8.1);
      bodyGrp.add(rose);
    } else {
      const pendant = noShadow(new THREE.Mesh(pool.buttonGeo, pool.goldMat));
      pendant.scale.setScalar(1.4);
      pendant.position.set(0, torsoY + 22.8, 8.1);
      bodyGrp.add(pendant);
    }
  }
}
