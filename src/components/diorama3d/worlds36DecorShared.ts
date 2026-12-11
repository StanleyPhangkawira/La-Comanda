import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';

export interface DecorResourceTracker {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  makeMat: (
    hex: string,
    roughness?: number,
    metalness?: number,
    envMapIntensity?: number
  ) => THREE.Material;
  makeGlassMat: (
    hex: string,
    opacity?: number,
    roughness?: number,
    metalness?: number
  ) => THREE.Material;
  disposeAll: () => void;
}

/**
 * Generates a subtle procedural painterly/micro-grain CanvasTexture so PBR decor props
 * have tactile surface variation and bump relief instead of flat untextured solid colors.
 */
function createMicroGrainTexture(isWoodLike: boolean): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAEAEA';
    ctx.fillRect(0, 0, size, size);
    let seed = isWoodLike ? 913 : 377;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    if (isWoodLike) {
      // Soft painterly wood-grain / brushed directional variation
      for (let y = 0; y < size; y += 2) {
        const shade = Math.round(218 + (rand() - 0.5) * 34);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(0, y, size, 2);
      }
      ctx.strokeStyle = 'rgba(120,120,120,0.16)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 18; i++) {
        const y0 = rand() * size;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(size * 0.35, y0 + (rand() - 0.5) * 10, size * 0.7, y0 + (rand() - 0.5) * 10, size, y0);
        ctx.stroke();
      }
    } else {
      // Tactile ceramic/stone/foliage painterly mottling
      for (let i = 0; i < 420; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 2 + rand() * 8;
        const shade = Math.round(224 + (rand() - 0.5) * 38);
        ctx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Subtle vertical edge shading for tactile depth
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.10)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Enables grounded 3D shadow casting & receiving across a subtree of static/animated meshes.
 */
export function enablePbrShadowsOnSubtree(root: THREE.Object3D, usePbr: boolean): void {
  if (!usePbr) return;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const isTransparent = Boolean(mat && 'transparent' in mat && mat.transparent);
    const isBasicUnlit = mat instanceof THREE.MeshBasicMaterial;
    obj.castShadow = !isTransparent && !isBasicUnlit;
    obj.receiveShadow = !isTransparent;
  });
}

export function createDecorResourceTracker(usePbr: boolean): DecorResourceTracker {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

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

  // Shared micro-grain PBR maps so every prop has tactile surface detail instead of flat plastic
  const organicGrainTex = usePbr ? trackTex(createMicroGrainTexture(false)) : null;
  const directionalGrainTex = usePbr ? trackTex(createMicroGrainTexture(true)) : null;

  const makeMat = (
    hex: string,
    roughness = 0.52,
    metalness = 0.12,
    envMapIntensity = 0.68
  ): THREE.Material => {
    if (!usePbr) {
      return trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) }));
    }
    const useDir = metalness >= 0.45 || (roughness >= 0.42 && roughness <= 0.62 && metalness <= 0.12);
    const grain = useDir ? directionalGrainTex : organicGrainTex;
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        map: grain,
        bumpMap: grain,
        bumpScale: metalness >= 0.5 ? 0.45 : 0.95,
        roughness,
        metalness,
        envMapIntensity,
      })
    );
  };

  const makeGlassMat = (
    hex: string,
    opacity = 0.45,
    roughness = 0.12,
    metalness = 0.14
  ): THREE.Material =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity: 1.25,
            transparent: true,
            opacity,
            depthWrite: false,
          })
        : new THREE.MeshBasicMaterial({
            color: new THREE.Color(hex),
            transparent: true,
            opacity,
            depthWrite: false,
          })
    );

  const disposeAll = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return { trackGeo, trackMat, trackTex, makeMat, makeGlassMat, disposeAll };
}

/**
 * Resolves the active 0..4 decoration progression tier.
 * - Tier 0: Starter (x1-5) — core architectural silhouette + light accents
 * - Tier 1: Cozy (x6-10) — scattered pots, crates, starter shelves
 * - Tier 2: Bustling (x11-16) — bottle/spice/book shelves, wall plates, extra lighting
 * - Tier 3: Grand Focal (x17-22) — hero architectural centerpieces, nets, garlands, mezzanine
 * - Tier 4: Master Showcase (x23+) — hanging pots, dreamcatchers, sculptures, layered detail
 */
export function resolveDecorTier(isDecorUpgraded: boolean, decorTier?: number): number {
  if (typeof decorTier === 'number' && Number.isFinite(decorTier)) {
    return Math.max(0, Math.min(4, Math.floor(decorTier)));
  }
  return isDecorUpgraded ? 3 : 0;
}

