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
    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    skyGrad.addColorStop(0, exterior.backdropTop);
    skyGrad.addColorStop(0.65, worldTheme.skyBottom);
    skyGrad.addColorStop(1, exterior.backdropBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Ground/horizon band below horizon line
    const horizonY = h * 0.66;
    ctx.fillStyle = exterior.outerGroundA;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const isCoastal = worldNumber === 5 || worldNumber === 11;
    const isNightSky =
      worldNumber === 8 || worldNumber === 9 || worldTheme.windowStyle === 'starry';
    const isCourtyard = worldNumber === 2;
    const isStreetside = id === 'streetside';
    const isRooftop = id === 'rooftop' || worldNumber === 8 || worldNumber === 9;

    // 2. Stars or soft daylight clouds
    if (isNightSky && !isRooftop) {
      ctx.fillStyle = '#FEF9C3';
      for (let i = 0; i < 110; i++) {
        const sx = ((i * 193) % (w - 20)) + 10;
        const sy = ((i * 71) % Math.floor(horizonY * 0.72)) + 16;
        const sr = (i % 3) * 0.9 + 1.2;
        ctx.globalAlpha = 0.45 + (i % 5) * 0.1;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (isNightSky) {
      // Twinkling dusk stars high in the sky
      ctx.fillStyle = '#FEF08A';
      for (let i = 0; i < 85; i++) {
        const sx = ((i * 227) % (w - 20)) + 10;
        const sy = ((i * 53) % Math.floor(horizonY * 0.52)) + 14;
        ctx.globalAlpha = 0.35 + (i % 4) * 0.14;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 2) + 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // Soft painterly clouds
      ctx.fillStyle = 'rgba(255, 253, 247, 0.55)';
      for (let i = 0; i < 10; i++) {
        const cx = i * 210 + 90;
        const cy = 78 + (i % 3) * 34;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 74, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 38, cy + 6, 44, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 42, cy + 8, 48, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. World-specific panoramic skyline / sea / courtyard silhouettes
    if (isCoastal) {
      // Distant sunlit headlands
      ctx.fillStyle = exterior.panoramaBuildingA;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      for (let x = 0; x <= w; x += 128) {
        const peak = Math.sin(x * 0.0045) * 36 + Math.cos(x * 0.011) * 18;
        ctx.lineTo(x, horizonY - 26 - Math.max(0, peak));
      }
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      // Ocean band with sunlit wave sparkles & sailboats
      const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      seaGrad.addColorStop(0, worldNumber === 11 ? '#0369A1' : '#0284C7');
      seaGrad.addColorStop(1, worldNumber === 11 ? '#0C4A6E' : '#0E7490');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 36; i++) {
        const wx = (i * 113) % w;
        const wy = horizonY + 18 + (i % 6) * 24;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 24, wy - 5, wx + 48, wy);
        ctx.stroke();
      }

      // Crisp white sailboats along horizon
      for (let s = 0; s < 6; s++) {
        const bx = 180 + s * 320;
        const by = horizonY + 12 + (s % 2) * 18;
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.moveTo(bx, by - 46);
        ctx.lineTo(bx + 26, by - 6);
        ctx.lineTo(bx, by - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = worldTheme.awningA;
        ctx.beginPath();
        ctx.moveTo(bx - 4, by - 36);
        ctx.lineTo(bx - 22, by - 6);
        ctx.lineTo(bx - 4, by - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7C2D12';
        ctx.fillRect(bx - 20, by - 6, 44, 7);
      }
    } else if (isCourtyard) {
      // Andalusian whitewashed arched cloister villas & terracotta roofs + cypresses
      const archSpan = 160;
      for (let x = 0; x < w; x += archSpan) {
        const bh = 116 + ((x / archSpan) % 2) * 28;
        ctx.fillStyle = '#F7EFE2';
        ctx.fillRect(x + 8, horizonY - bh, archSpan - 16, bh + 18);
        // Terracotta roof eaves
        ctx.fillStyle = '#C2410C';
        ctx.fillRect(x + 2, horizonY - bh - 14, archSpan - 4, 16);
        // Arched shadow doorway
        ctx.fillStyle = exterior.wallPanel;
        ctx.beginPath();
        ctx.arc(x + archSpan * 0.5, horizonY - 38, 28, Math.PI, 0);
        ctx.lineTo(x + archSpan * 0.5 + 28, horizonY + 12);
        ctx.lineTo(x + archSpan * 0.5 - 28, horizonY + 12);
        ctx.closePath();
        ctx.fill();
        // Cypress silhouette between villas
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.ellipse(x + 4, horizonY - 58, 16, 68, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isStreetside) {
      // European boulevard townhouses with striped awnings & trees
      const bWidth = 170;
      for (let i = 0; i < Math.ceil(w / bWidth); i++) {
        const bx = i * bWidth;
        const bh = 148 + (i % 3) * 32;
        ctx.fillStyle = i % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB;
        ctx.fillRect(bx + 4, horizonY - bh, bWidth - 8, bh + 10);
        // Roof cornice
        ctx.fillStyle = exterior.wallCornice;
        ctx.fillRect(bx + 2, horizonY - bh - 10, bWidth - 4, 12);
        // Upper windows
        ctx.fillStyle = '#FEF3C7';
        for (let wx = 0; wx < 3; wx++) {
          ctx.fillRect(bx + 22 + wx * 46, horizonY - bh + 28, 24, 34);
        }
        // Striped storefront awning
        for (let s = 0; s < 5; s++) {
          ctx.fillStyle = s % 2 === 0 ? worldTheme.awningA : worldTheme.awningB;
          ctx.fillRect(bx + 14 + s * 28, horizonY - 56, 28, 16);
        }
        // Boulevard tree
        ctx.fillStyle = '#2E6B34';
        ctx.beginPath();
        ctx.arc(bx + 4, horizonY - 26, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      // Asphalt road + crosswalk dashes
      ctx.fillStyle = exterior.panoramaStreet;
      ctx.fillRect(0, horizonY + 12, w, h - horizonY - 12);
    } else {
      // Rooftop / Night-Market Skyline (W8, W9, Sunset Rooftop)
      // Warm glowing sunset / city horizon haze
      const haze = ctx.createLinearGradient(0, horizonY - 120, 0, horizonY + 20);
      haze.addColorStop(0, 'rgba(253, 224, 71, 0)');
      haze.addColorStop(1, worldNumber === 9 ? 'rgba(245, 158, 11, 0.34)' : 'rgba(251, 146, 60, 0.28)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, horizonY - 120, w, 140);

      // Far skyline layer
      let x = 0;
      let idx = 0;
      while (x < w) {
        const bw = 58 + ((idx * 37) % 66);
        const bh = 86 + ((idx * 53) % 136);
        ctx.fillStyle = idx % 2 === 0 ? exterior.panoramaBuildingA : exterior.panoramaBuildingB;
        ctx.fillRect(x, horizonY - bh, bw - 4, bh + 24);
        // Lit windows
        ctx.fillStyle = worldNumber === 9 ? '#FBBF24' : '#FEF08A';
        ctx.globalAlpha = 0.72;
        for (let wy = horizonY - bh + 14; wy < horizonY - 12; wy += 20) {
          for (let wx = x + 10; wx < x + bw - 16; wx += 18) {
            if ((wx + wy + idx) % 3 !== 0) {
              ctx.fillRect(wx, wy, 8, 10);
            }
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
 * Builds the 3D open-air terrace/plaza perimeter for OPEN_AIR worlds
 * (W2, W5, W8, W9, W11, Streetside, Sunset Rooftop):
 * - Low 3D balustrade matching the exact roomShape contour (RECT/OCTAGON/TERRACE)
 * - Corner & side timber/iron lantern poles with draped catenary glowing festoon string lights
 * - Compact open-air kitchen pergola beam over the kitchen alcove
 * - Curved 3D world-matched sky & horizon panorama backdrop + grounded outer plaza/water plane
 */
export function buildWorld1OpenAirPerimeter(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec
): World1OpenAirHandle {
  const { worldTheme, exterior, roomShape, worldNumber } = theme;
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

  // 1. Curved 3D Panoramic Sky & Horizon Backdrop + Grounded Outer Plane
  const panoTex = trackTex(makeOpenAirPanoramaTexture(theme));
  const panoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: panoTex,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  const panoCyl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2850, 2850, 2200, 48, 1, true)),
    panoMat
  );
  panoCyl.position.set(0, 620, -120);
  panoCyl.renderOrder = -20;
  group.add(panoCyl);

  const outerGroundMat = mats.getSolid(
    worldNumber === 5 || worldNumber === 11 ? '#0C4A6E' : exterior.outerGroundB
  );
  const outerGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2900, 40)), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(0, -WORLD1_PLINTH_H - 1.5, -60);
  group.add(outerGround);

  // 2. Shaped Low 3D Balustrade along Back, Back-Chamfer, and Side Contour Edges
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

  // Walk contour edges; keep front entrance edge open (both vertices near canonBotY)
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
    // Skip front-facing edge so the entrance steps & waiting threshold stay wide open
    if (ay >= frontThresholdY && by >= frontThresholdY) continue;
    // Skip front-left doorway chamfer near entrance door (x < 240, y > 700)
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

    // Base curb
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 6, 12, 16)), curbMat);
    curb.position.set(midX, 6, midZ);
    curb.rotation.y = yaw;
    group.add(curb);

    // Top coping rail
    const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 8, 10, 20)), copingMat);
    topRail.position.set(midX, railHeight, midZ);
    topRail.rotation.y = yaw;
    group.add(topRail);

    // Spaced vertical balusters
    const count = Math.max(1, Math.floor(len / 44));
    for (let k = 1; k < count; k++) {
      const t = k / count;
      const bal = new THREE.Mesh(balusterGeo, balusterMat);
      bal.position.set(wax + dx * t, 12 + (railHeight - 14) * 0.5, waz + dz * t);
      group.add(bal);
    }

    // Corner newel posts for major straight segments
    if (len > 48) {
      maybePlaceNewel(wax, waz);
      maybePlaceNewel(wbx, wbz);
    }
  }

  // 3. Open-Air Kitchen Pergola Header over Kitchen Alcove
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

  // 4. Timber / Iron Lantern Poles + Draped Catenary Glowing Festoon String Lights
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
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
    ownedTexs.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
