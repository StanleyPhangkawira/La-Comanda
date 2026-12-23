import * as THREE from 'three';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import {
  buildStockedShelfUnit,
  buildWallVineCluster,
  createDecorResourceTracker,
  createTieredDecorGroups,
  resolveDecorTier,
} from './worlds36DecorShared';
import { mountWorld7GlbProp } from './world7GlbLoader';
import {
  acquireCachedCanvasTexture,
  loadCachedImageElement,
} from './cache/pbrTextureCache';

export interface World7BotanicalDecorHandle {
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

function createBotanicalChalkboardTex(title: string, items: string[]): THREE.CanvasTexture {
  const key = `w7_chalkboard|${title}|${items.join('|')}`;
  return acquireCachedCanvasTexture(key, () => {
    const w = 180;
    const h = 280;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#18241C';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#6E4726';
      ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.strokeStyle = '#D4A853';
      ctx.lineWidth = 2;
      ctx.strokeRect(15, 15, w - 30, h - 30);

      ctx.fillStyle = '#F6E8C3';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, w * 0.5, 48);

      ctx.strokeStyle = 'rgba(212, 168, 83, 0.65)';
      ctx.beginPath();
      ctx.moveTo(28, 60);
      ctx.lineTo(w - 28, 60);
      ctx.stroke();

      ctx.fillStyle = 'rgba(241, 248, 238, 0.88)';
      ctx.font = '14px Georgia, serif';
      items.forEach((line, idx) => {
        ctx.fillText(line, w * 0.5, 92 + idx * 28);
      });
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

function createFramedBotanicalArtTex(
  imageUrl: string,
  accentHex: string,
  isDisposed: () => boolean
): THREE.CanvasTexture {
  return acquireCachedCanvasTexture(`w7_art|${imageUrl}|${accentHex}`, () => {
    const w = 256;
    const h = 340;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#F4EBDA';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#C9B796';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.48, 56, 86, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;

    void loadCachedImageElement(imageUrl).then((img) => {
      if (!img || !ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      tex.needsUpdate = true;
    });
    void isDisposed;
    return tex;
  });
}

/**
 * Builds World 7 (Botanical Invernadero) 5-tier progressive conservatory decor:
 * - Tier 0 (L1-5): Starter Blender terracotta urn planters + wooden entrance easel menu
 * - Tier 1 (L6-10 / x6): Stocked cedar apothecary herb & botanical tea shelf + back corner urn
 * - Tier 2 (L11-16 / x11): Framed vintage botanical illustration plates (Nano Banana 3 art) on
 *                          left & right walls + ornate carved right-wall Specials chalkboard
 * - Tier 3 (L17-22 / x17): Hero Blender tiered limestone fountain (left wall) + Blender wrought-iron
 *                          & sage-cushioned garden bench + upper conservatory ivy garlands
 * - Tier 4 (L23-32 / x23): 4 Blender hanging terracotta fern baskets + twinkling golden fairy-light
 *                          string garlands draped cleanly around the conservatory eaves
 */
export function buildWorld7BotanicalDecor(params: {
  parent: THREE.Group;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
  matPool: World1UnlitMaterialPool;
}): World7BotanicalDecorHandle {
  const { parent, leftX, rightX, backZ, frontZ, wallH = 490, usePbr } = params;
  const tracker = createDecorResourceTracker(usePbr);
  const tiered = createTieredDecorGroups(parent, 'w7_decor');

  let disposed = false;
  const isDisposed = () => disposed;

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const fairyBulbMats: THREE.MeshBasicMaterial[] = [];
  let fountainWaterMesh: THREE.Mesh | null = null;

  const warmOakMat = tracker.makeMat('#8E5D36', 0.54, 0.05, 0.62);
  const darkWoodMat = tracker.makeMat('#4E321D', 0.58, 0.05, 0.52);
  const brassMat = tracker.makeMat('#D4A345', 0.28, 0.84, 1.18);
  const terracottaMat = tracker.makeMat('#C46745', 0.68, 0.03, 0.5);
  const creamCeramicMat = tracker.makeMat('#F5EFE2', 0.46, 0.04, 0.6);
  const leafDarkMat = tracker.makeMat('#1F5B33', 0.72, 0.02, 0.46);
  const leafLightMat = tracker.makeMat('#479450', 0.68, 0.02, 0.48);
  const bloomRoseMat = tracker.makeMat('#EC6A84', 0.52, 0.03, 0.58);
  const bottleMats = [
    tracker.makeMat('#2B7A4B', 0.18, 0.1, 1.05),
    tracker.makeMat('#D97706', 0.2, 0.1, 1.02),
    tracker.makeMat('#9333EA', 0.2, 0.1, 1.0),
    tracker.makeMat('#0D9488', 0.18, 0.1, 1.05),
  ];
  const jarMats = [creamCeramicMat, terracottaMat, tracker.makeMat('#86A873', 0.52, 0.04, 0.56)];

  // =========================================================================
  // TIER 0 (Starter): Corner Blender Terracotta Urn Planters + Entrance Easel
  // =========================================================================
  const t0Root = tiered.roots[0];
  const t0Static = tiered.statics[0];

  mountWorld7GlbProp(
    {
      id: 'botanical_planter',
      parent: t0Root,
      position: [leftX + 36, 0, frontZ - 28],
      targetHeight: 78,
      rotationY: 0.35,
      contactShadow: { radiusX: 34 },
    },
    isDisposed
  );
  mountWorld7GlbProp(
    {
      id: 'botanical_planter',
      parent: t0Root,
      position: [rightX - 38, 0, frontZ - 28],
      targetHeight: 76,
      rotationY: -0.5,
      contactShadow: { radiusX: 34 },
    },
    isDisposed
  );

  // Cozy front-left wooden A-frame chalkboard easel
  const easelTex = tracker.trackTex(
    createBotanicalChalkboardTex('MENU', ['Infusion Floral', 'Ensalada Verde', 'Tarta de Higo', 'Te de Lavanda'])
  );
  const easelMat = tracker.trackMat(new THREE.MeshBasicMaterial({ map: easelTex }));
  const ex = leftX + 54;
  const ez = frontZ - 92;
  const board = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(3.5, 44, 30)), darkWoodMat);
  board.position.set(ex, 26, ez);
  board.rotation.set(0, 0.38, -0.14);
  t0Static.add(board);
  const boardFace = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(25, 38)), easelMat);
  boardFace.position.set(ex + 2.4, 26, ez + 1);
  boardFace.rotation.set(0, Math.PI * 0.5 + 0.38, -0.14);
  t0Root.add(boardFace);

