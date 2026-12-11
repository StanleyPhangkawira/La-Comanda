import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';

export interface World4MarketArchHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isDecorUpgraded: boolean, isOutage: boolean) => void;
  dispose: () => void;
}

function createStainedGlassFanTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h;
    const colors = ['#E11D48', '#F59E0B', '#06B6D4', '#10B981', '#F97316', '#E11D48', '#FACC15'];
    for (let i = 0; i < colors.length; i++) {
      const a0 = Math.PI + (i / colors.length) * Math.PI;
      const a1 = Math.PI + ((i + 1) / colors.length) * Math.PI;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 122, a0, a1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2A1D1B';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx, cy, 42, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2A1D1B';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMarketCocinaSignTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9F1239';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#FFFBEB';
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
 * Builds World 4 (Barcelona Market Velvet) bespoke 3D PBR architecture & perimeter decor:
 * - Catalan Modernist wrought-iron arches spanning back & side bays
 * - Luminous jewel-toned stained-glass fanlight transoms above the back windows
 * - Overhead Valencia orange & herb garlands with warm glowing market lanterns
 * - Crimson-and-gold tasseled velvet canopy valances + ceramic wall platters.
 */
export function buildWorld4MarketArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  usePbr: boolean;
}): World4MarketArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world4_market_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const lanternMats: THREE.MeshBasicMaterial[] = [];
  const haloMats: THREE.MeshBasicMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const makeMat = (hex: string, roughness = 0.48, metalness = 0.16) =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity: 0.62,
          })
        : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) })
    );

  const ironMat = makeMat('#2B2120', 0.34, 0.72);
  const crimsonMat = makeMat('#9F1239', 0.76, 0.05);
  const goldMat = makeMat('#EAB308', 0.28, 0.78);
  const foliageMat = makeMat('#2F7A32', 0.56, 0.02);
  const orangeMat = makeMat('#F97316', 0.42, 0.04);
  const tealCeramicMat = makeMat('#0891B2', 0.24, 0.08);
  const creamCeramicMat = makeMat('#FFF7ED', 0.28, 0.06);

  const roomW = Math.max(120, rightX - leftX);
  const roomD = Math.max(120, frontZ - backZ);
  const centerX = (leftX + rightX) * 0.5;

  // 1. WROUGHT-IRON MODERNIST MARKET ARCHES & STAINED-GLASS FANLIGHTS (back wall)
  const fanTex = createStainedGlassFanTex();
  texs.push(fanTex);
  const fanMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: fanTex,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
    })
  );

  const backBayXs = [leftX + roomW * 0.17, leftX + roomW * 0.47, rightX - 186];
  const colGeo = trackGeo(new THREE.CylinderGeometry(7.5, 9.5, 390, 10));
  const archGeo = trackGeo(new THREE.TorusGeometry(84, 7.5, 8, 24, Math.PI));
  const fanGeo = trackGeo(new THREE.CircleGeometry(80, 24, 0, Math.PI));

  backBayXs.forEach((bx, idx) => {
    const arch = new THREE.Mesh(archGeo, ironMat);
    arch.position.set(bx, 286, backZ + 12);
    staticGroup.add(arch);

    ([-84, 84] as const).forEach((dx) => {
      const col = new THREE.Mesh(colGeo, ironMat);
      col.position.set(bx + dx, 195, backZ + 12);
      staticGroup.add(col);
    });

    if (idx < 2) {
      const fan = new THREE.Mesh(fanGeo, fanMat);
      fan.position.set(bx, 286, backZ + 14);
      group.add(fan);
    }
  });

  // 2. OVERHEAD MARKET IRON TRUSS + HANGING VALENCIA ORANGE & HERB GARLANDS + LANTERNS
  const topTruss = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW, 14, 16)), ironMat);
  topTruss.position.set(centerX, 412, backZ + 78);
  staticGroup.add(topTruss);

  const leafBallGeo = trackGeo(new THREE.DodecahedronGeometry(9.5, 0));
  const orangeGeo = trackGeo(new THREE.SphereGeometry(5.8, 8, 6));
  const lanternBodyGeo = trackGeo(new THREE.CylinderGeometry(8.5, 6.5, 18, 8));
  const lanternCapGeo = trackGeo(new THREE.ConeGeometry(11, 9, 8));

  const swagCount = 3;
  for (let s = 0; s < swagCount; s++) {
    const x0 = leftX + 44 + (s / swagCount) * (roomW - 88);
    const x1 = leftX + 44 + ((s + 1) / swagCount) * (roomW - 88);
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const gx = x0 + (x1 - x0) * t;
      const sag = Math.sin(t * Math.PI) * 34;
      const gy = 382 - sag;
      const gz = backZ + 78;
      const leaf = new THREE.Mesh(leafBallGeo, foliageMat);
      leaf.position.set(gx, gy, gz);
      staticGroup.add(leaf);
      if (k % 2 === 1) {
        const fruit = new THREE.Mesh(orangeGeo, orangeMat);
        fruit.position.set(gx, gy - 7, gz + 5);
        staticGroup.add(fruit);
      }
    }

    // Glowing hanging market lantern at the bottom of each garland swag
    const midX = (x0 + x1) * 0.5;
    const cap = new THREE.Mesh(lanternCapGeo, ironMat);
    cap.position.set(midX, 344, backZ + 78);
    staticGroup.add(cap);
    const lMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFE599' }));
    lanternMats.push(lMat);
    const body = new THREE.Mesh(lanternBodyGeo, lMat);
    body.position.set(midX, 330, backZ + 78);
    group.add(body);

    const hMat = matPool.getAdditive('#FB923C', 0.45, matPool.warmGlowTex);
    haloMats.push(hMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(130, 130)), hMat);
    halo.position.set(midX, 330, backZ + 82);
    group.add(halo);
  }

  // 3. LEFT & RIGHT WALL CRIMSON VELVET VALANCES, TASSELS & CATALAN CERAMIC PLATTERS
  const sideValanceGeo = trackGeo(new THREE.BoxGeometry(16, 26, roomD * 0.72));
  const tasselGeo = trackGeo(new THREE.SphereGeometry(4.5, 6, 6));
  const platterGeo = trackGeo(new THREE.CylinderGeometry(24, 20, 4, 16));
  const platterCenterGeo = trackGeo(new THREE.CylinderGeometry(14, 14, 5, 14));

  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX + 12 : rightX - 12;
    const val = new THREE.Mesh(sideValanceGeo, crimsonMat);
    val.position.set(wx, 338, backZ + roomD * 0.44);
    staticGroup.add(val);

    for (let t = 0; t < 10; t++) {
      const tz = backZ + roomD * (0.12 + t * 0.072);
      const tassel = new THREE.Mesh(tasselGeo, goldMat);
      tassel.position.set(wx - side * 5, 322, tz);
      staticGroup.add(tassel);
    }

    // Mounted decorative Catalan ceramic market platters along upper wall
    [0.24, 0.5, 0.72].forEach((frac, pIdx) => {
      const pz = backZ + roomD * frac;
      const platter = new THREE.Mesh(platterGeo, pIdx % 2 === 0 ? tealCeramicMat : creamCeramicMat);
      platter.rotation.z = Math.PI / 2;
      platter.position.set(wx - side * 3, 244, pz);
      staticGroup.add(platter);
      const center = new THREE.Mesh(platterCenterGeo, pIdx % 2 === 0 ? goldMat : crimsonMat);
      center.rotation.z = Math.PI / 2;
      center.position.set(wx - side * 4.5, 244, pz);
      staticGroup.add(center);
    });
  });

  // 4. CRIMSON-AND-GOLD MARKET COCINA SIGN
  const cocinaTex = createMarketCocinaSignTex();
  texs.push(cocinaTex);
  const cocinaMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({ map: cocinaTex, roughness: 0.34, metalness: 0.12 })
      : new THREE.MeshBasicMaterial({ map: cocinaTex })
  );
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(148, 56)), cocinaMat);
  cocinaSign.position.set(rightX - 186, 280, backZ + 16);
  group.add(cocinaSign);

  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  const update = (elapsedSec: number, _isDecorUpgraded: boolean, isOutage: boolean) => {
    for (let i = 0; i < lanternMats.length; i++) {
      lanternMats[i].color.setHex(isOutage ? 0x5c4b3b : 0xffe599);
    }
    for (let i = 0; i < haloMats.length; i++) {
      haloMats[i].opacity = isOutage ? 0.04 : 0.42 + Math.sin(elapsedSec * 2.1 + i * 1.4) * 0.05;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
    group.clear();
  };

  return { group, update, dispose };
}