export interface TieredDecorGroups {
  /** Root groups for tiers 0..4 (each holds a `static` sub-group that gets batched). */
  roots: [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  statics: [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  mergeAllStatics: (trackGeo: <T extends THREE.BufferGeometry>(g: T) => T) => void;
  applyTier: (effectiveTier: number) => void;
}

export function createTieredDecorGroups(parent: THREE.Group, prefix: string): TieredDecorGroups {
  const roots = [0, 1, 2, 3, 4].map((t) => {
    const g = new THREE.Group();
    g.name = `${prefix}_tier_${t}`;
    parent.add(g);
    return g;
  }) as [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];

  const statics = roots.map((r, t) => {
    const sg = new THREE.Group();
    sg.name = `${prefix}_tier_${t}_static`;
    r.add(sg);
    return sg;
  }) as [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];

  const mergeAllStatics = (trackGeo: <T extends THREE.BufferGeometry>(g: T) => T) => {
    for (let t = 0; t < roots.length; t++) {
      enablePbrShadowsOnSubtree(roots[t], true);
    }
    for (let t = 0; t < statics.length; t++) {
      if (statics[t].children.length > 0) {
        mergeStaticMeshesByMaterial(statics[t], trackGeo);
      }
    }
  };

  let lastTier = -1;
  const applyTier = (effectiveTier: number) => {
    if (effectiveTier === lastTier) return;
    lastTier = effectiveTier;
    for (let t = 1; t < roots.length; t++) {
      roots[t].visible = effectiveTier >= t;
    }
  };

  // Start at Tier 0 until first update() syncs the live level tier
  applyTier(0);

  return { roots, statics, mergeAllStatics, applyTier };
}

/**
 * Adds a high-craft recessed wooden cabinet shelf stocked with artisanal glass bottles,
 * stoneware jars, linen-bound books, and stacked ceramic plates.
 */
export function buildStockedShelfUnit(params: {
  parent: THREE.Group;
  tracker: DecorResourceTracker;
  width: number;
  height: number;
  depth: number;
  shelves: number;
  woodMat: THREE.Material;
  accentMat: THREE.Material;
  bottleMats: readonly THREE.Material[];
  jarMats: readonly THREE.Material[];
  plateMat?: THREE.Material;
  mode: 'bottles' | 'books' | 'jars' | 'mixed';
  position: [number, number, number];
  rotationY?: number;
}): THREE.Group {
  const {
    parent,
    tracker,
    width,
    height,
    depth,
    shelves,
    woodMat,
    accentMat,
    bottleMats,
    jarMats,
    plateMat,
    mode,
    position,
    rotationY = 0,
  } = params;
  const grp = new THREE.Group();
  grp.position.set(position[0], position[1], position[2]);
  grp.rotation.y = rotationY;

  // Recessed shadow backing panel + molded top crown cornice for real cabinet depth
  const backPanelMat = tracker.makeMat('#3D2B1F', 0.82, 0.04, 0.35);
  const backPanel = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width - 6, height - 4, 2.5)),
    backPanelMat
  );
  backPanel.position.set(0, height * 0.5, -depth * 0.5 + 1.5);
  grp.add(backPanel);

  const crown = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 8, 6.5, depth + 5)),
    woodMat
  );
  crown.position.set(0, height + 2.5, 1.5);
  grp.add(crown);

  // Side uprights
  const sideGeo = tracker.trackGeo(new THREE.BoxGeometry(5.5, height, depth));
  const leftSide = new THREE.Mesh(sideGeo, woodMat);
  leftSide.position.set(-width * 0.5 + 2.75, height * 0.5, 0);
  const rightSide = new THREE.Mesh(sideGeo, woodMat);
  rightSide.position.set(width * 0.5 - 2.75, height * 0.5, 0);
  grp.add(leftSide, rightSide);

  const plankGeo = tracker.trackGeo(new THREE.BoxGeometry(width, 4.5, depth));
  const bracketGeo = tracker.trackGeo(new THREE.BoxGeometry(3.2, 9, depth * 0.65));

  const bottleBodyGeo = tracker.trackGeo(new THREE.CylinderGeometry(3.4, 3.8, 13.5, 12));
  const bottleShoulderGeo = tracker.trackGeo(new THREE.SphereGeometry(3.4, 10, 8));
  const bottleNeckGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.3, 1.9, 6.5, 10));
  const jarGeo = tracker.trackGeo(new THREE.CylinderGeometry(4.8, 4.4, 11.5, 12));
  const jarLidGeo = tracker.trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 2.6, 12));
  const plateGeo = tracker.trackGeo(new THREE.CylinderGeometry(6.6, 5.0, 1.8, 14));
  const bookGeo = tracker.trackGeo(new THREE.BoxGeometry(4.0, 15.5, depth * 0.6));

  for (let s = 0; s <= shelves; s++) {
    const sy = (s / shelves) * height;
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(0, sy, 0);
    grp.add(plank);

    if (s < shelves) {
      ([-width * 0.36, width * 0.36] as const).forEach((bx) => {
        const br = new THREE.Mesh(bracketGeo, accentMat);
        br.position.set(bx, sy - 5.5, -depth * 0.14);
        grp.add(br);
      });

      const slots = Math.max(4, Math.floor((width - 20) / 14));
      for (let i = 0; i < slots; i++) {
        const t = slots === 1 ? 0.5 : i / (slots - 1);
        const ix = -width * 0.5 + 14 + t * (width - 28);
        const seed = s * 17 + i * 7;

        if (mode === 'books' || (mode === 'mixed' && s === 0)) {
          const bMat = bottleMats[seed % bottleMats.length];
          const book = new THREE.Mesh(bookGeo, bMat);
          const scaleH = 0.82 + ((seed * 13) % 5) * 0.07;
          book.scale.set(1, scaleH, 1);
          book.position.set(ix, sy + 2.2 + 7.8 * scaleH, 0.5);
          if (i === slots - 1 && s % 2 === 0) {
            book.rotation.z = 0.22;
          }
          grp.add(book);
        } else if (mode === 'jars' || (mode === 'mixed' && s % 2 === 1 && i % 2 === 0)) {
          const jMat = jarMats[seed % jarMats.length];
          const jar = new THREE.Mesh(jarGeo, jMat);
          jar.position.set(ix, sy + 8, 0.8);
          grp.add(jar);
          const lid = new THREE.Mesh(jarLidGeo, accentMat);
          lid.position.set(ix, sy + 14.8, 0.8);
          grp.add(lid);
        } else if (plateMat && i === slots - 1 && s === 1) {
          for (let p = 0; p < 4; p++) {
            const pl = new THREE.Mesh(plateGeo, plateMat);
            pl.position.set(ix, sy + 3.2 + p * 2.4, 0.5);
            grp.add(pl);
          }
        } else {
          const bMat = bottleMats[seed % bottleMats.length];
          const scaleH = 0.84 + ((seed * 11) % 4) * 0.1;
          const body = new THREE.Mesh(bottleBodyGeo, bMat);
          body.scale.set(1, scaleH, 1);
          body.position.set(ix, sy + 2.2 + 6.8 * scaleH, 0.8);
          grp.add(body);
          const shoulder = new THREE.Mesh(bottleShoulderGeo, bMat);
          shoulder.scale.set(1, 0.65, 1);
          shoulder.position.set(ix, sy + 2.2 + 13.2 * scaleH, 0.8);
          grp.add(shoulder);
          const neck = new THREE.Mesh(bottleNeckGeo, bMat);
          neck.position.set(ix, sy + 2.2 + 13.5 * scaleH + 3.2, 0.8);
          grp.add(neck);
        }
      }
    }
  }

  parent.add(grp);
  return grp;
}

