import * as THREE from 'three';
import { buildWorld4CenterFountain3D } from './world4CenterFountainBuilder';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  buildHangingPlantPot,
  buildScatteredPotCluster,
  buildStockedShelfUnit,
  buildWallPlateCluster,
  buildWallVineCluster,
  createDecorResourceTracker,
  createTieredDecorGroups,
  resolveDecorTier,
} from './worlds36DecorShared';

export interface World4MarketDecorHandle {
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

/**
 * Adds a recessed Catalan market produce stall with slanted wooden display crates
 * and hanging Jamón Ibérico legs tucked cleanly inside a back archway.
 */
function buildMarketProduceStall(params: {
  parent: THREE.Group;
  tracker: ReturnType<typeof createDecorResourceTracker>;
  x: number;
  z: number;
  width: number;
  woodMat: THREE.Material;
  ironMat: THREE.Material;
  jamonMat: THREE.Material;
  hoofMat: THREE.Material;
  produceMats: readonly THREE.Material[];
}): void {
  const { parent, tracker, x, z, width, woodMat, ironMat, jamonMat, hoofMat, produceMats } =
    params;

  // Low wooden produce counter tucked at z
  const counter = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width, 34, 24)),
    woodMat
  );
  counter.position.set(x, 17, z);
  parent.add(counter);

  // 3 slanted wooden produce crates brimming with colorful fruit & veg
  const crateCount = 3;
  const crateW = (width - 18) / crateCount;
  const fruitGeo = tracker.trackGeo(new THREE.SphereGeometry(5.4, 8, 6));
  for (let c = 0; c < crateCount; c++) {
    const cx = x - width * 0.5 + 9 + (c + 0.5) * crateW;
    const crate = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(crateW - 4, 14, 20)),
      woodMat
    );
    crate.position.set(cx, 38, z + 2);
    crate.rotation.x = 0.24;
    parent.add(crate);

    const pMat = produceMats[c % produceMats.length];
    for (let f = 0; f < 6; f++) {
      const fx = cx + ((f % 3) - 1) * (crateW * 0.24);
      const fz = z + (f < 3 ? -3 : 5);
      const fy = 45 + (f < 3 ? 2 : -1);
      const fruit = new THREE.Mesh(fruitGeo, pMat);
      fruit.position.set(fx, fy, fz);
      parent.add(fruit);
    }
  }

  // Overhead iron rail with hanging Jamón Ibérico hams
  const railY = 148;
  const rail = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(2.2, 2.2, width - 10, 8)),
    ironMat
  );
  rail.rotation.z = Math.PI * 0.5;
  rail.position.set(x, railY, z - 2);
  parent.add(rail);

  const hamCount = 4;
  const hamBodyGeo = tracker.trackGeo(new THREE.ConeGeometry(8.5, 28, 8));
  const hamShankGeo = tracker.trackGeo(new THREE.CylinderGeometry(2.2, 3.2, 14, 6));
  for (let h = 0; h < hamCount; h++) {
    const hx = x - width * 0.34 + (h / (hamCount - 1)) * (width * 0.68);
    const shank = new THREE.Mesh(hamShankGeo, hoofMat);
    shank.position.set(hx, railY - 8, z - 2);
    parent.add(shank);
    const body = new THREE.Mesh(hamBodyGeo, jamonMat);
    body.position.set(hx, railY - 27, z - 2);
    parent.add(body);
  }
}

/**
 * Builds World 4 (Barcelona Market Velvet) 5-tier progressive PBR decor:
 * - Tier 0: Recessed hanging Jamón Ibérico & produce stalls inside left/right back archways
 *           + foreground potted Mediterranean citrus trees
 * - Tier 1: Overflowing wicker market baskets, stacked crates, and scattered terracotta herb pots
 * - Tier 2: Stocked Catalan spice/olive-oil jar shelves + hand-painted ceramic wall plate galleries
 * - Tier 3: Animated bubbling trencadís mosaic courtyard fountain tucked in the central back bay
 *           + overhead hanging copper cookware rack over the kitchen pass
 * - Tier 4: Cascading hanging terracotta plant baskets, lush botanical vines, and festive
 *           crimson-and-gold Catalan pennant garlands
 */
