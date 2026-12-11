import * as THREE from 'three';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  buildDreamcatcherProp,
  buildHangingPlantPot,
  buildScatteredPotCluster,
  buildStockedShelfUnit,
  buildWallVineCluster,
  createDecorResourceTracker,
  createTieredDecorGroups,
  resolveDecorTier,
} from './worlds36DecorShared';

export interface World6StudioDecorHandle {
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

function createStreetArtMuralTex(seedShift: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Brick-tinted transparent-feeling mural base
    ctx.fillStyle = '#C9755A';
    ctx.fillRect(0, 0, w, h);

    // Vibrant street-art geometric splashes & spray arcs
    const colors = ['#06B6D4', '#F43F5E', '#FACC15', '#8B5CF6', '#10B981', '#FB923C'];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = colors[(i + seedShift) % colors.length];
      ctx.beginPath();
      const cx = 36 + ((i * 59 + seedShift * 31) % 184);
      const cy = 36 + ((i * 73 + seedShift * 19) % 184);
      const r = 24 + ((i * 17) % 34);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bold black graffiti outline swooshes & stars
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(22, 195);
    ctx.bezierCurveTo(85, 60, 170, 210, 236, 65);
    ctx.stroke();

    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, 110);
    ctx.lineTo(226, 155);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds World 6 (Downtown Studio & Tapas) 5-tier progressive PBR decor:
 * - Tier 0: Colorful street-art graffiti mural panels on brick walls + foreground sculptural
 *           monstera concrete planters
 * - Tier 1: Industrial pipe-and-oak bottle shelves + scattered concrete & terracotta loft pots
 * - Tier 2: Stocked vinyl-record & art-book shelving unit + warm industrial copper bar pendants
 * - Tier 3: Right-side elevated matte-black steel mezzanine balcony & stairs above the kitchen
 *           pass (100% clear of gameplay walkways!) + extra wall art
 * - Tier 4: Hanging matte-ceramic plant pots from the back steel truss, boho studio dreamcatchers,
 *           trailing brick-wall ivy, and an artist's wooden easel in the studio corner
 */
export function buildWorld6StudioDecor(params: {
  parent: THREE.Group;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
  matPool: World1UnlitMaterialPool;
}): World6StudioDecorHandle {
  const { parent, leftX, rightX, backZ, frontZ, wallH = 520, usePbr } = params;
  const tracker = createDecorResourceTracker(usePbr);
  const tiered = createTieredDecorGroups(parent, 'w6_decor');

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const barLampGlowMats: THREE.MeshBasicMaterial[] = [];

  // Sunlit loft studio materials
  const matteSteelMat = tracker.makeMat('#232227', 0.42, 0.78, 0.92);
  const warmOakMat = tracker.makeMat('#BA824E', 0.48, 0.06, 0.68);
  const concretePotMat = tracker.makeMat('#B8B2A8', 0.76, 0.03, 0.48);
  const terracottaMat = tracker.makeMat('#C86442', 0.68, 0.04, 0.52);
  const creamCeramicMat = tracker.makeMat('#F5EFE4', 0.46, 0.05, 0.62);
  const copperMat = tracker.makeMat('#D97742', 0.24, 0.86, 1.28);
  const brassMat = tracker.makeMat('#EAB308', 0.26, 0.84, 1.25);
  const leafDarkMat = tracker.makeMat('#256B3D', 0.72, 0.02, 0.46);
  const leafLightMat = tracker.makeMat('#4BA15C', 0.68, 0.02, 0.48);
  const coralMat = tracker.makeMat('#FB7185', 0.46, 0.04, 0.6);
  const cyanMat = tracker.makeMat('#06B6D4', 0.36, 0.08, 0.78);
  const mustardMat = tracker.makeMat('#EAB308', 0.46, 0.04, 0.62);
  const ropeMat = tracker.makeMat('#DFC89E', 0.82, 0.01, 0.4);
  const bottleMats = [
    tracker.makeMat('#15803D', 0.16, 0.12, 1.1),
    tracker.makeMat('#EA580C', 0.18, 0.12, 1.08),
    tracker.makeMat('#BE123C', 0.2, 0.12, 1.05),
    cyanMat,
  ];
  const jarMats = [creamCeramicMat, terracottaMat, mustardMat, concretePotMat];

  // =========================================================================
  // TIER 0 (Starter): Colorful Street-Art Graffiti Murals + Foreground Planters
  // =========================================================================
  const t0Static = tiered.statics[0];
  const t0Root = tiered.roots[0];

  const muralTexA = tracker.trackTex(createStreetArtMuralTex(0));
  const muralMatA = tracker.trackMat(new THREE.MeshBasicMaterial({ map: muralTexA }));
  const muralLeft = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(118, 128)), muralMatA);
  muralLeft.rotation.y = Math.PI * 0.5;
  muralLeft.position.set(leftX + 5.5, 124, backZ + roomD * 0.18);
  t0Root.add(muralLeft);

  const muralTexB = tracker.trackTex(createStreetArtMuralTex(3));
  const muralMatB = tracker.trackMat(new THREE.MeshBasicMaterial({ map: muralTexB }));
  const muralRight = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(126, 122)), muralMatB);
  muralRight.rotation.y = -Math.PI * 0.5;
  muralRight.position.set(rightX - 5.5, 118, backZ + roomD * 0.78);
  t0Root.add(muralRight);

  // Foreground concrete & terracotta monstera planters framing front-left & front-right
  buildScatteredPotCluster({
    parent: t0Static,
    tracker,
    x: leftX + 34,
    z: frontZ - 32,
    potMatA: concretePotMat,
    potMatB: terracottaMat,
    leafDarkMat,
    leafLightMat,
    scale: 1.12,
  });
  buildScatteredPotCluster({
    parent: t0Static,
    tracker,
    x: rightX - 36,
    z: frontZ - 32,
    potMatA: terracottaMat,
    potMatB: concretePotMat,
    leafDarkMat,
    leafLightMat,
    scale: 1.08,
  });

  // =========================================================================
  // TIER 1 (Cozy): Industrial Pipe-and-Oak Bottle Shelf + Back Corner Planters
  // =========================================================================
  const t1Static = tiered.statics[1];
  buildScatteredPotCluster({
    parent: t1Static,
    tracker,
    x: leftX + 36,
    z: backZ + 32,
    potMatA: concretePotMat,
    potMatB: creamCeramicMat,
    leafDarkMat,
    leafLightMat,
    scale: 0.95,
  });

  buildStockedShelfUnit({
    parent: t1Static,
    tracker,
    width: 98,
    height: 108,
    depth: 18,
    shelves: 3,
    woodMat: warmOakMat,
    accentMat: matteSteelMat,
    bottleMats,
    jarMats,
    plateMat: creamCeramicMat,
    mode: 'bottles',
    position: [leftX + roomW * 0.85, 84, backZ + 12],
  });

  // =========================================================================
  // TIER 2 (Bustling): Vinyl/Art-Book Shelving + Copper Bar Pendant Lamps
  // =========================================================================
  const t2Static = tiered.statics[2];
  buildStockedShelfUnit({
    parent: t2Static,
    tracker,
    width: 94,
    height: 112,
    depth: 18,
    shelves: 4,
    woodMat: warmOakMat,
    accentMat: matteSteelMat,
    bottleMats: [coralMat, cyanMat, mustardMat, creamCeramicMat],
    jarMats,
    plateMat: creamCeramicMat,
    mode: 'books',
    position: [rightX - 12, 82, backZ + roomD * 0.36],
    rotationY: -Math.PI * 0.5,
  });

  // Industrial matte-black & copper pendant shades suspended above the back window bar
  [0.17, 0.42, 0.67].forEach((frac) => {
    const lx = leftX + roomW * frac;
    const lz = backZ + 28;
    const lampY = 186;
    const cordH = Math.max(24, wallH - 28 - lampY);
    const cord = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(1.1, 1.1, cordH, 6)),
      matteSteelMat
    );
    cord.position.set(lx, lampY + cordH * 0.5 + 8, lz);
    t2Static.add(cord);

    const shade = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(13, 12, 12)), copperMat);
    shade.position.set(lx, lampY + 4, lz);
    t2Static.add(shade);

    const gMat = tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    barLampGlowMats.push(gMat);
    const bulb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(4.8, 8, 6)), gMat);
    bulb.position.set(lx, lampY - 3, lz);
    t2Static.add(bulb);
  });

  // =========================================================================
  // TIER 3 (Grand Focal): Right-Side Elevated Steel Mezzanine Balcony & Stairs
  //                       (high above kitchen pass at y = 216 — zero obstruction!)
  // =========================================================================
  const t3Static = tiered.statics[3];
  const mezW = Math.min(118, roomW * 0.11);
  const mezStartZ = backZ + 22;
  const mezEndZ = backZ + roomD * 0.66;
  const mezLenZ = Math.max(220, mezEndZ - mezStartZ);
  const mezMidZ = (mezStartZ + mezEndZ) * 0.5;
  const mezY = 248;
  const mezLeftX = rightX - mezW;

  // Steel I-beam frame + warm-oak loft mezzanine deck
  const deck = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(mezW, 9, mezLenZ)),
    warmOakMat
  );
  deck.position.set(rightX - mezW * 0.5, mezY, mezMidZ);
  t3Static.add(deck);

  const fasciaBeam = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(8, 13, mezLenZ + 8)),
    matteSteelMat
  );
  fasciaBeam.position.set(mezLeftX, mezY, mezMidZ);
  t3Static.add(fasciaBeam);

  // Open steel balcony handrail + vertical balusters along the mezzanine edge
  const railH = 38;
  const topRail = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(4, 4, mezLenZ + 4)),
    matteSteelMat
  );
  topRail.position.set(mezLeftX, mezY + railH, mezMidZ);
  t3Static.add(topRail);

  const midRail = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(3, 3, mezLenZ + 4)),
    matteSteelMat
  );
  midRail.position.set(mezLeftX, mezY + railH * 0.5, mezMidZ);
  t3Static.add(midRail);

  const postCount = Math.max(5, Math.floor(mezLenZ / 56));
  const postGeo = trackGeo(tracker, new THREE.BoxGeometry(3.8, railH, 3.8));
  for (let i = 0; i <= postCount; i++) {
    const pz = mezStartZ + (i / postCount) * mezLenZ;
    const post = new THREE.Mesh(postGeo, matteSteelMat);
    post.position.set(mezLeftX, mezY + railH * 0.5, pz);
    t3Static.add(post);
  }

  // Steel cantilever brackets anchoring mezzanine into right brick wall
  for (let b = 0; b < 3; b++) {
    const bz = mezStartZ + 28 + (b / 2) * (mezLenZ - 56);
    const brace = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(mezW * 0.85, 5, 5)),
      matteSteelMat
    );
    brace.position.set(rightX - mezW * 0.45, mezY - 22, bz);
    brace.rotation.z = 0.42;
    t3Static.add(brace);
  }

  // Loft potted plants perched up on the mezzanine balcony deck
  [mezStartZ + 46, mezEndZ - 46].forEach((pz, idx) => {
    const pot = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(11, 8, 16, 10)),
      idx === 0 ? terracottaMat : creamCeramicMat
    );
    pot.position.set(rightX - mezW * 0.45, mezY + 12, pz);
    t3Static.add(pot);
    const bush = new THREE.Mesh(
      tracker.trackGeo(new THREE.DodecahedronGeometry(12, 0)),
      idx === 0 ? leafDarkMat : leafLightMat
    );
    bush.position.set(rightX - mezW * 0.45, mezY + 26, pz);
    t3Static.add(bush);
  });

  // =========================================================================
  // TIER 4 (Master Showcase): Hanging Ceramic Plant Pots + Boho Dreamcatchers
  //                           + Brick-Wall Ivy + Studio Artist Easel
  // =========================================================================
  const t4Static = tiered.statics[4];
  [0.295, 0.545].forEach((frac) => {
    buildHangingPlantPot({
      parent: t4Static,
      tracker,
      x: leftX + roomW * frac,
      topY: 386,
      z: backZ + 42,
      dropLen: 36,
      potMat: creamCeramicMat,
      cordMat: ropeMat,
      leafDarkMat,
      leafLightMat,
    });
  });

  // Boho studio dreamcatcher mounted beside the left brick pier
  buildDreamcatcherProp({
    parent: t4Static,
    tracker,
    position: [leftX + 10, 224, backZ + roomD * 0.30],
    rotationY: Math.PI * 0.5,
    radius: 17,
    ringMat: brassMat,
    webMat: ropeMat,
    featherMatA: coralMat,
    featherMatB: cyanMat,
    beadMat: mustardMat,
  });

  // Trailing loft ivy along the upper left brick wall
  buildWallVineCluster({
    parent: t4Static,
    tracker,
    x: leftX + 10,
    y: 356,
    z: backZ + roomD * 0.56,
    length: Math.min(260, roomD * 0.38),
    axis: 'z',
    leafDarkMat,
    leafLightMat,
    nodes: 10,
  });

  // Artist's wooden easel with colorful canvas tucked cleanly in the front-left corner
  const ex = leftX + 24;
  const ez = frontZ - 76;
  const easelLegGeo = tracker.trackGeo(new THREE.BoxGeometry(3.5, 68, 3.5));
  ([-1, 1] as const).forEach((s) => {
    const leg = new THREE.Mesh(easelLegGeo, warmOakMat);
    leg.position.set(ex, 34, ez + s * 11);
    leg.rotation.x = s * 0.12;
    t4Static.add(leg);
  });
  const canvasFrame = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(4, 34, 28)),
    creamCeramicMat
  );
  canvasFrame.position.set(ex + 3, 46, ez);
  canvasFrame.rotation.z = -0.14;
  t4Static.add(canvasFrame);
  const paintSplash = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(4.6, 18, 16)),
    coralMat
  );
  paintSplash.position.set(ex + 3.5, 48, ez);
  paintSplash.rotation.z = -0.14;
  t4Static.add(paintSplash);

  tiered.mergeAllStatics(tracker.trackGeo);

  return {
    update(elapsedSec, isDecorUpgraded, isOutage, decorTier) {
      const effectiveTier = resolveDecorTier(isDecorUpgraded, decorTier);
      tiered.applyTier(effectiveTier);

      if (effectiveTier >= 2) {
        const glow = isOutage ? 0.25 : 0.94 + Math.sin(elapsedSec * 2.9) * 0.06;
        barLampGlowMats.forEach((m) => m.color.setRGB(glow, glow * 0.88, glow * 0.62));
      }
    },
    dispose() {
      tracker.disposeAll();
    },
  };
}

function trackGeo<T extends THREE.BufferGeometry>(
  tracker: ReturnType<typeof createDecorResourceTracker>,
  geo: T
): T {
  return tracker.trackGeo(geo);
}