/**
 * Adds a sculpted hanging plant basket with 3 angled suspension cords, rolled ceramic/brass rim,
 * layered radiating fern fronds, and organic cascading tendrils.
 */
export function buildHangingPlantPot(params: {
  parent: THREE.Group;
  tracker: DecorResourceTracker;
  x: number;
  topY: number;
  z: number;
  dropLen: number;
  potMat: THREE.Material;
  cordMat: THREE.Material;
  leafDarkMat: THREE.Material;
  leafLightMat: THREE.Material;
  bloomMat?: THREE.Material;
}): void {
  const {
    parent,
    tracker,
    x,
    topY,
    z,
    dropLen,
    potMat,
    cordMat,
    leafDarkMat,
    leafLightMat,
    bloomMat,
  } = params;
  const potY = topY - dropLen;

  // Top hanging ring + 3 angled suspension chains to the pot rim
  const topRing = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(3.2, 0.9, 6, 12)), cordMat);
  topRing.position.set(x, topY, z);
  parent.add(topRing);

  const cordLen = Math.hypot(dropLen - 4, 11);
  const cordGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.8, 0.8, cordLen, 6));
  for (let c = 0; c < 3; c++) {
    const ang = (c / 3) * Math.PI * 2;
    const cord = new THREE.Mesh(cordGeo, cordMat);
    cord.position.set(x + Math.cos(ang) * 5.5, topY - (dropLen - 4) * 0.5, z + Math.sin(ang) * 5.5);
    cord.rotation.z = -Math.cos(ang) * (11 / dropLen);
    cord.rotation.x = Math.sin(ang) * (11 / dropLen);
    parent.add(cord);
  }

  // Sculpted flared pot with rolled lip rim
  const pot = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(13.5, 8.2, 14, 16)),
    potMat
  );
  pot.position.set(x, potY, z);
  parent.add(pot);

  const rim = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(13.5, 1.8, 8, 18)), potMat);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.set(x, potY + 7, z);
  parent.add(rim);

  // Layered smooth organic fern fronds arching outward
  const frondGeo = tracker.trackGeo(new THREE.SphereGeometry(7.2, 10, 8));
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? leafDarkMat : leafLightMat);
    frond.scale.set(1.45, 0.42, 0.72);
    frond.rotation.y = -ang;
    frond.rotation.z = -0.36;
    frond.position.set(x + Math.cos(ang) * 11, potY + 9.5 + (i % 3) * 2.2, z + Math.sin(ang) * 11);
    parent.add(frond);
  }

  // Organic tapered trailing vine tendrils
  const leafSmallGeo = tracker.trackGeo(new THREE.SphereGeometry(3.8, 8, 6));
  for (let v = 0; v < 5; v++) {
    const ang = (v / 5) * Math.PI * 2 + 0.3;
    const len = 3 + (v % 3);
    for (let k = 0; k < len; k++) {
      const s = 1 - k * 0.14;
      const leaf = new THREE.Mesh(leafSmallGeo, k % 2 === 0 ? leafLightMat : leafDarkMat);
      leaf.scale.set(1.2 * s, 0.45 * s, 0.75 * s);
      leaf.rotation.y = -ang + k * 0.5;
      leaf.position.set(
        x + Math.cos(ang) * (13 + k * 1.2),
        potY + 3 - k * 6.8,
        z + Math.sin(ang) * (13 + k * 1.2)
      );
      parent.add(leaf);
    }
  }

  if (bloomMat) {
    const bloomGeo = tracker.trackGeo(new THREE.SphereGeometry(3.0, 8, 6));
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + 0.4;
      const bl = new THREE.Mesh(bloomGeo, bloomMat);
      bl.position.set(x + Math.cos(ang) * 8.5, potY + 13.5, z + Math.sin(ang) * 8.5);
      parent.add(bl);
    }
  }
}

