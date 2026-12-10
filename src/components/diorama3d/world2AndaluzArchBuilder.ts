import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  buildWorld2AndaluzDecorX17,
  World2AndaluzDecorHandle,
} from './world2AndaluzDecorBuilder';

export interface World2AndaluzArchHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isDecorUpgraded: boolean, isOutage: boolean) => void;
  dispose: () => void;
}

function createCocinaAzulejoPlaqueTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FAF5EA';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1E4E9C';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = '#E5A93B';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#1E4E9C';
    ctx.font = 'bold 44px Georgia, serif';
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
 * Builds World 2 (Patio Andaluz Courtyard) bespoke open-sky 3D architecture:
 * - Base (x1+): Multi-row sloped Spanish terracotta barrel-tile roof eaves (teja árabe)
 *   at courtyard height (y = 264), cedar pergola rafters, left-wall limestone-arched
 *   entrance doorway, scrolled wrought-iron rejas window grilles, hanging faroles lanterns,
 *   back-left arched garden window + flower box, and whitewashed arched COCINA tile plaques.
 * - Upgraded Decor (x17+): Composes `world2AndaluzDecorBuilder` (2-tier Azulejo Fountain,
 *   twin-arch open garden loggia, bougainvillea vines, hanging blue pots & orange trees).
 */
