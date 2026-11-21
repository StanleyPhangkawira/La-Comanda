import * as THREE from 'three';
import {
  WORLD1_PLINTH_H,
  WORLD1_ROOM_D,
  WORLD1_ROOM_W,
} from './world1CameraMath';
import {
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

export interface World1AquaticHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

interface SwimTrack {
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

function makeOceanBackdropTexture(): THREE.CanvasTexture {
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

/**
 * Builds the bespoke Bonus World: Aquatic Restaurant architecture inspired by image_4bc7625a:
 * - Vaulted brass-ribbed curved panoramic underwater glass back wall with sunken temple ruins,
 *   coral reefs, sunlit god-rays, and animated gliding manta ray, whale shark, reef shark, jellyfish & fish
 * - Overhead corner brass submarine pipes & twin 3-orb hanging glass bubble pendant clusters
 * - Left wing hull with glowing portholes, shell sconces, lounge booths, curved brass waiting divider,
 *   and freestanding curved stadium Sea-Turtle Aquarium Tank with animated swimming sea turtles
 * - Right wing circular submarine observatory viewport with jellyfish & glowing vertical specimen tank,
 *   glowing bubble columns, curved glass coral partition, and warm-lit VIP side dining booth
 * - Lower-left & lower-right curved brass balcony railings overlooking sunken sub-floor coral galleries
 *   plus twin circular brass floor grates
 */
export function buildWorld1AquaticArchitecture(
  mats: World1UnlitMaterialPool
): World1AquaticHandle {
  const group = new THREE.Group();
  group.name = 'aquatic_restaurant_3d';

  const geos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTexs.push(t);
    return t;
  };

  const swimTracks: SwimTrack[] = [];
  const bubbleClusters: Array<{ mesh: THREE.Mesh; baseY: number; range: number; speed: number; phase: number }> = [];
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

  // =========================================================================
  // 1. GRAND VAULTED PANORAMIC UNDERWATER BACK WALL & OCEAN REEF WORLD
  // =========================================================================
  const oceanTex = trackTex(makeOceanBackdropTexture());
  const oceanMat = trackMat(new THREE.MeshBasicMaterial({ map: oceanTex, side: THREE.DoubleSide }));
  const oceanBackdrop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2500, 760)), oceanMat);
  oceanBackdrop.position.set(0, 260, -halfD - 310);
  oceanBackdrop.renderOrder = -15;
  group.add(oceanBackdrop);

  // Sandy sea floor behind the panoramic glass
  const seaFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2500, 18, 420)), sandMat);
  seaFloor.position.set(0, -14, -halfD - 180);
  group.add(seaFloor);

  // Sunken Classical Greek Temple Columns (Left & Right behind glass, inspired by image_4bc7625a)
  const addSunkenRuins = (rx: number, rz: number) => {
    const rGrp = new THREE.Group();
    rGrp.position.set(rx, -6, rz);
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(156, 22, 64)), marbleShadowMat);
    plinth.position.y = 11;
    rGrp.add(plinth);
    const colGeo = trackGeo(new THREE.CylinderGeometry(11, 13, 128, 12));
    [-52, -18, 18, 52].forEach((cx, idx) => {
      const colH = idx === 2 ? 0.72 : 1.0;
      const col = new THREE.Mesh(colGeo, marbleMat);
      col.scale.y = colH;
      col.position.set(cx, 22 + 64 * colH, 0);
      rGrp.add(col);
    });
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(164, 18, 56)), marbleMat);
    lintel.position.set(0, 154, 0);
    rGrp.add(lintel);
    const ped = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(88, 36, 3)), marbleShadowMat);
    ped.scale.set(1.0, 1.0, 0.3);
    ped.position.set(0, 180, 0);
    rGrp.add(ped);
    group.add(rGrp);
  };
  addSunkenRuins(-440, -halfD - 185);
  addSunkenRuins(440, -halfD - 185);

  // Sunken Center Statue Silhouette
  const statueGrp = new THREE.Group();
  statueGrp.position.set(-40, -4, -halfD - 220);
  statueGrp.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(54, 48, 44)), marbleShadowMat));
  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(15, 20, 86, 10)), marbleMat);
  torso.position.y = 66;
  statueGrp.add(torso);
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(14, 10, 8)), marbleMat);
  head.position.y = 122;
  statueGrp.add(head);
  group.add(statueGrp);

  // Vibrant 3D Coral Reefs lining the sea floor behind the panoramic back glass
  [-640, -490, -320, -140, 80, 270, 470, 650].forEach((cx, i) => {
    addCoralCluster(group, cx, 4, -halfD - 120 - (i % 2) * 55, 1.25 + (i % 3) * 0.25);
  });

  // Animated 3D Marine Life behind panoramic glass!
  // A. Gliding Manta Ray (left-center)
  const manta = new THREE.Group();
  const mantaMat = mats.getSolid('#1E3A5F');
  const mantaBelly = mats.getSolid('#BAE6FD');
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 42);
  wingShape.lineTo(74, 0);
  wingShape.lineTo(0, -36);
  wingShape.lineTo(-74, 0);
  wingShape.closePath();
  const wingGeo = trackGeo(new THREE.ExtrudeGeometry(wingShape, { depth: 6, bevelEnabled: false }));
  wingGeo.rotateX(-Math.PI / 2);
  const mantaBody = new THREE.Mesh(wingGeo, mantaMat);
  manta.add(mantaBody);
  const mantaUnder = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(28, 22, 4, 10)), mantaBelly);
  mantaUnder.position.y = -2;
  manta.add(mantaUnder);
  const mantaTail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 3, 76, 6)), mantaMat);
  mantaTail.rotation.x = Math.PI / 2;
  mantaTail.position.set(0, 0, -56);
  manta.add(mantaTail);
  manta.rotation.y = 0.45;
  manta.rotation.z = -0.18;
  group.add(manta);
  swimTracks.push({
    obj: manta,
    centerX: -180,
    centerY: 265,
    centerZ: -halfD - 170,
    ampX: 165,
    ampY: 22,
    ampZ: 28,
    speed: 0.42,
    phase: 0.4,
    mode: 'patrolX',
  });

  // B. Spotted Whale Shark (right-center)
  const whale = new THREE.Group();
  const whaleMat = mats.getSolid('#1E5A7A');
  const whaleBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(32, 14, 10)), whaleMat);
  whaleBody.scale.set(2.8, 0.85, 0.92);
  whale.add(whaleBody);
  const whaleTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(26, 48, 4)), whaleMat);
  whaleTail.rotation.z = -Math.PI / 2;
  whaleTail.position.set(-96, 8, 0);
  whale.add(whaleTail);
  const whaleDorsal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(14, 28, 4)), whaleMat);
  whaleDorsal.position.set(-10, 28, 0);
  whale.add(whaleDorsal);
  const spotGeo = trackGeo(new THREE.SphereGeometry(3.2, 6, 5));
  for (let s = 0; s < 10; s++) {
    const spot = new THREE.Mesh(spotGeo, creamMat);
    spot.position.set(-45 + s * 11, 18 + (s % 2) * 5, 18 - (s % 3) * 8);
    whale.add(spot);
  }
  group.add(whale);
  swimTracks.push({
    obj: whale,
    centerX: 250,
    centerY: 255,
    centerZ: -halfD - 205,
    ampX: 190,
    ampY: 16,
    ampZ: 24,
    speed: 0.34,
    phase: 2.1,
    mode: 'patrolX',
  });

  // C. Sleek Reef Shark (center)
  const shark = new THREE.Group();
  const sharkMat = mats.getSolid('#3B6D8C');
  const sBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(18, 12, 8)), sharkMat);
  sBody.scale.set(2.6, 0.72, 0.72);
  shark.add(sBody);
  const sTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(16, 30, 4)), sharkMat);
  sTail.rotation.z = -Math.PI / 2;
  sTail.position.set(-54, 4, 0);
  shark.add(sTail);
  const sFin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(9, 20, 4)), sharkMat);
  sFin.position.set(0, 18, 0);
  shark.add(sFin);
  group.add(shark);
  swimTracks.push({
    obj: shark,
    centerX: 20,
    centerY: 215,
    centerZ: -halfD - 145,
    ampX: 140,
    ampY: 14,
    ampZ: 20,
    speed: 0.58,
    phase: 4.0,
    mode: 'patrolX',
  });

  // D. Floating Jellyfish & Colorful Fish Schools behind back glass
  const backJelly = createJellyfish('#E879F9', 0.95);
  group.add(backJelly);
  swimTracks.push({
    obj: backJelly,
    centerX: 90,
    centerY: 310,
    centerZ: -halfD - 165,
    ampX: 20,
    ampY: 24,
    ampZ: 12,
    speed: 0.85,
    phase: 0.7,
    mode: 'bobY',
  });

  const fishPalette: Array<[string, string]> = [
    ['#FACC15', '#EA580C'],
    ['#38BDF8', '#1D4ED8'],
    ['#FB7185', '#FEF08A'],
    ['#4ADE80', '#0F766E'],
  ];
  for (let i = 0; i < 8; i++) {
    const [bHex, fHex] = fishPalette[i % fishPalette.length];
    const fish = createFish(bHex, fHex, 0.9 + (i % 3) * 0.25);
    group.add(fish);
    swimTracks.push({
      obj: fish,
      centerX: -520 + i * 150,
      centerY: 95 + (i % 3) * 58,
      centerZ: -halfD - 88 - (i % 2) * 45,
      ampX: 85,
      ampY: 14,
      ampZ: 18,
      speed: 0.75 + (i % 4) * 0.16,
      phase: i * 1.3,
      mode: 'patrolX',
    });
  }

  // Vaulted Curved Brass-Ribbed Back Wall Frame + Translucent Panoramic Glass
  const backZ = -halfD;
  const backGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(WORLD1_ROOM_W + 460, 410)), glassCyanMat);
  backGlass.position.set(0, 215, backZ - 4);
  group.add(backGlass);

  // Horizontal Brass Transom Beams (bottom sill, mid transom y = 175, upper crown y = 418)
  const beamFullW = WORLD1_ROOM_W + 520;
  [
    [10, 22, brassDarkMat],
    [176, 22, brassMidMat],
    [418, 26, brassBrightMat],
  ].forEach(([by, bh, mat]) => {
    const beam = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(beamFullW, bh as number, 26, 4)),
      mat as THREE.Material
    );
    beam.position.set(0, by as number, backZ + 2);
    group.add(beam);
  });

  // 7 Thick Curved Brass Vault Ribs arcing overhead along back glass
  const ribXs = [-720, -480, -240, 0, 240, 480, 720];
  ribXs.forEach((rx) => {
    const pillar = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(24, 180, 28, 5)),
      brassMidMat
    );
    pillar.position.set(rx, 0, backZ + 2);
    group.add(pillar);

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(rx, 178, backZ + 2),
      new THREE.Vector3(rx * 0.96, 330, backZ + 26),
      new THREE.Vector3(rx * 0.88, 442, backZ + 125)
    );
    const ribTube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 16, 11, 8, false)), brassBrightMat);
    group.add(ribTube);
  });

  // Sunbeam God-Rays pouring softly through panoramic back glass
  [-320, 0, 320].forEach((bx, idx) => {
    const rayMat = mats.getAdditive('#CFFAFE', 0.2, mats.sunbeamTex);
    aquaGlowMats.push(rayMat);
    const ray = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(220, 440)), rayMat);
    ray.position.set(bx, 180, backZ + 70);
    ray.rotation.x = -0.72;
    ray.rotation.z = (idx - 1) * 0.08;
    group.add(ray);
  });

  // Overhead Corner Brass Pipes (Upper-Left & Upper-Right)
  ([-1, 1] as const).forEach((sx) => {
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * (halfW + 250), 475, backZ + 120),
      new THREE.Vector3(sx * (halfW + 175), 395, backZ + 90),
      new THREE.Vector3(sx * (halfW + 60), 395, backZ + 55),
    ]);
    const pipe = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(pipeCurve, 16, 14, 10, false)), brassMidMat);
    group.add(pipe);
  });

  // Twin 3-Orb Hanging Glass Bubble Pendant Lamp Clusters (Left & Right Overhead)
  ([-460, 460] as const).forEach((px) => {
    const pCluster = new THREE.Group();
    pCluster.position.set(px, 340, backZ + 62);
    [
      [-32, 30, 0, 14],
      [0, -12, 12, 20],
      [34, 24, -6, 13],
    ].forEach(([ox, oy, oz, r]) => {
      const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 110 - oy, 6)), brassBrightMat);
      rod.position.set(ox, oy + (110 - oy) * 0.5, oz);
      pCluster.add(rod);
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 12, 10)), glassBrightMat);
      orb.position.set(ox, oy, oz);
      pCluster.add(orb);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r * 0.45, 8, 6)), mats.getSolid('#FEF08A'));
      bulb.position.set(ox, oy, oz);
      pCluster.add(bulb);
      const gMat = mats.getAdditive('#FEF08A', 0.46, mats.warmGlowTex);
      warmGlowMats.push(gMat);
      const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(r * 5.2, r * 5.2)), gMat);
      halo.position.set(ox, oy, oz + 4);
      pCluster.add(halo);
    });
    group.add(pCluster);
  });

  // =========================================================================
  // 2. LEFT SUBMARINE WING: Hull Portholes, Lounge Booths, Brass Waiting Rail
  //    & Freestanding Curved Stadium Sea-Turtle Aquarium Tank
  // =========================================================================
  const leftWingDeck = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(310, WORLD1_PLINTH_H + 0.5, WORLD1_ROOM_D + 24, 18)),
    deckMainMat
  );
  leftWingDeck.position.set(-halfW - 148, -WORLD1_PLINTH_H - 0.5, 0);
  group.add(leftWingDeck);

  // Curved path strip connecting left wing cleanly to floor
  const leftTrimBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(280, 1.5, 42)), deckPathMat);
  leftTrimBand.position.set(-halfW - 140, 0.8, -68);
  group.add(leftTrimBand);

  // Left Submarine Hull Bulkhead Wall
  const leftHullX = -halfW - 295;
  const leftHull = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24, 340, WORLD1_ROOM_D + 60)),
    hullDarkMat
  );
  leftHull.position.set(leftHullX, 170, 0);
  group.add(leftHull);

  // Large Riveted Brass Hull Portholes on Left Wall
  [
    [-210, 200, 74],
    [-40, 215, 46],
    [130, 195, 62],
  ].forEach(([pz, py, r]) => {
    const phGrp = new THREE.Group();
    phGrp.position.set(leftHullX + 14, py, pz);
    phGrp.rotation.y = Math.PI / 2;
    phGrp.add(new THREE.Mesh(trackGeo(new THREE.CircleGeometry(r, 20)), waterBrightMat));
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 8, 8, 22)), brassMidMat);
    rim.position.z = 2;
    phGrp.add(rim);
    const fish = createFish('#FDE047', '#FB7185', 0.72);
    fish.position.set(0, 4, 4);
    phGrp.add(fish);
    group.add(phGrp);
  });

  // Warm Glowing Nautilus Shell Sconces along Left Wall
  [-125, 42, 225].forEach((sz) => addShellSconce(leftHullX + 18, 128, sz, Math.PI / 2));

  // Plush Teal Lounge Booths & Coffee Tables along Left Hull
  const addLoungeBooth = (bx: number, bz: number, rotY: number) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, 0, bz);
    bGrp.rotation.y = rotY;
    const base = new THREE.Mesh(trackGeo(createRoundedBlockGeo(108, 30, 46, 10)), boothTealMat);
    bGrp.add(base);
    const cushion = new THREE.Mesh(trackGeo(createRoundedBlockGeo(102, 10, 42, 9)), boothTopMat);
    cushion.position.y = 28;
    bGrp.add(cushion);
    const back = new THREE.Mesh(trackGeo(createRoundedBlockGeo(108, 52, 16, 8)), boothTealMat);
    back.position.set(0, 24, -18);
    bGrp.add(back);
    group.add(bGrp);
  };
  addLoungeBooth(-halfW - 220, -205, Math.PI / 2);
  addLoungeBooth(-halfW - 220, 205, Math.PI / 2);

  // Small oval lounge coffee tables
  ([-205, 205] as const).forEach((tz) => {
    const tLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6, 14, 34, 10)), brassDarkMat);
    tLeg.position.set(-halfW - 145, 17, tz);
    group.add(tLeg);
    const tTop = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 8, 72, 16)), woodWarmMat);
    tTop.position.set(-halfW - 145, 34, tz);
    group.add(tTop);
  });

  // Curved Brass Rail Divider near Waiting Queue (canonical wx = -605..-450, wz = -148)
  const waitRailGrp = new THREE.Group();
  waitRailGrp.position.set(-548, 0, -138);
  const railSpan = new THREE.Mesh(trackGeo(createRoundedBlockGeo(165, 8, 10, 4)), brassBrightMat);
  railSpan.position.y = 44;
  waitRailGrp.add(railSpan);
  const railCurb = new THREE.Mesh(trackGeo(createRoundedBlockGeo(165, 10, 12, 4)), brassDarkMat);
  railCurb.position.y = 5;
  waitRailGrp.add(railCurb);
  for (let i = -3; i <= 3; i++) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 40, 8)), brassMidMat);
    post.position.set(i * 24, 24, 0);
    waitRailGrp.add(post);
  }
  ([-82, 82] as const).forEach((ex) => {
    const newel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7, 8, 50, 10)), brassMidMat);
    newel.position.set(ex, 25, 0);
    waitRailGrp.add(newel);
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(8.5, 10, 8)), mats.getSolid('#67E8F9'));
    orb.position.set(ex, 55, 0);
    waitRailGrp.add(orb);
  });
  group.add(waitRailGrp);

  // FREESTANDING CURVED STADIUM SEA-TURTLE AQUARIUM TANK (Left Wing Centerpiece!)
  const tankGrp = new THREE.Group();
  tankGrp.position.set(-halfW - 102, 0, 72);
  const tankW = 192;
  const tankD = 148;
  const tankH = 132;
  const tankBase = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(tankW + 10, 22, tankD + 10, 56)),
    brassDarkMat
  );
  tankGrp.add(tankBase);
  const tankSand = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(tankW - 10, 10, tankD - 10, 50)),
    sandMat
  );
  tankSand.position.y = 20;
  tankGrp.add(tankSand);
  const tankWater = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(tankW - 4, tankH, tankD - 4, 52)),
    mats.getSolid('#22D3EE', 0.28)
  );
  tankWater.position.y = 22;
  tankGrp.add(tankWater);
  const tankTopRim = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(tankW + 8, 12, tankD + 8, 56)),
    brassBrightMat
  );
  tankTopRim.position.y = 22 + tankH;
  tankGrp.add(tankTopRim);

  // Reef corals inside the turtle tank
  addCoralCluster(tankGrp, -44, 28, -22, 0.72);
  addCoralCluster(tankGrp, 38, 28, 22, 0.68);

  // Two animated 3D Sea Turtles & golden fish swimming inside the tank!
  const turtleA = createSeaTurtle(0.95);
  tankGrp.add(turtleA);
  swimTracks.push({
    obj: turtleA,
    centerX: 0,
    centerY: 102,
    centerZ: 0,
    ampX: 46,
    ampY: 10,
    ampZ: 28,
    speed: 0.68,
    phase: 0,
    mode: 'orbitXZ',
  });
  const turtleB = createSeaTurtle(0.78);
  tankGrp.add(turtleB);
  swimTracks.push({
    obj: turtleB,
    centerX: 0,
    centerY: 74,
    centerZ: 0,
    ampX: 38,
    ampY: 8,
    ampZ: 24,
    speed: -0.56,
    phase: 2.5,
    mode: 'orbitXZ',
  });
  for (let i = 0; i < 3; i++) {
    const tf = createFish(i === 0 ? '#FACC15' : '#FB7185', '#FFFDF7', 0.65);
    tankGrp.add(tf);
    swimTracks.push({
      obj: tf,
      centerX: 0,
      centerY: 56 + i * 22,
      centerZ: 0,
      ampX: 52,
      ampY: 7,
      ampZ: 34,
      speed: 1.05 + i * 0.22,
      phase: i * 2.1,
      mode: 'orbitXZ',
    });
  }
  group.add(tankGrp);

  // Teal viewing bench + flanking sculpted Kelp Planters in front of Turtle Tank
  addLoungeBooth(-halfW - 102, 184, 0);
  addKelpPlanter(-halfW - 188, 182, 1.05);
  addKelpPlanter(-halfW - 12, 182, 1.05);
  addKelpPlanter(-halfW - 210, -82, 0.95);

  // =========================================================================
  // 3. RIGHT SUBMARINE WING: Circular Observatory Viewport, Glowing Specimen Tank,
  //    Bubble Columns, Curved Coral Glass Partition & Warm VIP Side Dining Booth
  // =========================================================================
  const rightWingDeck = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(320, WORLD1_PLINTH_H + 0.5, WORLD1_ROOM_D + 24, 18)),
    deckMainMat
  );
  rightWingDeck.position.set(halfW + 154, -WORLD1_PLINTH_H - 0.5, 0);
  group.add(rightWingDeck);

  const rightHullX = halfW + 305;
  const rightHull = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24, 340, WORLD1_ROOM_D + 60)),
    hullDarkMat
  );
  rightHull.position.set(rightHullX, 170, 0);
  group.add(rightHull);

  // GIANT CIRCULAR SUBMARINE OBSERVATORY VIEWPORT (Upper-Right Hull)
  const obsGrp = new THREE.Group();
  obsGrp.position.set(rightHullX - 14, 152, -165);
  obsGrp.rotation.y = -Math.PI / 2;
  const obsRadius = 132;
  const obsDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(obsRadius, 28)), waterDeepMat);
  obsGrp.add(obsDisc);
  const obsInnerWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(obsRadius - 14, 26)),
    waterBrightMat
  );
  obsInnerWater.position.z = 2;
  obsGrp.add(obsInnerWater);
  const obsRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(obsRadius, 14, 10, 32)), brassBrightMat);
  obsRim.position.z = 6;
  obsGrp.add(obsRim);
  const obsOuterRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(obsRadius + 14, 7, 8, 32)), brassDarkMat);
  obsOuterRim.position.z = 4;
  obsGrp.add(obsOuterRim);

  // Floating Jellyfish inside right Observatory Viewport
  [
    [-46, 36, 0.72],
    [-12, 62, 0.58],
    [-64, -12, 0.52],
  ].forEach(([jx, jy, sc], idx) => {
    const jf = createJellyfish(idx === 1 ? '#C084FC' : '#F472B6', sc);
    jf.position.set(jx, jy, 14);
    obsGrp.add(jf);
    swimTracks.push({
      obj: jf,
      centerX: jx,
      centerY: jy,
      centerZ: 14,
      ampX: 6,
      ampY: 14,
      ampZ: 0,
      speed: 1.0 + idx * 0.25,
      phase: idx * 1.8,
      mode: 'bobY',
    });
  });

  // Glowing Vertical Cylindrical Specimen Tank on right side of Observatory
  const specGrp = new THREE.Group();
  specGrp.position.set(52, -32, 16);
  specGrp.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(36, 38, 128, 18)), mats.getSolid('#38BDF8', 0.45)));
  const specCapTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(40, 40, 14, 18)), hullLightMat);
  specCapTop.position.y = 68;
  specGrp.add(specCapTop);
  const specCapBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(42, 44, 16, 18)), hullLightMat);
  specCapBot.position.y = -68;
  specGrp.add(specCapBot);
  addCoralCluster(specGrp, 0, -50, 0, 0.75);
  obsGrp.add(specGrp);
  group.add(obsGrp);

  // Glowing Bubble Columns flanking the Kitchen Pass & Lower-Right Drink Bay (matches reference!)
  addBubbleColumn(416, -222, 92, 14);
  addBubbleColumn(468, 108, 86, 14);

  // Curved Glass Coral Partition behind Drink/Dessert/Tapas bay
  const partGlass = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(180, 96, 10, 4)),
    mats.getSolid('#67E8F9', 0.36)
  );
  partGlass.position.set(600, 10, 74);
  group.add(partGlass);
  const partBase = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(186, 16, 18, 4)),
    brassMidMat
  );
  partBase.position.set(600, 0, 74);
  group.add(partBase);
  addCoralCluster(group, 600, 26, 74, 0.85);
  addKelpPlanter(686, 74, 0.92);

  // Warm-Lit Side VIP Dining Booth Alcove (Lower-Right Wing)
  const vipGrp = new THREE.Group();
  vipGrp.position.set(halfW + 178, 0, 168);
  const vipFloor = new THREE.Mesh(trackGeo(createRoundedBlockGeo(224, 4, 210, 10)), mats.getSolid('#1D4E68'));
  vipFloor.position.y = 1;
  vipGrp.add(vipFloor);
  // Half-wall brass partitions framing the VIP booth
  const vipBackWall = new THREE.Mesh(trackGeo(createRoundedBlockGeo(224, 106, 14, 4)), hullMidMat);
  vipBackWall.position.set(0, 0, -104);
  vipGrp.add(vipBackWall);
  const vipWindow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(132, 64)), waterBrightMat);
  vipWindow.position.set(0, 62, -96);
  vipGrp.add(vipWindow);
  const vipTable = new THREE.Mesh(trackGeo(createRoundedBlockGeo(72, 46, 54, 10)), woodWarmMat);
  vipTable.position.set(-14, 0, 14);
  vipGrp.add(vipTable);
  const vipSofa = new THREE.Mesh(trackGeo(createRoundedBlockGeo(44, 52, 128, 10)), boothTealMat);
  vipSofa.position.set(66, 0, 14);
  vipGrp.add(vipSofa);
  const vipGlowMat = mats.getAdditive('#FEF08A', 0.42, mats.warmGlowTex);
  warmGlowMats.push(vipGlowMat);
  const vipGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(160, 160)), vipGlowMat);
  vipGlow.rotation.x = -Math.PI / 2;
  vipGlow.position.set(0, 96, 0);
  vipGrp.add(vipGlow);
  group.add(vipGrp);

  // =========================================================================
  // 4. LOWER-LEFT & LOWER-RIGHT CURVED BRASS BALCONIES OVER SUNKEN REEF PITS
  //    + TWIN CIRCULAR BRASS FLOOR GRATES
  // =========================================================================
  ([-1, 1] as const).forEach((sx) => {
    const pitCenterX = sx * (halfW + 25);
    const pitCenterZ = halfD + 96;

    // Illuminated Sunken Sub-Floor Ocean Pit
    const pitWater = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(490, 14, 190, 28)),
      waterDeepMat
    );
    pitWater.position.set(pitCenterX, -WORLD1_PLINTH_H - 12, pitCenterZ);
    group.add(pitWater);

    const pitGlow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(460, 165)),
      mats.getSolid('#22D3EE', 0.25)
    );
    pitGlow.rotation.x = -Math.PI / 2;
    pitGlow.position.set(pitCenterX, -WORLD1_PLINTH_H + 2, pitCenterZ);
    group.add(pitGlow);

    addCoralCluster(group, pitCenterX - sx * 120, -WORLD1_PLINTH_H + 2, pitCenterZ + 12, 1.1);
    addCoralCluster(group, pitCenterX + sx * 90, -WORLD1_PLINTH_H + 2, pitCenterZ - 10, 0.92);

    const subFish = createFish(sx < 0 ? '#FACC15' : '#38BDF8', '#FB7185', 0.85);
    group.add(subFish);
    swimTracks.push({
      obj: subFish,
      centerX: pitCenterX,
      centerY: -WORLD1_PLINTH_H + 14,
      centerZ: pitCenterZ,
      ampX: 95,
      ampY: 4,
      ampZ: 28,
      speed: 0.72 * sx,
      phase: sx > 0 ? 1.5 : 0.2,
      mode: 'orbitXZ',
    });

    // Sweeping Curved Brass Balcony Railing bordering the sunken pit
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * (halfW + 280), 42, halfD - 28),
      new THREE.Vector3(sx * (halfW + 80), 42, halfD + 4),
      new THREE.Vector3(sx * (halfW - 110), 42, halfD + 16),
      new THREE.Vector3(sx * (halfW - 185), 42, halfD + 108),
    ]);
    const railTop = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(railCurve, 22, 6.5, 8, false)), brassBrightMat);
    group.add(railTop);
    const curbCurvePts = railCurve.getPoints(22).map((p) => new THREE.Vector3(p.x, 6, p.z));
    const curbTube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curbCurvePts), 22, 7.5, 8, false)),
      brassDarkMat
    );
    group.add(curbTube);

    // Balusters along the curved railing
    for (let k = 0; k <= 10; k++) {
      const pt = railCurve.getPoint(k / 10);
      const bal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 36, 6)), brassMidMat);
      bal.position.set(pt.x, 22, pt.z);
      group.add(bal);
    }
  });

  // Twin Ornate Circular Brass Floor Grates on Front Dining Promenade
  ([-345, 345] as const).forEach((gx) => {
    const gGrp = new THREE.Group();
    gGrp.position.set(gx, 1.2, halfD - 54);
    const outerRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(42, 44, 2.4, 24)), brassMidMat);
    gGrp.add(outerRing);
    const darkWell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(35, 35, 2.6, 20)), mats.getSolid('#07293D'));
    gGrp.add(darkWell);
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10, 10, 3.0, 14)), brassBrightMat);
    gGrp.add(hub);
    for (let s = 0; s < 8; s++) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(68, 2.8, 3.6)), brassBrightMat);
      spoke.rotation.y = (s / 8) * Math.PI;
      gGrp.add(spoke);
    }
    group.add(gGrp);
  });

  // =========================================================================
  // 5. ZERO-GC PER-FRAME MARINE LIFE & WATER ANIMATION LOOP
  // =========================================================================
  const update = (elapsedSec: number, isOutage: boolean) => {
    for (let i = 0; i < swimTracks.length; i++) {
      const tr = swimTracks[i];
      const t = elapsedSec * tr.speed + tr.phase;
      if (tr.mode === 'patrolX') {
        const x = tr.centerX + Math.sin(t) * tr.ampX;
        const y = tr.centerY + Math.sin(t * 2.1) * tr.ampY;
        const z = tr.centerZ + Math.cos(t) * tr.ampZ;
        tr.obj.position.set(x, y, z);
        const vx = Math.cos(t) * tr.ampX * tr.speed;
        tr.obj.rotation.y = vx >= 0 ? 0 : Math.PI;
      } else if (tr.mode === 'orbitXZ') {
        const x = tr.centerX + Math.cos(t) * tr.ampX;
        const z = tr.centerZ + Math.sin(t) * tr.ampZ;
        const y = tr.centerY + Math.sin(t * 1.8) * tr.ampY;
        tr.obj.position.set(x, y, z);
        const dx = -Math.sin(t) * tr.ampX * tr.speed;
        const dz = Math.cos(t) * tr.ampZ * tr.speed;
        tr.obj.rotation.y = Math.atan2(-dz, dx);
      } else {
        tr.obj.position.set(
          tr.centerX + Math.sin(t * 0.7) * tr.ampX,
          tr.centerY + Math.sin(t) * tr.ampY,
          tr.centerZ
        );
        const pulse = 1 + Math.sin(t * 2.2) * 0.08;
        tr.obj.scale.set(pulse, 1 / pulse, pulse);
      }
    }

    for (let i = 0; i < bubbleClusters.length; i++) {
      const b = bubbleClusters[i];
      const cyc = (elapsedSec * b.speed + b.phase) % 1;
      b.mesh.position.y = b.baseY + cyc * b.range;
    }

    const warmOpacity = isOutage ? 0.06 : 0.44 + Math.sin(elapsedSec * 1.9) * 0.06;
    for (let i = 0; i < warmGlowMats.length; i++) {
      warmGlowMats[i].opacity = warmOpacity;
    }
    const aquaOpacity = isOutage ? 0.12 : 0.2 + Math.sin(elapsedSec * 0.9) * 0.04;
    for (let i = 0; i < aquaGlowMats.length; i++) {
      aquaGlowMats[i].opacity = aquaOpacity;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
    ownedTexs.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