/**
 * Adds a woven bohemian/coastal dreamcatcher with concentric rings, radial web spokes,
 * beads, and hanging feathers. Faces +Z in local space.
 */
export function buildDreamcatcherProp(params: {
  parent: THREE.Group;
  tracker: DecorResourceTracker;
  position: [number, number, number];
  rotationY?: number;
  radius: number;
  ringMat: THREE.Material;
  webMat: THREE.Material;
  featherMatA: THREE.Material;
  featherMatB: THREE.Material;
  beadMat: THREE.Material;
}): void {
  const {
    parent,
    tracker,
    position,
    rotationY = 0,
    radius,
    ringMat,
    webMat,
    featherMatA,
    featherMatB,
    beadMat,
  } = params;
  const grp = new THREE.Group();
  grp.position.set(position[0], position[1], position[2]);
  grp.rotation.y = rotationY;

  grp.add(new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(radius, 2.2, 10, 24)), ringMat));
  grp.add(
    new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(radius * 0.56, 1.1, 8, 18)), webMat)
  );
  const spokeGeo = tracker.trackGeo(new THREE.BoxGeometry(radius * 1.92, 1.2, 1.2));
  for (let s = 0; s < 4; s++) {
    const sp = new THREE.Mesh(spokeGeo, webMat);
    sp.rotation.z = (s * Math.PI) / 4;
    grp.add(sp);
  }
  const centerBead = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(3.2, 10, 8)), beadMat);
  grp.add(centerBead);

  const cordGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.8, 0.8, radius * 1.15, 6));
  const featherGeo = tracker.trackGeo(new THREE.ConeGeometry(4.2, 16, 8));
  const smallBeadGeo = tracker.trackGeo(new THREE.SphereGeometry(2.2, 8, 6));
  ([-0.55, 0, 0.55] as const).forEach((frac, idx) => {
    const fx = frac * radius;
    const lenScale = idx === 1 ? 1.25 : 0.9;
    const cord = new THREE.Mesh(cordGeo, webMat);
    cord.scale.set(1, lenScale, 1);
    cord.position.set(fx, -radius - radius * 0.55 * lenScale, 0);
    grp.add(cord);

    const bead = new THREE.Mesh(smallBeadGeo, beadMat);
    bead.position.set(fx, -radius - radius * 0.45 * lenScale, 0);
    grp.add(bead);

    const feather = new THREE.Mesh(featherGeo, idx % 2 === 0 ? featherMatA : featherMatB);
    feather.rotation.z = Math.PI;
    feather.scale.set(0.8, 1, 0.35);
    feather.position.set(fx, -radius - radius * 1.15 * lenScale - 6, 0);
    grp.add(feather);
  });

  parent.add(grp);
}

