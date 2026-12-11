import * as THREE from 'three';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  buildDreamcatcherProp,
  buildHangingPlantPot,
  buildScatteredPotCluster,
  buildStockedShelfUnit,
  buildWallPlateCluster,
  buildWallVineCluster,
  createDecorResourceTracker,
  createTieredDecorGroups,
  resolveDecorTier,
} from './worlds36DecorShared';

export interface World5CoastalDecorHandle {
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

/**
 * Builds a 3D tropical palm tree with curved segmented trunk and animated swaying fronds.
 */
function buildPalmTree(params: {
  parent: THREE.Group;
  tracker: ReturnType<typeof createDecorResourceTracker>;
  x: number;
  z: number;
  height: number;
  leanX: number;
  leanZ: number;
  trunkMat: THREE.Material;
  frondDarkMat: THREE.Material;
  frondLightMat: THREE.Material;
  coconutMat: THREE.Material;
}): THREE.Group {
  const {
    parent,
    tracker,
    x,
    z,
    height,
    leanX,
    leanZ,
    trunkMat,
    frondDarkMat,
    frondLightMat,
    coconutMat,
  } = params;

  const segs = 6;
  let topX = x;
  let topY = 0;
  let topZ = z;
  const segH = height / segs;

  for (let i = 0; i < segs; i++) {
    const t = (i + 0.5) / segs;
    const rBot = 10.5 * (1 - t * 0.42);
    const rTop = 10.5 * (1 - (t + 0.14) * 0.42);
    const seg = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(rTop, rBot, segH + 4, 8)),
      trunkMat
    );
    const sx = x + leanX * t * t;
    const sy = (i + 0.5) * segH;
    const sz = z + leanZ * t * t;
    seg.position.set(sx, sy, sz);
    seg.rotation.z = -leanX * 0.004 * t;
    seg.rotation.x = leanZ * 0.004 * t;
    parent.add(seg);
    topX = x + leanX * ((i + 1) / segs) * ((i + 1) / segs);
    topY = (i + 1) * segH;
    topZ = z + leanZ * ((i + 1) / segs) * ((i + 1) / segs);
  }

  // Animated crown group for gentle sea-breeze sway
  const crown = new THREE.Group();
  crown.position.set(topX, topY, topZ);

  const cocoGeo = tracker.trackGeo(new THREE.SphereGeometry(5.2, 8, 6));
  for (let c = 0; c < 3; c++) {
    const ang = (c / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(cocoGeo, coconutMat);
    coco.position.set(Math.cos(ang) * 7, -4, Math.sin(ang) * 7);
    crown.add(coco);
  }

  const frondCount = 8;
  const frondGeo = tracker.trackGeo(new THREE.BoxGeometry(62, 3.2, 14));
  for (let f = 0; f < frondCount; f++) {
    const ang = (f / frondCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = ang;
    pivot.rotation.z = -0.32 - (f % 2) * 0.16;
    const leaf = new THREE.Mesh(frondGeo, f % 2 === 0 ? frondDarkMat : frondLightMat);
    leaf.position.set(32, 0, 0);
    pivot.add(leaf);
    crown.add(pivot);
  }

  parent.add(crown);
  return crown;
}

/**
 * Builds a leaning coastal striped surfboard resting against the whitewashed villa wall.
 */
function buildLeaningSurfboard(params: {
  parent: THREE.Group;
  tracker: ReturnType<typeof createDecorResourceTracker>;
  x: number;
  z: number;
  baseMat: THREE.Material;
  stripeMat: THREE.Material;
  accentMat: THREE.Material;
}): void {
  const { parent, tracker, x, z, baseMat, stripeMat, accentMat } = params;
  const board = new THREE.Group();
  board.position.set(x, 48, z);
  board.rotation.z = -0.14;
  board.rotation.y = 0.12;

  const body = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(12, 9, 86, 12)),
    baseMat
  );
  body.scale.set(0.28, 1, 1);
  board.add(body);

  const nose = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(12, 22, 12)), accentMat);
  nose.scale.set(0.28, 1, 1);
  nose.position.y = 53;
  board.add(nose);

  const stripe = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(7.2, 82, 5.5)), stripeMat);
  board.add(stripe);

  parent.add(board);
}

