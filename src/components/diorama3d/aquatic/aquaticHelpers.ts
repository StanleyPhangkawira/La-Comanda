import * as THREE from 'three';
import { WORLD1_PLINTH_H, WORLD1_ROOM_D, WORLD1_ROOM_W } from '../world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from '../world1LightingAndMats';

export interface SwimTrack {
  obj: THREE.Object3D;
  centerX: number;
  centerY: number;
  centerZ: number;
  ampX: number;
  ampY: number;
  ampZ: number;
  speed: number;
  phase: number;
  mode: 'patrolX' | 'orbitXZ' | 'bobY';
}

export interface BubbleClusterTrack {
  mesh: THREE.Mesh;
  baseY: number;
  range: number;
  speed: number;
  phase: number;
}

export interface AquaticBuildCtx {
  group: THREE.Group;
  mats: World1UnlitMaterialPool;
  halfW: number;
  halfD: number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  swimTracks: SwimTrack[];
  bubbleClusters: BubbleClusterTrack[];
  warmGlowMats: THREE.MeshBasicMaterial[];
  aquaGlowMats: THREE.MeshBasicMaterial[];
  hullDarkMat: THREE.Material;
  hullMidMat: THREE.Material;
  hullLightMat: THREE.Material;
  deckMainMat: THREE.Material;
  deckPathMat: THREE.Material;
  brassDarkMat: THREE.Material;
  brassMidMat: THREE.Material;
  brassBrightMat: THREE.Material;
  glassCyanMat: THREE.Material;
  glassBrightMat: THREE.Material;
  waterDeepMat: THREE.Material;
  waterBrightMat: THREE.Material;
  sandMat: THREE.Material;
  marbleMat: THREE.Material;
  marbleShadowMat: THREE.Material;
  boothTealMat: THREE.Material;
  boothTopMat: THREE.Material;
  woodWarmMat: THREE.Material;
  creamMat: THREE.Material;
  kelpDarkMat: THREE.Material;
  kelpMidMat: THREE.Material;
  kelpLightMat: THREE.Material;
  coralPinkMat: THREE.Material;
  coralOrangeMat: THREE.Material;
  coralPurpleMat: THREE.Material;
  coralTealMat: THREE.Material;
  coralYellowMat: THREE.Material;
  addCoralCluster: (parent: THREE.Object3D, x: number, y: number, z: number, scale?: number) => void;
  addKelpPlanter: (x: number, z: number, scale?: number) => void;
  addShellSconce: (x: number, y: number, z: number, rotY?: number) => void;
  createFish: (bodyHex: string, finHex: string, scale?: number) => THREE.Group;
  createSeaTurtle: (scale?: number) => THREE.Group;
  createJellyfish: (hex: string, scale?: number) => THREE.Group;
  addBubbleColumn: (x: number, z: number, height?: number, radius?: number) => void;
}

