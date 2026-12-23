import * as THREE from 'three';
import { createStylizedWallArtTextures } from './world1StylizedTextures';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

export interface StylizedWallArtBundle {
  group: THREE.Group;
  dispose: () => void;
}

/** High-resolution botanical slate-green kitchen chalkboard menu texture. */
function createDetailedKitchenChalkboardTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich dark slate-green chalk surface with gentle hand-wiped dust variation
    const bg = ctx.createRadialGradient(w * 0.48, h * 0.42, 40, w * 0.5, h * 0.5, h * 0.65);
    bg.addColorStop(0, '#27443B');
    bg.addColorStop(0.65, '#1D352E');
    bg.addColorStop(1, '#142621');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle chalk smudge haze
    for (let i = 0; i < 6; i++) {
      const gx = 90 + ((i * 83) % 340);
      const gy = 110 + ((i * 107) % 440);
      const smudge = ctx.createRadialGradient(gx, gy, 8, gx, gy, 95);
      smudge.addColorStop(0, 'rgba(235, 245, 240, 0.045)');
      smudge.addColorStop(1, 'rgba(235, 245, 240, 0)');
      ctx.fillStyle = smudge;
      ctx.fillRect(0, 0, w, h);
    }

    // Crisp double chalk border with corner flourishes
    ctx.strokeStyle = 'rgba(248, 242, 222, 0.34)';
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    // Header
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('LA COMANDA', w * 0.5, 96);

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(108, 114, w - 216, 4);
    ctx.fillStyle = '#FEF3C7';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('Especiales del Día', w * 0.5, 148);

    // Hand-drawn menu items & prices
    const items: Array<[string, string]> = [
      ['Sopa de Tomate', '$12'],
      ['Paella de la Casa', '$18'],
      ['Pan Artesanal', '$8'],
      ['Tapas del Chef', '$15'],
      ['Tarta de Frutas', '$9'],
      ['Café Expreso', '$5'],
    ];
    ctx.textAlign = 'left';
    ctx.font = '600 24px Georgia, serif';
    items.forEach(([dish, price], idx) => {
      const ly = 216 + idx * 62;
      ctx.fillStyle = 'rgba(248, 250, 248, 0.88)';
      ctx.fillText(dish, 56, ly);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FDE68A';
      ctx.fillText(price, w - 56, ly);
      ctx.textAlign = 'left';
      // Dotted chalk leader line
      ctx.fillStyle = 'rgba(248, 250, 248, 0.22)';
      ctx.fillRect(56, ly + 16, w - 112, 2);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/** Loads a painterly JPG asset via TextureLoader and swaps it onto `artMat` cleanly with zero canvas-resize glitch. */
function loadPainterlyArtOntoMaterial(
  artMat: THREE.MeshStandardMaterial,
  url: string,
  maxAnisotropy: number,
  trackTex: (t: THREE.Texture) => void,
  isDisposed: () => boolean
): void {
  if (typeof Image === 'undefined') return;
  const loader = new THREE.TextureLoader();
  loader.load(url, (loadedTex) => {
    if (isDisposed()) {
      loadedTex.dispose();
      return;
    }
    loadedTex.colorSpace = THREE.SRGBColorSpace;
    loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
    loadedTex.magFilter = THREE.LinearFilter;
    loadedTex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    loadedTex.needsUpdate = true;
    trackTex(loadedTex);
    artMat.map = loadedTex;
    artMat.needsUpdate = true;
  });
}

/**
 * Builds a single high-craft 3D mitered framed painting or framed kitchen chalkboard
 * (with real stepped wooden frame rails, inner antique-gold bevel, ivory matte, wall
 * contact drop shadow, and wooden chalk tray + chalk sticks on the chalkboard).
 */
export function buildStylizedSideWallArtPlaque3D(params: {
  name: string;
  side: 'left' | 'right';
  idx: number;
  wallX: number;
  wz: number;
  rotY: number;
  fallbackArtTex: THREE.CanvasTexture;
  shadowMat: THREE.Material;
  maxAnisotropy?: number;
}): StylizedWallArtBundle {
  const {
    name,
    side,
    idx,
    wallX,
    wz,
    rotY,
    fallbackArtTex,
    shadowMat,
    maxAnisotropy = 4,
  } = params;

  const isChalkboard = side === 'right' && idx === 1;
  const group = new THREE.Group();
  group.name = name;
  group.position.set(wallX, 256, wz);
  group.rotation.y = rotY;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  let disposed = false;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const frameW = 158;
  const frameH = 198;
  const railT = 13;
  const frameD = 14;

  // Soft wall contact drop shadow tucked behind frame
  const wallShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(frameW + 28, frameH + 28)),
    shadowMat
  );
  wallShadow.position.set(4, -5, -4.5);
  wallShadow.userData.noMerge = true;
  group.add(wallShadow);

  const woodOuterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(isChalkboard ? '#64361A' : '#73401F'),
      roughness: 0.4,
      metalness: 0.05,
      envMapIntensity: 0.56,
    })
  );
  const woodInnerGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(isChalkboard ? '#9E6334' : '#DFA94E'),
      roughness: 0.3,
      metalness: isChalkboard ? 0.06 : 0.36,
      envMapIntensity: 0.78,
    })
  );
  const matteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FAF2E3'),
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.16,
    })
  );

  // Recessed backing board (no floor shadow casting — wall contact shadow handles depth cleanly)
  const backBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameW - 10, frameH - 10, 5)),
    isChalkboard ? woodOuterMat : matteMat
  );
  backBoard.position.z = -1;
  group.add(backBoard);

  // 4 Real 3D Stepped Outer Frame Rails (true recessed pocket!)
  const hRailGeo = trackGeo(new THREE.BoxGeometry(frameW, railT, frameD));
  const vRailGeo = trackGeo(new THREE.BoxGeometry(railT, frameH - railT * 2, frameD));
  const topRail = new THREE.Mesh(hRailGeo, woodOuterMat);
  topRail.position.set(0, (frameH - railT) * 0.5, 2.5);
  const botRail = new THREE.Mesh(hRailGeo, woodOuterMat);
  botRail.position.set(0, -(frameH - railT) * 0.5, 2.5);
  const leftRail = new THREE.Mesh(vRailGeo, woodOuterMat);
  leftRail.position.set(-(frameW - railT) * 0.5, 0, 2.5);
  const rightRail = new THREE.Mesh(vRailGeo, woodOuterMat);
  rightRail.position.set((frameW - railT) * 0.5, 0, 2.5);
  group.add(topRail, botRail, leftRail, rightRail);

  // Inner antique-gold / warm bevel trim rails inside the frame opening
  const innerW = frameW - railT * 2;
  const innerH = frameH - railT * 2;
  const lipT = 3.5;
  const hLipGeo = trackGeo(new THREE.BoxGeometry(innerW, lipT, 7));
  const vLipGeo = trackGeo(new THREE.BoxGeometry(lipT, innerH, 7));
  const topLip = new THREE.Mesh(hLipGeo, woodInnerGoldMat);
  topLip.position.set(0, (innerH - lipT) * 0.5, 2);
  const botLip = new THREE.Mesh(hLipGeo, woodInnerGoldMat);
  botLip.position.set(0, -(innerH - lipT) * 0.5, 2);
  const leftLip = new THREE.Mesh(vLipGeo, woodInnerGoldMat);
  leftLip.position.set(-(innerW - lipT) * 0.5, 0, 2);
  const rightLip = new THREE.Mesh(vLipGeo, woodInnerGoldMat);
  rightLip.position.set((innerW - lipT) * 0.5, 0, 2);
  group.add(topLip, botLip, leftLip, rightLip);

  // Canvas art plane (or crisp slate-green kitchen chalkboard)
  const initialTex: THREE.CanvasTexture = isChalkboard
    ? (() => {
        const cb = createDetailedKitchenChalkboardTexture(maxAnisotropy);
        texs.push(cb);
        return cb;
      })()
    : fallbackArtTex;

  const artW = isChalkboard ? innerW - 6 : innerW - 18;
  const artH = isChalkboard ? innerH - 6 : innerH - 18;
  const artMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: initialTex,
      roughness: isChalkboard ? 0.78 : 0.42,
      metalness: 0.02,
      envMapIntensity: isChalkboard ? 0.16 : 0.28,
    })
  );
  if (!isChalkboard) {
    const url =
      side === 'left'
        ? idx === 0
          ? './assets/worlds/w1/w1_art_hills.jpg'
          : './assets/worlds/w1/w1_art_street.jpg'
        : './assets/worlds/w1/w1_art_culinary.jpg';
    loadPainterlyArtOntoMaterial(
      artMat,
      url,
      maxAnisotropy,
      (t) => texs.push(t),
      () => disposed
    );
  }
  const artMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(artW, artH)), artMat);
  artMesh.position.set(0, 0, 2.2);
  artMesh.userData.noMerge = true;
  group.add(artMesh);

  // Wooden chalk ledge + tiny white/yellow chalk sticks + felt eraser on the kitchen chalkboard
  if (isChalkboard) {
    const ledge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(frameW + 4, 8, 18)),
      woodOuterMat
    );
    ledge.position.set(0, -frameH * 0.5 + 2, 11);
    group.add(ledge);

    const chalkWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.9 }));
    const chalkYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.9 }));
    const eraserMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9A5B32', roughness: 0.7 }));

    const c1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 18, 8)), chalkWhiteMat);
    c1.rotation.z = Math.PI / 2;
    c1.position.set(-28, -frameH * 0.5 + 8, 13);
    const c2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 14, 8)), chalkYellowMat);
    c2.rotation.z = Math.PI / 2;
    c2.position.set(-4, -frameH * 0.5 + 8, 14);
    const eraser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 6, 9)), eraserMat);
    eraser.position.set(34, -frameH * 0.5 + 9, 13);
    group.add(c1, c2, eraser);
  }

  // Batch static mitered frame rails & inner gold lips into ~2 draw calls per frame
  mergeStaticMeshesByMaterial(group, trackGeo);

  return {
    group,
    dispose: () => {
      disposed = true;
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      group.clear();
    },
  };
}

export { createStylizedWallArtTextures };
