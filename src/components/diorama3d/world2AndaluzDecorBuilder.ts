import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

export interface World2AndaluzDecorHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isDecorUpgraded: boolean) => void;
  dispose: () => void;
}

/**
 * Builds World 2 (Patio Andaluz Courtyard) x17+ (`isDecorUpgraded`) focal decorations
 * sized cleanly for the open-sky 264-unit whitewashed courtyard walls:
 * - Bay 2 (Center-Left): 2-Tier Sculpted Azulejo Wall Fountain with animated water
 * - Bay 3 (Center-Right): Twin-Arch Open Garden Loggia with limestone column & iron railing
 * - Cascading magenta bougainvillea vines over the terracotta roof eaves & pergola
 * - Hanging Cordoban cobalt wall pots (macetas azules) & potted Seville orange trees
 */
export function buildWorld2AndaluzDecorX17(params: {
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH: number;
  usePbr: boolean;
}): World2AndaluzDecorHandle {
  const { leftX, rightX, backZ, frontZ, wallH, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world2_andaluz_decor_x17';

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const makeMat = (hex: string, roughness = 0.56, metalness = 0.04) =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity: 0.45,
          })
        : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) })
    );

  const stuccoMat = makeMat('#FBF6EE', 0.84, 0.02);
  const limestoneMat = makeMat('#E6D6BC', 0.72, 0.02);
  const azulejoBlueMat = makeMat('#1E4E9C', 0.24, 0.05);
  const creamTileMat = makeMat('#FAF5EA', 0.28, 0.04);
  const brassMat = makeMat('#E5B248', 0.26, 0.64);
  const ironMat = makeMat('#24201E', 0.36, 0.58);
  const cobaltPotMat = makeMat('#2258B8', 0.26, 0.06);
  const terraPotMat = makeMat('#D66D3C', 0.48, 0.03);
  const trunkMat = makeMat('#6E4228', 0.62, 0.03);
  const leafDarkMat = makeMat('#2B6B24', 0.5, 0.02);
  const leafBrightMat = makeMat('#4D9B36', 0.46, 0.02);
  const bougA = makeMat('#E11D74', 0.46, 0.02);
  const bougB = makeMat('#F43F8E', 0.44, 0.02);
  const orangeMat = makeMat('#F97316', 0.34, 0.04);
  const skyMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#9AD8FA') }));
  const waterMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#38BDF8'),
          emissive: new THREE.Color('#0EA5E9'),
          emissiveIntensity: 0.3,
          roughness: 0.12,
          metalness: 0.08,
          transparent: true,
          opacity: 0.9,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#38BDF8'),
          transparent: true,
          opacity: 0.9,
        })
  );

  const roomW = Math.max(120, rightX - leftX);
  const roomD = Math.max(120, frontZ - backZ);

  // =========================================================================
  // 1. BAY 2 (Center-Left): 2-TIER AZULEJO COURTYARD FOUNTAIN
  // =========================================================================
  const fountainX = leftX + roomW * 0.3;
  const fountainGrp = new THREE.Group();
  fountainGrp.position.set(fountainX, 0, backZ + 10);

  // Arched limestone surround + cobalt/cream azulejo niche
  const fBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(92, 138, 14)), creamTileMat);
  fBack.position.set(0, 74, 0);
  fountainGrp.add(fBack);
  const fArchStone = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(46, 8.5, 8, 18, Math.PI)),
    limestoneMat
  );
  fArchStone.position.set(0, 142, 4);
  fountainGrp.add(fArchStone);
  const fInlay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(72, 112, 4)), azulejoBlueMat);
  fInlay.position.set(0, 82, 7.5);
  fountainGrp.add(fInlay);

  // Upper sculpted shell bowl
  const upperBowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(24, 14, 14, 14, 1, false, -Math.PI / 2, Math.PI)),
    limestoneMat
  );
  upperBowl.position.set(0, 76, 12);
  fountainGrp.add(upperBowl);

  // Lower semicircular turquoise water basin
  const basinOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(48, 42, 32, 16, 1, false, -Math.PI / 2, Math.PI)),
    limestoneMat
  );
  basinOuter.position.set(0, 16, 8);
  fountainGrp.add(basinOuter);
  const basinRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(46, 4.5, 6, 16, Math.PI)),
    azulejoBlueMat
  );
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.set(0, 32, 8);
  fountainGrp.add(basinRim);

  const waterSurface = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(42, 16, 0, Math.PI)),
    waterMat
  );
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(0, 29, 8);
  waterSurface.userData.noMerge = true;
  fountainGrp.add(waterSurface);

  // Brass spout + 2-tier shimmering water stream
  const spout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 4.8, 14, 8)), brassMat);
  spout.rotation.x = Math.PI / 2;
  spout.position.set(0, 114, 14);
  fountainGrp.add(spout);

  const waterStream = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.0, 5.2, 84, 8)), waterMat);
  waterStream.position.set(0, 72, 22);
  waterStream.userData.noMerge = true;
  fountainGrp.add(waterStream);
  group.add(fountainGrp);

  // =========================================================================
  // 2. BAY 3 (Center-Right): TWIN-ARCH OPEN GARDEN LOGGIA / VERANDA
  // =========================================================================
  const loggiaX = leftX + roomW * 0.6;
  const loggiaGrp = new THREE.Group();
  loggiaGrp.position.set(loggiaX, 0, backZ + 4);

  // Wrought-iron balcony railing across the pierced open loggia opening (outer sky & hills visible behind!)
  const railTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(236, 5, 5)), ironMat);
  railTop.position.set(0, 96, 4);
  loggiaGrp.add(railTop);
  const railBarGeo = trackGeo(new THREE.BoxGeometry(3, 44, 3));
  for (let rx = -108; rx <= 108; rx += 18) {
    const bar = new THREE.Mesh(railBarGeo, ironMat);
    bar.position.set(rx, 74, 4);
    loggiaGrp.add(bar);
  }

  // Three limestone columns (left, center, right) + twin whitewashed arches
  const colGeo = trackGeo(new THREE.CylinderGeometry(9, 10, 156, 10));
  const capGeo = trackGeo(new THREE.BoxGeometry(24, 10, 22));
  ([-118, 0, 118] as const).forEach((cx) => {
    const col = new THREE.Mesh(colGeo, limestoneMat);
    col.position.set(cx, 82, 8);
    loggiaGrp.add(col);
    const cap = new THREE.Mesh(capGeo, limestoneMat);
    cap.position.set(cx, 160, 8);
    loggiaGrp.add(cap);
  });
  const twinArchGeo = trackGeo(new THREE.TorusGeometry(59, 11, 8, 18, Math.PI));
  ([-59, 59] as const).forEach((ax) => {
    const arch = new THREE.Mesh(twinArchGeo, stuccoMat);
    arch.position.set(ax, 162, 8);
    loggiaGrp.add(arch);
  });
  group.add(loggiaGrp);

  // =========================================================================
  // 3. CASCADING MAGENTA BOUGAINVILLEA VINES OVER PARAPETS & EAVES
  // =========================================================================
  const leafClusterGeo = trackGeo(new THREE.DodecahedronGeometry(15, 0));
  const flowerClusterGeo = trackGeo(new THREE.DodecahedronGeometry(8.5, 0));
  const addBougainvillea = (x: number, y: number, z: number, count: number, axis: 'x' | 'z') => {
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1) - 0.5;
      const droop = Math.sin((i * 1.65) % Math.PI) * 26;
      const px = axis === 'x' ? x + t * count * 22 : x;
      const pz = axis === 'z' ? z + t * count * 22 : z;
      const py = y - droop;
      const leaf = new THREE.Mesh(leafClusterGeo, i % 2 === 0 ? leafDarkMat : leafBrightMat);
      leaf.position.set(px, py, pz);
      group.add(leaf);
      const bloom = new THREE.Mesh(flowerClusterGeo, i % 2 === 0 ? bougA : bougB);
      bloom.position.set(px + (i % 2 === 0 ? 7 : -6), py - 4, pz + (axis === 'x' ? 9 : 0));
      group.add(bloom);
    }
  };
  addBougainvillea(leftX + 18, wallH - 12, backZ + roomD * 0.2, 6, 'z');
  addBougainvillea(leftX + 18, wallH - 14, backZ + roomD * 0.76, 5, 'z');
  addBougainvillea(leftX + roomW * 0.16, wallH - 8, backZ + 16, 7, 'x');
  addBougainvillea(rightX - 18, wallH - 12, backZ + roomD * 0.72, 5, 'z');

  // =========================================================================
  // 4. HANGING COBALT WALL POTS (MACETAS AZULES) & SEVILLE ORANGE TREES
  // =========================================================================
  const wallPotGeo = trackGeo(new THREE.CylinderGeometry(10.5, 7, 15, 10));
  const addWallPot = (x: number, y: number, z: number) => {
    const pot = new THREE.Mesh(wallPotGeo, cobaltPotMat);
    pot.position.set(x, y, z);
    group.add(pot);
    const foliage = new THREE.Mesh(flowerClusterGeo, leafBrightMat);
    foliage.scale.set(1.2, 0.85, 1.2);
    foliage.position.set(x, y + 10, z);
    group.add(foliage);
    const bloom = new THREE.Mesh(flowerClusterGeo, bougB);
    bloom.scale.setScalar(0.75);
    bloom.position.set(x, y + 15, z + 3);
    group.add(bloom);
  };
  addWallPot(leftX + 14, 158, backZ + roomD * 0.14);
  addWallPot(leftX + 14, 154, backZ + roomD * 0.74);
  addWallPot(fountainX - 72, 168, backZ + 14);
  addWallPot(fountainX + 72, 168, backZ + 14);
  addWallPot(rightX - 14, 158, backZ + roomD * 0.64);
  addWallPot(rightX - 14, 152, backZ + roomD * 0.8);

  const urnGeo = trackGeo(new THREE.CylinderGeometry(18, 12, 28, 12));
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(4, 5.2, 32, 8));
  const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(25, 1));
  const orangeGeo = trackGeo(new THREE.SphereGeometry(3.8, 6, 6));
  const addOrangeTree = (x: number, z: number) => {
    const urn = new THREE.Mesh(urnGeo, terraPotMat);
    urn.position.set(x, 14, z);
    group.add(urn);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, 40, z);
    group.add(trunk);
    const canopy = new THREE.Mesh(canopyGeo, leafDarkMat);
    canopy.position.set(x, 70, z);
    group.add(canopy);
    for (let o = 0; o < 6; o++) {
      const ang = (o / 6) * Math.PI * 2;
      const fruit = new THREE.Mesh(orangeGeo, orangeMat);
      fruit.position.set(x + Math.cos(ang) * 20, 64 + (o % 3) * 8, z + Math.sin(ang) * 20);
      group.add(fruit);
    }
  };
  addOrangeTree(leftX + roomW * 0.22, backZ + 44);
  addOrangeTree(loggiaX + 138, backZ + 44);
  addOrangeTree(leftX + 46, frontZ - 46);

  // Front-right courtyard entry stub wall + terracotta flower box + potted plants (matching reference)
  const stubWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(96, 72, 22)), stuccoMat);
  stubWall.position.set(rightX - 160, 36, frontZ - 11);
  group.add(stubWall);
  const stubBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(78, 18, 22)), terraPotMat);
  stubBox.position.set(rightX - 160, 78, frontZ - 11);
  group.add(stubBox);
  const stubFoliage = new THREE.Mesh(leafClusterGeo, leafBrightMat);
  stubFoliage.scale.set(1.5, 0.7, 0.8);
  stubFoliage.position.set(rightX - 160, 92, frontZ - 11);
  group.add(stubFoliage);
  const frontPlantUrn = new THREE.Mesh(urnGeo, terraPotMat);
  frontPlantUrn.position.set(rightX - 245, 14, frontZ - 42);
  group.add(frontPlantUrn);
  const frontPlantCrown = new THREE.Mesh(canopyGeo, leafBrightMat);
  frontPlantCrown.scale.set(0.95, 0.75, 0.95);
  frontPlantCrown.position.set(rightX - 245, 42, frontZ - 42);
  group.add(frontPlantCrown);

  mergeStaticMeshesByMaterial(group, trackGeo);

  const update = (elapsedSec: number, _isDecorUpgraded: boolean) => {
    group.visible = true;
    const shimmer = 0.92 + Math.sin(elapsedSec * 9.5) * 0.1;
    waterStream.scale.set(shimmer, 1, shimmer);
    waterSurface.position.y = 29 + Math.sin(elapsedSec * 4.2) * 0.6;
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    group.clear();
  };

  return { group, update, dispose };
}
