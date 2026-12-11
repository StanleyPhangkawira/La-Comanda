import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';

export interface World3ClockworkArchHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isDecorUpgraded: boolean, isOutage: boolean) => void;
  dispose: () => void;
}

function createClockFaceCanvasTex(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 120);
    grad.addColorStop(0, '#FFFDF5');
    grad.addColorStop(0.82, '#F7E7C4');
    grad.addColorStop(1, '#D4AF6A');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 122, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.stroke();

    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#3D1C10';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    romans.forEach((txt, i) => {
      const ang = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
      ctx.fillText(txt, cx + Math.cos(ang) * 99, cy + Math.sin(ang) * 99);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBrassCocinaSignTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2A1812';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#FEF08A';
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
 * Builds World 3 (Madrid Clockwork Brasserie) bespoke 3D PBR architecture & perimeter decor:
 * - Giant animated brass astronomical wall clock with ticking hands & 4 interlocking gears
 * - Emerald-green scalloped velvet curtains & brass rods flanking pierced arched windows
 * - Mahogany ceiling beams suspending warm amber Edison filament glass-globe pendants
 * - Brass wall sconces, wainscoting rail accents, and polished brass COCINA sign.
 */
export function buildWorld3ClockworkArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  usePbr: boolean;
}): World3ClockworkArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world3_clockwork_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const gears: Array<{ mesh: THREE.Group; speed: number }> = [];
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
  const makeMat = (hex: string, roughness = 0.45, metalness = 0.25) =>
    trackMat(
      usePbr
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex),
            roughness,
            metalness,
            envMapIntensity: 0.72,
          })
        : new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) })
    );

  const brassMat = makeMat('#D4A13E', 0.24, 0.82);
  const darkBrassMat = makeMat('#9A6B22', 0.34, 0.72);
  const mahoganyMat = makeMat('#4A2314', 0.54, 0.06);
  const emeraldVelvetMat = makeMat('#0F5132', 0.82, 0.04);
  const emeraldLightMat = makeMat('#166534', 0.78, 0.04);
  const darkIronMat = makeMat('#261F1D', 0.38, 0.62);

  const roomW = Math.max(120, rightX - leftX);
  const roomD = Math.max(120, frontZ - backZ);
  const centerX = (leftX + rightX) * 0.5;

  // 1. GIANT ORNATE BRASS ASTRONOMICAL WALL CLOCK CENTERPIECE (back wall center-left)
  const clockX = leftX + roomW * 0.36;
  const clockY = 296;
  const clockGrp = new THREE.Group();
  clockGrp.position.set(clockX, clockY, backZ + 12);
  group.add(clockGrp);

  const clockRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(68, 9, 12, 32)), brassMat);
  clockGrp.add(clockRim);
  const clockInnerRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(58, 3.5, 8, 28)), darkBrassMat);
  clockInnerRim.position.z = 5;
  clockGrp.add(clockInnerRim);

  const faceTex = createClockFaceCanvasTex();
  texs.push(faceTex);
  const faceMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.32, metalness: 0.1 })
      : new THREE.MeshBasicMaterial({ map: faceTex })
  );
  const faceDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(60, 32)), faceMat);
  faceDisc.position.z = 1.5;
  clockGrp.add(faceDisc);

  // Animated clock hands
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.z = 7.5;
  const hourHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 34, 2.5)), darkIronMat);
  hourHand.position.y = 14;
  hourHandPivot.add(hourHand);
  clockGrp.add(hourHandPivot);

  const minHandPivot = new THREE.Group();
  minHandPivot.position.z = 9.0;
  const minHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 46, 2.2)), darkIronMat);
  minHand.position.y = 20;
  minHandPivot.add(minHand);
  clockGrp.add(minHandPivot);

  const centerBoss = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(6.5, 10, 8)), brassMat);
  centerBoss.position.z = 10;
  clockGrp.add(centerBoss);

  // 4 Exposed interlocking golden 3D gears flanking the clock
  const buildGear = (radius: number, teeth: number, x: number, y: number, z: number, speed: number) => {
    const gGrp = new THREE.Group();
    gGrp.position.set(x, y, z);
    gGrp.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius, radius * 0.22, 8, 18)), brassMat));
    const spokeGeo = trackGeo(new THREE.BoxGeometry(radius * 1.85, 3.2, 3.2));
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(spokeGeo, darkBrassMat);
      spoke.rotation.z = (s * Math.PI) / 3;
      gGrp.add(spoke);
    }
    const toothGeo = trackGeo(new THREE.BoxGeometry(5.5, 7.5, 4.2));
    for (let t = 0; t < teeth; t++) {
      const ang = (t / teeth) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, brassMat);
      tooth.position.set(Math.cos(ang) * (radius + 4), Math.sin(ang) * (radius + 4), 0);
      tooth.rotation.z = ang - Math.PI * 0.5;
      gGrp.add(tooth);
    }
    clockGrp.add(gGrp);
    gears.push({ mesh: gGrp, speed });
  };
  buildGear(26, 10, -78, 42, -2, 0.55);
  buildGear(18, 8, -94, -14, -1, -0.82);
  buildGear(28, 10, 80, 34, -2, -0.48);
  buildGear(19, 8, 92, -22, -1, 0.76);

  // 2. DEEP EMERALD VELVET DRAPERIES & BRASS RODS FRAMING BACK-WALL ARCHED WINDOWS
  const winXs = [leftX + roomW * 0.14, leftX + roomW * 0.58];
  const valanceGeo = trackGeo(new THREE.BoxGeometry(176, 26, 18));
  const rodGeo = trackGeo(new THREE.CylinderGeometry(3.4, 3.4, 198, 10));
  const drapeGeo = trackGeo(new THREE.CylinderGeometry(13, 18, 196, 10));
  const brassArchGeo = trackGeo(new THREE.TorusGeometry(76, 6, 8, 22, Math.PI));

  winXs.forEach((wx) => {
    const rod = new THREE.Mesh(rodGeo, brassMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(wx, 348, backZ + 18);
    staticGroup.add(rod);

    const valance = new THREE.Mesh(valanceGeo, emeraldVelvetMat);
    valance.position.set(wx, 336, backZ + 16);
    staticGroup.add(valance);

    const arch = new THREE.Mesh(brassArchGeo, brassMat);
    arch.position.set(wx, 252, backZ + 10);
    staticGroup.add(arch);

    ([-76, 76] as const).forEach((dx) => {
      const drape = new THREE.Mesh(drapeGeo, emeraldLightMat);
      drape.position.set(wx + dx, 232, backZ + 16);
      staticGroup.add(drape);
      const tie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(16, 3.2, 6, 12)), brassMat);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(wx + dx, 206, backZ + 18);
      staticGroup.add(tie);
    });
  });

  // 3. MAHOGANY OVERHEAD CORNICE BEAMS & 4 AMBER EDISON FILAMENT PENDANTS (y >= 342)
  const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW + 10, 18, 26)), mahoganyMat);
  cornice.position.set(centerX, 466, backZ + 12);
  staticGroup.add(cornice);

  const beamGeo = trackGeo(new THREE.BoxGeometry(16, 18, roomD * 0.44));
  const cordGeo = trackGeo(new THREE.CylinderGeometry(1.6, 1.6, 82, 6));
  const shadeGeo = trackGeo(new THREE.CylinderGeometry(9, 20, 14, 14));
  const globeGeo = trackGeo(new THREE.SphereGeometry(11, 12, 10));

  for (let i = 0; i < 4; i++) {
    const px = leftX + roomW * (0.16 + i * 0.22);
    const pz = backZ + 96 + (i % 2) * 34;
    const beam = new THREE.Mesh(beamGeo, mahoganyMat);
    beam.position.set(px, 462, backZ + roomD * 0.22);
    staticGroup.add(beam);

    const cord = new THREE.Mesh(cordGeo, darkBrassMat);
    cord.position.set(px, 418, pz);
    staticGroup.add(cord);

    const shade = new THREE.Mesh(shadeGeo, brassMat);
    shade.position.set(px, 376, pz);
    staticGroup.add(shade);

    const bMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFE49E' }));
    bulbMats.push(bMat);
    const globe = new THREE.Mesh(globeGeo, bMat);
    globe.position.set(px, 364, pz);
    group.add(globe);

    const hMat = matPool.getAdditive('#FFB74D', 0.44, matPool.warmGlowTex);
    haloMats.push(hMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(132, 132)), hMat);
    halo.position.set(px, 362, pz + 4);
    group.add(halo);
  }

  // 4. LEFT & RIGHT WALL BRASS SCONCES + UPPER GALLERY RAILINGS
  const railGeo = trackGeo(new THREE.CylinderGeometry(2.6, 2.6, roomD - 80, 8));
  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX + 12 : rightX - 12;
    const rail = new THREE.Mesh(railGeo, brassMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(wx, 178, backZ + roomD * 0.5);
    staticGroup.add(rail);

    [0.24, 0.56].forEach((frac) => {
      const sz = backZ + roomD * frac;
      const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10, 10, 4, 12)), brassMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.set(wx, 238, sz);
      staticGroup.add(plate);

      const sMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFE8A3' }));
      bulbMats.push(sMat);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(8.5, 10, 8)), sMat);
      bulb.position.set(wx - side * 12, 248, sz);
      group.add(bulb);
    });
  });

  // 5. POLISHED BRASS COCINA ARCH PLAQUE (back-right kitchen bay)
  const cocinaTex = createBrassCocinaSignTex();
  texs.push(cocinaTex);
  const cocinaMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({ map: cocinaTex, roughness: 0.3, metalness: 0.25 })
      : new THREE.MeshBasicMaterial({ map: cocinaTex })
  );
  const kitchenX = rightX - 186;
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(148, 56)), cocinaMat);
  cocinaSign.position.set(kitchenX, 274, backZ + 13);
  group.add(cocinaSign);

  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  const update = (elapsedSec: number, _isDecorUpgraded: boolean, isOutage: boolean) => {
    minHandPivot.rotation.z = -elapsedSec * 0.32;
    hourHandPivot.rotation.z = -elapsedSec * 0.04;
    for (let i = 0; i < gears.length; i++) {
      gears[i].mesh.rotation.z = elapsedSec * gears[i].speed;
    }
    for (let i = 0; i < bulbMats.length; i++) {
      bulbMats[i].color.setHex(isOutage ? 0x5c4b3b : 0xffe49e);
    }
    for (let i = 0; i < haloMats.length; i++) {
      haloMats[i].opacity = isOutage ? 0.04 : 0.42 + Math.sin(elapsedSec * 2.4 + i) * 0.04;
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
