import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { enablePbrShadowsOnSubtree } from './worlds36DecorShared';

export interface World36ExteriorHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

export type World36ExteriorKind = 'clockwork' | 'market' | 'coastal' | 'studio';

/**
 * Builds a rich, full-frame 3D exterior surrounding environment outside the room perimeter
 * (`leftX`, `rightX`, `backZ`, `frontZ`) so the bird's-eye camera, ultrawide viewports,
 * and 3D orbit / first-person views NEVER see blank blue void edges.
 *
 * - `clockwork` (W3): Madrid Belle Époque sandstone boulevard, manicured courtyard cypresses,
 *   wrought-iron streetlamps, and warm Haussmann limestone facades wrapping the exterior.
 * - `market` (W4): Sunlit Barcelona cobblestone market rambla, striped awnings, terracotta
 *   planters, and warm ochre/terracotta Catalan facades outside the archways.
 * - `coastal` (W5): Full 3D Mediterranean beachfront — wide golden sandy beach wrapping the
 *   terrace, animated shimmering turquoise ocean stretching to the horizon with gently moving
 *   white surf foam lines, rocky coastal headlands, 3D palm groves, beach umbrellas, sailboats,
 *   and flanking whitewashed terracotta-roofed coastal villa wings.
 * - `studio` (W6): Sunlit Madrid urban loft courtyard & cobblestone street, neighboring warm
 *   brick warehouse facades, rooftop greenery, and glowing streetlamps.
 */
