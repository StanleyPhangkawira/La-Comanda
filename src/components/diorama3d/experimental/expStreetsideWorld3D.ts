import * as THREE from 'three';
import { getExperimentalWorldTopology } from '../../../engine/floorTopology';
import { Active3DRoomDims, canonToWorld3D } from '../world1CameraMath';
import {
  createExperimentalPbrFactory,
  ExperimentalWorld3DHandle,
} from './experimentalPbrMaterials';
import { buildGroundedTierMesh } from './expTierBuilder';

/**
 * Experimental 3D World 2 — Streetside Corner Café (`streetside`)
 * Split indoor-outdoor Parisian/Mediterranean street bistro:
 * - Raised stepped timber indoor deck along the back half with brass handrail
 * - Scalloped terracotta & cream café awning jutting out over the sunlit cobblestone terrace
 * - Open barista espresso bar counter with high swivel stools & chrome espresso machine
 * - Ornate wrought-iron street lamps + draped warm festoon string lights
 * - Potted olive & citrus trees casting dappled sunlight shadows across the patio
 */
export function buildExpStreetsideWorld3D(dims: Active3DRoomDims): ExperimentalWorld3DHandle {
  const f = createExperimentalPbrFactory();
  const group = new THREE.Group();
  group.name = 'exp_streetside_corner_cafe';

  const hw = dims.halfW;
  const hd = dims.halfD;

  // PBR Materials
  const stuccoCream = f.std('#F3E6D0', { roughness: 0.78 });
  const limestone = f.std('#D6C7B2', { roughness: 0.72 });
  const timberDeck = f.std('#8F5A34', { roughness: 0.56, metalness: 0.06 });
  const timberDark = f.std('#5C371E', { roughness: 0.62 });
  const awningRed = f.std('#C44536', { roughness: 0.8 });
  const awningCream = f.std('#FFF6E5', { roughness: 0.82 });
  const wroughtIron = f.std('#25272D', { roughness: 0.36, metalness: 0.76 });
  const brass = f.std('#D6A44A', { roughness: 0.28, metalness: 0.82 });
  const chrome = f.std('#E2E8F0', { roughness: 0.16, metalness: 0.92 });
  const cobblestone = f.std('#6E6A63', { roughness: 0.86 });
  const asphalt = f.std('#353942', { roughness: 0.88 });
  const foliageA = f.std('#3B7A4A', { roughness: 0.72 });
  const foliageB = f.std('#5DA063', { roughness: 0.7 });
  const terracotta = f.std('#B55A38', { roughness: 0.78 });
  const windowGlass = f.glass('#FDE68A', { opacity: 0.42, emissive: '#F59E0B', emissiveIntensity: 0.35 });
  const bulbGlow = f.emissive('#FFE29E', 2.0);

  // 1. European Street & Cobblestone Sidewalk Apron Outside Front/Right
  group.add(f.box(dims.width + 460, 14, 240, cobblestone, 0, -14, hd + 115, { cast: false }));
  group.add(f.box(dims.width + 640, 12, 220, asphalt, 0, -24, hd + 320, { cast: false }));
  // Curbstone trim
  group.add(f.box(dims.width + 460, 18, 22, limestone, 0, -11, hd + 215));

  // 2. Classic Parisian Corner Facade (Back Wall) with Tall Arched Bistro Windows
  const backZ = -hd;
  group.add(f.box(dims.width + 40, 540, 34, stuccoCream, 0, 270, backZ - 17));
  group.add(f.box(dims.width + 52, 34, 46, limestone, 0, 548, backZ - 16));
  group.add(f.box(dims.width + 46, 118, 38, timberDark, 0, 59, backZ - 15));

  // Three warm illuminated storefront window bays
  for (const wx of [-420, 0, 420]) {
    group.add(f.box(228, 236, 16, wroughtIron, wx, 250, backZ - 4));
    group.add(f.box(208, 216, 8, windowGlass, wx, 250, backZ - 2, { cast: false }));
    group.add(f.box(208, 10, 18, wroughtIron, wx, 250, backZ + 2));
    group.add(f.box(10, 216, 18, wroughtIron, wx, 250, backZ + 2));
  }

  // 3. Striped Canvas Café Awning Projecting Over Patio (Casts Crisp Sun Shadow!)
  const stripeCount = 12;
  const awningW = dims.width * 0.86;
  const stripeW = awningW / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const sx = -awningW * 0.5 + (i + 0.5) * stripeW;
    const mat = i % 2 === 0 ? awningRed : awningCream;
    group.add(f.box(stripeW - 1, 10, 215, mat, sx, 382, backZ + 96, { rotX: 0.28 }));
    // Scalloped front valance flap
    group.add(f.box(stripeW - 2, 30, 6, mat, sx, 338, backZ + 196));
  }

  // 4. Grounded Playable Raised Stepped Timber Indoor Dining Deck (Back-Left)
  const expTopo = getExperimentalWorldTopology(
    'streetside',
    dims.leftX,
    dims.rightX,
    dims.topY,
    dims.botY
  );
  for (const tier of expTopo.tiers) {
    group.add(
      buildGroundedTierMesh(f, {
        tier,
        deckMat: timberDeck,
        sideMat: timberDark,
        railMat: brass,
        stepAccentMat: bulbGlow,
      })
    );
  }

  // 5. Open Sidewalk Barista Espresso Bar Counter (Matched 1:1 with floorTopology obstacle)
  const barObs = expTopo.obstacles[0];
  const [barCx, , barZ] = canonToWorld3D(
    (barObs.left + barObs.right) * 0.5,
    (barObs.top + barObs.bottom) * 0.5,
    0
  );
  const barX = barCx + 18;
  group.add(f.box(78, 66, 260, timberDark, barX, 33, barZ));
  group.add(f.box(92, 10, 272, limestone, barX - 4, 70, barZ));
  // Chrome twin-group espresso machine
  group.add(f.box(46, 34, 62, chrome, barX + 6, 92, barZ - 42));
  group.add(f.cyl(10, 10, 14, 12, brass, barX - 10, 96, barZ - 54));
  group.add(f.cyl(10, 10, 14, 12, brass, barX - 10, 96, barZ - 30));
  // Three high barista stools along outer bar face
  for (const sz of [barZ - 85, barZ, barZ + 85]) {
    group.add(f.cyl(4, 5, 42, 8, wroughtIron, barX - 66, 21, sz));
    group.add(f.cyl(18, 16, 8, 14, timberDeck, barX - 66, 44, sz));
  }

  // 6. Wrought-Iron Street Lamps, Potted Olive Trees & Draped Festoon Bulbs
  const lampPositions: Array<[number, number]> = [
    [-hw - 26, hd + 34],
    [hw + 26, hd + 34],
    [-hw - 26, -hd * 0.2],
    [hw + 26, -hd * 0.2],
  ];
  for (const [lx, lz] of lampPositions) {
    group.add(f.cyl(6, 12, 260, 10, wroughtIron, lx, 130, lz));
    group.add(f.cyl(22, 14, 34, 8, windowGlass, lx, 272, lz));
    group.add(f.sphere(13, bulbGlow, lx, 272, lz));
    group.add(f.cyl(4, 26, 18, 8, wroughtIron, lx, 296, lz));
  }

  // Potted olive/citrus trees at sidewalk corners casting soft foliage shadows
  for (const [tx, tz] of [
    [-hw + 52, hd + 18],
    [hw - 52, hd + 18],
    [-hw - 58, 120],
  ] as Array<[number, number]>) {
    group.add(f.cyl(28, 20, 44, 12, terracotta, tx, 22, tz));
    group.add(f.cyl(7, 10, 118, 8, timberDark, tx, 95, tz));
    group.add(f.sphere(52, foliageA, tx, 175, tz, { cast: true, scale: [1.15, 0.85, 1.1] }));
    group.add(f.sphere(38, foliageB, tx + 22, 198, tz - 14, { cast: true }));
    group.add(f.sphere(34, foliageB, tx - 24, 186, tz + 16, { cast: true }));
  }

  // Draped warm festoon string lights spanning between front street lamps
  const bulbMeshes: THREE.Mesh[] = [];
  const bulbCount = 14;
  for (let i = 0; i <= bulbCount; i++) {
    const t = i / bulbCount;
    const bx = -hw + t * dims.width;
    const sag = Math.sin(t * Math.PI) * 34;
    const bulb = f.sphere(7.5, bulbGlow, bx, 268 - sag, hd + 28);
    group.add(bulb);
    bulbMeshes.push(bulb);
  }

  const update = (elapsedSec: number, isOutage: boolean) => {
    bulbGlow.emissiveIntensity = isOutage ? 0.18 : 1.9 + Math.sin(elapsedSec * 2.4) * 0.18;
    bulbMeshes.forEach((b, idx) => {
      b.position.y += Math.sin(elapsedSec * 1.6 + idx * 0.5) * 0.04;
    });
  };

  return {
    group,
    update,
    dispose: () => {
      f.dispose();
      group.clear();
    },
  };
}