export function makeOceanBackdropTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich sunlit underwater gradient from surface cyan-gold down to deep reef navy
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#A5F3FC');
    grad.addColorStop(0.18, '#38BDF8');
    grad.addColorStop(0.55, '#0E7490');
    grad.addColorStop(0.85, '#0B4A6F');
    grad.addColorStop(1, '#072C47');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Shimmering water surface caustics near top
    ctx.fillStyle = 'rgba(224, 249, 255, 0.35)';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 62 + 24, 28 + (i % 3) * 14, 56, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft distant underwater shafts of light
    for (let i = 0; i < 6; i++) {
      const rx = 120 + i * 160;
      const beamGrad = ctx.createLinearGradient(rx, 0, rx - 40, h * 0.85);
      beamGrad.addColorStop(0, 'rgba(207, 250, 254, 0.32)');
      beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(rx - 28, 0);
      ctx.lineTo(rx + 42, 0);
      ctx.lineTo(rx + 10, h * 0.85);
      ctx.lineTo(rx - 86, h * 0.85);
      ctx.closePath();
      ctx.fill();
    }

    // Distant silhouette fish schools
    ctx.fillStyle = 'rgba(12, 74, 110, 0.36)';
    for (let s = 0; s < 32; s++) {
      const fx = ((s * 97) % (w - 40)) + 20;
      const fy = 110 + ((s * 43) % 210);
      ctx.beginPath();
      ctx.ellipse(fx, fy, 11, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAquaticBuildCtx(
  group: THREE.Group,
  mats: World1UnlitMaterialPool,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): AquaticBuildCtx {
  const swimTracks: SwimTrack[] = [];
  const bubbleClusters: BubbleClusterTrack[] = [];
  const warmGlowMats: THREE.MeshBasicMaterial[] = [];
  const aquaGlowMats: THREE.MeshBasicMaterial[] = [];

  // Core Aquatic Palette Materials
  const hullDarkMat = mats.getSolid('#0A324D');
  const hullMidMat = mats.getSolid('#11476B');
  const hullLightMat = mats.getSolid('#195C87');
  const deckMainMat = mats.getSolid('#135A7A');
  const deckPathMat = mats.getSolid('#278BA8');
  const brassDarkMat = mats.getSolid('#785322');
  const brassMidMat = mats.getSolid('#B88940');
  const brassBrightMat = mats.getSolid('#DFB15B');
  const glassCyanMat = mats.getSolid('#67E8F9', 0.24);
  const glassBrightMat = mats.getSolid('#A5F3FC', 0.34);
  const waterDeepMat = mats.getSolid('#0B4F71');
  const waterBrightMat = mats.getSolid('#1CA1BF');
  const sandMat = mats.getSolid('#C5B084');
  const marbleMat = mats.getSolid('#A7C9D4');
  const marbleShadowMat = mats.getSolid('#739EAE');
  const boothTealMat = mats.getSolid('#1D6F8A');
  const boothTopMat = mats.getSolid('#2C8AA8');
  const woodWarmMat = mats.getSolid('#9C7248');
  const creamMat = mats.getSolid('#FFFDF7');
  const kelpDarkMat = mats.getSolid('#14532D');
  const kelpMidMat = mats.getSolid('#16A34A');
  const kelpLightMat = mats.getSolid('#4ADE80');
  const coralPinkMat = mats.getSolid('#FB7185');
  const coralOrangeMat = mats.getSolid('#FB923C');
  const coralPurpleMat = mats.getSolid('#A855F7');
  const coralTealMat = mats.getSolid('#2DD4BF');
  const coralYellowMat = mats.getSolid('#FACC15');

  const halfW = WORLD1_ROOM_W * 0.5; // 708
  const halfD = WORLD1_ROOM_D * 0.5; // 362

  // Helper: Sculpted 3D Coral Cluster
  const addCoralCluster = (parent: THREE.Object3D, x: number, y: number, z: number, scale = 1) => {
    const cGrp = new THREE.Group();
    cGrp.position.set(x, y, z);
    cGrp.scale.setScalar(scale);
    const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(22, 0)), mats.getSolid('#264A5E'));
    rock.scale.set(1.4, 0.55, 1.0);
    cGrp.add(rock);
    const matsArr = [coralPinkMat, coralOrangeMat, coralPurpleMat, coralTealMat, coralYellowMat];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const h = 18 + (i % 3) * 10;
      const branch = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(6.5, h, 7)),
        matsArr[i % matsArr.length]
      );
      branch.position.set(Math.cos(ang) * 14, h * 0.48, Math.sin(ang) * 10);
      branch.rotation.z = Math.cos(ang) * -0.24;
      cGrp.add(branch);
    }
    parent.add(cGrp);
  };

  // Helper: Tall Sculpted Seaweed / Kelp Planter (matches reference terracotta-stone pots)
  const addKelpPlanter = (x: number, z: number, scale = 1) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(x, 0, z);
    pGrp.scale.setScalar(scale);
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(20, 15, 30, 14)), mats.getSolid('#8B735B'));
    pot.position.y = 15;
    pGrp.add(pot);
    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(22, 21, 7, 14)), mats.getSolid('#A89076'));
    rim.position.y = 30;
    pGrp.add(rim);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const h = 44 + (i % 3) * 14;
      const blade = new THREE.Mesh(
        trackGeo(createRoundedBlockGeo(9, h, 3.2, 3)),
        i % 3 === 0 ? kelpDarkMat : i % 3 === 1 ? kelpMidMat : kelpLightMat
      );
      blade.position.set(Math.cos(ang) * 7, 30, Math.sin(ang) * 7);
      blade.rotation.y = ang;
      blade.rotation.z = Math.cos(ang) * 0.16;
      pGrp.add(blade);
    }
    group.add(pGrp);
  };

  // Helper: Glowing Nautilus Shell Wall Sconce
  const addShellSconce = (x: number, y: number, z: number, rotY = 0) => {
    const sGrp = new THREE.Group();
    sGrp.position.set(x, y, z);
    sGrp.rotation.y = rotY;
    const shell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(14, 10, 8)), mats.getSolid('#E8CFA0'));
    shell.scale.set(1.1, 1.25, 0.55);
    sGrp.add(shell);
    const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(8.5, 8, 6)), mats.getSolid('#FEF08A'));
    core.position.z = 5;
    sGrp.add(core);
    const gMat = mats.getAdditive('#FEF08A', 0.48, mats.warmGlowTex);
    warmGlowMats.push(gMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(84, 84)), gMat);
    halo.position.z = 8;
    sGrp.add(halo);
    group.add(sGrp);
  };

  // Helper: Sculpted 3D Tropical Fish
  const createFish = (bodyHex: string, finHex: string, scale = 1): THREE.Group => {
    const f = new THREE.Group();
    f.scale.setScalar(scale);
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(11, 10, 8)), mats.getSolid(bodyHex));
    body.scale.set(1.45, 0.85, 0.45);
    f.add(body);
    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8, 12, 4)), mats.getSolid(finHex));
    tail.rotation.z = -Math.PI / 2;
    tail.position.x = -16;
    f.add(tail);
    const dorsal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(5, 8, 4)), mats.getSolid(finHex));
    dorsal.position.set(-1, 9, 0);
    f.add(dorsal);
    return f;
  };

  // Helper: Sculpted 3D Sea Turtle
  const createSeaTurtle = (scale = 1): THREE.Group => {
    const t = new THREE.Group();
    t.scale.setScalar(scale);
    const shell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(15, 12, 8)), mats.getSolid('#1E7A56'));
    shell.scale.set(1.25, 0.52, 0.96);
    t.add(shell);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(15, 2.2, 6, 14)), mats.getSolid('#86EFAC'));
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.22, 0.94, 1);
    t.add(rim);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(6.5, 8, 6)), mats.getSolid('#4ADE80'));
    head.position.set(20, 0, 0);
    t.add(head);
    const flipGeo = trackGeo(createRoundedBlockGeo(14, 2.4, 24, 5));
    ([-1, 1] as const).forEach((s) => {
      const frontF = new THREE.Mesh(flipGeo, mats.getSolid('#22C55E'));
      frontF.position.set(6, -1, s * 16);
      frontF.rotation.y = s * -0.45;
      t.add(frontF);
      const rearF = new THREE.Mesh(flipGeo, mats.getSolid('#15803D'));
      rearF.scale.set(0.6, 1, 0.6);
      rearF.position.set(-15, -1, s * 10);
      rearF.rotation.y = s * 0.55;
      t.add(rearF);
    });
    return t;
  };

  // Helper: Sculpted 3D Jellyfish
  const createJellyfish = (hex: string, scale = 1): THREE.Group => {
    const j = new THREE.Group();
    j.scale.setScalar(scale);
    const bell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      mats.getSolid(hex, 0.78)
    );
    j.add(bell);
    const glow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(10, 8, 6)), mats.getSolid('#FCE7F3', 0.85));
    glow.position.y = 4;
    j.add(glow);
    const tentGeo = trackGeo(new THREE.CylinderGeometry(1.1, 0.6, 30, 5));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tent = new THREE.Mesh(tentGeo, mats.getSolid(hex, 0.65));
      tent.position.set(Math.cos(a) * 8, -16, Math.sin(a) * 8);
      j.add(tent);
    }
    return j;
  };

  // Helper: Glowing Vertical Bubble Column
  const addBubbleColumn = (x: number, z: number, height = 104, radius = 16) => {
    const cGrp = new THREE.Group();
    cGrp.position.set(x, 0, z);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius + 3, radius + 5, 14, 14)), brassDarkMat);
    base.position.y = 7;
    cGrp.add(base);
    const tube = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius, radius, height, 16)),
      mats.getSolid('#38BDF8', 0.42)
    );
    tube.position.y = 14 + height * 0.5;
    cGrp.add(tube);
    const topCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius + 3, radius + 3, 10, 14)), brassMidMat);
    topCap.position.y = 14 + height + 5;
    cGrp.add(topCap);

    const bGeo = trackGeo(new THREE.SphereGeometry(3.2, 8, 6));
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(bGeo, mats.getSolid('#E0F2FE', 0.85));
      b.position.set(Math.cos(i * 1.9) * (radius * 0.45), 22 + i * 14, Math.sin(i * 1.9) * (radius * 0.45));
      cGrp.add(b);
      bubbleClusters.push({
        mesh: b,
        baseY: 20,
        range: height - 14,
        speed: 0.25 + (i % 3) * 0.08,
        phase: i / 6,
      });
    }
    group.add(cGrp);
  };

  return {
    group,
    mats,
    halfW,
    halfD,
    trackGeo,
    trackMat,
    trackTex,
    swimTracks,
    bubbleClusters,
    warmGlowMats,
    aquaGlowMats,
    hullDarkMat,
    hullMidMat,
    hullLightMat,
    deckMainMat,
    deckPathMat,
    brassDarkMat,
    brassMidMat,
    brassBrightMat,
    glassCyanMat,
    glassBrightMat,
    waterDeepMat,
    waterBrightMat,
    sandMat,
    marbleMat,
    marbleShadowMat,
    boothTealMat,
    boothTopMat,
    woodWarmMat,
    creamMat,
    kelpDarkMat,
    kelpMidMat,
    kelpLightMat,
    coralPinkMat,
    coralOrangeMat,
    coralPurpleMat,
    coralTealMat,
    coralYellowMat,
    addCoralCluster,
    addKelpPlanter,
    addShellSconce,
    createFish,
    createSeaTurtle,
    createJellyfish,
    addBubbleColumn,
  };
}