export function buildWorld36ExteriorSurround(params: {
  kind: World36ExteriorKind;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH: number;
  usePbr: boolean;
}): World36ExteriorHandle {
  const { kind, leftX, rightX, backZ, frontZ, wallH, usePbr } = params;
  const group = new THREE.Group();
  group.name = `world36_exterior_${kind}`;
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const animatedWaves: Array<{ mesh: THREE.Mesh; baseZ: number; phase: number }> = [];
  const animatedBoats: Array<{ grp: THREE.Group; baseX: number; baseY: number; phase: number }> =
    [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const makeMat = (hex: string, roughness = 0.72, metalness = 0.04, envMapIntensity = 0.48) =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity,
          })
        : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) })
    );

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const centerX = (leftX + rightX) * 0.5;
  const centerZ = (backZ + frontZ) * 0.5;

  if (kind === 'coastal') {
    // =========================================================================
    // WORLD 5: FULL 3D MEDITERRANEAN BEACHFRONT & OCEAN HORIZON (ZERO VOID!)
    // =========================================================================
    const sandMat = makeMat('#F2DCAA', 0.86, 0.01, 0.36);
    const wetSandMat = makeMat('#DFC086', 0.62, 0.04, 0.52);
    const shallowSeaMat = makeMat('#22D3EE', 0.18, 0.14, 1.15);
    const deepSeaMat = makeMat('#0284C7', 0.2, 0.16, 1.1);
    const foamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf0fdff,
        transparent: true,
        opacity: 0.82,
      })
    );
    const rockMat = makeMat('#B49A78', 0.88, 0.02, 0.34);
    const hillGreenMat = makeMat('#4D8B46', 0.84, 0.01, 0.35);
    const stuccoMat = makeMat('#FAF5EB', 0.82, 0.01, 0.44);
    const terracottaMat = makeMat('#C85E36', 0.66, 0.04, 0.52);
    const woodDeckMat = makeMat('#B88B5A', 0.7, 0.02, 0.45);
    const umbrellaRedMat = makeMat('#E11D48', 0.62, 0.02, 0.45);
    const umbrellaBlueMat = makeMat('#0284C7', 0.62, 0.02, 0.45);
    const umbrellaCreamMat = makeMat('#FFFBEB', 0.65, 0.02, 0.45);
    const trunkMat = makeMat('#8C6239', 0.8, 0.02, 0.4);
    const palmLeafMat = makeMat('#3B8C40', 0.72, 0.02, 0.44);

    // 1. Massive sunlit sandy beach surrounding left, right, back, and front exterior
    const beachGround = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(roomW + 3400, roomD + 1600)),
      sandMat
    );
    beachGround.rotation.x = -Math.PI * 0.5;
    beachGround.position.set(centerX, -14, centerZ + 120);
    staticGroup.add(beachGround);

    // Wet sand shoreline strip behind the back terrace
    const wetShore = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(roomW + 3400, 140)),
      wetSandMat
    );
    wetShore.rotation.x = -Math.PI * 0.5;
    wetShore.position.set(centerX, -12, backZ - 260);
    staticGroup.add(wetShore);

    // 2. Vast sparkling turquoise shallow & deep ocean stretching far past the horizon
    const shallowOcean = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(roomW + 4200, 720)),
      shallowSeaMat
    );
    shallowOcean.rotation.x = -Math.PI * 0.5;
    shallowOcean.position.set(centerX, -10, backZ - 640);
    staticGroup.add(shallowOcean);

    const deepOcean = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(roomW + 4800, 1800)),
      deepSeaMat
    );
    deepOcean.rotation.x = -Math.PI * 0.5;
    deepOcean.position.set(centerX, -10.5, backZ - 1650);
    staticGroup.add(deepOcean);

    // Animated white surf foam bands rolling gently toward the beach
    [-310, -410, -540].forEach((dz, idx) => {
      const foam = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(roomW + 3200, 18 + idx * 4)),
        foamMat
      );
      foam.rotation.x = -Math.PI * 0.5;
      foam.position.set(centerX, -8.5, backZ + dz);
      group.add(foam);
      animatedWaves.push({ mesh: foam, baseZ: backZ + dz, phase: idx * 1.6 });
    });

    // 3. Flanking sunlit coastal Spanish villa wings & boardwalks on the far left & right
    //    so the side edges of the bird's-eye screen are filled with Mediterranean charm!
    const leftDeck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(560, 12, roomD + 220)),
      woodDeckMat
    );
    leftDeck.position.set(leftX - 285, -8, centerZ + 40);
    staticGroup.add(leftDeck);

    // Clean sunlit whitewashed Mediterranean garden wall & umbrella deck outside the left villa (zero roof overlap!)
    const leftGardenWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(28, 72, roomD + 140)),
      stuccoMat
    );
    leftGardenWall.position.set(leftX - 360, 26, centerZ + 20);
    staticGroup.add(leftGardenWall);

    const leftWallCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(36, 8, roomD + 146)),
      terracottaMat
    );
    leftWallCap.position.set(leftX - 360, 64, centerZ + 20);
    staticGroup.add(leftWallCap);

    [backZ + 120, centerZ + 60, frontZ - 120].forEach((uz, idx) => {
      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 92, 6)),
        woodDeckMat
      );
      pole.position.set(leftX - 185, 34, uz);
      const canopy = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(52, 22, 8)),
        idx % 2 === 0 ? umbrellaBlueMat : umbrellaCreamMat
      );
      canopy.position.set(leftX - 185, 82, uz);
      staticGroup.add(pole, canopy);
    });

    // Right-side sandy beach lounge with colorful umbrellas & wooden coastal boardwalk
    const rightBoardwalk = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(520, 10, roomD + 240)),
      woodDeckMat
    );
    rightBoardwalk.position.set(rightX + 265, -9, centerZ + 40);
    staticGroup.add(rightBoardwalk);

    const umbrellaSpecs = [
      { x: rightX + 185, z: backZ + 110, mat: umbrellaBlueMat },
      { x: rightX + 245, z: centerZ + 40, mat: umbrellaRedMat },
      { x: rightX + 195, z: frontZ - 110, mat: umbrellaCreamMat },
      { x: leftX + roomW * 0.18, z: backZ - 125, mat: umbrellaBlueMat },
      { x: leftX + roomW * 0.78, z: backZ - 135, mat: umbrellaRedMat },
    ];
    umbrellaSpecs.forEach((u) => {
      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 92, 6)),
        woodDeckMat
      );
      pole.position.set(u.x, 34, u.z);
      const canopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(54, 24, 8)), u.mat);
      canopy.position.set(u.x, 82, u.z);
      staticGroup.add(pole, canopy);
    });

    // Rocky Mediterranean headlands framing the distant left & right bay corners
    const leftHeadland = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(260, 1)),
      rockMat
    );
    leftHeadland.scale.set(1.8, 0.7, 1.1);
    leftHeadland.position.set(leftX - 340, 48, backZ - 760);
    const leftHillTop = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(220, 1)),
      hillGreenMat
    );
    leftHillTop.scale.set(1.6, 0.55, 1.0);
    leftHillTop.position.set(leftX - 360, 118, backZ - 770);
    staticGroup.add(leftHeadland, leftHillTop);

    const rightHeadland = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(240, 1)),
      rockMat
    );
    rightHeadland.scale.set(1.7, 0.62, 1.0);
    rightHeadland.position.set(rightX + 380, 40, backZ - 820);
    staticGroup.add(rightHeadland);

    // Outer beach palm grove clusters
    const outerPalms = [
      [leftX - 120, backZ - 140],
      [leftX - 240, backZ - 210],
      [rightX + 120, backZ - 120],
      [rightX + 260, backZ - 200],
      [rightX + 160, frontZ - 30],
    ];
    outerPalms.forEach(([px, pz]) => {
      const tr = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7, 11, 180, 7)), trunkMat);
      tr.position.set(px, 78, pz);
      staticGroup.add(tr);
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2;
        const fr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 3, 14)), palmLeafMat);
        fr.position.set(px + Math.cos(ang) * 26, 166, pz + Math.sin(ang) * 26);
        fr.rotation.y = -ang;
        fr.rotation.z = -0.25;
        staticGroup.add(fr);
      }
    });

    // Gentle 3D sailboats gliding on the turquoise sea
    [
      { x: leftX + roomW * 0.28, z: backZ - 580, scale: 1.0 },
      { x: leftX + roomW * 0.68, z: backZ - 760, scale: 1.2 },
    ].forEach((b, idx) => {
      const boat = new THREE.Group();
      boat.position.set(b.x, 2, b.z);
      boat.scale.setScalar(b.scale);
      const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(46, 12, 16)), stuccoMat);
      const sail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(20, 56, 3)), umbrellaCreamMat);
      sail.position.set(0, 34, 0);
      boat.add(hull, sail);
      group.add(boat);
      animatedBoats.push({ grp: boat, baseX: b.x, baseY: 2, phase: idx * 2.1 });
    });
  } else {
    // =========================================================================
    // WORLDS 3, 4, 6: FULL-FRAME URBAN COURTYARD / BOULEVARD EXTERIOR SURROUND
    // =========================================================================
    const groundHex =
      kind === 'clockwork' ? '#D6C3A5' : kind === 'market' ? '#CFA582' : '#9B958D';
    const facadeHexA =
      kind === 'clockwork' ? '#E8D9BE' : kind === 'market' ? '#E7B482' : '#B8664E';
    const facadeHexB =
      kind === 'clockwork' ? '#D9C4A1' : kind === 'market' ? '#D88D66' : '#945240';
    const roofHex =
      kind === 'clockwork' ? '#6D5849' : kind === 'market' ? '#B95432' : '#323136';
    const treeHex =
      kind === 'clockwork' ? '#3B6E44' : kind === 'market' ? '#437A3E' : '#3D6B4A';

    const groundMat = makeMat(groundHex, 0.86, 0.02, 0.36);
    const facadeMatA = makeMat(facadeHexA, 0.78, 0.03, 0.42);
    const facadeMatB = makeMat(facadeHexB, 0.78, 0.03, 0.42);
    const roofMat = makeMat(roofHex, 0.72, 0.06, 0.44);
    const foliageMat = makeMat(treeHex, 0.8, 0.02, 0.38);
    const trunkMat = makeMat('#6B4A2E', 0.82, 0.02, 0.35);

    // Wide exterior plaza / boulevard ground plane
    const plaza = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(roomW + 3200, roomD + 2400)),
      groundMat
    );
    plaza.rotation.x = -Math.PI * 0.5;
    plaza.position.set(centerX, -14, centerZ);
    staticGroup.add(plaza);

    // Thick architectural exterior roof-parapet coping & flanking wings outside left/right walls
    // so even extreme ultrawide screens or orbit views show rich sunlit architecture instead of void!
    ([-1, 1] as const).forEach((side) => {
      const wingX = side < 0 ? leftX - 280 : rightX + 280;
      const wing = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(520, wallH + 40, roomD + 420)),
        side < 0 ? facadeMatA : facadeMatB
      );
      wing.position.set(wingX, (wallH + 40) * 0.5 - 14, centerZ);
      staticGroup.add(wing);

      const roofCap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(540, 26, roomD + 440)),
        roofMat
      );
      roofCap.position.set(wingX, wallH + 34, centerZ);
      staticGroup.add(roofCap);
    });

    // Sunlit courtyard trees & neighboring boulevard facades behind the back wall
    // (positioned behind outer_world_vista or framing left/right exterior garden)
    const backTreeXs = [leftX - 60, leftX + roomW * 0.25, leftX + roomW * 0.75, rightX + 60];
    backTreeXs.forEach((tx, idx) => {
      const trunk = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(8, 11, 110, 8)),
        trunkMat
      );
      trunk.position.set(tx, 45, backZ - 160 - (idx % 2) * 50);
      const crown = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(62, 1)),
        foliageMat
      );
      crown.scale.set(1, kind === 'clockwork' ? 1.5 : 1.05, 1);
      crown.position.set(tx, 145, backZ - 160 - (idx % 2) * 50);
      staticGroup.add(trunk, crown);
    });

    // Distant sunlit boulevard buildings beyond the back courtyard
    const bldgCount = 5;
    for (let i = 0; i < bldgCount; i++) {
      const bx = leftX - 420 + (i / (bldgCount - 1)) * (roomW + 840);
      const bh = 460 + (i % 3) * 80;
      const bldg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(440, bh, 220)),
        i % 2 === 0 ? facadeMatA : facadeMatB
      );
      bldg.position.set(bx, bh * 0.5 - 14, backZ - 480);
      staticGroup.add(bldg);
    }
  }

  mergeStaticMeshesByMaterial(staticGroup, trackGeo);
  enablePbrShadowsOnSubtree(staticGroup, usePbr);

  return {
    group,
    update(elapsedSec, isOutage) {
      if (isOutage) return;
      animatedWaves.forEach((w) => {
        w.mesh.position.z = w.baseZ + Math.sin(elapsedSec * 1.15 + w.phase) * 18;
      });
      animatedBoats.forEach((b) => {
        b.grp.position.x = b.baseX + Math.sin(elapsedSec * 0.22 + b.phase) * 42;
        b.grp.position.y = b.baseY + Math.sin(elapsedSec * 1.5 + b.phase) * 2.5;
        b.grp.rotation.z = Math.sin(elapsedSec * 1.2 + b.phase) * 0.04;
      });
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