/**
 * Builds a forged iron nautical ship's anchor mounted against a wall.
 */
function buildWallAnchor(params: {
  parent: THREE.Group;
  tracker: ReturnType<typeof createDecorResourceTracker>;
  x: number;
  y: number;
  z: number;
  side: -1 | 1;
  ironMat: THREE.Material;
  ropeMat: THREE.Material;
}): void {
  const { parent, tracker, x, y, z, side, ironMat, ropeMat } = params;
  const g = new THREE.Group();
  g.position.set(x - side * 5, y, z);
  g.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

  const shank = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(2.6, 3.2, 46, 8)), ironMat);
  g.add(shank);
  const stock = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 26, 8)), ironMat);
  stock.rotation.z = Math.PI * 0.5;
  stock.position.y = 14;
  g.add(stock);
  const ring = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(6, 1.8, 6, 14)), ironMat);
  ring.position.y = 26;
  g.add(ring);
  const fluke = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(17, 2.8, 8, 16, Math.PI)),
    ironMat
  );
  fluke.rotation.z = Math.PI;
  fluke.position.y = -8;
  g.add(fluke);
  const ropeLoop = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(8, 1.5, 6, 12)), ropeMat);
  ropeLoop.position.set(4, 18, 2);
  g.add(ropeLoop);

  parent.add(g);
}

/**
 * Builds World 5 (Coastal Cantina Express) 5-tier progressive PBR decor:
 * - Tier 0: 3D swaying tropical palm trees framing the open ocean corners + foreground palms
 *           + leaning turquoise-and-cream surfboard against the left villa wall
 * - Tier 1: Scattered terracotta & cobalt coastal pots with magenta bougainvillea + driftwood crates
 * - Tier 2: Stocked driftwood bottle & shell shelves + Mediterranean blue-and-white wall plate gallery
 * - Tier 3: Draped woven fishing nets with bobbing glass buoys, forged iron anchors,
 *           and cascading magenta bougainvillea draping across the villa roof & bamboo pergola
 * - Tier 4: Woven coastal dreamcatchers with shells & feathers hanging from the pergola,
 *           macramé hanging plant pots, and glowing sea-glass curb lanterns
 */
