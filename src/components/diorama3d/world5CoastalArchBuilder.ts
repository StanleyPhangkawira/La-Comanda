import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';

export interface World5CoastalArchHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isDecorUpgraded: boolean, isOutage: boolean) => void;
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
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 9;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(18, 18, w - 36, 6);
    ctx.fillRect(18, h - 24, w - 36, 6);
    ctx.fillStyle = '#1E3A8A';
    ctx.font = 'bold 40px Georgia, serif';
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
 * Builds World 5 (Coastal Cantina Express) bespoke 3D PBR seaside architecture & decor:
 * - Whitewashed coastal perimeter (`wallH = 264`) with driftwood pergola beams
 * - 3 wide seaside back arches crowned with cobalt-blue & white striped canvas awnings
 * - Polished brass ship porthole windows along the left wall
 * - Draped hemp rope swags, glowing turquoise glass fishing buoys & brass ship lanterns
 * - Terracotta corner planters with Mediterranean palms & magenta bougainvillea blooms.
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
  const { mats: matPool, leftX, rightX, backZ, frontZ, wallH = 264, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world5_coastal_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const lanternMats: THREE.MeshBasicMaterial[] = [];
  const haloMats: THREE.MeshBasicMaterial[] = [];
  const buoyMeshes: THREE.Mesh[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const makeMat = (hex: string, roughness = 0.52, metalness = 0.08) =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity: 0.65,
          })
        : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) })
    );

  const whiteTimberMat = makeMat('#F8FAFC', 0.68, 0.02);
  const driftwoodMat = makeMat('#B59A7B', 0.78, 0.02);
  const cobaltMat = makeMat('#1D4ED8', 0.65, 0.04);
  const brassMat = makeMat('#EAB308', 0.24, 0.82);
  const ropeMat = makeMat('#D6B88C', 0.86, 0.01);
  const buoyMat = makeMat('#22D3EE', 0.16, 0.15);
  const terracottaMat = makeMat('#C85A32', 0.62, 0.03);
  const palmLeafMat = makeMat('#2E8B57', 0.48, 0.02);
  const bougMat = makeMat('#DB2777', 0.45, 0.02);
  const seaGlassMat = makeMat('#38BDF8', 0.12, 0.18);

  const roomW = Math.max(120, rightX - leftX);
  const roomD = Math.max(120, frontZ - backZ);
  const centerX = (leftX + rightX) * 0.5;

  // 1. DRIFTWOOD TOP COPING & PERGOLA RAFTERS (y = wallH)
  const backCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW + 16, 12, 24)), driftwoodMat);
  backCap.position.set(centerX, wallH + 4, backZ + 6);
  staticGroup.add(backCap);

  const sideCapGeo = trackGeo(new THREE.BoxGeometry(24, 12, roomD + 16));
  const leftCap = new THREE.Mesh(sideCapGeo, driftwoodMat);
  leftCap.position.set(leftX + 6, wallH + 4, backZ + roomD * 0.5);
  const rightCap = new THREE.Mesh(sideCapGeo, driftwoodMat);
  rightCap.position.set(rightX - 6, wallH + 4, backZ + roomD * 0.5);
  staticGroup.add(leftCap, rightCap);

  const rafterGeo = trackGeo(new THREE.BoxGeometry(10, 10, 42));
  for (let rx = leftX + 46; rx < rightX - 30; rx += 76) {
    const r = new THREE.Mesh(rafterGeo, driftwoodMat);
    r.position.set(rx, wallH + 10, backZ + 18);
    staticGroup.add(r);
  }

  // 2. THREE COBALT-AND-WHITE STRIPED CANVAS AWNINGS OVER BACK SEASIDE ARCHES
  const awningXs = [leftX + roomW * 0.16, leftX + roomW * 0.44, rightX - 186];
  const stripeGeo = trackGeo(new THREE.BoxGeometry(18, 5, 44));
  const scallopGeo = trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 5, 10));
  const archRimGeo = trackGeo(new THREE.TorusGeometry(74, 7, 8, 22, Math.PI));

  awningXs.forEach((ax, bayIdx) => {
    if (bayIdx < 2) {
      const arch = new THREE.Mesh(archRimGeo, whiteTimberMat);
      arch.position.set(ax, 194, backZ + 10);
      staticGroup.add(arch);
    }
    for (let s = -4; s <= 4; s++) {
      const mat = s % 2 === 0 ? cobaltMat : whiteTimberMat;
      const slat = new THREE.Mesh(stripeGeo, mat);
      slat.position.set(ax + s * 18, wallH - 12, backZ + 28);
      slat.rotation.x = 0.42;
      staticGroup.add(slat);

      const sc = new THREE.Mesh(scallopGeo, mat);
      sc.rotation.x = Math.PI / 2;
      sc.position.set(ax + s * 18, wallH - 22, backZ + 46);
      staticGroup.add(sc);
    }
  });

  // 3. POLISHED BRASS SHIP PORTHOLE WINDOWS ON THE LEFT WALL
  const portholeRimGeo = trackGeo(new THREE.TorusGeometry(32, 6.5, 10, 22));
  const portholeGlassGeo = trackGeo(new THREE.CircleGeometry(28, 20));
  const rivetGeo = trackGeo(new THREE.SphereGeometry(2.6, 6, 6));

  [0.24, 0.56].forEach((frac) => {
    const pz = backZ + roomD * frac;
    const pGrp = new THREE.Group();
    pGrp.position.set(leftX + 10, 152, pz);
    pGrp.rotation.y = Math.PI / 2;
    pGrp.add(new THREE.Mesh(portholeRimGeo, brassMat));
    const glass = new THREE.Mesh(portholeGlassGeo, seaGlassMat);
    glass.position.z = -1.5;
    pGrp.add(glass);
    for (let r = 0; r < 8; r++) {
      const ang = (r / 8) * Math.PI * 2;
      const riv = new THREE.Mesh(rivetGeo, driftwoodMat);
      riv.position.set(Math.cos(ang) * 32, Math.sin(ang) * 32, 5.5);
      pGrp.add(riv);
    }
    staticGroup.add(pGrp);
  });

  // 4. DRAPED HEMP ROPE SWAGS, GLOWING TURQUOISE BUOYS & BRASS SHIP LANTERNS
  const knotGeo = trackGeo(new THREE.SphereGeometry(4.2, 6, 6));
  const buoyGeo = trackGeo(new THREE.SphereGeometry(11.5, 12, 10));
  const lampCapGeo = trackGeo(new THREE.ConeGeometry(10, 8, 8));
  const lampGlassGeo = trackGeo(new THREE.CylinderGeometry(6.5, 5.5, 15, 8));

  for (let s = 0; s < 3; s++) {
    const x0 = leftX + 42 + (s / 3) * (roomW - 84);
    const x1 = leftX + 42 + ((s + 1) / 3) * (roomW - 84);
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      const rx = x0 + (x1 - x0) * t;
      const ry = wallH - 4 - Math.sin(t * Math.PI) * 28;
      const knot = new THREE.Mesh(knotGeo, ropeMat);
      knot.position.set(rx, ry, backZ + 22);
      staticGroup.add(knot);
    }
    const midX = (x0 + x1) * 0.5;
    const buoy = new THREE.Mesh(buoyGeo, buoyMat);
    buoy.position.set(midX - 28, wallH - 36, backZ + 24);
    group.add(buoy);
    buoyMeshes.push(buoy);

    const cap = new THREE.Mesh(lampCapGeo, brassMat);
    cap.position.set(midX + 26, wallH - 28, backZ + 24);
    staticGroup.add(cap);
    const lMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFF3B0' }));
    lanternMats.push(lMat);
    const glass = new THREE.Mesh(lampGlassGeo, lMat);
    glass.position.set(midX + 26, wallH - 39, backZ + 24);
    group.add(glass);

    const hMat = matPool.getAdditive('#FDE047', 0.42, matPool.warmGlowTex);
    haloMats.push(hMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(116, 116)), hMat);
    halo.position.set(midX + 26, wallH - 39, backZ + 28);
    group.add(halo);
  }

  // 5. FAR-CORNER TERRACOTTA PALM & BOUGAINVILLEA PLANTERS (zero walkway collision)
  const potGeo = trackGeo(new THREE.CylinderGeometry(20, 14, 28, 12));
  const frondGeo = trackGeo(new THREE.BoxGeometry(10, 3, 44));
  const bloomGeo = trackGeo(new THREE.DodecahedronGeometry(8.5, 0));

  [
    [leftX + 34, backZ + 34],
    [rightX - 34, backZ + 34],
  ].forEach(([px, pz]) => {
    const pot = new THREE.Mesh(potGeo, terracottaMat);
    pot.position.set(px, 14, pz);
    staticGroup.add(pot);
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(frondGeo, palmLeafMat);
      frond.position.set(px + Math.cos(ang) * 14, 38, pz + Math.sin(ang) * 14);
      frond.rotation.set(0.35, -ang, 0);
      staticGroup.add(frond);
    }
    const bloom = new THREE.Mesh(bloomGeo, bougMat);
    bloom.position.set(px, 46, pz);
    staticGroup.add(bloom);
  });

  // 6. COASTAL BLUE-AND-WHITE COCINA SIGNBOARD
  const cocinaTex = createCoastalCocinaSignTex();
  texs.push(cocinaTex);
  const cocinaMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({ map: cocinaTex, roughness: 0.36, metalness: 0.06 })
      : new THREE.MeshBasicMaterial({ map: cocinaTex })
  );
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(138, 52)), cocinaMat);
  cocinaSign.position.set(rightX - 186, 198, backZ + 14);
  group.add(cocinaSign);

  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  const update = (elapsedSec: number, _isDecorUpgraded: boolean, isOutage: boolean) => {
    for (let i = 0; i < buoyMeshes.length; i++) {
      buoyMeshes[i].position.y = wallH - 36 + Math.sin(elapsedSec * 1.9 + i * 1.3) * 2.5;
    }
    for (let i = 0; i < lanternMats.length; i++) {
      lanternMats[i].color.setHex(isOutage ? 0x5c5346 : 0xfff3b0);
    }
    for (let i = 0; i < haloMats.length; i++) {
      haloMats[i].opacity = isOutage ? 0.04 : 0.4 + Math.sin(elapsedSec * 2.2 + i) * 0.04;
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