/**
 * Adds a sculpted cluster of rolled-rim ceramic/terracotta planters with dark soil
 * and lush multi-layered botanical fronds (replaces low-poly dodecahedron blobs).
 */
export function buildScatteredPotCluster(params: {
  parent: THREE.Group;
  tracker: DecorResourceTracker;
  x: number;
  z: number;
  potMatA: THREE.Material;
  potMatB: THREE.Material;
  leafDarkMat: THREE.Material;
  leafLightMat: THREE.Material;
  bloomMat?: THREE.Material;
  scale?: number;
}): void {
  const {
    parent,
    tracker,
    x,
    z,
    potMatA,
    potMatB,
    leafDarkMat,
    leafLightMat,
    bloomMat,
    scale = 1,
  } = params;
  const soilMat = tracker.makeMat('#3D2B1F', 0.92, 0.01, 0.25);
  const specs = [
    { dx: 0, dz: 0, rTop: 15.5, rBot: 10.2, h: 25, mat: potMatA, fronds: 9 },
    { dx: 21 * scale, dz: 11 * scale, rTop: 11, rBot: 7.6, h: 18, mat: potMatB, fronds: 7 },
    { dx: -16 * scale, dz: 14 * scale, rTop: 8.8, rBot: 6.2, h: 14, mat: potMatA, fronds: 6 },
  ];
  const leafGeo = tracker.trackGeo(new THREE.SphereGeometry(7.8 * scale, 10, 8));
  const bloomGeo = tracker.trackGeo(new THREE.SphereGeometry(3.0 * scale, 8, 6));

  specs.forEach((sp, idx) => {
    const px = x + sp.dx;
    const pz = z + sp.dz;
    const h = sp.h * scale;
    const rTop = sp.rTop * scale;
    const rBot = sp.rBot * scale;

    const pot = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, 16)),
      sp.mat
    );
    pot.position.set(px, h * 0.5, pz);
    parent.add(pot);

    // Rolled pottery rim + dark soil surface
    const rim = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(rTop, 2.0 * scale, 8, 16)),
      sp.mat
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(px, h - 0.5 * scale, pz);
    parent.add(rim);

    const soil = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(rTop * 0.88, rTop * 0.88, 1.5 * scale, 14)),
      soilMat
    );
    soil.position.set(px, h - 1.2 * scale, pz);
    parent.add(soil);

    // Two-tier radiating organic foliage fronds
    for (let f = 0; f < sp.fronds; f++) {
      const ang = (f / sp.fronds) * Math.PI * 2 + idx * 0.7;
      const isUpper = f % 2 === 0;
      const leaf = new THREE.Mesh(leafGeo, isUpper ? leafLightMat : leafDarkMat);
      leaf.scale.set(isUpper ? 1.25 : 1.55, 0.36, 0.68);
      leaf.rotation.y = -ang;
      leaf.rotation.z = isUpper ? 0.35 : -0.28;
      const dist = rTop * (isUpper ? 0.45 : 0.72);
      leaf.position.set(
        px + Math.cos(ang) * dist,
        h + (isUpper ? 11 : 6.5) * scale,
        pz + Math.sin(ang) * dist
      );
      parent.add(leaf);
    }

    if (bloomMat && idx < 2) {
      for (let b = 0; b < 3; b++) {
        const ang = (b / 3) * Math.PI * 2 + idx;
        const bl = new THREE.Mesh(bloomGeo, bloomMat);
        bl.position.set(
          px + Math.cos(ang) * rTop * 0.45,
          h + 13.5 * scale,
          pz + Math.sin(ang) * rTop * 0.45
        );
        parent.add(bl);
      }
    }
  });
}

