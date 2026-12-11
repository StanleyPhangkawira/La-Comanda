import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { enablePbrShadowsOnSubtree } from './worlds36DecorShared';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import { buildWorld36ExteriorSurround } from './worlds36ExteriorBuilder';
import {
  buildWorld5CoastalDecor,
  World5CoastalDecorHandle,
} from './world5CoastalDecorBuilder';

export interface World5CoastalArchHandle {
  group: THREE.Group;
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

function createCoastalCocinaSignTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#0C4A6E';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('COCINA', w * 0.5, h * 0.54);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds World 5 (Coastal Cantina Express) V2 open-air beachfront terrace architecture:
 * - Completely open back oceanfront terrace (low sunlit whitewashed & terracotta curb only — zero back beams!)
 * - Left side: Whitewashed Spanish coastal villa wall with sloped 3D terracotta barrel-tile roof eaves,
 *   arched doorway, and cobalt-shuttered window
 * - Right side: Open breezy thatched bamboo & driftwood coastal pergola over the kitchen pass
 *   with warm Edison festoon string lights and painted COCINA sign
 * - 5-tier progressive decor via `buildWorld5CoastalDecor`
 */
export function buildWorld5CoastalArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
}): World5CoastalArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, wallH = 296, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world5_coastal_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const festoonBulbMats: THREE.MeshBasicMaterial[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const makeMat = (hex: string, roughness: number, metalness: number, envMapIntensity = 0.65) =>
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

  // Bright Mediterranean coastal materials
  const stuccoMat = makeMat('#FCFBF6', 0.84, 0.01, 0.44);
  const terracottaTileMat = makeMat('#C85E36', 0.66, 0.04, 0.54);
  const terracottaDarkMat = makeMat('#A94726', 0.7, 0.04, 0.5);
  const driftwoodMat = makeMat('#B58A5B', 0.68, 0.03, 0.48);
  const bambooMat = makeMat('#D6B27A', 0.6, 0.03, 0.52);
  const thatchMat = makeMat('#C9A060', 0.82, 0.01, 0.42);
  const cobaltMat = makeMat('#1D4ED8', 0.44, 0.08, 0.72);
  const seaTealMat = makeMat('#0891B2', 0.42, 0.08, 0.74);
  const darkRecessMat = makeMat('#1E3A4C', 0.72, 0.04, 0.32);
  const brassMat = makeMat('#E5B44C', 0.28, 0.82, 1.2);

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const centerX = (leftX + rightX) * 0.5;

  // 1. Low Sunlit Back Terrace Coping Curb (keeps the entire ocean horizon wide open!)
  const curbW = Math.max(400, roomW - 92);
  const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(curbW, 20, 18)), stuccoMat);
  curb.position.set(centerX, 10, backZ + 4);
  staticGroup.add(curb);

  const curbCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(curbW + 6, 5, 22)),
    terracottaTileMat
  );
  curbCap.position.set(centerX, 22, backZ + 4);
  staticGroup.add(curbCap);

  // Corner stucco terrace piers framing the wide ocean opening
  ([-1, 1] as const).forEach((s) => {
    const px = s < 0 ? leftX + 26 : rightX - 26;
    const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, wallH + 6, 26)), stuccoMat);
    pier.position.set(px, (wallH + 6) * 0.5, backZ + 4);
    staticGroup.add(pier);
    const pierCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(44, 8, 32)),
      terracottaTileMat
    );
    pierCap.position.set(px, wallH + 10, backZ + 4);
    staticGroup.add(pierCap);
  });

  // 2. Left Side: Spanish Coastal Villa Sloped 3D Terracotta Barrel-Tile Roof Eaves
  const roofDepth = 74;
  const roofRise = 32;
  const roofSlope = Math.atan2(roofRise, roofDepth);
  const roofSpanX = Math.hypot(roofDepth, roofRise);
  const roofLenZ = roomD + 24;
  const roofMidZ = (backZ + frontZ) * 0.5;

  // Under-roof whitewashed fascia & driftwood rafters
  const roofDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roofSpanX, 7, roofLenZ)),
    terracottaDarkMat
  );
  roofDeck.position.set(leftX + roofDepth * 0.34, wallH + roofRise * 0.36, roofMidZ);
  roofDeck.rotation.z = -roofSlope;
  staticGroup.add(roofDeck);

  // Sculpted 3D terracotta barrel tiles along the sloped left roof overhang
  const tileRows = Math.max(12, Math.floor(roofLenZ / 26));
  const tileGeo = trackGeo(new THREE.CylinderGeometry(7.2, 8.2, roofSpanX + 6, 8, 1, false, 0, Math.PI));
  for (let i = 0; i < tileRows; i++) {
    const tz = backZ - 6 + ((i + 0.5) / tileRows) * roofLenZ;
    const barrel = new THREE.Mesh(
      tileGeo,
      i % 2 === 0 ? terracottaTileMat : terracottaDarkMat
    );
    barrel.position.set(leftX + roofDepth * 0.34, wallH + roofRise * 0.36 + 5.5, tz);
    barrel.rotation.z = Math.PI * 0.5 - roofSlope;
    staticGroup.add(barrel);
  }

  // Exposed driftwood rafter tails peeking beneath the terracotta eave
  const rafterCount = Math.max(6, Math.floor(roomD / 90));
  const rafterGeo = trackGeo(new THREE.BoxGeometry(roofDepth * 0.9, 6, 7));
  for (let i = 0; i < rafterCount; i++) {
    const rz = backZ + 28 + ((i + 0.5) / rafterCount) * (roomD - 56);
    const rafter = new THREE.Mesh(rafterGeo, driftwoodMat);
    rafter.position.set(leftX + roofDepth * 0.34, wallH + roofRise * 0.24 - 4, rz);
    rafter.rotation.z = -roofSlope;
    staticGroup.add(rafter);
  }

  // 3. Left Villa Arched Doorway & Cobalt-Shuttered Window
  const doorZ = backZ + roomD * 0.46;
  const doorW = 94;
  const doorArchY = 128;
  const doorR = doorW * 0.5;

  const doorOpening = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8, doorArchY, doorW)),
    darkRecessMat
  );
  doorOpening.position.set(leftX + 3, doorArchY * 0.5, doorZ);
  staticGroup.add(doorOpening);

  const doorArchCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(doorR, doorR, 8, 20, 1, false, 0, Math.PI)),
    darkRecessMat
  );
  doorArchCap.rotation.z = Math.PI * 0.5;
  doorArchCap.rotation.x = Math.PI * 0.5;
  doorArchCap.position.set(leftX + 3, doorArchY, doorZ);
  staticGroup.add(doorArchCap);

  const doorTrimArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(doorR + 4, 6, 8, 22, Math.PI)),
    seaTealMat
  );
  doorTrimArch.rotation.y = Math.PI * 0.5;
  doorTrimArch.position.set(leftX + 6, doorArchY, doorZ);
  staticGroup.add(doorTrimArch);

  // Cobalt-shuttered coastal window further back on the left wall
  const winZ = backZ + roomD * 0.18;
  const winY = 148;
  const winPane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6, 62, 54)), darkRecessMat);
  winPane.position.set(leftX + 4, winY, winZ);
  staticGroup.add(winPane);
  ([-1, 1] as const).forEach((s) => {
    const shutter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 64, 22)), cobaltMat);
    shutter.position.set(leftX + 6, winY, winZ + s * 39);
    staticGroup.add(shutter);
  });
  const winBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 10, 62)), terracottaTileMat);
  winBox.position.set(leftX + 9, winY - 35, winZ);
  staticGroup.add(winBox);

  // Warm brass lantern beside the villa doorway
  const lanPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 4, 4)), brassMat);
  lanPost.position.set(leftX + 10, 168, doorZ + doorR + 18);
  staticGroup.add(lanPost);
  const lanBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  festoonBulbMats.push(lanBulbMat);
  const lanBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(6.5, 10, 8)), lanBulbMat);
  lanBulb.position.set(leftX + 16, 160, doorZ + doorR + 18);
  staticGroup.add(lanBulb);

  // 4. Right Side: Open Thatched Bamboo & Driftwood Coastal Pergola over Kitchen Pass
  const pergW = Math.min(230, roomW * 0.22);
  const pergLeftX = rightX - pergW;
  const pergStartZ = backZ + 26;
  const pergEndZ = backZ + Math.min(roomD * 0.64, 460);
  const pergLenZ = Math.max(220, pergEndZ - pergStartZ);
  const pergMidZ = (pergStartZ + pergEndZ) * 0.5;
  const pergY = wallH - 12;

  // Wall-cantilevered diagonal driftwood support brackets (high on right wall — ZERO posts on kitchen counters!)
  const braceLen = Math.hypot(pergW * 0.65, 68);
  const braceAngle = Math.atan2(68, pergW * 0.65);
  [pergStartZ + 18, pergMidZ, pergEndZ - 18].forEach((pz) => {
    const brace = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(braceLen, 7, 7)),
      driftwoodMat
    );
    brace.position.set(rightX - pergW * 0.34, pergY - 32, pz);
    brace.rotation.z = braceAngle;
    staticGroup.add(brace);
  });

  // Driftwood perimeter header beams
  const beamLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10, 11, pergLenZ + 12)),
    driftwoodMat
  );
  beamLeft.position.set(pergLeftX + 6, pergY, pergMidZ);
  staticGroup.add(beamLeft);

  const beamRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10, 11, pergLenZ + 12)),
    driftwoodMat
  );
  beamRight.position.set(rightX - 6, pergY + 18, pergMidZ);
  staticGroup.add(beamRight);

  // Sloped thatched bamboo roof slats casting airy beach-cantina shade
  const pergSlope = Math.atan2(18, pergW);
  const slatSpan = Math.hypot(pergW + 14, 18);
  const slatCount = Math.max(11, Math.floor(pergLenZ / 22));
  const slatGeo = trackGeo(new THREE.CylinderGeometry(4.2, 4.2, slatSpan, 6));
  for (let i = 0; i < slatCount; i++) {
    const sz = pergStartZ + ((i + 0.5) / slatCount) * pergLenZ;
    const slat = new THREE.Mesh(slatGeo, i % 2 === 0 ? bambooMat : thatchMat);
    slat.position.set(pergLeftX + pergW * 0.5, pergY + 12, sz);
    slat.rotation.z = Math.PI * 0.5 + pergSlope;
    staticGroup.add(slat);
  }

  // Warm Edison festoon string lights draped along the pergola front/left edge
  const bulbCount = 8;
  const bulbGeo = trackGeo(new THREE.SphereGeometry(4.2, 8, 6));
  for (let b = 0; b < bulbCount; b++) {
    const t = (b + 0.5) / bulbCount;
    const bz = pergStartZ + t * pergLenZ;
    const sag = Math.sin(t * Math.PI * 2) * 8;
    const bMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    festoonBulbMats.push(bMat);
    const bulb = new THREE.Mesh(bulbGeo, bMat);
    bulb.position.set(pergLeftX + 6, pergY - 12 - Math.abs(sag), bz);
    staticGroup.add(bulb);
  }

  // 5. Hand-Painted Coastal COCINA Sign on the Right Wall
  const cocinaTex = trackTex(createCoastalCocinaSignTex());
  const cocinaMat = trackMat(
    new THREE.MeshBasicMaterial({ map: cocinaTex, toneMapped: false })
  );
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(108, 38)), cocinaMat);
  cocinaSign.rotation.y = -Math.PI * 0.5;
  cocinaSign.position.set(rightX - 7, 178, backZ + roomD * 0.52);
  staticGroup.add(cocinaSign);

  enablePbrShadowsOnSubtree(staticGroup, usePbr);
  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  // 5b. Full-frame 3D Mediterranean beachfront, animated ocean & coastal villa exterior
  const exteriorHandle = buildWorld36ExteriorSurround({
    kind: 'coastal',
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    usePbr,
  });
  group.add(exteriorHandle.group);

  // 6. 5-Tier Progressive Coastal Decor
  const decorHandle: World5CoastalDecorHandle = buildWorld5CoastalDecor({
    parent: group,
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    pergLeftX,
    pergStartZ,
    pergEndZ,
    pergY,
    usePbr,
    matPool,
  });

  return {
    group,
    update(elapsedSec, isDecorUpgraded, isOutage, decorTier) {
      const glow = isOutage ? 0.25 : 0.94 + Math.sin(elapsedSec * 2.6) * 0.06;
      festoonBulbMats.forEach((m) => m.color.setRGB(glow, glow * 0.93, glow * 0.72));
      exteriorHandle.update(elapsedSec, isOutage);
      decorHandle.update(elapsedSec, isDecorUpgraded, isOutage, decorTier);
    },
    dispose() {
      exteriorHandle.dispose();
      decorHandle.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
