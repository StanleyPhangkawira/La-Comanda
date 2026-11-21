import * as THREE from 'three';
import { getExperimentalWorldTopology } from '../../../engine/floorTopology';
import { Active3DRoomDims, canonToWorld3D } from '../world1CameraMath';
import {
  createExperimentalPbrFactory,
  ExperimentalWorld3DHandle,
} from './experimentalPbrMaterials';
import { buildGroundedTierMesh } from './expTierBuilder';

/**
 * Experimental 3D World 5 — Futuristic Orbital Atrium (`futuristic`)
 * Sculptural white-ceramic & brushed-titanium zero-g conservatory:
 * - Panoramic geodesic sky-dome ribbing framing a glowing deep-space nebula backdrop
 * - Sweeping curved floating mezzanine walkway along the back with frameless glass rails
 * - Central luminous holographic atrium tree sculpture with orbiting plasma rings
 * - Sleek circular floating lounge pods with cyan underglow on the outer wings
 * - Cool cyan architectural light strips paired with warm botanical spot highlights
 */
export function buildExpFuturisticWorld3D(dims: Active3DRoomDims): ExperimentalWorld3DHandle {
  const f = createExperimentalPbrFactory();
  const group = new THREE.Group();
  group.name = 'exp_futuristic_orbital_atrium';

  const hw = dims.halfW;
  const hd = dims.halfD;

  // PBR Materials
  const ceramicWhite = f.std('#EEF4FA', { roughness: 0.26, metalness: 0.08 });
  const titanium = f.std('#94A3B8', { roughness: 0.22, metalness: 0.86 });
  const titaniumDark = f.std('#334155', { roughness: 0.32, metalness: 0.78 });
  const deepSpace = f.std('#091026', {
    roughness: 0.9,
    metalness: 0.05,
    emissive: '#1E1B4B',
    emissiveIntensity: 0.65,
  });
  const domeGlass = f.glass('#BAE6FD', { opacity: 0.2, emissive: '#38BDF8', emissiveIntensity: 0.14 });
  const cyanStrip = f.emissive('#38BDF8', 2.2);
  const holoViolet = f.emissive('#A78BFA', 1.9, 0.85);
  const bioEmerald = f.emissive('#34D399', 1.75);
  const warmSpot = f.emissive('#FDE68A', 1.6);

  // 1. Deep-Space Nebula Panoramic Backdrop & Geodesic Titanium Sky-Dome Ribs
  const backZ = -hd;
  group.add(f.box(dims.width + 260, 700, 18, deepSpace, 0, 350, backZ - 135, { cast: false }));
  // Starfield specks on backdrop
  for (let i = 0; i < 28; i++) {
    const sx = -hw - 80 + ((i * 197) % (dims.width + 160));
    const sy = 150 + ((i * 113) % 490);
    group.add(f.sphere(3 + (i % 3), i % 3 === 0 ? cyanStrip : warmSpot, sx, sy, backZ - 122));
  }

  // Sweeping geodesic ceramic/titanium dome arches overhead
  const archCount = 6;
  for (let i = 0; i < archCount; i++) {
    const t = i / (archCount - 1);
    const rx = -hw * 0.86 + t * dims.width * 0.86;
    const archGeo = f.trackGeo(new THREE.TorusGeometry(320, 10, 10, 28, Math.PI * 0.56));
    const arch = new THREE.Mesh(archGeo, i % 2 === 0 ? ceramicWhite : titanium);
    arch.position.set(rx, 460, backZ + 205);
    arch.rotation.y = Math.PI * 0.5;
    arch.rotation.z = Math.PI * 0.46;
    arch.castShadow = true;
    group.add(arch);
  }
  const glassCanopy = new THREE.Mesh(
    f.trackGeo(new THREE.CylinderGeometry(312, 312, dims.width * 0.9, 24, 1, true, 0.02, Math.PI * 0.5)),
    domeGlass
  );
  glassCanopy.rotation.z = Math.PI * 0.5;
  glassCanopy.position.set(0, 460, backZ + 205);
  group.add(glassCanopy);

  // 2. Grounded Playable Elevated Ceramic Orbital Mezzanine Terrace + Dual Ramps
  const expTopo = getExperimentalWorldTopology(
    'futuristic',
    dims.leftX,
    dims.rightX,
    dims.topY,
    dims.botY
  );
  const mezzTier = expTopo.tiers[0];
  group.add(
    buildGroundedTierMesh(f, {
      tier: mezzTier,
      deckMat: ceramicWhite,
      sideMat: titaniumDark,
      railMat: titanium,
      stepAccentMat: cyanStrip,
      railHeight: 32,
    })
  );

  // 3. Luminous Holographic Atrium Tree Sculpture on Mezzanine Corner Plinth (Matched 1:1 with floorTopology obstacle)
  const treeObs = expTopo.obstacles[0];
  const [treeBaseX, , treeBaseZ] = canonToWorld3D(
    (treeObs.left + treeObs.right) * 0.5,
    (treeObs.top + treeObs.bottom) * 0.5,
    0
  );
  const treeGroup = new THREE.Group();
  treeGroup.position.set(treeBaseX, mezzTier.elevation, treeBaseZ);
  treeGroup.add(f.cyl(42, 48, 18, 20, ceramicWhite, 0, 9, 0));
  treeGroup.add(f.cyl(46, 46, 4, 20, cyanStrip, 0, 20, 0, { cast: false }));
  treeGroup.add(f.cyl(10, 16, 110, 12, titanium, 0, 70, 0));
  // Holographic canopy cluster
  treeGroup.add(f.sphere(50, bioEmerald, 0, 142, 0, { scale: [1.35, 0.85, 1.15] }));
  treeGroup.add(f.sphere(34, cyanStrip, -38, 128, 12));
  treeGroup.add(f.sphere(32, holoViolet, 40, 136, -8));

  const ringA = new THREE.Mesh(f.trackGeo(new THREE.TorusGeometry(74, 3.2, 8, 36)), cyanStrip);
  ringA.position.set(0, 138, 0);
  ringA.rotation.x = Math.PI * 0.38;
  const ringB = new THREE.Mesh(f.trackGeo(new THREE.TorusGeometry(88, 2.8, 8, 36)), holoViolet);
  ringB.position.set(0, 138, 0);
  ringB.rotation.x = -Math.PI * 0.34;
  treeGroup.add(ringA, ringB);
  group.add(treeGroup);

  // 4. Grounded Perimeter Ceramic Balcony Alcoves (Connected directly to room edge, no floating gaps)
  const pods: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const px = side * (hw + 32);
    const pz = side < 0 ? 75 : -45;
    const pod = new THREE.Group();
    pod.position.set(px, 10, pz);
    pod.add(f.cyl(64, 56, 22, 24, ceramicWhite, 0, 0, 0));
    pod.add(f.cyl(60, 60, 4, 24, cyanStrip, 0, -10, 0, { cast: false }));
    pod.add(f.cyl(26, 20, 28, 16, titaniumDark, 0, 24, 0));
    pod.add(f.sphere(8, warmSpot, 0, 46, 0));
    group.add(f.box(46, 14, 72, titanium, side * (hw + 8), 8, pz));
    group.add(pod);
    pods.push(pod);
  }

  // 5. Sleek Perimeter Ceramic Curbs with Integrated Cyan Floor Rim Strips
  for (const side of [-1, 1] as const) {
    group.add(f.box(18, 28, dims.depth, ceramicWhite, side * (hw + 9), 14, 0));
    group.add(f.box(6, 5, dims.depth - 20, cyanStrip, side * (hw - 2), 4, 0, { cast: false }));
  }

  const update = (elapsedSec: number, isOutage: boolean) => {
    ringA.rotation.z = elapsedSec * 0.7;
    ringB.rotation.z = -elapsedSec * 0.52;
    ringB.rotation.y = elapsedSec * 0.3;
    pods.forEach((p, idx) => {
      p.position.y = 10 + Math.sin(elapsedSec * 1.4 + idx * Math.PI) * 1.5;
    });
    const mult = isOutage ? 0.16 : 1;
    cyanStrip.emissiveIntensity = (2.1 + Math.sin(elapsedSec * 2.2) * 0.2) * mult;
    holoViolet.emissiveIntensity = 1.85 * mult;
    bioEmerald.emissiveIntensity = 1.7 * mult;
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
