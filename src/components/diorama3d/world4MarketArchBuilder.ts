import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { enablePbrShadowsOnSubtree } from './worlds36DecorShared';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import { buildWorld36ExteriorSurround } from './worlds36ExteriorBuilder';
import { buildWorld4MarketDecor, World4MarketDecorHandle } from './world4MarketDecorBuilder';

export interface World4MarketArchHandle {
  group: THREE.Group;
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

function createTrencadisCanvasTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F3E8D4';
    ctx.fillRect(0, 0, w, h);
    const palette = [
      '#1D6FA5',
      '#2CA6A4',
      '#EAB308',
      '#D96236',
      '#9F1239',
      '#3B82F6',
      '#F59E0B',
      '#F8F3E6',
    ];
    let seed = 421;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < h; y += 20) {
      for (let x = 0; x < w; x += 20) {
        const cx = x + 10 + (rand() - 0.5) * 4;
        const cy = y + 10 + (rand() - 0.5) * 4;
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.beginPath();
        const sides = 4 + Math.floor(rand() * 3);
        for (let s = 0; s < sides; s++) {
          const ang = (s / sides) * Math.PI * 2 + rand() * 0.4;
          const rad = 7 + rand() * 3.5;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStainedGlassTex(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2B201E';
    ctx.fillRect(0, 0, w, h);
    const panes = 12;
    const pw = w / panes;
    const colors = [
      ['#FDE047', '#F97316'],
      ['#38BDF8', '#2563EB'],
      ['#FB7185', '#BE123C'],
      ['#34D399', '#0D9488'],
      ['#FBBF24', '#EA580C'],
      ['#60A5FA', '#1D4ED8'],
    ];
    for (let i = 0; i < panes; i++) {
      const pair = colors[i % colors.length];
      const grad = ctx.createLinearGradient(0, 8, 0, h - 8);
      grad.addColorStop(0, pair[0]);
      grad.addColorStop(1, pair[1]);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(i * pw + 5, 10, pw - 10, h - 20, [16, 16, 4, 4]);
      ctx.fill();
      // Luminous sunlit highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(i * pw + 9, 16, pw - 18, 22);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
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
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#FEF9C3';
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
 * Builds World 4 (Barcelona Market Velvet) V2 Modernisme Catalan market architecture:
 * - Vibrant Gaudí trencadís mosaic-tiled arches across back & side market bays
 * - Luminous stained-glass clerestory windows running along the upper transom band
 * - Swept-back crimson velvet market drapes with golden tiebacks framing every archway
 * - Perimeter Catalan wrought-iron arcade eaves (zero center camera obstruction)
 * - Hanging warm brass Moroccan/Catalan market lanterns
 * - 5-tier progressive decor via `buildWorld4MarketDecor`
 */
export function buildWorld4MarketArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
}): World4MarketArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, wallH = 520, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world4_market_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const lanternGlowMats: THREE.MeshBasicMaterial[] = [];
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

  const makeMat = (hex: string, roughness: number, metalness: number, envMapIntensity = 0.72) =>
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

  const trencadisTex = trackTex(createTrencadisCanvasTex());
  trencadisTex.repeat.set(2, 2);
  const mosaicMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          map: trencadisTex,
          roughness: 0.32,
          metalness: 0.08,
          envMapIntensity: 0.9,
        })
      : new THREE.MeshBasicMaterial({ map: trencadisTex })
  );

  const stainedGlassTex = trackTex(createStainedGlassTex());
  const stainedGlassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: stainedGlassTex,
      toneMapped: false,
    })
  );

  const crimsonVelvetMat = makeMat('#9F1239', 0.86, 0.02, 0.35);
  const deepBurgundyMat = makeMat('#7F1D1D', 0.88, 0.02, 0.32);
  const brassMat = makeMat('#EAB308', 0.24, 0.85, 1.3);
  const ironMat = makeMat('#2F2624', 0.42, 0.72, 0.85);
  const warmStoneMat = makeMat('#F2E3CA', 0.74, 0.03, 0.48);

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const centerX = (leftX + rightX) * 0.5;
  const centerZ = (backZ + frontZ) * 0.5;

  // 1. Upper Catalan Iron Cornice & Luminous Stained-Glass Clerestory Band
  const clerestoryH = 128;
  const clerestoryY = wallH - clerestoryH * 0.5 - 10;

  const backClerestory = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW - 24, clerestoryH)),
    stainedGlassMat
  );
  backClerestory.position.set(centerX, clerestoryY, backZ + 6);
  staticGroup.add(backClerestory);

  const topRailBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW + 16, 12, 14)), ironMat);
  topRailBack.position.set(centerX, wallH - 4, backZ + 7);
  staticGroup.add(topRailBack);

  const midRailBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW, 9, 12)), brassMat);
  midRailBack.position.set(centerX, wallH - clerestoryH - 14, backZ + 7);
  staticGroup.add(midRailBack);

  // Side stained-glass clerestory ribbons & iron crown beams
  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX : rightX;
    const sideGlass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(roomD - 28, clerestoryH)),
      stainedGlassMat
    );
    sideGlass.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sideGlass.position.set(wx - side * 6, clerestoryY, centerZ);
    staticGroup.add(sideGlass);

    const sideTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 12, roomD + 16)), ironMat);
    sideTop.position.set(wx - side * 7, wallH - 4, centerZ);
    staticGroup.add(sideTop);

    const sideMid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12, 9, roomD)), brassMat);
    sideMid.position.set(wx - side * 7, wallH - clerestoryH - 14, centerZ);
    staticGroup.add(sideMid);
  });

  // 2. Perimeter Catalan Iron Arcade Eaves (hugging outer 44u — open sunlit center)
  const eaveDepth = 44;
  const eaveRise = 26;
  const eaveSlope = Math.atan2(eaveRise, eaveDepth);
  const eaveLen = Math.hypot(eaveDepth, eaveRise);

  const backEaveRidge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomW - 12, 7, 7)),
    ironMat
  );
  backEaveRidge.position.set(centerX, wallH + eaveRise, backZ + eaveDepth);
  staticGroup.add(backEaveRidge);

  const backRibCount = Math.max(7, Math.floor(roomW / 140));
  const backRibGeo = trackGeo(new THREE.BoxGeometry(5, 6, eaveLen + 4));
  for (let i = 0; i <= backRibCount; i++) {
    const rx = leftX + 20 + (i / backRibCount) * (roomW - 40);
    const rib = new THREE.Mesh(backRibGeo, ironMat);
    rib.position.set(rx, wallH + eaveRise * 0.5, backZ + eaveDepth * 0.5);
    rib.rotation.x = -eaveSlope;
    staticGroup.add(rib);
  }

  // 3. Three Grand Back Trencadís Mosaic Archways + Swept-Back Crimson Velvet Drapes
  const archSpecs = [
    { frac: 0.17, width: 192, height: 274 },
    { frac: 0.44, width: 204, height: 278 },
    { frac: 0.7, width: 180, height: 268 },
  ];

  const addVelvetDrapePair = (
    cx: number,
    baseY: number,
    archR: number,
    zPos: number,
    axis: 'back' | 'left' | 'right'
  ) => {
    ([-1, 1] as const).forEach((s) => {
      const drapeH = baseY * 0.88;
      const drapeGeo = trackGeo(new THREE.CylinderGeometry(11, 16, drapeH, 10));
      const drape = new THREE.Mesh(drapeGeo, s < 0 ? crimsonVelvetMat : deepBurgundyMat);
      const tieGeo = trackGeo(new THREE.TorusGeometry(13, 2.5, 6, 12));
      const tie = new THREE.Mesh(tieGeo, brassMat);
      tie.rotation.x = Math.PI * 0.5;

      if (axis === 'back') {
        drape.position.set(cx + s * (archR - 10), drapeH * 0.5 + 14, zPos + 10);
        drape.rotation.z = s * 0.1;
        tie.position.set(cx + s * (archR - 6), drapeH * 0.42 + 14, zPos + 11);
      } else {
        const sideSign = axis === 'left' ? -1 : 1;
        drape.position.set(zPos - sideSign * 10, drapeH * 0.5 + 14, cx + s * (archR - 10));
        drape.rotation.x = -s * 0.1;
        tie.position.set(zPos - sideSign * 11, drapeH * 0.42 + 14, cx + s * (archR - 6));
      }
      staticGroup.add(drape, tie);
    });
  };

  archSpecs.forEach((sp) => {
    const ax = leftX + roomW * sp.frac;
    const archR = sp.width * 0.5;
    const springY = sp.height - archR + 24;

    // Vibrant trencadís mosaic arch ring
    const archRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(archR + 5, 11, 10, 26, Math.PI)),
      mosaicMat
    );
    archRing.position.set(ax, springY, backZ + 6);
    staticGroup.add(archRing);

    // Inner brass fillet arch
    const innerBrass = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(archR - 6, 2.5, 8, 24, Math.PI)),
      brassMat
    );
    innerBrass.position.set(ax, springY, backZ + 9);
    staticGroup.add(innerBrass);

    // Mosaic-clad pilasters flanking each archway
    ([-1, 1] as const).forEach((s) => {
      const pil = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(20, springY + 12, 16)),
        mosaicMat
      );
      pil.position.set(ax + s * (archR + 7), (springY + 12) * 0.5, backZ + 6);
      staticGroup.add(pil);

      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 10, 22)), warmStoneMat);
      cap.position.set(ax + s * (archR + 7), springY + 8, backZ + 7);
      staticGroup.add(cap);
    });

    // Crimson velvet theater/market drapes swept to the sides
    addVelvetDrapePair(ax, springY, archR, backZ, 'back');

    // Warm hexagonal brass hanging market lantern tucked inside the upper arch
    const lanternY = springY + archR * 0.22;
    const lanternZ = backZ + 28;
    const chainLen = Math.max(18, wallH - 18 - lanternY);
    const chain = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.4, 1.4, chainLen, 6)),
      ironMat
    );
    chain.position.set(ax, lanternY + chainLen * 0.5 + 14, lanternZ);
    staticGroup.add(chain);

    const lanternCap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(14, 12, 6)),
      brassMat
    );
    lanternCap.position.set(ax, lanternY + 15, lanternZ);
    staticGroup.add(lanternCap);

    const glowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lanternGlowMats.push(glowMat);
    const lanternBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11, 9, 22, 6)),
      glowMat
    );
    lanternBody.position.set(ax, lanternY, lanternZ);
    staticGroup.add(lanternBody);

    const lanternBase = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(10, 8, 6)),
      brassMat
    );
    lanternBase.rotation.x = Math.PI;
    lanternBase.position.set(ax, lanternY - 14, lanternZ);
    staticGroup.add(lanternBase);
  });

  // 4. Clean Architectural Side-Wall Stone & Catalan Iron Pilasters (no fake blind arches or clipping drapes!)
  const pilCount = Math.max(4, Math.round(roomD / 220));
  const pilH = wallH - clerestoryH - 18;
  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX : rightX;
    for (let i = 0; i <= pilCount; i++) {
      const pz = backZ + 28 + (i / pilCount) * (roomD - 56);
      const pil = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(12, pilH, 16)),
        warmStoneMat
      );
      pil.position.set(wx - side * 6, pilH * 0.5, pz);
      staticGroup.add(pil);

      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 10, 22)), brassMat);
      cap.position.set(wx - side * 7, pilH - 4, pz);
      staticGroup.add(cap);
    }
  });

  // 5. Catalan Crimson-and-Gold COCINA Sign over right kitchen pass
  const cocinaTex = trackTex(createMarketCocinaSignTex());
  const cocinaMat = trackMat(
    new THREE.MeshBasicMaterial({ map: cocinaTex, toneMapped: false })
  );
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(118, 42)), cocinaMat);
  cocinaSign.position.set(leftX + roomW * 0.88, 304, backZ + 8);
  staticGroup.add(cocinaSign);

  enablePbrShadowsOnSubtree(staticGroup, usePbr);
  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  // 5b. Full-frame 3D Barcelona plaza & facade exterior surround
  const exteriorHandle = buildWorld36ExteriorSurround({
    kind: 'market',
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    usePbr,
  });
  group.add(exteriorHandle.group);

  // 6. 5-Tier Progressive Market Decor
  const decorHandle: World4MarketDecorHandle = buildWorld4MarketDecor({
    parent: group,
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    usePbr,
    matPool,
  });

  return {
    group,
    update(elapsedSec, isDecorUpgraded, isOutage, decorTier) {
      const glow = isOutage ? 0.28 : 0.94 + Math.sin(elapsedSec * 3.1) * 0.06;
      lanternGlowMats.forEach((m) => m.color.setRGB(glow, glow * 0.88, glow * 0.58));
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
