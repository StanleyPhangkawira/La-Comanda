import * as THREE from 'three';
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

export interface World3ClockworkDecorHandle {
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

function createClockFaceTex(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.46;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
    grad.addColorStop(0, '#FFFDF5');
    grad.addColorStop(0.84, '#F4E4BC');
    grad.addColorStop(1, '#DFC48A');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7C4E24';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.strokeStyle = '#B88438';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#3B2314';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    numerals.forEach((n, idx) => {
      const a = (idx / 12) * Math.PI * 2 - Math.PI * 0.5;
      ctx.fillText(n, cx + Math.cos(a) * r * 0.67, cy + Math.sin(a) * r * 0.67);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBrassGearMesh(
  radius: number,
  thickness: number,
  teeth: number,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(radius * 0.78, radius * 0.16, 8, 20)),
    mat
  );
  g.add(rim);
  const hub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, thickness * 1.15, 10)),
    mat
  );
  hub.rotation.x = Math.PI * 0.5;
  g.add(hub);
  const spokeGeo = trackGeo(new THREE.BoxGeometry(radius * 1.48, radius * 0.13, thickness * 0.7));
  for (let s = 0; s < 3; s++) {
    const sp = new THREE.Mesh(spokeGeo, mat);
    sp.rotation.z = (s * Math.PI) / 3;
    g.add(sp);
  }
  const toothGeo = trackGeo(
    new THREE.BoxGeometry(radius * 0.22, radius * 0.26, thickness * 0.85)
  );
  for (let i = 0; i < teeth; i++) {
    const ang = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
    t.rotation.z = ang;
    g.add(t);
  }
  return g;
}

/**
 * Adds a sunlit potted miniature citrus (orange) tree matching Panel 1 of the reference.
 */
function buildPottedCitrusTree(params: {
  parent: THREE.Group;
  tracker: ReturnType<typeof createDecorResourceTracker>;
  x: number;
  z: number;
  potMat: THREE.Material;
  trunkMat: THREE.Material;
  leafDarkMat: THREE.Material;
  leafLightMat: THREE.Material;
  orangeMat: THREE.Material;
  scale?: number;
}): void {
  const { parent, tracker, x, z, potMat, trunkMat, leafDarkMat, leafLightMat, orangeMat, scale = 1 } =
    params;
  const potH = 26 * scale;
  const pot = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(16 * scale, 11 * scale, potH, 12)),
    potMat
  );
  pot.position.set(x, potH * 0.5, z);
  parent.add(pot);

  const rim = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(18 * scale, 16.5 * scale, 4.5 * scale, 12)),
    potMat
  );
  rim.position.set(x, potH, z);
  parent.add(rim);

  const trunkH = 34 * scale;
  const trunk = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(3.2 * scale, 4.6 * scale, trunkH, 8)),
    trunkMat
  );
  trunk.position.set(x, potH + trunkH * 0.5, z);
  parent.add(trunk);

  const crownY = potH + trunkH + 14 * scale;
  const canopyOffsets: Array<[number, number, number, number]> = [
    [0, 6, 0, 18],
    [-12, 0, 8, 13],
    [12, 2, -6, 13],
    [4, -4, 12, 12],
    [-6, 12, -8, 12],
  ];
  canopyOffsets.forEach(([dx, dy, dz, r], idx) => {
    const bush = new THREE.Mesh(
      tracker.trackGeo(new THREE.DodecahedronGeometry(r * scale, 0)),
      idx % 2 === 0 ? leafDarkMat : leafLightMat
    );
    bush.position.set(x + dx * scale, crownY + dy * scale, z + dz * scale);
    parent.add(bush);
  });

  const fruitGeo = tracker.trackGeo(new THREE.SphereGeometry(3.6 * scale, 8, 6));
  const fruitOffsets: Array<[number, number, number]> = [
    [-11, 2, 13],
    [13, 5, 9],
    [2, 14, 13],
    [-8, -5, -10],
    [10, -4, -11],
    [0, 4, -15],
  ];
  fruitOffsets.forEach(([dx, dy, dz]) => {
    const orange = new THREE.Mesh(fruitGeo, orangeMat);
    orange.position.set(x + dx * scale, crownY + dy * scale, z + dz * scale);
    parent.add(orange);
  });
}

