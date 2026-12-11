import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';

export interface World6StudioArchHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isDecorUpgraded: boolean, isOutage: boolean) => void;
  dispose: () => void;
}

function createMidCenturyArtTex(variant: number): THREE.CanvasTexture {
  const w = 160;
  const h = 200;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FDF6EC';
    ctx.fillRect(0, 0, w, h);
    if (variant % 3 === 0) {
      // Sunlit Terracotta & Cobalt Arch Composition
      ctx.fillStyle = '#D95D39';
      ctx.beginPath();
      ctx.arc(80, 120, 52, Math.PI, 0);
      ctx.lineTo(132, 178);
      ctx.lineTo(28, 178);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(108, 56, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(26, 134, 62, 14);
    } else if (variant % 3 === 1) {
      // Olive, Ochre & Espresso Abstract Spanish Still Life
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(20, 22, 120, 82);
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(64, 138, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(108, 118, 28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bauhaus Copper & Teal Geometric Tapas Poster
      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.moveTo(22, 176);
      ctx.lineTo(80, 30);
      ctx.lineTo(138, 176);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(80, 126, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(28, 86, 104, 10);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStudioCocinaSignTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#FDBA74';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('COCINA', w * 0.5, h * 0.53);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds World 6 (Downtown Studio & Tapas) bespoke 3D PBR industrial loft architecture:
 * - Matte-black steel factory-atelier grid windows across the back wall showing sunset skyline
 * - Overhead black-steel mezzanine truss beams suspending 4 spun-copper dome pendant lamps
 * - Framed mid-century modern Spanish art gallery canvases on the exposed-brick side walls
 * - Sculptural cream ceramic corner planters with layered monstera foliage + copper COCINA marquee.
 */
export function buildWorld6StudioArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  usePbr: boolean;
}): World6StudioArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world6_studio_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const bulbMats: THREE.MeshBasicMaterial[] = [];
  const haloMats: THREE.MeshBasicMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const makeMat = (hex: string, roughness = 0.44, metalness = 0.28) =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity: 0.78,
          })
        : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) })
    );

  const blackSteelMat = makeMat('#1E1D20', 0.36, 0.76);
  const copperMat = makeMat('#D97736', 0.24, 0.84);
  const warmOakMat = makeMat('#B6824E', 0.52, 0.05);
  const ceramicCreamMat = makeMat('#F5EFE4', 0.32, 0.04);
  const monsteraDarkMat = makeMat('#1B5E38', 0.46, 0.02);
  const monsteraLightMat = makeMat('#2E8555', 0.42, 0.02);

  const roomW = Math.max(120, rightX - leftX);
  const roomD = Math.max(120, frontZ - backZ);
  const centerX = (leftX + rightX) * 0.5;

  // 1. MATTE-BLACK STEEL FACTORY-ATELIER GRID WINDOWS (back wall)
  const winXs = [leftX + roomW * 0.16, leftX + roomW * 0.46];
  const winW = 166;
  const winH = 228;
  const winCy = 232;
  const vFrameGeo = trackGeo(new THREE.BoxGeometry(8, winH, 12));
  const hFrameGeo = trackGeo(new THREE.BoxGeometry(winW, 8, 12));
  const vMullGeo = trackGeo(new THREE.BoxGeometry(4, winH - 12, 8));
  const hMullGeo = trackGeo(new THREE.BoxGeometry(winW - 12, 4, 8));

  winXs.forEach((wx) => {
    ([-winW * 0.5, winW * 0.5] as const).forEach((dx) => {
      const vf = new THREE.Mesh(vFrameGeo, blackSteelMat);
      vf.position.set(wx + dx, winCy, backZ + 8);
      staticGroup.add(vf);
    });
    ([-winH * 0.5, winH * 0.5] as const).forEach((dy) => {
      const hf = new THREE.Mesh(hFrameGeo, blackSteelMat);
      hf.position.set(wx, winCy + dy, backZ + 8);
      staticGroup.add(hf);
    });
    ([-winW * 0.17, winW * 0.17] as const).forEach((mx) => {
      const vm = new THREE.Mesh(vMullGeo, blackSteelMat);
      vm.position.set(wx + mx, winCy, backZ + 8);
      staticGroup.add(vm);
    });
    ([-winH * 0.25, 0, winH * 0.25] as const).forEach((my) => {
      const hm = new THREE.Mesh(hMullGeo, blackSteelMat);
      hm.position.set(wx, winCy + my, backZ + 8);
      staticGroup.add(hm);
    });
  });

  // 2. OVERHEAD BLACK-STEEL MEZZANINE TRUSS BEAMS & 4 SPUN-COPPER DOME PENDANTS
  const chordGeo = trackGeo(new THREE.BoxGeometry(roomW, 8, 10));
  const topChord = new THREE.Mesh(chordGeo, blackSteelMat);
  topChord.position.set(centerX, 442, backZ + 94);
  const botChord = new THREE.Mesh(chordGeo, blackSteelMat);
  botChord.position.set(centerX, 412, backZ + 94);
  staticGroup.add(topChord, botChord);

  const strutGeo = trackGeo(new THREE.BoxGeometry(4.5, 36, 6));
  const struts = 10;
  for (let i = 0; i < struts; i++) {
    const sx = leftX + 42 + (i / (struts - 1)) * (roomW - 84);
    const strut = new THREE.Mesh(strutGeo, blackSteelMat);
    strut.position.set(sx, 427, backZ + 94);
    strut.rotation.z = i % 2 === 0 ? 0.58 : -0.58;
    staticGroup.add(strut);
  }

  const cordGeo = trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 62, 6));
  const domeGeo = trackGeo(new THREE.SphereGeometry(22, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(8.5, 10, 8));

  for (let i = 0; i < 4; i++) {
    const px = leftX + roomW * (0.16 + i * 0.22);
    const pz = backZ + 94;
    const cord = new THREE.Mesh(cordGeo, blackSteelMat);
    cord.position.set(px, 382, pz);
    staticGroup.add(cord);

    const dome = new THREE.Mesh(domeGeo, copperMat);
    dome.position.set(px, 344, pz);
    staticGroup.add(dome);

    const bMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFE5A3' }));
    bulbMats.push(bMat);
    const bulb = new THREE.Mesh(bulbGeo, bMat);
    bulb.position.set(px, 342, pz);
    group.add(bulb);

    const hMat = matPool.getAdditive('#FDBA74', 0.44, matPool.warmGlowTex);
    haloMats.push(hMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(138, 138)), hMat);
    halo.position.set(px, 336, pz + 6);
    group.add(halo);
  }

  // 3. FRAMED MID-CENTURY MODERN SPANISH GALLERY ART ON EXPOSED BRICK SIDE WALLS
  const frameGeo = trackGeo(new THREE.BoxGeometry(108, 134, 8));
  const canvasGeo = trackGeo(new THREE.PlaneGeometry(94, 120));
  const picLightGeo = trackGeo(new THREE.BoxGeometry(44, 5, 12));

  let artIdx = 0;
  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX + 10 : rightX - 10;
    const rotY = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    [0.28, 0.62].forEach((frac) => {
      const az = backZ + roomD * frac;
      const aGrp = new THREE.Group();
      aGrp.position.set(wx, 232, az);
      aGrp.rotation.y = rotY;
      aGrp.add(new THREE.Mesh(frameGeo, warmOakMat));

      const tex = createMidCenturyArtTex(artIdx++);
      texs.push(tex);
      const artMat = trackMat(
        usePbr
          ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.56, metalness: 0.02 })
          : new THREE.MeshBasicMaterial({ map: tex })
      );
      const artMesh = new THREE.Mesh(canvasGeo, artMat);
      artMesh.position.z = 4.5;
      aGrp.add(artMesh);

      const lightBar = new THREE.Mesh(picLightGeo, copperMat);
      lightBar.position.set(0, 74, 8);
      aGrp.add(lightBar);
      group.add(aGrp);
    });
  });

  // 4. SCULPTURAL CREAM CERAMIC MONSTERA PLANTERS IN FAR BACK CORNERS
  const planterGeo = trackGeo(new THREE.CylinderGeometry(20, 17, 34, 14));
  const leafGeo = trackGeo(new THREE.DodecahedronGeometry(13, 0));

  [
    [leftX + 36, backZ + 36],
    [rightX - 36, backZ + 36],
  ].forEach(([px, pz]) => {
    const planter = new THREE.Mesh(planterGeo, ceramicCreamMat);
    planter.position.set(px, 17, pz);
    staticGroup.add(planter);
    for (let l = 0; l < 5; l++) {
      const ang = (l / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, l % 2 === 0 ? monsteraDarkMat : monsteraLightMat);
      leaf.scale.set(1.25, 0.55, 0.95);
      leaf.position.set(px + Math.cos(ang) * 14, 42 + (l % 2) * 8, pz + Math.sin(ang) * 14);
      leaf.rotation.set(0.3, ang, 0.25);
      staticGroup.add(leaf);
    }
  });

  // 5. BRUSHED-COPPER & MATTE-BLACK INDUSTRIAL COCINA MARQUEE SIGN
  const cocinaTex = createStudioCocinaSignTex();
  texs.push(cocinaTex);
  const cocinaMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({ map: cocinaTex, roughness: 0.34, metalness: 0.18 })
      : new THREE.MeshBasicMaterial({ map: cocinaTex })
  );
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(150, 56)), cocinaMat);
  cocinaSign.position.set(rightX - 186, 276, backZ + 12);
  group.add(cocinaSign);

  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  const update = (elapsedSec: number, _isDecorUpgraded: boolean, isOutage: boolean) => {
    for (let i = 0; i < bulbMats.length; i++) {
      bulbMats[i].color.setHex(isOutage ? 0x52463a : 0xffe5a3);
    }
    for (let i = 0; i < haloMats.length; i++) {
      haloMats[i].opacity = isOutage ? 0.04 : 0.42 + Math.sin(elapsedSec * 2.0 + i * 1.1) * 0.04;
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