  // =========================================================================
  // TIER 1 (Cozy — x6): Apothecary Herb/Tea Shelf + Back-Left Corner Urn (Lazy)
  // =========================================================================
  tiered.setLazyTierBuilder(1, () => {
    const t1Root = tiered.roots[1];
    const t1Static = tiered.statics[1];

    mountWorld7GlbProp(
      {
        id: 'botanical_planter',
        parent: t1Root,
        position: [leftX + 36, 0, backZ + 36],
        targetHeight: 82,
        rotationY: 0.7,
        contactShadow: { radiusX: 36 },
      },
      isDisposed
    );

    buildStockedShelfUnit({
      parent: t1Static,
      tracker,
      width: 96,
      height: 102,
      depth: 18,
      shelves: 3,
      woodMat: warmOakMat,
      accentMat: brassMat,
      bottleMats,
      jarMats,
      plateMat: creamCeramicMat,
      mode: 'mixed',
      position: [rightX - 12, 86, backZ + roomD * 0.25],
      rotationY: -Math.PI * 0.5,
    });
  });

  // =========================================================================
  // TIER 2 (Bustling — x11): Framed Vintage Botanical Illustration Plates
  //                          + Ornate Carved Right-Wall Specials Chalkboard (Lazy)
  // =========================================================================
  tiered.setLazyTierBuilder(2, () => {
    const t2Root = tiered.roots[2];
    const t2Static = tiered.statics[2];

    const artTex1 = tracker.trackTex(
      createFramedBotanicalArtTex('./assets/worlds/w7/w7_art_botanical_1.jpg', '#3E7B4F', isDisposed)
    );
    const artTex2 = tracker.trackTex(
      createFramedBotanicalArtTex('./assets/worlds/w7/w7_art_botanical_2.jpg', '#9E7B3A', isDisposed)
    );
    const artMat1 = tracker.trackMat(new THREE.MeshBasicMaterial({ map: artTex1 }));
    const artMat2 = tracker.trackMat(new THREE.MeshBasicMaterial({ map: artTex2 }));

    const addBotanicalFrame = (
      x: number,
      y: number,
      z: number,
      rotY: number,
      artMat: THREE.Material
    ) => {
      const fw = 92;
      const fh = 122;
      const frameMesh = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(fw + 12, fh + 12, 7)),
        warmOakMat
      );
      frameMesh.position.set(x, y, z);
      frameMesh.rotation.y = rotY;
      t2Static.add(frameMesh);

      const artPlane = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(fw, fh)), artMat);
      const nx = Math.sin(rotY) * 4.2;
      const nz = Math.cos(rotY) * 4.2;
      artPlane.position.set(x + nx, y, z + nz);
      artPlane.rotation.y = rotY;
      t2Root.add(artPlane);
    };

    addBotanicalFrame(leftX + 5, 198, backZ + roomD * 0.28, Math.PI * 0.5, artMat1);
    addBotanicalFrame(leftX + 5, 198, backZ + roomD * 0.64, Math.PI * 0.5, artMat2);
    addBotanicalFrame(rightX - 5, 198, backZ + roomD * 0.44, -Math.PI * 0.5, artMat2);

    const specialsTex = tracker.trackTex(
      createBotanicalChalkboardTex('ESPECIALES', [
        'Te de Jazmin',
        'Sopa de Calabaza',
        'Risotto de Setas',
        'Sorbete de Rosas',
        'Miel de Azahar',
      ])
    );
    const specialsMat = tracker.trackMat(new THREE.MeshBasicMaterial({ map: specialsTex }));
    const specialsFrame = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(102, 134, 8)),
      darkWoodMat
    );
    specialsFrame.position.set(rightX - 5, 186, backZ + roomD * 0.72);
    specialsFrame.rotation.y = -Math.PI * 0.5;
    t2Static.add(specialsFrame);

    const specialsFace = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(90, 120)), specialsMat);
    specialsFace.position.set(rightX - 9.6, 186, backZ + roomD * 0.72);
    specialsFace.rotation.y = -Math.PI * 0.5;
    t2Root.add(specialsFace);
  });

  // =========================================================================
  // TIER 3 (Grand Focal — x17): Expanded Outer Conservatory Bay Props (Lazy)
  // =========================================================================
  tiered.setLazyTierBuilder(3, () => {
    const t3Root = tiered.roots[3];
    const t3Static = tiered.statics[3];
    const isShellExpanded = roomW > 1540;

    if (isShellExpanded) {
      mountWorld7GlbProp(
        {
          id: 'fountain',
          parent: t3Root,
          position: [leftX + 54, 0, backZ + 68],
          targetHeight: 108,
          contactShadow: { radiusX: 54 },
          onLoaded: (inst) => {
            inst.traverse((obj) => {
              if (obj instanceof THREE.Mesh && obj.name.toLowerCase().includes('water')) {
                fountainWaterMesh = obj;
              }
            });
          },
        },
        isDisposed
      );

      mountWorld7GlbProp(
        {
          id: 'garden_bench',
          parent: t3Root,
          position: [leftX + 34, 0, frontZ - 142],
          targetHeight: 70,
          rotationY: Math.PI * 0.5,
          contactShadow: { radiusX: 32, radiusZ: 56 },
        },
        isDisposed
      );
    }

    buildWallVineCluster({
      parent: t3Static,
      tracker,
      x: leftX + 12,
      y: wallH - 110,
      z: backZ + roomD * 0.5,
      length: roomD * 0.76,
      axis: 'z',
      leafDarkMat,
      leafLightMat,
      bloomMat: bloomRoseMat,
      nodes: 14,
    });
    buildWallVineCluster({
      parent: t3Static,
      tracker,
      x: rightX - 12,
      y: wallH - 110,
      z: backZ + roomD * 0.5,
      length: roomD * 0.72,
      axis: 'z',
      leafDarkMat,
      leafLightMat,
      bloomMat: bloomRoseMat,
      nodes: 13,
    });
    buildWallVineCluster({
      parent: t3Static,
      tracker,
      x: leftX + roomW * 0.42,
      y: wallH - 96,
      z: backZ + 14,
      length: roomW * 0.68,
      axis: 'x',
      leafDarkMat,
      leafLightMat,
      bloomMat: bloomRoseMat,
      nodes: 15,
    });
  });

  // =========================================================================
  // TIER 4 (Master Showcase — x23): Hanging Fern Baskets + Fairy Lights (Lazy)
  // =========================================================================
  tiered.setLazyTierBuilder(4, () => {
    const t4Root = tiered.roots[4];
    const t4Static = tiered.statics[4];

    const basketSpots: Array<[number, number, number]> = [
      [leftX + roomW * 0.295, wallH - 196, backZ + 36],
      [leftX + roomW * 0.545, wallH - 196, backZ + 36],
      [leftX + 36, wallH - 208, backZ + roomD * 0.36],
      [rightX - 36, wallH - 208, backZ + roomD * 0.54],
    ];
    basketSpots.forEach(([bx, by, bz], idx) => {
      mountWorld7GlbProp(
        {
          id: 'hanging_basket',
          parent: t4Root,
          position: [bx, by, bz],
          targetHeight: 82,
          rotationY: idx * 0.9,
        },
        isDisposed
      );
    });

    const bulbGeo = tracker.trackGeo(new THREE.SphereGeometry(3.4, 7, 6));
    for (let p = 0; p < 4; p++) {
      fairyBulbMats.push(tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a })));
    }
    let bulbIdx = 0;
    const addFairyStrand = (
      count: number,
      posFn: (t: number) => [number, number, number]
    ) => {
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const [fx, fy, fz] = posFn(t);
        const bMat = fairyBulbMats[bulbIdx % fairyBulbMats.length];
        bulbIdx += 1;
        const bulb = new THREE.Mesh(bulbGeo, bMat);
        bulb.position.set(fx, fy, fz);
        t4Static.add(bulb);
      }
    };

    addFairyStrand(14, (t) => [
      leftX + 36 + t * (roomW - 72),
      wallH - 114 - Math.abs(Math.sin(t * Math.PI * 4)) * 12,
      backZ + 22,
    ]);
    addFairyStrand(9, (t) => [
      leftX + 20,
      wallH - 122 - Math.abs(Math.sin(t * Math.PI * 3)) * 10,
      backZ + 44 + t * (roomD - 92),
    ]);
    addFairyStrand(9, (t) => [
      rightX - 20,
      wallH - 122 - Math.abs(Math.sin(t * Math.PI * 3)) * 10,
      backZ + 44 + t * (roomD - 92),
    ]);
  });

  tiered.mergeAllStatics(tracker.trackGeo);

  return {
    update(elapsedSec, isDecorUpgraded, isOutage, decorTier) {
      const effectiveTier = resolveDecorTier(isDecorUpgraded, decorTier);
      tiered.applyTier(effectiveTier);

      if (effectiveTier >= 3 && fountainWaterMesh) {
        fountainWaterMesh.position.y = Math.sin(elapsedSec * 3.6) * 0.008;
      }
      if (effectiveTier >= 4) {
        for (let i = 0; i < fairyBulbMats.length; i++) {
          const twinkle = isOutage
            ? 0.22
            : 0.88 + Math.sin(elapsedSec * 3.2 + i * 0.9) * 0.12;
          fairyBulbMats[i].color.setRGB(twinkle, twinkle * 0.92, twinkle * 0.62);
        }
      }
    },
    dispose() {
      disposed = true;
      tracker.disposeAll();
    },
  };
}