export function buildWorld2AndaluzArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
}): World2AndaluzArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, wallH = 264, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world2_andaluz_arch_3d';

  const baseGroup = new THREE.Group();
  baseGroup.name = 'world2_andaluz_base';
  group.add(baseGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const lanternBulbMats: THREE.MeshBasicMaterial[] = [];
  const lanternHaloMats: THREE.MeshBasicMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const makeMat = (hex: string, roughness = 0.58, metalness = 0.04) =>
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
  const tileTerracottaA = makeMat('#D26130', 0.54, 0.03);
  const tileTerracottaB = makeMat('#E47B46', 0.5, 0.03);
  const cedarBeamMat = makeMat('#6E4228', 0.58, 0.04);
  const limestoneMat = makeMat('#E6D6BC', 0.74, 0.02);
  const doorWoodMat = makeMat('#7A4828', 0.56, 0.04);
  const ironMat = makeMat('#24201E', 0.36, 0.58);
  const flowerBoxMat = makeMat('#C4582C', 0.52, 0.03);
  const leafMat = makeMat('#3B822D', 0.48, 0.02);
  const bloomRedMat = makeMat('#EF4444', 0.46, 0.02);
  const bloomYelMat = makeMat('#FACC15', 0.46, 0.02);
  const glassSkyMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#DCF2FF'),
          transparent: true,
          opacity: 0.24,
          roughness: 0.08,
          metalness: 0.14,
          envMapIntensity: 1.4,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#DCF2FF'),
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
  );

  const roomW = Math.max(120, rightX - leftX);
  const roomD = Math.max(120, frontZ - backZ);

  // =========================================================================
  // 1. MULTI-ROW SLOPED TERRACOTTA BARREL-TILE ROOF EAVES (y = wallH)
  // =========================================================================
  const barrelTileGeo = trackGeo(new THREE.CylinderGeometry(9.5, 11, 34, 7, 1, false, 0, Math.PI));
  const addSlopedTileRun = (
    count: number,
    rows: number,
    place: (i: number, row: number) => { x: number; y: number; z: number; rx: number; ry: number; rz: number }
  ) => {
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < count; i++) {
        const p = place(i, row);
        const tile = new THREE.Mesh(barrelTileGeo, (i + row) % 2 === 0 ? tileTerracottaA : tileTerracottaB);
        tile.position.set(p.x, p.y, p.z);
        tile.rotation.set(p.rx, p.ry, p.rz);
        baseGroup.add(tile);
      }
    }
  };

  // Left & Right wall 3-row sloped terracotta roofs + cedar fascia beam
  const sideCols = Math.max(10, Math.floor(roomD / 24));
  addSlopedTileRun(sideCols, 3, (i, row) => ({
    x: leftX + 10 - row * 22,
    y: wallH + 6 + row * 12,
    z: backZ + 12 + (i / Math.max(1, sideCols - 1)) * (roomD - 24),
    rx: 0,
    ry: 0,
    rz: -Math.PI * 0.36,
  }));
  addSlopedTileRun(sideCols, 3, (i, row) => ({
    x: rightX - 10 + row * 22,
    y: wallH + 6 + row * 12,
    z: backZ + 12 + (i / Math.max(1, sideCols - 1)) * (roomD - 24),
    rx: 0,
    ry: Math.PI,
    rz: -Math.PI * 0.36,
  }));

  // Back-right kitchen pavilion 3-row sloped terracotta roof
  const kitchenStartX = rightX - 380;
  const kitchenCols = Math.max(8, Math.floor((rightX - kitchenStartX) / 24));
  addSlopedTileRun(kitchenCols, 3, (i, row) => ({
    x: kitchenStartX + 12 + (i / Math.max(1, kitchenCols - 1)) * (rightX - kitchenStartX - 24),
    y: wallH + 10 + row * 12,
    z: backZ + 14 - row * 22,
    rx: Math.PI * 0.36,
    ry: 0,
    rz: Math.PI / 2,
  }));

  // Back parapet terracotta cap + exposed cedar pergola rafters across the dining span
  const backSpanW = kitchenStartX - leftX;
  const parapetCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(backSpanW, 10, 26)), tileTerracottaA);
  parapetCap.position.set(leftX + backSpanW * 0.5, wallH + 3, backZ + 4);
  baseGroup.add(parapetCap);

  const pergolaBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW, 12, 16)), cedarBeamMat);
  pergolaBeam.position.set((leftX + rightX) * 0.5, wallH - 6, backZ + 10);
  baseGroup.add(pergolaBeam);
  const rafterGeo = trackGeo(new THREE.BoxGeometry(10, 10, 34));
  for (let rx = leftX + 44; rx < kitchenStartX - 24; rx += 64) {
    const rafter = new THREE.Mesh(rafterGeo, cedarBeamMat);
    rafter.position.set(rx, wallH + 2, backZ + 16);
    baseGroup.add(rafter);
  }

  // =========================================================================
  // 2. LEFT WALL: LIMESTONE-ARCHED DOORWAY, REJAS GRILLES & FAROLES LANTERNS
  // =========================================================================
  const doorZ = backZ + roomD * 0.44;
  const doorGrp = new THREE.Group();
  doorGrp.position.set(leftX + 5, 0, doorZ);
  doorGrp.rotation.y = Math.PI / 2;

  const jambGeo = trackGeo(new THREE.BoxGeometry(15, 114, 14));
  ([-42, 42] as const).forEach((dx) => {
    const jamb = new THREE.Mesh(jambGeo, limestoneMat);
    jamb.position.set(dx, 57, 0);
    doorGrp.add(jamb);
  });
  const archStone = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(42, 9, 8, 18, Math.PI)),
    limestoneMat
  );
  archStone.position.set(0, 114, 0);
  doorGrp.add(archStone);

  const doorPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(70, 114, 8)), doorWoodMat);
  doorPanel.position.set(0, 57, -2);
  doorGrp.add(doorPanel);
  const doorArchPanel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(35, 35, 8, 14, 1, false, 0, Math.PI)),
    doorWoodMat
  );
  doorArchPanel.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
  doorArchPanel.position.set(0, 114, -2);
  doorGrp.add(doorArchPanel);
  const doorRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5, 1.3, 6, 12)), ironMat);
  doorRing.position.set(16, 66, 3.2);
  doorGrp.add(doorRing);
  baseGroup.add(doorGrp);

  // Wrought-iron rejas window grilles on left wall (2) + back wall (2 pierced glassy bays)
  const addRejaWindow = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    withFlowerBox: boolean,
    transparentGlass = false
  ) => {
    const wGrp = new THREE.Group();
    wGrp.position.set(x, y, z);
    wGrp.rotation.y = rotY;
    const bg = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, h)),
      transparentGlass ? glassSkyMat : trackMat(new THREE.MeshBasicMaterial({ color: '#B8E5FC' }))
    );
    bg.position.z = 2;
    bg.userData.noMerge = true;
    wGrp.add(bg);
    const fTop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(w * 0.5, 4.5, 6, 14, Math.PI)), ironMat);
    fTop.position.set(0, h * 0.5 - 2, 5);
    wGrp.add(fTop);
    const vBarGeo = trackGeo(new THREE.BoxGeometry(3.2, h, 4));
    for (let bx = -w * 0.5; bx <= w * 0.5 + 0.1; bx += w / 4) {
      const bar = new THREE.Mesh(vBarGeo, ironMat);
      bar.position.set(bx, 0, 5);
      wGrp.add(bar);
    }
    const hBarGeo = trackGeo(new THREE.BoxGeometry(w, 3.2, 4));
    ([-h * 0.34, 0, h * 0.34] as const).forEach((by) => {
      const bar = new THREE.Mesh(hBarGeo, ironMat);
      bar.position.set(0, by, 5);
      wGrp.add(bar);
    });
    if (withFlowerBox) {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 16, 16, 20)), flowerBoxMat);
      box.position.set(0, -h * 0.5 - 8, 10);
      wGrp.add(box);
      const bushGeo = trackGeo(new THREE.DodecahedronGeometry(9, 0));
      for (let fx = -w * 0.4; fx <= w * 0.4; fx += 18) {
        const l = new THREE.Mesh(bushGeo, leafMat);
        l.position.set(fx, -h * 0.5 + 4, 12);
        wGrp.add(l);
        const fl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.2, 6, 6)), fx > 0 ? bloomRedMat : bloomYelMat);
        fl.position.set(fx + 3, -h * 0.5 + 10, 15);
        wGrp.add(fl);
      }
    }
    baseGroup.add(wGrp);
  };

  addRejaWindow(leftX + 5, 162, backZ + roomD * 0.2, Math.PI / 2, 58, 76, true);
  addRejaWindow(leftX + 5, 118, backZ + roomD * 0.66, Math.PI / 2, 60, 78, true);
  addRejaWindow(leftX + roomW * 0.14, 156, backZ + 2, 0, 92, 82, true, true);
  addRejaWindow(leftX + roomW * 0.44, 156, backZ + 2, 0, 92, 82, true, true);

  // Hanging wrought-iron wall lanterns (faroles) beside the entrance doorway
  const addFarolLantern = (x: number, y: number, z: number, rotY: number) => {
    const lGrp = new THREE.Group();
    lGrp.position.set(x, y, z);
    lGrp.rotation.y = rotY;
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4, 4, 18)), ironMat);
    arm.position.set(0, 12, 9);
    lGrp.add(arm);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(10, 8, 6)), ironMat);
    cap.position.set(0, 8, 16);
    lGrp.add(cap);
    const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFE89A') }));
    lanternBulbMats.push(bulbMat);
    const glass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.5, 5, 14, 6)), bulbMat);
    glass.position.set(0, -2, 16);
    glass.userData.noMerge = true;
    lGrp.add(glass);
    const haloMat = matPool.getAdditive('#FFB84D', 0.46, matPool.warmGlowTex);
    lanternHaloMats.push(haloMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(118, 118)), haloMat);
    halo.position.set(0, -4, 6);
    halo.userData.noMerge = true;
    lGrp.add(halo);
    baseGroup.add(lGrp);
  };
  addFarolLantern(leftX + 4, 148, doorZ - 72, Math.PI / 2);
  addFarolLantern(leftX + 4, 142, doorZ + 72, Math.PI / 2);

  // =========================================================================
  // 3. BAY 4 (Right — Kitchen): WHITEWASHED ARCHED COCINA ALCOVE & PLAQUES
  // =========================================================================
  const cocinaTex = createCocinaAzulejoPlaqueTex();
  texs.push(cocinaTex);
  const cocinaMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({ map: cocinaTex, roughness: 0.28, metalness: 0.04 })
      : new THREE.MeshBasicMaterial({ map: cocinaTex })
  );

  const kitchenCenterX = rightX - 186;
  const cocinaArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(132, 14, 8, 22, Math.PI)),
    stuccoMat
  );
  cocinaArch.position.set(kitchenCenterX, 124, backZ + 12);
  baseGroup.add(cocinaArch);

  const backPlaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(124, 54)), cocinaMat);
  backPlaque.position.set(kitchenCenterX, 186, backZ + 10);
  backPlaque.userData.noMerge = true;
  baseGroup.add(backPlaque);

  const rightPlaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(112, 48)), cocinaMat);
  rightPlaque.position.set(rightX - 10, 134, backZ + roomD * 0.56);
  rightPlaque.rotation.y = -Math.PI / 2;
  rightPlaque.userData.noMerge = true;
  baseGroup.add(rightPlaque);

  mergeStaticMeshesByMaterial(baseGroup, trackGeo);

  // =========================================================================
  // 4. x17+ UPGRADED COURTYARD DECOR (Fountain, Twin-Arch Loggia, Flora)
  // =========================================================================
  const decorX17: World2AndaluzDecorHandle = buildWorld2AndaluzDecorX17({
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    usePbr,
  });
  group.add(decorX17.group);

  const update = (elapsedSec: number, isDecorUpgraded: boolean, isOutage: boolean) => {
    decorX17.update(elapsedSec, isDecorUpgraded);
    lanternBulbMats.forEach((m) => {
      m.color.setHex(isOutage ? 0x6b5b4b : 0xffe89a);
    });
    lanternHaloMats.forEach((m, idx) => {
      m.opacity = isOutage ? 0.04 : 0.44 + Math.sin(elapsedSec * 2.2 + idx) * 0.03;
    });
  };

  const dispose = () => {
    decorX17.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
    group.clear();
  };

  return { group, update, dispose };
}