/**
 * Builds World 3 (Madrid Clockwork Brasserie) 5-tier progressive PBR decor:
 * - Tier 0: Hero arched clockwork niche with animated Roman clock + 6 interlocking brass gears,
 *           side-wall brass medallion clocks, and foreground potted citrus trees
 * - Tier 1: Scattered terracotta & cream ceramic herb/fern pots, honey-oak sideboard shelf,
 *           and warm framed oil paintings on side walls
 * - Tier 2: Antique grandfather clock with swinging pendulum, stocked bottle & book shelves,
 *           and ceramic wall plate clusters
 * - Tier 3: Animated bubbling turquoise-water stone courtyard fountain tucked beneath the
 *           central clockwork niche + lush back-corner citrus trees
 * - Tier 4: Hanging brass fern baskets under back skylight eaves, cascading botanical wall
 *           garlands, and golden astrolabe medallions
 */
export function buildWorld3ClockworkDecor(params: {
  parent: THREE.Group;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
  matPool: World1UnlitMaterialPool;
}): World3ClockworkDecorHandle {
  const { parent, leftX, rightX, backZ, frontZ, wallH = 520, usePbr } = params;
  const tracker = createDecorResourceTracker(usePbr);
  const tiered = createTieredDecorGroups(parent, 'w3_decor');

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  // Wide pier between back windows 1 (0.16) and 2 (0.42)
  const clockX = leftX + roomW * 0.29;

  // Bright, warm Belle Époque materials
  const brassMat = tracker.makeMat('#E8B94E', 0.22, 0.88, 1.35);
  const copperMat = tracker.makeMat('#D27E46', 0.28, 0.82, 1.2);
  const honeyOakMat = tracker.makeMat('#B8844E', 0.44, 0.08, 0.72);
  const walnutMat = tracker.makeMat('#764B28', 0.46, 0.1, 0.75);
  const limestoneMat = tracker.makeMat('#F4EBD7', 0.7, 0.04, 0.56);
  const stoneBasinMat = tracker.makeMat('#DFD2B8', 0.66, 0.05, 0.6);
  const terracottaMat = tracker.makeMat('#C96C42', 0.68, 0.04, 0.52);
  const creamPotMat = tracker.makeMat('#F4EAD5', 0.52, 0.06, 0.62);
  const leafDarkMat = tracker.makeMat('#2C6E3B', 0.76, 0.02, 0.42);
  const leafLightMat = tracker.makeMat('#4E9A4E', 0.72, 0.02, 0.45);
  const orangeFruitMat = tracker.makeMat('#F97316', 0.36, 0.04, 0.72);
  const bottleMats = [
    tracker.makeMat('#256F46', 0.16, 0.12, 1.1),
    tracker.makeMat('#B45309', 0.18, 0.12, 1.08),
    tracker.makeMat('#9F1239', 0.2, 0.12, 1.05),
    tracker.makeMat('#1D4ED8', 0.18, 0.14, 1.05),
  ];
  const jarMats = [
    tracker.makeMat('#E6B85C', 0.4, 0.12, 0.75),
    tracker.makeMat('#F5EFE2', 0.46, 0.06, 0.65),
    tracker.makeMat('#3B82A6', 0.38, 0.1, 0.75),
  ];
  const waterMat = tracker.trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#38BDF8'),
          emissive: new THREE.Color('#0EA5E9'),
          emissiveIntensity: 0.28,
          roughness: 0.12,
          metalness: 0.16,
          transparent: true,
          opacity: 0.86,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#38BDF8'),
          transparent: true,
          opacity: 0.86,
        })
  );
  const foamMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.88,
    })
  );

  // =========================================================================
  // TIER 0 (Starter): Central Arched Clockwork Niche + Animated Gears + Hands
  //                   + Side-Wall Brass Clocks + Foreground Citrus Trees
  // =========================================================================
  const t0Static = tiered.statics[0];
  const t0Root = tiered.roots[0];

  const clockY = 236;
  const clockZ = backZ + 11;

  // Sculpted honey-oak & limestone arched niche framing the central clock
  const nicheArch = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(62, 7.5, 10, 26, Math.PI)),
    honeyOakMat
  );
  nicheArch.position.set(clockX, clockY - 4, backZ + 6);
  t0Static.add(nicheArch);

  ([-1, 1] as const).forEach((s) => {
    const col = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(12, clockY - 8, 12)),
      limestoneMat
    );
    col.position.set(clockX + s * 62, (clockY - 8) * 0.5, backZ + 6);
    t0Static.add(col);
  });

  // Main Roman clock face
  const clockTex = tracker.trackTex(createClockFaceTex());
  const clockFaceMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false })
  );
  const faceMesh = new THREE.Mesh(tracker.trackGeo(new THREE.CircleGeometry(40, 28)), clockFaceMat);
  faceMesh.position.set(clockX, clockY, clockZ + 2.5);
  t0Root.add(faceMesh);

  const bezel = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(42, 4.8, 10, 28)), brassMat);
  bezel.position.set(clockX, clockY, clockZ + 2);
  t0Static.add(bezel);

  // Animated clock hands
  const handMat = tracker.makeMat('#2B1A12', 0.28, 0.72, 0.9);
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(clockX, clockY, clockZ + 4);
  const hourBlade = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(3.4, 21, 1.8)), handMat);
  hourBlade.position.y = 9;
  hourHandPivot.add(hourBlade);
  t0Root.add(hourHandPivot);

  const minuteHandPivot = new THREE.Group();
  minuteHandPivot.position.set(clockX, clockY, clockZ + 5);
  const minBlade = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(2.4, 30, 1.8)), handMat);
  minBlade.position.y = 13;
  minuteHandPivot.add(minBlade);
  t0Root.add(minuteHandPivot);

  // 6 interlocking animated brass/copper gears flanking the central clock
  const animatedGears: Array<{ mesh: THREE.Group; speed: number }> = [];
  const gearSpecs = [
    { dx: -44, dy: -22, r: 19, teeth: 12, speed: 0.46, mat: brassMat },
    { dx: 44, dy: -20, r: 17, teeth: 10, speed: -0.54, mat: copperMat },
    { dx: -46, dy: 26, r: 15, teeth: 10, speed: -0.62, mat: copperMat },
    { dx: 46, dy: 24, r: 15, teeth: 10, speed: 0.62, mat: brassMat },
    { dx: -24, dy: 46, r: 11, teeth: 8, speed: 0.85, mat: brassMat },
    { dx: 24, dy: 46, r: 11, teeth: 8, speed: -0.85, mat: copperMat },
  ];
  gearSpecs.forEach((gs) => {
    const gear = createBrassGearMesh(gs.r, 4, gs.teeth, gs.mat, tracker.trackGeo);
    gear.position.set(clockX + gs.dx, clockY + gs.dy, clockZ - 1);
    t0Root.add(gear);
    animatedGears.push({ mesh: gear, speed: gs.speed });
  });

  // Side-wall ornate brass medallion clocks (left & right upper walls, matching Panel 1)
  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX + 10 : rightX - 10;
    const wz = backZ + roomD * 0.24;
    const wy = 264;
    const sideFace = new THREE.Mesh(
      tracker.trackGeo(new THREE.CircleGeometry(28, 24)),
      clockFaceMat
    );
    sideFace.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sideFace.position.set(wx - side * 1.5, wy, wz);
    t0Root.add(sideFace);

    const sideBezel = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(30, 4.2, 8, 24)),
      brassMat
    );
    sideBezel.rotation.y = Math.PI * 0.5;
    sideBezel.position.set(wx, wy, wz);
    t0Static.add(sideBezel);

    const sideGear = createBrassGearMesh(14, 3.5, 10, copperMat, tracker.trackGeo);
    sideGear.rotation.y = Math.PI * 0.5;
    sideGear.position.set(wx, wy - 28, wz + 22);
    t0Root.add(sideGear);
    animatedGears.push({ mesh: sideGear, speed: side * 0.5 });
  });

  // Foreground potted citrus trees framing the front-left & front-right corners
  buildPottedCitrusTree({
    parent: t0Static,
    tracker,
    x: leftX + 34,
    z: frontZ - 32,
    potMat: terracottaMat,
    trunkMat: walnutMat,
    leafDarkMat,
    leafLightMat,
    orangeMat: orangeFruitMat,
    scale: 1.05,
  });
  buildPottedCitrusTree({
    parent: t0Static,
    tracker,
    x: rightX - 36,
    z: frontZ - 34,
    potMat: creamPotMat,
    trunkMat: walnutMat,
    leafDarkMat,
    leafLightMat,
    orangeMat: orangeFruitMat,
    scale: 0.95,
  });

  // =========================================================================
  // TIER 1 (Cozy): Scattered Herb/Fern Pots + Honey-Oak Sideboard + Framed Art
  // =========================================================================
  const t1Static = tiered.statics[1];
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: leftX + 36,
    z: backZ + 32,
    potMatA: terracottaMat,
    potMatB: creamPotMat,
    leafDarkMat,
    leafLightMat,
    scale: 1.05,
  });
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: leftX + roomW * 0.54,
    z: backZ + 28,
    potMatA: creamPotMat,
    potMatB: terracottaMat,
    leafDarkMat,
    leafLightMat,
    scale: 0.9,
  });

  // Back-right sideboard shelf near the kitchen pass
  buildStockedShelfUnit({
    parent: t1Static,
    tracker,
    width: 96,
    height: 92,
    depth: 22,
    shelves: 3,
    woodMat: honeyOakMat,
    accentMat: brassMat,
    bottleMats,
    jarMats,
    plateMat: creamPotMat,
    mode: 'mixed',
    position: [leftX + roomW * 0.78, 4, backZ + 14],
  });

  // Framed warm landscape paintings along left & right walls
  const canvasMatA = tracker.makeMat('#E6C48C', 0.65, 0.02, 0.45);
  const canvasMatB = tracker.makeMat('#C69B68', 0.65, 0.02, 0.45);
  ([-1, 1] as const).forEach((side, idx) => {
    const wx = side < 0 ? leftX + 7 : rightX - 7;
    const pz = backZ + roomD * 0.76;
    const frame = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(5, 64, 86)), brassMat);
    frame.position.set(wx, 142, pz);
    t1Static.add(frame);
    const art = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(6.5, 52, 74)),
      idx === 0 ? canvasMatA : canvasMatB
    );
    art.position.set(wx - side * 1, 142, pz);
    t1Static.add(art);
  });

  // =========================================================================
  // TIER 2 (Bustling): Grandfather Clock + Stocked Bottle/Book Shelves + Plates
  // =========================================================================
  const t2Static = tiered.statics[2];
  const t2Root = tiered.roots[2];

  // Antique grandfather clock tucked against left wall
  const gfZ = backZ + roomD * 0.15;
  const gfX = leftX + 18;
  const gfBody = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(24, 152, 34)), walnutMat);
  gfBody.position.set(gfX, 76, gfZ);
  t2Static.add(gfBody);
  const gfHood = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(28, 36, 40)), honeyOakMat);
  gfHood.position.set(gfX, 162, gfZ);
  t2Static.add(gfHood);
  const gfDial = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(13, 13, 2.5, 16)),
    clockFaceMat
  );
  gfDial.rotation.z = Math.PI * 0.5;
  gfDial.position.set(gfX + 14.5, 162, gfZ);
  t2Root.add(gfDial);

  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(gfX + 13.5, 128, gfZ);
  const pendRod = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 56, 6)), brassMat);
  pendRod.position.y = -28;
  const pendBob = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(7.5, 7.5, 3.2, 12)), brassMat);
  pendBob.rotation.z = Math.PI * 0.5;
  pendBob.position.y = -58;
  pendulumPivot.add(pendRod, pendBob);
  t2Root.add(pendulumPivot);

  // Stocked honey-oak bookshelves & bottle shelves on left & right walls
  buildStockedShelfUnit({
    parent: t2Static,
    tracker,
    width: 96,
    height: 118,
    depth: 18,
    shelves: 4,
    woodMat: honeyOakMat,
    accentMat: brassMat,
    bottleMats,
    jarMats,
    plateMat: creamPotMat,
    mode: 'books',
    position: [leftX + 12, 82, backZ + roomD * 0.58],
    rotationY: Math.PI * 0.5,
  });
  buildStockedShelfUnit({
    parent: t2Static,
    tracker,
    width: 102,
    height: 114,
    depth: 18,
    shelves: 4,
    woodMat: honeyOakMat,
    accentMat: brassMat,
    bottleMats,
    jarMats,
    plateMat: creamPotMat,
    mode: 'bottles',
    position: [rightX - 12, 84, backZ + roomD * 0.34],
    rotationY: -Math.PI * 0.5,
  });

  // Ceramic wall plate cluster on right wall
  buildWallPlateCluster({
    parent: t2Static,
    tracker,
    wallX: rightX,
    centerY: 162,
    centerZ: backZ + roomD * 0.62,
    side: 1,
    rimMats: [brassMat, copperMat, creamPotMat],
    centerMats: [creamPotMat, jarMats[2], terracottaMat],
  });

  // =========================================================================
  // TIER 3 (Grand Focal): Animated Bubbling Turquoise-Water Stone Courtyard Fountain
  //                       directly beneath the Central Clockwork Niche + Citrus Trees
  // =========================================================================
  const t3Static = tiered.statics[3];
  const t3Root = tiered.roots[3];

  const fntX = clockX;
  const fntZ = backZ + 38;

  // Lower carved octagonal stone basin
  const basePedestal = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(42, 46, 12, 8)),
    stoneBasinMat
  );
  basePedestal.position.set(fntX, 6, fntZ);
  t3Static.add(basePedestal);

  const basinRim = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(39, 5.5, 10, 8)),
    limestoneMat
  );
  basinRim.rotation.x = Math.PI * 0.5;
  basinRim.position.set(fntX, 16, fntZ);
  t3Static.add(basinRim);

  const lowerWater = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(36, 36, 3, 16)),
    waterMat
  );
  lowerWater.position.set(fntX, 14.5, fntZ);
  t3Root.add(lowerWater);

  // Center carved column & upper tiered bowl
  const stem = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(8.5, 12, 44, 12)),
    stoneBasinMat
  );
  stem.position.set(fntX, 34, fntZ);
  t3Static.add(stem);

  const upperBowl = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(23, 10, 12, 14)),
    limestoneMat
  );
  upperBowl.position.set(fntX, 56, fntZ);
  t3Static.add(upperBowl);

  const upperWater = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(20, 20, 2.5, 14)),
    waterMat
  );
  upperWater.position.set(fntX, 61.5, fntZ);
  t3Root.add(upperWater);

  const brassFinial = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(4, 6.5, 18, 10)),
    brassMat
  );
  brassFinial.position.set(fntX, 70, fntZ);
  t3Static.add(brassFinial);

  // Animated water jet & concentric shimmer ripple rings
  const waterJet = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(2.6, 5.2, 22, 10)),
    foamMat
  );
  waterJet.position.set(fntX, 82, fntZ);
  t3Root.add(waterJet);

  const rippleRing = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(22, 1.4, 6, 20)),
    foamMat
  );
  rippleRing.rotation.x = Math.PI * 0.5;
  rippleRing.position.set(fntX, 16.5, fntZ);
  t3Root.add(rippleRing);

  // Lush potted citrus trees flanking the back corners
  buildPottedCitrusTree({
    parent: t3Static,
    tracker,
    x: leftX + roomW * 0.54,
    z: backZ + 32,
    potMat: terracottaMat,
    trunkMat: walnutMat,
    leafDarkMat,
    leafLightMat,
    orangeMat: orangeFruitMat,
    scale: 0.92,
  });

  // =========================================================================
  // TIER 4 (Master Showcase): Hanging Brass Fern Baskets + Cascading Botanical
  //                           Wall Garlands + Golden Astrolabe Medallions
  // =========================================================================
  const t4Static = tiered.statics[4];
  [0.16, 0.42, 0.66].forEach((frac) => {
    buildHangingPlantPot({
      parent: t4Static,
      tracker,
      x: leftX + roomW * frac,
      topY: Math.min(wallH - 80, 392),
      z: backZ + 28,
      dropLen: 36,
      potMat: brassMat,
      cordMat: brassMat,
      leafDarkMat,
      leafLightMat,
      bloomMat: orangeFruitMat,
    });
  });

  buildWallVineCluster({
    parent: t4Static,
    tracker,
    x: leftX + roomW * 0.29,
    y: 364,
    z: backZ + 12,
    length: 168,
    axis: 'x',
    leafDarkMat,
    leafLightMat,
    bloomMat: orangeFruitMat,
    nodes: 11,
  });

  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX + 10 : rightX - 10;
    buildWallVineCluster({
      parent: t4Static,
      tracker,
      x: wx,
      y: 348,
      z: backZ + roomD * 0.5,
      length: Math.min(340, roomD * 0.52),
      axis: 'z',
      leafDarkMat,
      leafLightMat,
      nodes: 11,
    });
  });

  tiered.mergeAllStatics(tracker.trackGeo);

  return {
    update(elapsedSec, isDecorUpgraded, isOutage, decorTier) {
      const effectiveTier = resolveDecorTier(isDecorUpgraded, decorTier);
      tiered.applyTier(effectiveTier);

      const speedMul = isOutage ? 0.15 : 1;
      animatedGears.forEach((g) => {
        g.mesh.rotation.z = elapsedSec * g.speed * speedMul;
      });
      hourHandPivot.rotation.z = -elapsedSec * 0.04 * speedMul;
      minuteHandPivot.rotation.z = -elapsedSec * 0.45 * speedMul;

      if (effectiveTier >= 2) {
        pendulumPivot.rotation.x = Math.sin(elapsedSec * 2.4 * speedMul) * 0.16;
      }
      if (effectiveTier >= 3) {
        const pulse = 0.88 + Math.sin(elapsedSec * 5.2) * 0.14;
        waterJet.scale.set(1, pulse, 1);
        const rippleScale = 0.72 + ((elapsedSec * 0.85) % 1) * 0.65;
        rippleRing.scale.set(rippleScale, rippleScale, 1);
      }
    },
    dispose() {
      tracker.disposeAll();
    },
  };
}
