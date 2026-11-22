import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  getUnifiedFloorCanonicalContour,
  STANDARD_ROOM_BOUNDS,
} from '../diorama2d/dioramaPerspective';
import {
  canonToWorld3D,
  WORLD1_CANON_CX,
  WORLD1_PLINTH_H,
  WORLD1_ROOM_D,
  WORLD1_ROOM_W,
} from './world1CameraMath';
import {
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

export interface World1OpenAirHandle {
  group: THREE.Group;
  update: (elapsedSec: number, isOutage: boolean) => void;
  dispose: () => void;
}

/**
 * Generates a curved 3D sky & world-matched horizon panorama CanvasTexture for OPEN_AIR worlds:
 * W2 Patio Andaluz, W5 Coastal Cantina, W8 Gran Gala Rooftop, W9 Night-Market Plaza,
 * W11 Harbor Terrace, plus extra worlds Streetside & Sunset Rooftop.
 */
function makeOpenAirPanoramaTexture(theme: Diorama2DThemeSpec): THREE.CanvasTexture {
  const { id, worldNumber, worldTheme, exterior } = theme;
  const w = 2048;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // 1. Sky gradient (horizon positioned slightly higher on canvas so de-elevated cylinder shows rich backdrop in 1:1 cam)
    const horizonY = h * 0.56;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
    skyGrad.addColorStop(0, exterior.backdropTop);
    skyGrad.addColorStop(0.65, worldTheme.skyBottom);
    skyGrad.addColorStop(1, exterior.backdropBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = exterior.outerGroundA;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const isCoastal = worldNumber === 5 || worldNumber === 11;
    const isNightSky =
      worldNumber === 8 || worldNumber === 9 || worldTheme.windowStyle === 'starry';
    const isCourtyard = worldNumber === 2;
    const isStreetside = id === 'streetside';
    const isRooftop = id === 'rooftop' || worldNumber === 8 || worldNumber === 9;

    // 2. Stars or soft daylight clouds
    if (isNightSky) {
      ctx.fillStyle = isRooftop ? '#FEF08A' : '#FEF9C3';
      for (let i = 0; i < 110; i++) {
        const sx = ((i * 193) % (w - 20)) + 10;
        const sy = ((i * 61) % Math.floor(horizonY * 0.72)) + 12;
        const sr = (i % 3) * 0.8 + 1.2;
        ctx.globalAlpha = 0.4 + (i % 5) * 0.12;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(255, 253, 247, 0.55)';
      for (let i = 0; i < 10; i++) {
        const cx = i * 210 + 90;
        const cy = 62 + (i % 3) * 28;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 74, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 38, cy + 6, 44, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 42, cy + 8, 48, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. World-specific panoramic skyline / sea / courtyard silhouettes
    if (isCoastal) {
      ctx.fillStyle = exterior.panoramaBuildingA;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      for (let x = 0; x <= w; x += 128) {
        const peak = Math.sin(x * 0.0045) * 34 + Math.cos(x * 0.011) * 16;
        ctx.lineTo(x, horizonY - 24 - Math.max(0, peak));
      }
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      seaGrad.addColorStop(0, worldNumber === 11 ? '#0369A1' : '#0284C7');
      seaGrad.addColorStop(1, worldNumber === 11 ? '#0C4A6E' : '#0E7490');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 40; i++) {
        const wx = (i * 113) % w;
        const wy = horizonY + 18 + (i % 6) * 24;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 24, wy - 5, wx + 48, wy);
        ctx.stroke();
      }
    } else if (isCourtyard) {
      const archSpan = 160;
      for (let x = 0; x < w; x += archSpan) {
        const bh = 110 + ((x / archSpan) % 2) * 24;
        ctx.fillStyle = '#F7EFE2';
        ctx.fillRect(x + 8, horizonY - bh, archSpan - 16, bh + 18);
        ctx.fillStyle = '#C2410C';
        ctx.fillRect(x + 2, horizonY - bh - 14, archSpan - 4, 16);
        ctx.fillStyle = exterior.wallPanel;
        ctx.beginPath();
        ctx.arc(x + archSpan * 0.5, horizonY - 34, 26, Math.PI, 0);
        ctx.lineTo(x + archSpan * 0.5 + 26, horizonY + 12);
        ctx.lineTo(x + archSpan * 0.5 - 26, horizonY + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.ellipse(x + 4, horizonY - 54, 16, 62, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isStreetside) {
      const bWidth = 170;
      for (let i = 0; i < Math.ceil(w / bWidth); i++) {
        const bx = i * bWidth;
        const bh = 136 + (i % 3) * 28;
        ctx.fillStyle = i % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB;
        ctx.fillRect(bx + 4, horizonY - bh, bWidth - 8, bh + 10);
        ctx.fillStyle = exterior.wallCornice;
        ctx.fillRect(bx + 2, horizonY - bh - 10, bWidth - 4, 12);
        ctx.fillStyle = '#FEF3C7';
        for (let wx = 0; wx < 3; wx++) {
          ctx.fillRect(bx + 22 + wx * 46, horizonY - bh + 26, 24, 32);
        }
      }
    } else {
      const haze = ctx.createLinearGradient(0, horizonY - 110, 0, horizonY + 20);
      haze.addColorStop(0, 'rgba(253, 224, 71, 0)');
      haze.addColorStop(
        1,
        worldNumber === 9 ? 'rgba(245, 158, 11, 0.36)' : 'rgba(251, 146, 60, 0.30)'
      );
      ctx.fillStyle = haze;
      ctx.fillRect(0, horizonY - 110, w, 130);

      let x = 0;
      let idx = 0;
      while (x < w) {
        const bw = 58 + ((idx * 37) % 66);
        const bh = 78 + ((idx * 53) % 124);
        ctx.fillStyle = idx % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB;
        ctx.fillRect(x, horizonY - bh, bw - 4, bh + 24);
        ctx.fillStyle = worldNumber === 9 ? '#FBBF24' : '#FEF08A';
        ctx.globalAlpha = 0.72;
        for (let wy = horizonY - bh + 14; wy < horizonY - 12; wy += 20) {
          for (let wx = x + 10; wx < x + bw - 16; wx += 18) {
            if ((wx + wy + idx) % 3 !== 0) ctx.fillRect(wx, wy, 8, 10);
          }
        }
        ctx.globalAlpha = 1;
        x += bw;
        idx++;
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the 3D open-air terrace/plaza perimeter AND close-up surrounding exteriors & pathways
 * directly visible inside the locked 1:1 gameplay camera for OPEN_AIR worlds:
 * W2 Patio Andaluz, W5 Coastal Cantina, W8 Gran Gala Rooftop, W9 Night-Market Plaza,
 * W11 Harbor Terrace, plus experimental Streetside & Sunset Rooftop.
 */
export function buildWorld1OpenAirPerimeter(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec
): World1OpenAirHandle {
  const { id, worldTheme, exterior, roomShape, worldNumber } = theme;
  const b = STANDARD_ROOM_BOUNDS;
  const group = new THREE.Group();
  group.name = `open_air_perimeter_${theme.id}`;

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

  const bobbingNodes: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }> = [];
  const rippleMeshes: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const exteriorGlowMats: THREE.MeshBasicMaterial[] = [];

  // 1. De-elevated & Closer Curved 3D Panoramic Sky Backdrop + Outer Ground/Water Plane
  const panoTex = trackTex(makeOpenAirPanoramaTexture(theme));
  const panoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: panoTex,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  const panoCyl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2350, 2350, 1720, 48, 1, true)),
    panoMat
  );
  panoCyl.position.set(0, 220, -140);
  panoCyl.renderOrder = -20;
  group.add(panoCyl);

  const isCoastal = worldNumber === 5 || worldNumber === 11;
  const outerGroundMat = mats.getSolid(
    worldNumber === 5 ? '#0891B2' : worldNumber === 11 ? '#0369A1' : exterior.outerGroundB
  );
  const outerGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2400, 40)), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(0, -WORLD1_PLINTH_H - 2.5, -80);
  group.add(outerGround);

  // =========================================================================
  // 2. CLOSE-UP EXTERIOR PATHWAYS & CONTEXT DECORATIONS (Visible in 1:1 Cam!)
  // =========================================================================
  const halfW = WORLD1_ROOM_W * 0.5; // 708
  const halfD = WORLD1_ROOM_D * 0.5; // 362
  const extY = -WORLD1_PLINTH_H; // -28

  const addTree = (
    tx: number,
    tz: number,
    style: 'orange' | 'cypress' | 'palm' | 'boulevard' | 'topiary'
  ) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, extY, tz);
    const trunkMat = mats.getSolid('#6E4325');
    if (style === 'cypress') {
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6, 9, 44, 8)), trunkMat);
      trunk.position.y = 22;
      tGrp.add(trunk);
      const cone1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(28, 138, 10)), mats.getSolid('#14532D'));
      cone1.position.y = 104;
      tGrp.add(cone1);
      const cone2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(22, 110, 10)), mats.getSolid('#166534'));
      cone2.position.set(0, 126, 4);
      tGrp.add(cone2);
    } else if (style === 'palm') {
      const segGeo = trackGeo(new THREE.CylinderGeometry(7.5, 10, 48, 8));
      for (let i = 0; i < 3; i++) {
        const seg = new THREE.Mesh(segGeo, mats.getSolid('#8C5A34'));
        seg.position.set(i * 7, 24 + i * 44, -i * 4);
        seg.rotation.z = -0.14 * (i + 1);
        tGrp.add(seg);
      }
      const frondGeo = trackGeo(createRoundedBlockGeo(68, 5, 18, 6));
      for (let f = 0; f < 7; f++) {
        const ang = (f / 7) * Math.PI * 2;
        const fr = new THREE.Mesh(
          frondGeo,
          f % 2 === 0 ? mats.getSolid('#15803D') : mats.getSolid('#22C55E')
        );
        fr.position.set(22 + Math.cos(ang) * 32, 146, -12 + Math.sin(ang) * 32);
        fr.rotation.y = -ang;
        fr.rotation.z = -0.32;
        tGrp.add(fr);
      }
      const cocoGeo = trackGeo(new THREE.SphereGeometry(5.5, 8, 6));
      [
        [18, 134, -10],
        [26, 133, -15],
      ].forEach(([cx, cy, cz]) => {
        const coco = new THREE.Mesh(cocoGeo, mats.getSolid('#78350F'));
        coco.position.set(cx, cy, cz);
        tGrp.add(coco);
      });
    } else if (style === 'topiary') {
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(24, 18, 32, 12)), mats.getSolid('#475569'));
      pot.position.y = 16;
      tGrp.add(pot);
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 5.5, 42, 8)), trunkMat);
      trunk.position.y = 46;
      tGrp.add(trunk);
      const ball1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(24, 12, 10)), mats.getSolid('#166534'));
      ball1.position.y = 74;
      tGrp.add(ball1);
      const ball2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(16, 10, 8)), mats.getSolid('#22C55E'));
      ball2.position.y = 104;
      tGrp.add(ball2);
    } else {
      // Orange tree or European boulevard tree
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8, 11, 66, 8)), trunkMat);
      trunk.position.y = 33;
      tGrp.add(trunk);
      const canopyGeo = trackGeo(new THREE.SphereGeometry(32, 12, 10));
      const c1 = new THREE.Mesh(canopyGeo, mats.getSolid('#15803D'));
      c1.position.set(0, 88, 0);
      tGrp.add(c1);
      const c2 = new THREE.Mesh(canopyGeo, mats.getSolid('#16A34A'));
      c2.scale.setScalar(0.84);
      c2.position.set(-22, 82, 10);
      tGrp.add(c2);
      const c3 = new THREE.Mesh(canopyGeo, mats.getSolid('#22C55E'));
      c3.scale.setScalar(0.8);
      c3.position.set(20, 84, -8);
      tGrp.add(c3);
      if (style === 'orange') {
        const orbGeo = trackGeo(new THREE.SphereGeometry(5, 8, 6));
        const orangeMat = mats.getSolid('#F97316');
        [
          [-16, 88, 28],
          [14, 96, 26],
          [4, 78, 30],
          [26, 86, 14],
          [-26, 78, 18],
        ].forEach(([ox, oy, oz]) => {
          const orb = new THREE.Mesh(orbGeo, orangeMat);
          orb.position.set(ox, oy, oz);
          tGrp.add(orb);
        });
      }
    }
    group.add(tGrp);
  };

  const addStreetLamp = (lx: number, lz: number, height = 148, lampHex = '#1E293B') => {
    const lGrp = new THREE.Group();
    lGrp.position.set(lx, extY, lz);
    const ironMat = mats.getSolid(lampHex);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11, 14, 16, 10)), ironMat);
    base.position.y = 8;
    lGrp.add(base);
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 5.5, height, 8)), ironMat);
    pole.position.y = height * 0.5 + 8;
    lGrp.add(pole);
    const head = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(13, 9, 18, 8)), mats.getSolid('#FEF08A'));
    head.position.y = height + 14;
    lGrp.add(head);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(16, 10, 8)), ironMat);
    cap.position.y = height + 26;
    lGrp.add(cap);
    const haloMat = mats.getAdditive('#FEF08A', 0.45, mats.warmGlowTex);
    exteriorGlowMats.push(haloMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(86, 86)), haloMat);
    halo.position.set(0, height + 14, 6);
    lGrp.add(halo);
    group.add(lGrp);
  };

  const addBench = (bx: number, bz: number, rotY = 0, woodHex = '#9A4424') => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, extY, bz);
    bGrp.rotation.y = rotY;
    const ironMat = mats.getSolid('#1E293B');
    const woodMat = mats.getSolid(woodHex);
    ([-28, 28] as const).forEach((px) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6, 22, 24)), ironMat);
      leg.position.set(px, 11, 0);
      bGrp.add(leg);
    });
    const seat = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 6, 24, 3)), woodMat);
    seat.position.set(0, 22, 2);
    bGrp.add(seat);
    const back = new THREE.Mesh(trackGeo(createRoundedBlockGeo(74, 20, 6, 3)), woodMat);
    back.position.set(0, 36, -9);
    bGrp.add(back);
    group.add(bGrp);
  };

  const addSailboat = (
    bx: number,
    bz: number,
    scale = 1,
    sailAccentHex = '#E11D48',
    hullHex = '#FFFDF7',
    rotY = 0.25
  ) => {
    const boat = new THREE.Group();
    boat.position.set(bx, extY + 4, bz);
    boat.rotation.y = rotY;
    boat.scale.setScalar(scale);

    const hull = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(92, 18, 34, 14)),
      mats.getSolid(hullHex)
    );
    hull.position.y = 0;
    boat.add(hull);
    const stripe = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(88, 5, 35, 13)),
      mats.getSolid(sailAccentHex)
    );
    stripe.position.y = 14;
    boat.add(stripe);
    const deck = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(72, 4, 24, 10)),
      mats.getSolid('#B45309')
    );
    deck.position.y = 18;
    boat.add(deck);
    const mast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.4, 3.2, 92, 8)),
      mats.getSolid('#E2E8F0')
    );
    mast.position.set(0, 64, 0);
    boat.add(mast);

    const mainSailShape = new THREE.Shape();
    mainSailShape.moveTo(0, 0);
    mainSailShape.lineTo(44, 0);
    mainSailShape.lineTo(0, 76);
    mainSailShape.closePath();
    const mainSail = new THREE.Mesh(
      trackGeo(new THREE.ExtrudeGeometry(mainSailShape, { depth: 2.5, bevelEnabled: false })),
      mats.getSolid('#FFFDF7')
    );
    mainSail.position.set(3, 28, -1.2);
    boat.add(mainSail);

    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0);
    jibShape.lineTo(-32, 0);
    jibShape.lineTo(0, 62);
    jibShape.closePath();
    const jib = new THREE.Mesh(
      trackGeo(new THREE.ExtrudeGeometry(jibShape, { depth: 2.5, bevelEnabled: false })),
      mats.getSolid(sailAccentHex)
    );
    jib.position.set(-3, 28, -1.2);
    boat.add(jib);

    group.add(boat);
    bobbingNodes.push({
      obj: boat,
      baseY: extY + 4,
      amp: 4.5,
      speed: 1.5,
      phase: bx * 0.01 + bz * 0.01,
    });
  };

  if (worldNumber === 2) {
    // -----------------------------------------------------------------------
    // W2: PATIO ANDALUZ COURTYARD — Stone walkways, central Azulejo fountain,
    // arched whitewashed cloisters, Seville orange trees, cypresses & lamps
    // -----------------------------------------------------------------------
    const walkMat = mats.getSolid('#E8D4B8');
    const curbTrimMat = mats.getSolid('#C26D3D');
    const flagMat = mats.getSolid('#DFC39D');

    // Wrap-around courtyard stone terrace & pathways
    const apron = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 460, 8, WORLD1_ROOM_D + 420, 32)),
      walkMat
    );
    apron.position.set(0, extY - 8, -40);
    group.add(apron);

    const apronTrim = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 478, 5, WORLD1_ROOM_D + 438, 34)),
      curbTrimMat
    );
    apronTrim.position.set(0, extY - 9, -40);
    group.add(apronTrim);

    // Flagstone paving stones along left, right, back & entrance pathways
    const stoneGeo = trackGeo(createRoundedBlockGeo(58, 2.2, 42, 6));
    for (let i = -5; i <= 5; i++) {
      const sBack = new THREE.Mesh(stoneGeo, flagMat);
      sBack.position.set(i * 115, extY + 0.5, -halfD - 76);
      group.add(sBack);
    }
    for (let i = -3; i <= 3; i++) {
      const sL = new THREE.Mesh(stoneGeo, flagMat);
      sL.position.set(-halfW - 92, extY + 0.5, i * 95);
      group.add(sL);
      const sR = new THREE.Mesh(stoneGeo, flagMat);
      sR.position.set(halfW + 92, extY + 0.5, i * 95);
      group.add(sR);
    }

    // Front entrance stepping path leading straight to entrance door
    const doorWx = 106 - WORLD1_CANON_CX;
    for (let i = 0; i < 3; i++) {
      const pStone = new THREE.Mesh(
        trackGeo(createRoundedBlockGeo(140, 3, 38, 8)),
        i % 2 === 0 ? flagMat : walkMat
      );
      pStone.position.set(doorWx, extY + 1, halfD + 54 + i * 50);
      group.add(pStone);
    }

    // Centerpiece Andalusian Azulejo Courtyard Fountain directly behind back balustrade
    const fGrp = new THREE.Group();
    fGrp.position.set(0, extY, -halfD - 155);
    const basinOuter = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(86, 94, 30, 8)),
      mats.getSolid('#1D4ED8')
    );
    basinOuter.position.y = 15;
    fGrp.add(basinOuter);
    const basinCoping = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(92, 92, 8, 8)),
      mats.getSolid('#FFFDF7')
    );
    basinCoping.position.y = 32;
    fGrp.add(basinCoping);
    const waterDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(78, 78, 4, 8)),
      mats.getSolid('#38BDF8')
    );
    waterDisc.position.y = 29;
    fGrp.add(waterDisc);
    const ripple = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(24, 34, 18)),
      mats.getSolid('#E0F2FE', 0.72)
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 31.8;
    fGrp.add(ripple);
    rippleMeshes.push({ mesh: ripple, phase: 0 });
    const ped = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(16, 22, 54, 10)),
      mats.getSolid('#F5E6D3')
    );
    ped.position.y = 52;
    fGrp.add(ped);
    const bowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(38, 16, 16, 12)),
      mats.getSolid('#1E40AF')
    );
    bowl.position.y = 82;
    fGrp.add(bowl);
    const jet = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(10, 32, 10)),
      mats.getSolid('#BAE6FD', 0.85)
    );
    jet.position.y = 104;
    fGrp.add(jet);
    bobbingNodes.push({ obj: jet, baseY: 104, amp: 4, speed: 5.5, phase: 0 });
    group.add(fGrp);

    // Flanking Whitewashed Arched Cloister Pavilions with Terracotta Tile Roofs
    ([-460, 460] as const).forEach((vx) => {
      const vGrp = new THREE.Group();
      vGrp.position.set(vx, extY, -halfD - 205);
      const wall = new THREE.Mesh(
        trackGeo(createRoundedBlockGeo(260, 148, 56, 8)),
        mats.getSolid('#FBF3E4')
      );
      vGrp.add(wall);
      const roof = new THREE.Mesh(
        trackGeo(createRoundedBlockGeo(280, 22, 74, 6)),
        mats.getSolid('#C2410C')
      );
      roof.position.y = 148;
      vGrp.add(roof);
      // Triple cobalt-trimmed Moorish shadow arches
      ([-76, 0, 76] as const).forEach((ax) => {
        const archVoid = new THREE.Mesh(
          trackGeo(createRoundedBlockGeo(48, 92, 8, 22)),
          mats.getSolid('#1E3A8A')
        );
        archVoid.position.set(ax, 12, 28);
        vGrp.add(archVoid);
        const boug = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(16, 8, 6)),
          mats.getSolid('#E11D48')
        );
        boug.position.set(ax + 24, 132, 32);
        vGrp.add(boug);
      });
      group.add(vGrp);
    });

    // Seville orange trees, cypresses, streetlamps & courtyard benches
    addTree(-halfW - 140, -halfD - 110, 'orange');
    addTree(halfW + 140, -halfD - 110, 'orange');
    addTree(-halfW - 150, 120, 'orange');
    addTree(halfW + 150, 110, 'orange');
    addTree(-210, -halfD - 175, 'cypress');
    addTree(210, -halfD - 175, 'cypress');
    addStreetLamp(-260, -halfD - 90, 138);
    addStreetLamp(260, -halfD - 90, 138);
    addStreetLamp(-halfW - 110, -90, 132);
    addStreetLamp(halfW + 110, -90, 132);
    addBench(-halfW - 125, -180, Math.PI / 2, '#9A3412');
    addBench(halfW + 125, -180, -Math.PI / 2, '#9A3412');
  } else if (worldNumber === 5) {
    // -----------------------------------------------------------------------
    // W5: COASTAL CANTINA EXPRESS — Timber boardwalk pier, rope bollards,
    // golden beach strip w/ umbrellas, close turquoise bay w/ bobbing sailboats & lighthouse
    // -----------------------------------------------------------------------
    const pierWoodMat = mats.getSolid('#B07D52');
    const pierPlankAlt = mats.getSolid('#9A6940');
    const pilingMat = mats.getSolid('#5C3A21');
    const sandMat = mats.getSolid('#F5D799');

    // Wrap-around wooden boardwalk pier deck
    const pierDeck = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 300, 14, WORLD1_ROOM_D + 260, 14)),
      pierWoodMat
    );
    pierDeck.position.set(0, extY - 8, 12);
    group.add(pierDeck);

    // Plank accents around the pier perimeter
    for (let i = -8; i <= 8; i++) {
      const pStrip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(22, 2, 118)),
        i % 2 === 0 ? pierPlankAlt : pierWoodMat
      );
      pStrip.position.set(i * 96, extY + 6.5, -halfD - 60);
      group.add(pStrip);
    }

    // Thick wooden mooring bollards + sagging ropes along boardwalk edge
    const bollardGeo = trackGeo(new THREE.CylinderGeometry(11, 13, 46, 10));
    const capGeo = trackGeo(new THREE.CylinderGeometry(12.5, 12.5, 6, 10));
    const ropeMat = mats.getSolid('#E5C48F');
    const backBollardXs = [-760, -520, -260, 0, 260, 520, 760];
    backBollardXs.forEach((bx, idx) => {
      const bPost = new THREE.Mesh(bollardGeo, pilingMat);
      bPost.position.set(bx, extY + 18, -halfD - 110);
      group.add(bPost);
      const cap = new THREE.Mesh(capGeo, mats.getSolid('#FACC15'));
      cap.position.set(bx, extY + 42, -halfD - 110);
      group.add(cap);
      if (idx < backBollardXs.length - 1) {
        const nextX = backBollardXs[idx + 1];
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(bx, extY + 34, -halfD - 110),
          new THREE.Vector3((bx + nextX) * 0.5, extY + 18, -halfD - 110),
          new THREE.Vector3(nextX, extY + 34, -halfD - 110)
        );
        const rope = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 10, 3.2, 6, false)), ropeMat);
        group.add(rope);
      }
    });

    // Sunlit Golden Sand Beach Bar on the right flank with striped beach umbrellas
    const beach = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(290, 320, 12, 18)),
      sandMat
    );
    beach.scale.set(0.85, 1, 1.35);
    beach.position.set(halfW + 250, extY - 6, 40);
    group.add(beach);

    // Striped Beach Umbrellas on sand beach
    [
      [halfW + 195, -90, '#EF4444'],
      [halfW + 220, 140, '#0284C7'],
    ].forEach(([ux, uz, col]) => {
      const uGrp = new THREE.Group();
      uGrp.position.set(ux as number, extY, uz as number);
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.8, 86, 8)), mats.getSolid('#FFFDF7'));
      pole.position.y = 43;
      uGrp.add(pole);
      const canopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(54, 24, 12)), mats.getSolid(col as string));
      canopy.position.y = 86;
      uGrp.add(canopy);
      const stripeRing = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(42, 18, 12)), mats.getSolid('#FFFDF7'));
      stripeRing.position.y = 90;
      uGrp.add(stripeRing);
      group.add(uGrp);
    });

    // Red-and-White Coastal Lighthouse on rocky outcrop at back-left
    const lhGrp = new THREE.Group();
    lhGrp.position.set(-540, extY - 4, -halfD - 250);
    const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(68, 0)), mats.getSolid('#64748B'));
    rock.scale.set(1.3, 0.55, 1.1);
    rock.position.y = 14;
    lhGrp.add(rock);
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(20, 32, 148, 14)), mats.getSolid('#FFFDF7'));
    tower.position.y = 96;
    lhGrp.add(tower);
    [68, 118].forEach((sy) => {
      const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(26, 29, 24, 14)), mats.getSolid('#DC2626'));
      band.position.y = sy;
      lhGrp.add(band);
    });
    const beacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(18, 18, 22, 12)), mats.getSolid('#FEF08A'));
    beacon.position.y = 180;
    lhGrp.add(beacon);
    const dome = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(22, 22, 12)), mats.getSolid('#DC2626'));
    dome.position.y = 202;
    lhGrp.add(dome);
    const lhHaloMat = mats.getAdditive('#FEF08A', 0.55, mats.warmGlowTex);
    exteriorGlowMats.push(lhHaloMat);
    const lhHalo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 140)), lhHaloMat);
    lhHalo.position.set(0, 182, 24);
    lhGrp.add(lhHalo);
    group.add(lhGrp);

    // Close bobbing 3D sailboats in the turquoise bay right behind & left of pier
    addSailboat(-80, -halfD - 245, 1.05, '#EA580C', '#FFFDF7', 0.2);
    addSailboat(370, -halfD - 275, 0.92, '#0284C7', '#FEF3C7', -0.25);
    addSailboat(-halfW - 230, -80, 0.85, '#F59E0B', '#FFFDF7', 0.9);

    // Swaying coastal palms flanking the pier
    addTree(-halfW - 110, -halfD - 60, 'palm');
    addTree(halfW + 130, -halfD - 70, 'palm');
    addTree(-halfW - 120, 210, 'palm');
    addTree(halfW + 150, 230, 'palm');
  } else if (worldNumber === 8) {
    // -----------------------------------------------------------------------
    // W8: GRAN GALA ROOFTOP BISTRO — Elevated marble deck wings, glass/brass
    // parapets, firepit lounges, sculpted topiaries & close glowing Art-Deco towers
    // -----------------------------------------------------------------------
    const deckMat = mats.getSolid('#2E263D');
    const trimGold = mats.getSolid('#FACC15');
    const deck = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 380, 12, WORLD1_ROOM_D + 280, 26)),
      deckMat
    );
    deck.position.set(0, extY - 8, -20);
    group.add(deck);

    // Glowing Copper Firepit Wing Lounges left & right of restaurant
    ([-halfW - 120, halfW + 120] as const).forEach((fx) => {
      const fGrp = new THREE.Group();
      fGrp.position.set(fx, extY + 4, -30);
      const pit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(36, 42, 24, 12)), mats.getSolid('#4C1D4B'));
      pit.position.y = 12;
      fGrp.add(pit);
      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(36, 4, 8, 16)), trimGold);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 25;
      fGrp.add(rim);
      const fire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(18, 36, 8)), mats.getSolid('#FB923C'));
      fire.position.y = 40;
      fGrp.add(fire);
      bobbingNodes.push({ obj: fire, baseY: 40, amp: 3.5, speed: 6.5, phase: fx * 0.01 });
      const glowMat = mats.getAdditive('#FDE047', 0.55, mats.warmGlowTex);
      exteriorGlowMats.push(glowMat);
      const glow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(110, 110)), glowMat);
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = 32;
      fGrp.add(glow);
      group.add(fGrp);

      addTree(fx, -210, 'topiary');
      addTree(fx, 160, 'topiary');
    });

    // De-elevated Close Glowing Art-Deco Skyline Towers directly behind the rooftop parapet
    const towerSpecs: Array<[number, number, number, number, string]> = [
      [-620, -halfD - 260, 160, 320, '#1E1B4B'],
      [-400, -halfD - 290, 130, 380, '#312E81'],
      [-170, -halfD - 270, 150, 340, '#1E1B4B'],
      [70, -halfD - 300, 175, 420, '#2E1065'],
      [310, -halfD - 275, 140, 350, '#312E81'],
      [540, -halfD - 260, 165, 310, '#1E1B4B'],
    ];
    towerSpecs.forEach(([tx, tz, tw, th, hex], idx) => {
      const tGrp = new THREE.Group();
      // Rising from below so top crowns & lit windows frame the upper 1:1 viewport cleanly
      tGrp.position.set(tx, extY - 140, tz);
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw, th, 95)), mats.getSolid(hex));
      body.position.y = th * 0.5;
      tGrp.add(body);
      const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw * 0.65, 34, 70)), mats.getSolid('#4C1D95'));
      crown.position.y = th + 17;
      tGrp.add(crown);
      if (idx % 2 === 1) {
        const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(10, 62, 6)), trimGold);
        spire.position.y = th + 62;
        tGrp.add(spire);
      }
      // Crisp glowing window bars on front face
      const winMat = mats.getSolid('#FEF08A');
      for (let wy = th - 36; wy > th - 210; wy -= 32) {
        const winRow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw - 26, 12, 4)), winMat);
        winRow.position.set(0, wy, 49);
        tGrp.add(winRow);
      }
      group.add(tGrp);
    });
  } else if (worldNumber === 9) {
    // -----------------------------------------------------------------------
    // W9: AMBER NIGHT-MARKET PLAZA — Cobblestone bazaar lanes, striped-awning
    // market stalls, spice baskets, central illuminated bazaar arch & lanterns
    // -----------------------------------------------------------------------
    const plazaMat = mats.getSolid('#4A251B');
    const laneMat = mats.getSolid('#6B3424');
    const basePlaza = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 440, 10, WORLD1_ROOM_D + 380, 28)),
      plazaMat
    );
    basePlaza.position.set(0, extY - 8, -30);
    group.add(basePlaza);

    // Illuminated Central Moorish Bazaar Arch behind the back rail
    const archGrp = new THREE.Group();
    archGrp.position.set(0, extY + 2, -halfD - 160);
    const stoneMat = mats.getSolid('#9A3412');
    const goldAccent = mats.getSolid('#FBBF24');
    ([-85, 85] as const).forEach((px) => {
      const col = new THREE.Mesh(trackGeo(createRoundedBlockGeo(34, 152, 34, 6)), stoneMat);
      col.position.set(px, 0, 0);
      archGrp.add(col);
    });
    const lintel = new THREE.Mesh(trackGeo(createRoundedBlockGeo(224, 34, 42, 8)), stoneMat);
    lintel.position.set(0, 148, 0);
    archGrp.add(lintel);
    const archCrest = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(44, 36, 4)), goldAccent);
    archCrest.rotation.y = Math.PI / 4;
    archCrest.position.set(0, 198, 0);
    archGrp.add(archCrest);
    const centerLantern = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(16, 0)),
      mats.getSolid('#FEF08A')
    );
    centerLantern.position.set(0, 126, 0);
    archGrp.add(centerLantern);
    const aGlowMat = mats.getAdditive('#FBBF24', 0.6, mats.warmGlowTex);
    exteriorGlowMats.push(aGlowMat);
    const aGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(130, 130)), aGlowMat);
    aGlow.position.set(0, 126, 12);
    archGrp.add(aGlow);
    group.add(archGrp);

    // 3D Striped-Awning Night-Market Stalls flanking the back and side lanes
    const addMarketStall = (sx: number, sz: number, rotY: number, stripeHex: string) => {
      const sGrp = new THREE.Group();
      sGrp.position.set(sx, extY + 2, sz);
      sGrp.rotation.y = rotY;
      const counter = new THREE.Mesh(
        trackGeo(createRoundedBlockGeo(152, 46, 54, 6)),
        mats.getSolid('#7C2D12')
      );
      sGrp.add(counter);
      ([-68, 68] as const).forEach((px) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 5.5, 118, 8)), mats.getSolid('#451A03'));
        post.position.set(px, 59, -18);
        sGrp.add(post);
      });
      // Striped canopy awning
      for (let i = 0; i < 6; i++) {
        const stripe = new THREE.Mesh(
          trackGeo(createRoundedBlockGeo(26, 10, 74, 3)),
          mats.getSolid(i % 2 === 0 ? stripeHex : '#FEF3C7')
        );
        stripe.position.set(-65 + i * 26, 118, 4);
        stripe.rotation.x = 0.22;
        sGrp.add(stripe);
      }
      // Colorful spice bowls on stall counter
      [
        [-42, '#EA580C'],
        [0, '#FACC15'],
        [42, '#DC2626'],
      ].forEach(([bx, col]) => {
        const basket = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(16, 12, 12, 10)),
          mats.getSolid('#D97706')
        );
        basket.position.set(bx as number, 50, 4);
        sGrp.add(basket);
        const spice = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(14, 10, 8)),
          mats.getSolid(col as string)
        );
        spice.scale.set(1, 0.55, 1);
        spice.position.set(bx as number, 56, 4);
        sGrp.add(spice);
      });
      // Hanging warm stall lantern
      const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(9, 8, 6)), mats.getSolid('#FEF08A'));
      lantern.position.set(0, 96, 22);
      sGrp.add(lantern);
      const lGlow = mats.getAdditive('#FBBF24', 0.48, mats.warmGlowTex);
      exteriorGlowMats.push(lGlow);
      const halo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(76, 76)), lGlow);
      halo.position.set(0, 96, 26);
      sGrp.add(halo);
      group.add(sGrp);
    };

    addMarketStall(-390, -halfD - 155, 0, '#BE123C');
    addMarketStall(390, -halfD - 155, 0, '#D97706');
    addMarketStall(-halfW - 135, -80, Math.PI / 2, '#C2410C');
    addMarketStall(halfW + 135, -80, -Math.PI / 2, '#9F1239');

    // Cobblestone lane strips
    const lane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(WORLD1_ROOM_W + 220, 2, 74)), laneMat);
    lane.position.set(0, extY + 1, -halfD - 65);
    group.add(lane);
  } else if (worldNumber === 11) {
    // -----------------------------------------------------------------------
    // W11: SAN SEBASTIÁN HARBOR TERRACE — White La Concha promenade walkway,
    // Belle-Époque lamps, benches, stone seawall, close sapphire bay w/ yachts & islet
    // -----------------------------------------------------------------------
    const promMat = mats.getSolid('#E2E8F0');
    const wallStoneMat = mats.getSolid('#94A3B8');
    const prom = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 320, 14, WORLD1_ROOM_D + 220, 28)),
      promMat
    );
    prom.position.set(0, extY - 8, 20);
    group.add(prom);

    // White Belle-Époque curved outer promenade curb along seawall
    const seawall = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 340, 16, 24, 8)),
      wallStoneMat
    );
    seawall.position.set(0, extY + 2, -halfD - 95);
    group.add(seawall);

    // Classic Belle-Époque Promenade Lamps & Benches
    [-540, -180, 180, 540].forEach((lx) => addStreetLamp(lx, -halfD - 95, 142, '#F8FAFC'));
    addBench(-360, -halfD - 70, 0, '#1E3A8A');
    addBench(360, -halfD - 70, 0, '#1E3A8A');
    addBench(-halfW - 110, 40, Math.PI / 2, '#1E3A8A');
    addBench(halfW + 110, 40, -Math.PI / 2, '#1E3A8A');

    // Close bobbing luxury yachts in the sapphire bay right beyond seawall
    addSailboat(-340, -halfD - 240, 1.1, '#1E3A8A', '#F8FAFC', 0.16);
    addSailboat(120, -halfD - 275, 0.96, '#0284C7', '#F8FAFC', -0.22);
    addSailboat(-halfW - 245, -140, 0.9, '#1D4ED8', '#F8FAFC', 1.15);

    // Green Santa Clara Rocky Bay Islet with miniature white lighthouse at back-right
    const isle = new THREE.Group();
    isle.position.set(520, extY - 4, -halfD - 270);
    const baseRock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(118, 146, 36, 12)), mats.getSolid('#475569'));
    baseRock.scale.set(1.3, 1, 0.78);
    baseRock.position.y = 14;
    isle.add(baseRock);
    const hill = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(92, 12, 8)), mats.getSolid('#15803D'));
    hill.scale.set(1.35, 0.62, 0.85);
    hill.position.y = 42;
    isle.add(hill);
    const miniHouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 28, 26)), mats.getSolid('#FFFDF7'));
    miniHouse.position.set(0, 94, 0);
    isle.add(miniHouse);
    const miniRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(28, 18, 4)), mats.getSolid('#DC2626'));
    miniRoof.rotation.y = Math.PI / 4;
    miniRoof.position.set(0, 117, 0);
    isle.add(miniRoof);
    group.add(isle);
  } else if (id === 'streetside') {
    // -----------------------------------------------------------------------
    // STREETSIDE: Cobblestone sidewalk, asphalt avenue + crosswalk, townhouses & trees
    // -----------------------------------------------------------------------
    const sidewalk = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 340, 10, WORLD1_ROOM_D + 260, 16)),
      mats.getSolid(exterior.panoramaSidewalk)
    );
    sidewalk.position.set(0, extY - 6, 0);
    group.add(sidewalk);

    const road = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2400, 4, 240)),
      mats.getSolid(exterior.panoramaStreet)
    );
    road.position.set(0, extY - 8, -halfD - 220);
    group.add(road);

    for (let i = -3; i <= 3; i++) {
      const zebra = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 5, 110)), mats.getSolid('#FFFDF7'));
      zebra.position.set(i * 46, extY - 7, -halfD - 220);
      group.add(zebra);
    }

    addTree(-halfW - 120, -halfD - 80, 'boulevard');
    addTree(halfW + 120, -halfD - 80, 'boulevard');
    addStreetLamp(-320, -halfD - 95, 145);
    addStreetLamp(320, -halfD - 95, 145);
  } else {
    // Sunset Rooftop fallback
    const deck = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(WORLD1_ROOM_W + 320, 10, WORLD1_ROOM_D + 240, 20)),
      mats.getSolid('#A55B4B')
    );
    deck.position.set(0, extY - 6, 0);
    group.add(deck);
    addTree(-halfW - 110, -140, 'topiary');
    addTree(halfW + 110, -140, 'topiary');
    addStreetLamp(-420, -halfD - 85, 138);
    addStreetLamp(420, -halfD - 85, 138);
  }

  // 3. Shaped Low 3D Balustrade along Back, Back-Chamfer, and Side Contour Edges
  const contour = getUnifiedFloorCanonicalContour(
    roomShape,
    b.canonLeftX,
    b.canonRightX,
    b.canonTopY,
    b.canonBotY
  );

  const railHeight = 52;
  const curbMat = mats.getSolid(exterior.plinthTop);
  const balusterMat = mats.getSolid(worldTheme.wallBg);
  const copingMat = mats.getSolid(worldTheme.wallOuterRim);
  const postCapMat = mats.getSolid(worldTheme.passAccent);

  const balusterGeo = trackGeo(new THREE.CylinderGeometry(4.2, 5.2, railHeight - 14, 8));
  const newelGeo = trackGeo(createRoundedBlockGeo(22, railHeight + 10, 22, 4));
  const newelCapGeo = trackGeo(createRoundedBlockGeo(26, 7, 26, 4));

  const placeNewel = (wx: number, wz: number) => {
    const post = new THREE.Mesh(newelGeo, balusterMat);
    post.position.set(wx, 0, wz);
    group.add(post);
    const cap = new THREE.Mesh(newelCapGeo, copingMat);
    cap.position.set(wx, railHeight + 8, wz);
    group.add(cap);
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(5.5, 8, 6)), postCapMat);
    finial.position.set(wx, railHeight + 18, wz);
    group.add(finial);
  };

  const frontThresholdY = b.canonBotY - 12;
  const placedPosts = new Set<string>();
  const maybePlaceNewel = (wx: number, wz: number) => {
    const key = `${Math.round(wx / 18)}_${Math.round(wz / 18)}`;
    if (placedPosts.has(key)) return;
    placedPosts.add(key);
    placeNewel(wx, wz);
  };

  for (let i = 0; i < contour.length; i++) {
    const [ax, ay] = contour[i];
    const [bx, by] = contour[(i + 1) % contour.length];
    if (ay >= frontThresholdY && by >= frontThresholdY) continue;
    if (ay > 700 && by > 700 && ax < 260 && bx < 260) continue;

    const [wax, , waz] = canonToWorld3D(ax, ay, 0);
    const [wbx, , wbz] = canonToWorld3D(bx, by, 0);
    const dx = wbx - wax;
    const dz = wbz - waz;
    const len = Math.hypot(dx, dz);
    if (len < 12) continue;

    const midX = (wax + wbx) * 0.5;
    const midZ = (waz + wbz) * 0.5;
    const yaw = -Math.atan2(dz, dx);

    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 6, 12, 16)), curbMat);
    curb.position.set(midX, 6, midZ);
    curb.rotation.y = yaw;
    group.add(curb);

    const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 8, 10, 20)), copingMat);
    topRail.position.set(midX, railHeight, midZ);
    topRail.rotation.y = yaw;
    group.add(topRail);

    const count = Math.max(1, Math.floor(len / 44));
    for (let k = 1; k < count; k++) {
      const t = k / count;
      const bal = new THREE.Mesh(balusterGeo, balusterMat);
      bal.position.set(wax + dx * t, 12 + (railHeight - 14) * 0.5, waz + dz * t);
      group.add(bal);
    }

    if (len > 48) {
      maybePlaceNewel(wax, waz);
      maybePlaceNewel(wbx, wbz);
    }
  }

  // 4. Open-Air Kitchen Pergola Header over Kitchen Alcove
  const pergolaX = 1278 - WORLD1_CANON_CX;
  const pergolaZ = -WORLD1_ROOM_D * 0.5 + 22;
  const woodMat = mats.getSolid(worldTheme.windowFrame);
  const awningAMat = mats.getSolid(worldTheme.awningA);
  const awningBMat = mats.getSolid(worldTheme.awningB);

  ([-94, 94] as const).forEach((px) => {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6, 7.5, 190, 10)), woodMat);
    post.position.set(pergolaX + px, 95, pergolaZ);
    group.add(post);
  });
  const pergolaBeam = new THREE.Mesh(trackGeo(createRoundedBlockGeo(224, 14, 34, 4)), woodMat);
  pergolaBeam.position.set(pergolaX, 184, pergolaZ);
  group.add(pergolaBeam);
  for (let i = 0; i < 6; i++) {
    const canopyStripe = new THREE.Mesh(
      trackGeo(createRoundedBlockGeo(34, 10, 46, 3)),
      i % 2 === 0 ? awningAMat : awningBMat
    );
    canopyStripe.position.set(pergolaX - 85 + i * 34, 196, pergolaZ + 6);
    group.add(canopyStripe);
  }

  // 5. Timber / Iron Lantern Poles + Draped Catenary Glowing Festoon String Lights
  const poleH = 215;
  const poleGeo = trackGeo(new THREE.CylinderGeometry(5, 7, poleH, 10));
  const poleCapGeo = trackGeo(new THREE.SphereGeometry(9, 10, 8));
  const wireMat = mats.getSolid('#291D1A');
  const isAmberPlaza = worldNumber === 9;
  const bulbRadius = isAmberPlaza ? 7.5 : 5.5;
  const bulbGeo = trackGeo(new THREE.SphereGeometry(bulbRadius, 10, 8));
  const haloGeo = trackGeo(new THREE.PlaneGeometry(bulbRadius * 8.5, bulbRadius * 8.5));

  const poleCanonCoords: Array<[number, number]> = [
    [136, b.canonTopY + 18],
    [520, b.canonTopY + 12],
    [930, b.canonTopY + 12],
    [b.canonLeftX + 18, 430],
    [b.canonRightX - 18, 430],
  ];

  const poleTops: THREE.Vector3[] = [];
  poleCanonCoords.forEach(([cx, cy]) => {
    const [wx, , wz] = canonToWorld3D(cx, cy, 0);
    const pole = new THREE.Mesh(poleGeo, woodMat);
    pole.position.set(wx, poleH * 0.5, wz);
    group.add(pole);
    const cap = new THREE.Mesh(poleCapGeo, postCapMat);
    cap.position.set(wx, poleH + 4, wz);
    group.add(cap);
    poleTops.push(new THREE.Vector3(wx, poleH - 8, wz));
  });

  const festoonHaloMats: THREE.MeshBasicMaterial[] = [];
  const festoonBulbMats: THREE.MeshBasicMaterial[] = [];
  const warmColorHex = isAmberPlaza ? '#FBBF24' : '#FEF08A';
  const festoonSpans: Array<[number, number]> = [
    [3, 0],
    [0, 1],
    [1, 2],
    [2, 4],
  ];

  festoonSpans.forEach(([aIdx, bIdx]) => {
    const pA = poleTops[aIdx];
    const pB = poleTops[bIdx];
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y -= 36;

    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const wire = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 18, 1.5, 5, false)), wireMat);
    group.add(wire);

    const bulbs = 6;
    for (let i = 1; i <= bulbs; i++) {
      const pt = curve.getPoint(i / (bulbs + 1));
      const bulbMat = trackMat(
        new THREE.MeshBasicMaterial({ color: new THREE.Color(warmColorHex) })
      );
      festoonBulbMats.push(bulbMat);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(pt.x, pt.y - bulbRadius * 0.9, pt.z);
      group.add(bulb);

      const haloMat = mats.getAdditive(warmColorHex, isAmberPlaza ? 0.56 : 0.44, mats.warmGlowTex);
      festoonHaloMats.push(haloMat);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(pt.x, pt.y - bulbRadius * 0.9, pt.z + 2);
      group.add(halo);
    }
  });

  // Coastal water animation: smooth fading ripples, drifting wave crests, and sunlit sparkles
  const coastalRipples: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phase: number;
    speed: number;
    maxOpacity: number;
  }> = [];
  const coastalWaves: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseX: number;
    baseZ: number;
    phase: number;
    speed: number;
    driftZ: number;
    maxOpacity: number;
  }> = [];
  const coastalSparkles: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phase: number;
    speed: number;
  }> = [];

  if (isCoastal) {
    // 1. Soft expanding & fading ripples around the boats, lighthouse rock, and flanks
    const rippleGeo = trackGeo(new THREE.RingGeometry(34, 42, 24));
    const rippleSpots: Array<[number, number, number, number]> = [
      [-540, -halfD - 250, 0.0, 0.32],
      [-140, -halfD - 290, 0.35, 0.28],
      [260, -halfD - 310, 0.68, 0.3],
      [40, -halfD - 210, 0.18, 0.26],
      [-1050, -halfD - 260, 0.45, 0.29],
      [920, -halfD - 240, 0.78, 0.27],
      [-halfW - 340, 20, 0.22, 0.31],
      [-halfW - 480, -240, 0.62, 0.28],
      [halfW + 460, -260, 0.5, 0.29],
    ];
    rippleSpots.forEach(([rx, rz, phase, speed]) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      });
      ownedMats.push(mat);
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(rx, extY - 1.2, rz);
      group.add(mesh);
      coastalRipples.push({ mesh, mat, phase, speed, maxOpacity: 0.26 });
    });

    // 2. Drifting seafoam wave crests rolling gently across the entire bay & flanks
    const waveGeo = trackGeo(new THREE.PlaneGeometry(150, 9));
    const waveSpots: Array<[number, number, number, number, number]> = [
      [-1350, -halfD - 240, 0.1, 0.38, 24],
      [-980, -halfD - 380, 0.42, 0.36, 26],
      [-760, -halfD - 200, 0.65, 0.41, 22],
      [-420, -halfD - 190, 0.0, 0.45, 22],
      [-120, -halfD - 220, 0.28, 0.4, 24],
      [200, -halfD - 200, 0.56, 0.42, 20],
      [480, -halfD - 230, 0.82, 0.38, 22],
      [840, -halfD - 210, 0.22, 0.4, 24],
      [1180, -halfD - 320, 0.58, 0.37, 26],
      [-620, -halfD - 520, 0.33, 0.34, 28],
      [-280, -halfD - 340, 0.15, 0.36, 26],
      [110, -halfD - 360, 0.48, 0.35, 26],
      [420, -halfD - 330, 0.75, 0.38, 24],
      [740, -halfD - 480, 0.12, 0.34, 28],
      [-halfW - 360, -180, 0.25, 0.4, 20],
      [-halfW - 440, 120, 0.7, 0.38, 22],
      [-halfW - 300, 320, 0.4, 0.42, 20],
      [halfW + 440, -320, 0.35, 0.39, 22],
      [halfW + 520, -100, 0.8, 0.37, 22],
    ];
    waveSpots.forEach(([wx, wz, phase, speed, driftZ]) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      ownedMats.push(mat);
      const mesh = new THREE.Mesh(waveGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(wx, extY - 1.0, wz);
      group.add(mesh);
      coastalWaves.push({ mesh, mat, baseX: wx, baseZ: wz, phase, speed, driftZ, maxOpacity: 0.24 });
    });

    // 3. Sunlit water sparkles across the bay & flanks
    const sparkleGeo = trackGeo(new THREE.CircleGeometry(6.5, 6));
    const sparkleSpots: Array<[number, number, number, number]> = [
      [-1280, -halfD - 280, 0.5, 2.2],
      [-940, -halfD - 210, 1.7, 2.0],
      [-620, -halfD - 190, 0.2, 2.1],
      [-350, -halfD - 260, 1.1, 2.4],
      [-190, -halfD - 175, 2.3, 1.9],
      [60, -halfD - 255, 0.7, 2.6],
      [310, -halfD - 210, 1.8, 2.2],
      [540, -halfD - 280, 2.9, 2.0],
      [880, -halfD - 240, 0.9, 2.3],
      [1220, -halfD - 310, 2.1, 2.1],
      [-450, -halfD - 460, 1.3, 2.2],
      [-80, -halfD - 350, 1.5, 2.5],
      [210, -halfD - 390, 0.4, 2.3],
      [640, -halfD - 440, 2.6, 2.1],
      [-halfW - 320, -120, 0.8, 2.4],
      [-halfW - 460, 180, 1.9, 2.0],
      [halfW + 460, -240, 1.2, 2.2],
    ];
    sparkleSpots.forEach(([sx, sz, phase, speed]) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      });
      ownedMats.push(mat);
      const mesh = new THREE.Mesh(sparkleGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(sx, extY - 0.8, sz);
      group.add(mesh);
      coastalSparkles.push({ mesh, mat, phase, speed });
    });
  }

  const update = (elapsedSec: number, isOutage: boolean) => {
    const bulbHex = isOutage ? 0x6b5b4b : isAmberPlaza ? 0xfbbf24 : 0xfef9c3;
    for (let i = 0; i < festoonBulbMats.length; i++) {
      festoonBulbMats[i].color.setHex(bulbHex);
    }
    const baseOpacity = isOutage ? 0.05 : isAmberPlaza ? 0.54 : 0.42;
    for (let i = 0; i < festoonHaloMats.length; i++) {
      festoonHaloMats[i].opacity = isOutage
        ? 0.05
        : baseOpacity + Math.sin(elapsedSec * 2.4 + i * 0.7) * 0.06;
    }
    for (let i = 0; i < exteriorGlowMats.length; i++) {
      exteriorGlowMats[i].opacity = isOutage
        ? 0.08
        : 0.44 + Math.sin(elapsedSec * 2.1 + i * 1.1) * 0.08;
    }
    for (let i = 0; i < bobbingNodes.length; i++) {
      const bNode = bobbingNodes[i];
      bNode.obj.position.y = bNode.baseY + Math.sin(elapsedSec * bNode.speed + bNode.phase) * bNode.amp;
      if (bNode.speed < 2.5) {
        bNode.obj.rotation.z = Math.sin(elapsedSec * bNode.speed * 0.8 + bNode.phase) * 0.05;
      }
    }
    for (let i = 0; i < rippleMeshes.length; i++) {
      const r = rippleMeshes[i];
      const cyc = (elapsedSec * 0.55 + r.phase) % 1;
      const sc = 0.7 + cyc * 0.9;
      r.mesh.scale.set(sc, sc, 1);
    }
    for (let i = 0; i < coastalRipples.length; i++) {
      const r = coastalRipples[i];
      const cyc = (elapsedSec * r.speed + r.phase) % 1;
      const sc = 0.65 + cyc * 1.45;
      r.mesh.scale.set(sc, sc, 1);
      r.mat.opacity = Math.sin(cyc * Math.PI) * r.maxOpacity;
    }
    for (let i = 0; i < coastalWaves.length; i++) {
      const w = coastalWaves[i];
      const cyc = (elapsedSec * w.speed + w.phase) % 1;
      w.mesh.position.z = w.baseZ + cyc * w.driftZ;
      w.mesh.position.x = w.baseX + Math.sin(elapsedSec * 0.7 + w.phase * 6.28) * 10;
      const sx = 0.85 + Math.sin(cyc * Math.PI) * 0.3;
      w.mesh.scale.set(sx, 1, 1);
      w.mat.opacity = Math.sin(cyc * Math.PI) * w.maxOpacity;
    }
    for (let i = 0; i < coastalSparkles.length; i++) {
      const s = coastalSparkles[i];
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * s.speed + s.phase);
      s.mat.opacity = 0.08 + pulse * 0.42;
      const sc = 0.65 + pulse * 0.55;
      s.mesh.scale.set(sc, sc, 1);
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
    ownedTexs.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