export function buildWorld4MarketDecor(params: {
  parent: THREE.Group;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
  matPool: World1UnlitMaterialPool;
}): World4MarketDecorHandle {
  const { parent, leftX, rightX, backZ, frontZ, wallH = 520, usePbr } = params;
  const tracker = createDecorResourceTracker(usePbr);
  const tiered = createTieredDecorGroups(parent, 'w4_decor');

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;

  // Vibrant Catalan market materials
  const warmWoodMat = tracker.makeMat('#9A5B32', 0.56, 0.05, 0.58);
  const ironMat = tracker.makeMat('#2B2322', 0.42, 0.75, 0.85);
  const copperMat = tracker.makeMat('#D97742', 0.24, 0.88, 1.32);
  const brassMat = tracker.makeMat('#EAB308', 0.26, 0.85, 1.28);
  const cobaltMat = tracker.makeMat('#1D4ED8', 0.34, 0.1, 0.85);
  const turquoiseMat = tracker.makeMat('#0D9488', 0.34, 0.1, 0.85);
  const saffronMat = tracker.makeMat('#F59E0B', 0.42, 0.06, 0.72);
  const crimsonMat = tracker.makeMat('#BE123C', 0.58, 0.04, 0.52);
  const terracottaMat = tracker.makeMat('#C85A34', 0.68, 0.04, 0.52);
  const creamMat = tracker.makeMat('#F5EBD6', 0.54, 0.05, 0.6);
  const jamonMat = tracker.makeMat('#8C3A2B', 0.52, 0.04, 0.55);
  const hoofMat = tracker.makeMat('#3A2820', 0.6, 0.04, 0.45);
  const leafDarkMat = tracker.makeMat('#276738', 0.76, 0.02, 0.42);
  const leafLightMat = tracker.makeMat('#4C9A4C', 0.72, 0.02, 0.45);
  const produceMats = [
    tracker.makeMat('#F97316', 0.42, 0.04, 0.68), // Valencia oranges
    tracker.makeMat('#DC2626', 0.38, 0.04, 0.68), // Rioja tomatoes
    tracker.makeMat('#EAB308', 0.42, 0.04, 0.68), // Mediterranean lemons
    tracker.makeMat('#65A30D', 0.52, 0.02, 0.56), // Artichokes & limes
  ];
  const bottleMats = [
    tracker.makeMat('#15803D', 0.16, 0.12, 1.1),
    tracker.makeMat('#D97706', 0.18, 0.12, 1.08),
    tracker.makeMat('#9F1239', 0.2, 0.12, 1.05),
    cobaltMat,
  ];
  const jarMats = [saffronMat, creamMat, turquoiseMat, terracottaMat];

  const waterMat = tracker.trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#22D3EE'),
          emissive: new THREE.Color('#0891B2'),
          emissiveIntensity: 0.3,
          roughness: 0.1,
          metalness: 0.16,
          transparent: true,
          opacity: 0.88,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#22D3EE'),
          transparent: true,
          opacity: 0.88,
        })
  );
  const foamMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.9,
    })
  );

  // =========================================================================
  // TIER 0 (Starter): Recessed Produce & Jamón Stalls + Foreground Planters
  // =========================================================================
  const t0Static = tiered.statics[0];
  buildMarketProduceStall({
    parent: t0Static,
    tracker,
    x: leftX + roomW * 0.17,
    z: backZ + 18,
    width: 146,
    woodMat: warmWoodMat,
    ironMat,
    jamonMat,
    hoofMat,
    produceMats,
  });
  buildMarketProduceStall({
    parent: t0Static,
    tracker,
    x: leftX + roomW * 0.7,
    z: backZ + 18,
    width: 136,
    woodMat: warmWoodMat,
    ironMat,
    jamonMat,
    hoofMat,
    produceMats: [produceMats[2], produceMats[0], produceMats[3], produceMats[1]],
  });

  // Foreground potted Mediterranean shrubs framing front-left & front-right
  buildScatteredPotCluster({
    parent: t0Static,
    tracker,
    x: leftX + 34,
    z: frontZ - 32,
    potMatA: terracottaMat,
    potMatB: cobaltMat,
    leafDarkMat,
    leafLightMat,
    bloomMat: produceMats[0],
    scale: 1.1,
  });
  buildScatteredPotCluster({
    parent: t0Static,
    tracker,
    x: rightX - 36,
    z: frontZ - 32,
    potMatA: turquoiseMat,
    potMatB: terracottaMat,
    leafDarkMat,
    leafLightMat,
    bloomMat: saffronMat,
    scale: 1.0,
  });

  // =========================================================================
  // TIER 1 (Cozy): Scattered Terracotta Pots + Stacked Market Crates
  // =========================================================================
  const t1Static = tiered.statics[1];
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: leftX + 36,
    z: backZ + 34,
    potMatA: terracottaMat,
    potMatB: creamMat,
    leafDarkMat,
    leafLightMat,
    bloomMat: crimsonMat,
    scale: 0.95,
  });
  // Lush Mediterranean terracotta greenery & handcrafted Catalan amphorae along back & side promenade
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: rightX - 38,
    z: backZ + 34,
    potMatA: cobaltMat,
    potMatB: terracottaMat,
    leafDarkMat,
    leafLightMat,
    bloomMat: saffronMat,
    scale: 1.0,
  });
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: leftX + roomW * 0.305,
    z: backZ + 30,
    potMatA: terracottaMat,
    potMatB: turquoiseMat,
    leafDarkMat,
    leafLightMat,
    bloomMat: produceMats[0],
    scale: 1.05,
  });
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: leftX + roomW * 0.57,
    z: backZ + 30,
    potMatA: creamMat,
    potMatB: terracottaMat,
    leafDarkMat,
    leafLightMat,
    bloomMat: crimsonMat,
    scale: 1.0,
  });
  // Sculpted terracotta & cobalt ceramic amphora urns tucked beside side pilasters
  [
    { x: leftX + 24, z: backZ + roomD * 0.36, mat: terracottaMat, r: 12, h: 36 },
    { x: leftX + 24, z: backZ + roomD * 0.84, mat: cobaltMat, r: 11, h: 32 },
    { x: rightX - 24, z: backZ + roomD * 0.24, mat: turquoiseMat, r: 11, h: 34 },
  ].forEach((urn) => {
    const body = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(urn.r * 0.6, urn.r * 0.72, urn.h, 14)),
      urn.mat
    );
    body.position.set(urn.x, urn.h * 0.5, urn.z);
    const belly = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(urn.r, 12, 10)),
      urn.mat
    );
    belly.scale.set(1, 1.15, 1);
    belly.position.set(urn.x, urn.h * 0.52, urn.z);
    const lip = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(urn.r * 0.62, 2.0, 8, 14)),
      brassMat
    );
    lip.rotation.x = Math.PI * 0.5;
    lip.position.set(urn.x, urn.h, urn.z);
    t1Static.add(body, belly, lip);
  });

  // Wicker baskets brimming with produce along the left wall
  const basketZPositions = [backZ + roomD * 0.22, backZ + roomD * 0.64];
  basketZPositions.forEach((bz, idx) => {
    const basket = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(16, 12, 22, 12)),
      warmWoodMat
    );
    basket.position.set(leftX + 22, 11, bz);
    t1Static.add(basket);
    const pMat = produceMats[idx % produceMats.length];
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2;
      const orb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(5.8, 8, 6)), pMat);
      orb.position.set(leftX + 22 + Math.cos(ang) * 7, 23 + (k % 2) * 3, bz + Math.sin(ang) * 7);
      t1Static.add(orb);
    }
  });

  // =========================================================================
  // TIER 2 (Bustling): Stocked Catalan Spice/Jar Shelves + Wall Plate Galleries
  // =========================================================================
  const t2Static = tiered.statics[2];
  buildStockedShelfUnit({
    parent: t2Static,
    tracker,
    width: 96,
    height: 110,
    depth: 18,
    shelves: 4,
    woodMat: warmWoodMat,
    accentMat: brassMat,
    bottleMats,
    jarMats,
    plateMat: creamMat,
    mode: 'jars',
    position: [leftX + 12, 74, backZ + roomD * 0.46],
    rotationY: Math.PI * 0.5,
  });
  buildStockedShelfUnit({
    parent: t2Static,
    tracker,
    width: 96,
    height: 110,
    depth: 18,
    shelves: 4,
    woodMat: warmWoodMat,
    accentMat: copperMat,
    bottleMats,
    jarMats,
    plateMat: creamMat,
    mode: 'bottles',
    position: [rightX - 12, 82, backZ + roomD * 0.36],
    rotationY: -Math.PI * 0.5,
  });

  // Vibrant hand-painted Catalan ceramic plate galleries on both side walls
  buildWallPlateCluster({
    parent: t2Static,
    tracker,
    wallX: leftX,
    centerY: 148,
    centerZ: backZ + roomD * 0.76,
    side: -1,
    rimMats: [cobaltMat, saffronMat, turquoiseMat, crimsonMat],
    centerMats: [creamMat, saffronMat, cobaltMat, terracottaMat],
  });
  buildWallPlateCluster({
    parent: t2Static,
    tracker,
    wallX: rightX,
    centerY: 158,
    centerZ: backZ + roomD * 0.66,
    side: 1,
    rimMats: [turquoiseMat, crimsonMat, saffronMat, cobaltMat],
    centerMats: [creamMat, terracottaMat, saffronMat, turquoiseMat],
  });

  // =========================================================================
  // TIER 3 (Grand Focal): Bubbling Trencadís Mosaic Courtyard Fountain
  //                       + Hanging Copper Pot Rack over Kitchen Pass
  // =========================================================================
  const t3Static = tiered.statics[3];
  const t3Root = tiered.roots[3];

  // Grand Animated Barcelona Trencadís Center Courtyard Fountain (Tier 2+ / W4 L11–32)
  // Locked to canonical (656, 392) -> 3D (-64, -44) matching WORLD4_FOUNTAIN_OBSTACLE 1:1
  const centerFountain = buildWorld4CenterFountain3D({
    centerX: -64,
    centerZ: -44,
    usePbr,
  });
  tiered.roots[2].add(centerFountain.group);

  // Hanging copper cookware rack tucked along right kitchen wall
  const rackX = rightX - 28;
  const rackY = 204;
  const rackZ = backZ + roomD * 0.45;
  const rackBar = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 128, 8)),
    ironMat
  );
  rackBar.rotation.x = Math.PI * 0.5;
  rackBar.position.set(rackX, rackY, rackZ);
  t3Static.add(rackBar);

  for (let p = 0; p < 5; p++) {
    const pz = rackZ - 52 + p * 26;
    const handle = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(1.2, 1.2, 16, 6)),
      brassMat
    );
    handle.position.set(rackX, rackY - 8, pz);
    t3Static.add(handle);
    const pan = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(10.5, 9.5, 4.5, 12)),
      p % 2 === 0 ? copperMat : brassMat
    );
    pan.rotation.z = Math.PI * 0.5;
    pan.position.set(rackX, rackY - 22, pz);
    t3Static.add(pan);
  }

  // =========================================================================
  // TIER 4 (Master Showcase): Hanging Terracotta Plant Baskets + Botanical Vines
  //                           + Festive Crimson & Gold Catalan Pennant Garlands
  // =========================================================================
  const t4Static = tiered.statics[4];
  [0.17, 0.31, 0.57, 0.70].forEach((frac) => {
    buildHangingPlantPot({
      parent: t4Static,
      tracker,
      x: leftX + roomW * frac,
      topY: 368,
      z: backZ + 28,
      dropLen: 38,
      potMat: terracottaMat,
      cordMat: brassMat,
      leafDarkMat,
      leafLightMat,
      bloomMat: saffronMat,
    });
  });

  buildWallVineCluster({
    parent: t4Static,
    tracker,
    x: leftX + roomW * 0.44,
    y: 342,
    z: backZ + 12,
    length: 196,
    axis: 'x',
    leafDarkMat,
    leafLightMat,
    bloomMat: crimsonMat,
    nodes: 11,
  });

  // Festive crimson & saffron pennant flags draped across the back market arches
  const flagCount = 14;
  const flagGeo = tracker.trackGeo(new THREE.ConeGeometry(7.5, 16, 3));
  for (let i = 0; i < flagCount; i++) {
    const t = (i + 0.5) / flagCount;
    const fx = leftX + 44 + t * (roomW - 88);
    const sag = Math.sin(t * Math.PI * 3) * 14;
    const flag = new THREE.Mesh(
      flagGeo,
      i % 3 === 0 ? crimsonMat : i % 3 === 1 ? saffronMat : turquoiseMat
    );
    flag.rotation.x = Math.PI;
    flag.position.set(fx, 326 - Math.abs(sag), backZ + 18);
    t4Static.add(flag);
  }

  tiered.mergeAllStatics(tracker.trackGeo);

  return {
    update(elapsedSec, isDecorUpgraded, isOutage, decorTier) {
      const effectiveTier = resolveDecorTier(isDecorUpgraded, decorTier);
      tiered.applyTier(effectiveTier);

      if (effectiveTier >= 2) {
        centerFountain.update(elapsedSec, isOutage);
      }
    },
    dispose() {
      centerFountain.dispose();
      tracker.disposeAll();
    },
  };
}
