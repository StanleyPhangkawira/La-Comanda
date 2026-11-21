import * as THREE from 'three';
import { Active3DRoomDims } from '../world1CameraMath';
import {
  createExperimentalPbrFactory,
  ExperimentalWorld3DHandle,
} from './experimentalPbrMaterials';

/**
 * Experimental 3D World 1 — Aquatic Observatory Lounge (`underwater`)
 * Original multi-zone submarine dome architecture:
 * - Curved vaulted brass-ribbed ocean glass roof & illuminated coral skylight bays
 * - Animated gliding manta ray, whale shark & tropical fish silhouettes beyond the glass
 * - Freestanding curved acrylic sea-turtle aquarium tank with coral & kelp on front-left
 * - Sunken side coral viewing galleries bordered by curved brass railings
 * - Intimate cushioned submarine booths along the left & right side walls + raised kitchen ramp
 * - Glowing glass bubble pendants & golden scalloped shell wall sconces
 */
export function buildExpAquaticWorld3D(dims: Active3DRoomDims): ExperimentalWorld3DHandle {
  const f = createExperimentalPbrFactory();
  const group = new THREE.Group();
  group.name = 'exp_aquatic_observatory';

  const hw = dims.halfW;
  const hd = dims.halfD;

  // PBR Materials
  const hullNavy = f.std('#0A3652', { roughness: 0.52, metalness: 0.25 });
  const hullDeep = f.std('#06243A', { roughness: 0.6, metalness: 0.22 });
  const brass = f.std('#C99A48', { roughness: 0.28, metalness: 0.82 });
  const brassDark = f.std('#8F6626', { roughness: 0.36, metalness: 0.74 });
  const oceanGlow = f.std('#0E7490', {
    roughness: 0.2,
    metalness: 0.05,
    emissive: '#22D3EE',
    emissiveIntensity: 0.55,
  });
  const reefTeal = f.std('#0D4A63', { roughness: 0.72, metalness: 0.08 });
  const glassDome = f.glass('#7CE8F8', { opacity: 0.28, emissive: '#38BDF8', emissiveIntensity: 0.22 });
  const tankWater = f.glass('#38BDF8', { opacity: 0.38, emissive: '#22D3EE', emissiveIntensity: 0.28 });
  const coralPink = f.std('#F472B6', { roughness: 0.78 });
  const coralAmber = f.std('#FB923C', { roughness: 0.74 });
  const kelpGreen = f.std('#16A34A', { roughness: 0.68 });
  const boothTeal = f.std('#16657A', { roughness: 0.76 });
  const timber = f.std('#784A2F', { roughness: 0.55, metalness: 0.08 });
  const rampBrown = f.std('#5C3B28', { roughness: 0.65 });
  const bulbGlow = f.emissive('#FFF3C4', 1.8);
  const causticGlow = f.emissive('#7CE8F8', 1.1, 0.55);

  // 1. Deep Ocean Backdrop Curved Hull & Vaulted Glass Skylight Bays (Back Wall)
  const backZ = -hd;
  group.add(f.box(dims.width + 80, 175, 28, hullNavy, 0, 88, backZ - 14));
  group.add(f.box(dims.width + 90, 18, 36, brass, 0, 180, backZ - 12));

  // Panoramic illuminated underwater backdrop panel behind the glass arch
  const seaWall = f.box(dims.width + 40, 620, 18, oceanGlow, 0, 495, backZ - 108, { cast: false });
  group.add(seaWall);

  // Curved vaulted glass skylight roof arcs spanning back wall
  const archSpanW = dims.width * 0.76;
  const ribCount = 7;
  for (let i = 0; i < ribCount; i++) {
    const t = i / (ribCount - 1);
    const rx = -archSpanW * 0.5 + t * archSpanW;
    const ribGeo = f.trackGeo(new THREE.TorusGeometry(290, 13, 10, 26, Math.PI * 0.54));
    const rib = new THREE.Mesh(ribGeo, brass);
    rib.position.set(rx, 470, backZ + 185);
    rib.rotation.y = Math.PI * 0.5;
    rib.rotation.z = Math.PI * 0.48;
    rib.castShadow = true;
    group.add(rib);
  }

  // Translucent curved glass skylight shell
  const domeGeo = f.trackGeo(
    new THREE.CylinderGeometry(282, 282, archSpanW, 24, 1, true, Math.PI * 0.02, Math.PI * 0.5)
  );
  const domeMesh = new THREE.Mesh(domeGeo, glassDome);
  domeMesh.rotation.z = Math.PI * 0.5;
  domeMesh.position.set(0, 470, backZ + 185);
  group.add(domeMesh);

  // Horizontal brass mullion transom bars across skylight
  for (const ty of [340, 490, 635]) {
    const tz = backZ - 85 + (ty - 340) * 0.34;
    group.add(f.box(archSpanW + 24, 14, 14, brass, 0, ty, tz));
  }

  // Side Submarine Steel Bulkhead Walls + Giant Circular Porthole Windows
  for (const side of [-1, 1] as const) {
    const sx = side * (hw + 14);
    group.add(f.box(28, 720, dims.depth + 40, hullDeep, sx, 360, 0));
    group.add(f.box(36, 16, dims.depth + 48, brass, sx, 168, 0));

    // Giant round brass porthole looking into sunlit ocean reef
    const portZ = side === -1 ? -hd * 0.18 : -hd * 0.24;
    const ring = new THREE.Mesh(f.trackGeo(new THREE.TorusGeometry(135, 16, 12, 32)), brass);
    ring.position.set(side * (hw - 4), 355, portZ);
    ring.rotation.y = Math.PI * 0.5;
    ring.castShadow = true;
    group.add(ring);

    const disc = new THREE.Mesh(f.trackGeo(new THREE.CircleGeometry(126, 28)), oceanGlow);
    disc.position.set(side * (hw - 10), 355, portZ);
    disc.rotation.y = side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(disc);
  }

  // 2. Freestanding Curved Glass Sea-Turtle Aquarium Tank (Front-Left Focal Zone)
  const tankX = -hw + 225;
  const tankZ = hd - 205;
  const tankGroup = new THREE.Group();
  tankGroup.position.set(tankX, 0, tankZ);
  tankGroup.add(f.box(216, 22, 134, brassDark, 0, 11, 0));
  tankGroup.add(f.box(224, 10, 142, brass, 0, 24, 0));
  tankGroup.add(f.box(208, 124, 124, tankWater, 0, 88, 0, { cast: false }));
  tankGroup.add(f.box(222, 10, 140, brass, 0, 152, 0));
  // Reef & coral inside tank
  tankGroup.add(f.sphere(34, reefTeal, -44, 42, -16, { scale: [1.4, 0.7, 1.1] }));
  tankGroup.add(f.sphere(26, coralPink, -62, 62, -12, { scale: [1.0, 1.3, 0.9] }));
  tankGroup.add(f.sphere(22, coralAmber, 48, 54, 14, { scale: [1.1, 1.15, 0.9] }));
  for (let k = 0; k < 4; k++) {
    tankGroup.add(f.cyl(4, 7, 72 + k * 8, 7, kelpGreen, -84 + k * 14, 62, 26 - k * 12));
  }
  // Animated swimming turtles & fish inside tank
  const turtleA = new THREE.Group();
  turtleA.add(f.sphere(15, kelpGreen, 0, 0, 0, { scale: [1.3, 0.5, 1.0] }));
  turtleA.add(f.sphere(6, kelpGreen, 18, 2, 0));
  turtleA.position.set(-12, 112, 6);
  tankGroup.add(turtleA);

  const fishSchool: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const fish = f.sphere(7, i % 2 === 0 ? coralAmber : bulbGlow, -30 + i * 24, 86 + (i % 2) * 18, -8 + i * 6, {
      scale: [1.5, 0.75, 0.55],
    });
    tankGroup.add(fish);
    fishSchool.push(fish);
  }
  group.add(tankGroup);

  // 3. Sunken Coral Viewing Galleries + Curved Brass Balconies (Front-Left & Front-Right Wings)
  for (const side of [-1, 1] as const) {
    const gx = side * (hw - 195);
    const gz = hd + 44;
    // Lower coral gallery basin
    group.add(f.box(380, 18, 92, reefTeal, gx, -32, gz));
    group.add(f.box(370, 56, 86, tankWater, gx, -4, gz, { cast: false }));
    group.add(f.sphere(24, coralPink, gx - side * 80, -14, gz + 6));
    group.add(f.sphere(20, coralAmber, gx + side * 65, -16, gz - 4));
    // Curved brass balcony balustrade along room edge
    group.add(f.box(370, 8, 12, brass, gx, 46, hd - 6));
    for (let p = -160; p <= 160; p += 40) {
      group.add(f.cyl(4, 5, 46, 8, brassDark, gx + p, 23, hd - 6));
    }
  }

  // 4. Stepped Kitchen Pass Ramp (Back-Right) + Cushioned Alcove Side Booths (Left)
  const rampX = hw - 260;
  const rampZ = -hd + 195;
  for (let s = 0; s < 5; s++) {
    group.add(f.box(94, 14, 42, rampBrown, rampX, 7 + s * 6, rampZ + s * 38));
    group.add(f.box(98, 4, 6, brass, rampX, 15 + s * 6, rampZ + s * 38 + 18));
  }
  // Intimate side booth on left bulkhead
  const boothX = -hw + 76;
  const boothZ = -hd + 210;
  group.add(f.box(46, 52, 138, boothTeal, boothX - 18, 26, boothZ));
  group.add(f.box(58, 20, 134, boothTeal, boothX + 8, 12, boothZ));
  group.add(f.box(52, 10, 92, timber, boothX + 68, 42, boothZ));
  group.add(f.cyl(7, 11, 40, 10, brassDark, boothX + 68, 20, boothZ));

  // 5. Glowing Glass Bubble Pendants & Golden Shell Wall Sconces
  const glowingBulbs: THREE.MeshStandardMaterial[] = [bulbGlow, causticGlow];
  const pendantPositions: Array<[number, number, number]> = [
    [-380, 315, -hd + 115],
    [-330, 345, -hd + 125],
    [355, 315, -hd + 115],
    [405, 345, -hd + 125],
  ];
  for (const [px, py, pz] of pendantPositions) {
    group.add(f.cyl(2.2, 2.2, 195, 6, brass, px, py + 98, pz, { cast: false }));
    group.add(f.sphere(24, glassDome, px, py, pz));
    group.add(f.sphere(11, bulbGlow, px, py, pz));
  }
  for (const sz of [-150, 20, 175]) {
    group.add(f.sphere(16, brass, -hw + 14, 138, sz, { scale: [0.55, 1.1, 1.1] }));
    group.add(f.sphere(9, bulbGlow, -hw + 22, 144, sz));
  }

  // Overhead gliding ocean silhouettes (manta ray + whale shark)
  const manta = new THREE.Group();
  manta.add(f.sphere(34, hullDeep, 0, 0, 0, { scale: [2.2, 0.22, 1.1] }));
  manta.add(f.cyl(2, 6, 70, 6, hullDeep, -55, 0, 0, { rotZ: Math.PI * 0.5 }));
  manta.position.set(-160, 485, backZ - 48);
  group.add(manta);

  const shark = new THREE.Group();
  shark.add(f.sphere(30, hullNavy, 0, 0, 0, { scale: [2.8, 0.55, 0.65] }));
  shark.position.set(190, 520, backZ - 54);
  group.add(shark);

  const update = (elapsedSec: number, isOutage: boolean) => {
    // Gentle underwater marine motion
    manta.position.x = -140 + Math.sin(elapsedSec * 0.28) * 260;
    manta.position.y = 480 + Math.sin(elapsedSec * 0.75) * 18;
    shark.position.x = 180 + Math.cos(elapsedSec * 0.22) * 240;
    shark.position.y = 525 + Math.cos(elapsedSec * 0.65) * 14;
    turtleA.position.x = Math.sin(elapsedSec * 0.55) * 44;
    turtleA.rotation.y = Math.cos(elapsedSec * 0.55) >= 0 ? 0 : Math.PI;
    fishSchool.forEach((fish, idx) => {
      fish.position.x = Math.sin(elapsedSec * (0.9 + idx * 0.15) + idx * 1.4) * 58;
      fish.position.y = 78 + Math.sin(elapsedSec * 1.8 + idx) * 12;
    });
    glowingBulbs.forEach((mat) => {
      mat.emissiveIntensity = isOutage ? 0.22 : 1.5 + Math.sin(elapsedSec * 2.1) * 0.16;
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