/**
 * Adds an organic sculpted botanical garland with a curved woody stem and overlapping
 * multi-scale rotated leaf sprigs (replaces uniform green marble rows).
 */
export function buildWallVineCluster(params: {
  parent: THREE.Group;
  tracker: DecorResourceTracker;
  x: number;
  y: number;
  z: number;
  length: number;
  axis: 'x' | 'z';
  leafDarkMat: THREE.Material;
  leafLightMat: THREE.Material;
  bloomMat?: THREE.Material;
  nodes?: number;
}): void {
  const {
    parent,
    tracker,
    x,
    y,
    z,
    length,
    axis,
    leafDarkMat,
    leafLightMat,
    bloomMat,
    nodes = 13,
  } = params;

  const stemMat = tracker.makeMat('#4A3A24', 0.84, 0.02, 0.3);
  const leafGeo = tracker.trackGeo(new THREE.SphereGeometry(6.8, 10, 8));
  const bloomGeo = tracker.trackGeo(new THREE.SphereGeometry(3.2, 8, 6));

  const count = Math.max(12, nodes + 4);
  for (let i = 0; i < count; i++) {
    const frac = i / Math.max(1, count - 1);
    const t = frac - 0.5;
    const droop = Math.sin(frac * Math.PI) * 24;
    const px = axis === 'x' ? x + t * length : x;
    const pz = axis === 'z' ? z + t * length : z;
    const py = y - droop;

    // Subtle woody vine stem link
    if (i < count - 1) {
      const stem = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(1.1, 1.1, length / count + 4, 6)),
        stemMat
      );
      stem.position.set(px, py, pz);
      if (axis === 'x') stem.rotation.z = Math.PI * 0.5;
      else stem.rotation.x = Math.PI * 0.5;
      parent.add(stem);
    }

    // 2 overlapping organic rotated leaf sprigs per node (natural varied silhouette)
    for (let s = 0; s < 2; s++) {
      const leaf = new THREE.Mesh(leafGeo, (i + s) % 2 === 0 ? leafDarkMat : leafLightMat);
      const scaleMul = 0.72 + ((i * 7 + s * 5) % 5) * 0.12;
      leaf.scale.set(1.35 * scaleMul, 0.42 * scaleMul, 0.78 * scaleMul);
      const jitter = (s === 0 ? -1 : 1) * 5.2;
      leaf.position.set(
        px + (axis === 'x' ? jitter * 0.4 : jitter * 0.35),
        py + (s === 0 ? 3.5 : -4.2),
        pz + (axis === 'z' ? jitter * 0.4 : 3.2)
      );
      leaf.rotation.set(0.3 * (s === 0 ? 1 : -1), i * 0.6 + s * 1.4, (s === 0 ? 0.45 : -0.52));
      parent.add(leaf);
    }

    if (bloomMat && i % 3 === 1) {
      const bl = new THREE.Mesh(bloomGeo, bloomMat);
      bl.position.set(px + (axis === 'x' ? 2 : 3), py - 3, pz + (axis === 'z' ? 2 : 5));
      parent.add(bl);
    }
  }
}

/**
 * Adds a gallery cluster of hand-painted glazed ceramic wall plates mounted flat against a wall.
 */
export function buildWallPlateCluster(params: {
  parent: THREE.Group;
  tracker: DecorResourceTracker;
  wallX: number;
  centerY: number;
  centerZ: number;
  side: -1 | 1;
  rimMats: readonly THREE.Material[];
  centerMats: readonly THREE.Material[];
}): void {
  const { parent, tracker, wallX, centerY, centerZ, side, rimMats, centerMats } = params;
  const offsets: Array<[number, number, number]> = [
    [0, 0, 18],
    [-28, 16, 13],
    [26, 12, 14],
    [-14, -22, 11],
    [22, -18, 12],
  ];
  offsets.forEach(([dz, dy, r], idx) => {
    const rim = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(r, r * 0.82, 3.4, 18)),
      rimMats[idx % rimMats.length]
    );
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wallX - side * 2.5, centerY + dy, centerZ + dz);
    parent.add(rim);

    const inner = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 4.2, 16)),
      centerMats[idx % centerMats.length]
    );
    inner.rotation.z = Math.PI / 2;
    inner.position.set(wallX - side * 3.4, centerY + dy, centerZ + dz);
    parent.add(inner);
  });
}
