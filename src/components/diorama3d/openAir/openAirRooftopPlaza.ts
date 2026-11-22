import * as THREE from 'three';
import {
  getUnifiedFloorCanonicalContour,
  STANDARD_ROOM_BOUNDS,
} from '../../diorama2d/dioramaPerspective';
import {
  canonToWorld3D,
  WORLD1_CANON_CX,
  WORLD1_ROOM_D,
  WORLD1_ROOM_W,
} from '../world1CameraMath';
import { createRoundedBlockGeo } from '../world1LightingAndMats';
import { OpenAirCtx } from './openAirBasePerimeter';

export function buildOpenAirRooftopOrPlaza(ctx: OpenAirCtx): void {
  const {
    theme,
    group,
    mats,
    halfW,
    halfD,
    extY,
    trackGeo,
    bobbingNodes,
    exteriorGlowMats,
    addTree,
  } = ctx;
  const { worldNumber } = theme;

  if (worldNumber === 8) {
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
  } else {

  }
}

export function buildOpenAirBalustradeAndLights(ctx: OpenAirCtx) {
  const { theme, group, mats, trackGeo, trackMat } = ctx;
  const { worldTheme, exterior, roomShape, worldNumber } = theme;
  const b = STANDARD_ROOM_BOUNDS;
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
  return { festoonHaloMats, festoonBulbMats, isAmberPlaza };
}