export function buildWorld5CoastalDecor(params: {
  parent: THREE.Group;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  pergLeftX: number;
  pergStartZ: number;
  pergEndZ: number;
  pergY: number;
  usePbr: boolean;
  matPool: World1UnlitMaterialPool;
}): World5CoastalDecorHandle {
  const {
    parent,
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH = 264,
    pergLeftX,
    pergStartZ,
    pergEndZ,
    pergY,
    usePbr,
  } = params;
  const tracker = createDecorResourceTracker(usePbr);
  const tiered = createTieredDecorGroups(parent, 'w5_decor');

  const roomD = frontZ - backZ;
  const palmCrowns: Array<{ crown: THREE.Group; phase: number }> = [];
  const buoyMeshes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];

  // Bright sunlit coastal palette
  const driftwoodMat = tracker.makeMat('#B58A5B', 0.7, 0.03, 0.48);
  const palmTrunkMat = tracker.makeMat('#9A7248', 0.78, 0.02, 0.42);
  const coconutMat = tracker.makeMat('#5E3A22', 0.65, 0.03, 0.45);
  const frondDarkMat = tracker.makeMat('#2E7D32', 0.72, 0.02, 0.46);
  const frondLightMat = tracker.makeMat('#5CB85C', 0.68, 0.02, 0.48);
  const bougainvilleaMat = tracker.makeMat('#EC4899', 0.56, 0.02, 0.52);
  const terracottaMat = tracker.makeMat('#C85E36', 0.68, 0.04, 0.52);
  const creamMat = tracker.makeMat('#FAF6EE', 0.52, 0.04, 0.6);
  const turquoiseMat = tracker.makeMat('#06B6D4', 0.34, 0.1, 0.85);
  const cobaltMat = tracker.makeMat('#1D4ED8', 0.36, 0.1, 0.82);
  const coralMat = tracker.makeMat('#FB7185', 0.46, 0.04, 0.62);
  const ropeMat = tracker.makeMat('#D8C094', 0.84, 0.01, 0.38);
  const ironMat = tracker.makeMat('#334155', 0.45, 0.72, 0.85);
  const bottleMats = [
    turquoiseMat,
    cobaltMat,
    tracker.makeMat('#10B981', 0.18, 0.12, 1.08),
    tracker.makeMat('#F59E0B', 0.18, 0.12, 1.08),
  ];
  const jarMats = [creamMat, turquoiseMat, coralMat, terracottaMat];

  // =========================================================================
  // TIER 0 (Starter): 3D Swaying Tropical Palm Trees + Leaning Surfboard
  // =========================================================================
  const t0Static = tiered.statics[0];
  const t0Root = tiered.roots[0];

  // Back-left & back-right beach palms framing the open ocean vista
  const leftBackPalm = buildPalmTree({
    parent: t0Root,
    tracker,
    x: leftX + 42,
    z: backZ - 14,
    height: 245,
    leanX: 34,
    leanZ: -12,
    trunkMat: palmTrunkMat,
    frondDarkMat,
    frondLightMat,
    coconutMat,
  });
  palmCrowns.push({ crown: leftBackPalm, phase: 0 });

  const rightBackPalm = buildPalmTree({
    parent: t0Root,
    tracker,
    x: rightX - 48,
    z: backZ - 12,
    height: 235,
    leanX: -32,
    leanZ: -10,
    trunkMat: palmTrunkMat,
    frondDarkMat,
    frondLightMat,
    coconutMat,
  });
  palmCrowns.push({ crown: rightBackPalm, phase: 1.8 });

  // Foreground potted tropical palm at front-right & citrus/palm pot at front-left
  buildScatteredPotCluster({
    parent: t0Static,
    tracker,
    x: leftX + 34,
    z: frontZ - 32,
    potMatA: terracottaMat,
    potMatB: cobaltMat,
    leafDarkMat: frondDarkMat,
    leafLightMat: frondLightMat,
    bloomMat: bougainvilleaMat,
    scale: 1.12,
  });
  buildScatteredPotCluster({
    parent: t0Static,
    tracker,
    x: rightX - 36,
    z: frontZ - 30,
    potMatA: turquoiseMat,
    potMatB: terracottaMat,
    leafDarkMat: frondDarkMat,
    leafLightMat: frondLightMat,
    bloomMat: coralMat,
    scale: 1.15,
  });

  // Leaning turquoise-striped surfboard beside the left villa doorway (Panel 3 signature!)
  buildLeaningSurfboard({
    parent: t0Static,
    tracker,
    x: leftX + 14,
    z: backZ + roomD * 0.68,
    baseMat: creamMat,
    stripeMat: turquoiseMat,
    accentMat: coralMat,
  });

  // =========================================================================
  // TIER 1 (Cozy): Coastal Terracotta Planters + Coiled Rope & Driftwood Crates
  // =========================================================================
  const t1Static = tiered.statics[1];
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: leftX + 46,
    z: backZ + 28,
    potMatA: terracottaMat,
    potMatB: creamMat,
    leafDarkMat: frondDarkMat,
    leafLightMat: frondLightMat,
    bloomMat: bougainvilleaMat,
    scale: 0.95,
  });
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: pergLeftX - 18,
    z: backZ + 28,
    potMatA: cobaltMat,
    potMatB: terracottaMat,
    leafDarkMat: frondDarkMat,
    leafLightMat: frondLightMat,
    bloomMat: bougainvilleaMat,
    scale: 0.9,
  });

  // Coiled nautical rope & weathered wooden beach crate by the left wall
  const crate = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(24, 20, 32)), driftwoodMat);
  crate.position.set(leftX + 18, 10, backZ + roomD * 0.28);
  t1Static.add(crate);
  const ropeCoil = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(9, 2.8, 8, 16)),
    ropeMat
  );
  ropeCoil.rotation.x = Math.PI * 0.5;
  ropeCoil.position.set(leftX + 18, 22.5, backZ + roomD * 0.28);
  t1Static.add(ropeCoil);

  // =========================================================================
  // TIER 2 (Bustling): Stocked Driftwood Bar Shelves + Blue/White Wall Plates
  // =========================================================================
  const t2Static = tiered.statics[2];
  buildStockedShelfUnit({
    parent: t2Static,
    tracker,
    width: 88,
    height: 98,
    depth: 16,
    shelves: 3,
    woodMat: driftwoodMat,
    accentMat: ropeMat,
    bottleMats,
    jarMats,
    plateMat: creamMat,
    mode: 'bottles',
    position: [rightX - 10, 74, backZ + roomD * 0.24],
    rotationY: -Math.PI * 0.5,
  });
  buildStockedShelfUnit({
    parent: t2Static,
    tracker,
    width: 82,
    height: 92,
    depth: 16,
    shelves: 3,
    woodMat: driftwoodMat,
    accentMat: seaGlassMatFallback(tracker),
    bottleMats,
    jarMats,
    plateMat: creamMat,
    mode: 'jars',
    position: [leftX + 10, 96, backZ + roomD * 0.78],
    rotationY: Math.PI * 0.5,
  });

  buildWallPlateCluster({
    parent: t2Static,
    tracker,
    wallX: rightX,
    centerY: 152,
    centerZ: backZ + roomD * 0.74,
    side: 1,
    rimMats: [cobaltMat, turquoiseMat, creamMat],
    centerMats: [creamMat, cobaltMat, coralMat],
  });

  // =========================================================================
  // TIER 3 (Grand Focal): Draped Fishing Nets + Bobbing Glass Buoys + Iron Anchors
  //                       + Cascading Magenta Bougainvillea over Roof & Pergola
  // =========================================================================
  const t3Static = tiered.statics[3];
  const t3Root = tiered.roots[3];

  // Draped fishing net lattice along the left villa upper wall
  const netSpanZ = Math.min(200, roomD * 0.32);
  const netCenterZ = backZ + roomD * 0.52;
  const ropeGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.1, 1.1, netSpanZ, 5));
  for (let r = 0; r < 4; r++) {
    const cord = new THREE.Mesh(ropeGeo, ropeMat);
    cord.rotation.x = Math.PI * 0.5;
    cord.position.set(leftX + 8, wallH - 36 - r * 14, netCenterZ);
    t3Static.add(cord);
  }
  const buoyGeo = tracker.trackGeo(new THREE.SphereGeometry(6.8, 10, 8));
  for (let b = 0; b < 5; b++) {
    const bz = netCenterZ - netSpanZ * 0.4 + (b / 4) * (netSpanZ * 0.8);
    const by = wallH - 52 - Math.sin((b / 4) * Math.PI) * 18;
    const buoy = new THREE.Mesh(buoyGeo, b % 2 === 0 ? turquoiseMat : coralMat);
    buoy.position.set(leftX + 11, by, bz);
    t3Root.add(buoy);
    buoyMeshes.push({ mesh: buoy, baseY: by, phase: b * 1.1 });
  }

  // Forged iron ship's anchors on left & right walls
  buildWallAnchor({
    parent: t3Static,
    tracker,
    x: leftX,
    y: 168,
    z: backZ + roomD * 0.32,
    side: -1,
    ironMat,
    ropeMat,
  });
  buildWallAnchor({
    parent: t3Static,
    tracker,
    x: rightX,
    y: 172,
    z: backZ + roomD * 0.36,
    side: 1,
    ironMat,
    ropeMat,
  });

  // Lush cascading magenta bougainvillea draping along the left terracotta roof & right bamboo pergola
  buildWallVineCluster({
    parent: t3Static,
    tracker,
    x: leftX + 26,
    y: wallH - 6,
    z: backZ + roomD * 0.44,
    length: Math.min(260, roomD * 0.42),
    axis: 'z',
    leafDarkMat: frondDarkMat,
    leafLightMat: frondLightMat,
    bloomMat: bougainvilleaMat,
    nodes: 11,
  });
  buildWallVineCluster({
    parent: t3Static,
    tracker,
    x: pergLeftX + 10,
    y: pergY + 8,
    z: (pergStartZ + pergEndZ) * 0.5,
    length: Math.max(180, pergEndZ - pergStartZ - 30),
    axis: 'z',
    leafDarkMat: frondDarkMat,
    leafLightMat: frondLightMat,
    bloomMat: bougainvilleaMat,
    nodes: 10,
  });

  // =========================================================================
  // TIER 4 (Master Showcase): Woven Coastal Dreamcatchers + Macramé Hanging Pots
  // =========================================================================
  const t4Static = tiered.statics[4];
  const pergMidZ = (pergStartZ + pergEndZ) * 0.5;
  [-72, 72].forEach((dz) => {
    buildDreamcatcherProp({
      parent: t4Static,
      tracker,
      position: [pergLeftX + 6, pergY - 34, pergMidZ + dz],
      rotationY: -Math.PI * 0.5,
      radius: 16,
      ringMat: driftwoodMat,
      webMat: ropeMat,
      featherMatA: turquoiseMat,
      featherMatB: coralMat,
      beadMat: creamMat,
    });
  });

  buildHangingPlantPot({
    parent: t4Static,
    tracker,
    x: pergLeftX + 6,
    topY: pergY - 4,
    z: pergMidZ,
    dropLen: 36,
    potMat: creamMat,
    cordMat: ropeMat,
    leafDarkMat: frondDarkMat,
    leafLightMat: frondLightMat,
    bloomMat: bougainvilleaMat,
  });
  buildHangingPlantPot({
    parent: t4Static,
    tracker,
    x: leftX + 28,
    topY: wallH - 4,
    z: backZ + roomD * 0.62,
    dropLen: 34,
    potMat: terracottaMat,
    cordMat: ropeMat,
    leafDarkMat: frondDarkMat,
    leafLightMat: frondLightMat,
    bloomMat: coralMat,
  });

  tiered.mergeAllStatics(tracker.trackGeo);

  return {
    update(elapsedSec, isDecorUpgraded, isOutage, decorTier) {
      const effectiveTier = resolveDecorTier(isDecorUpgraded, decorTier);
      tiered.applyTier(effectiveTier);

      // Gentle Mediterranean ocean breeze on palm fronds
      palmCrowns.forEach((p) => {
        p.crown.rotation.z = Math.sin(elapsedSec * 1.35 + p.phase) * 0.055;
        p.crown.rotation.x = Math.cos(elapsedSec * 1.1 + p.phase) * 0.035;
      });

      if (effectiveTier >= 3 && !isOutage) {
        buoyMeshes.forEach((b) => {
          b.mesh.position.y = b.baseY + Math.sin(elapsedSec * 1.8 + b.phase) * 2.2;
        });
      }
    },
    dispose() {
      tracker.disposeAll();
    },
  };
}

function seaGlassMatFallback(
  tracker: ReturnType<typeof createDecorResourceTracker>
): THREE.Material {
  return tracker.makeMat('#2DD4BF', 0.24, 0.14, 1.0);
}
