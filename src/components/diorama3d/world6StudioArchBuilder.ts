import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { enablePbrShadowsOnSubtree } from './worlds36DecorShared';
import { buildIndoorShadowRoof3D } from './indoorShadowRoofBuilder';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import { buildWorld36ExteriorSurround } from './worlds36ExteriorBuilder';
import { buildWorld6StudioDecor, World6StudioDecorHandle } from './world6StudioDecorBuilder';

export interface World6StudioArchHandle {
  group: THREE.Group;
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

function createNeonTapasSignTex(): THREE.CanvasTexture {
  const w = 384;
  const h = 144;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1E1520';
    ctx.fillRect(0, 0, w, h);

    // Outer amber/pink neon border glow
    ctx.shadowColor = '#FB7185';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(12, 12, w - 24, h - 24, 18);
    ctx.stroke();

    // Glowing pink-amber TAPAS lettering
    ctx.shadowColor = '#F43F5E';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#FFF1F2';
    ctx.font = 'bold 78px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAPAS', w * 0.5, h * 0.54);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createChalkboardMenuTex(title: string): THREE.CanvasTexture {
  const w = 160;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1E2428';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#785130';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    ctx.fillStyle = '#FEF3C7';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, w * 0.5, 44);

    ctx.strokeStyle = 'rgba(254, 243, 199, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 58);
    ctx.lineTo(w - 24, 58);
    ctx.stroke();

    // Chalk menu lines
    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    const lines = ['PATATAS', 'CROQUETAS', 'GAMBAS', 'JAMON', 'SANGRIA', 'CHURROS'];
    ctx.font = '14px monospace';
    lines.forEach((line, idx) => {
      ctx.fillText(line, w * 0.5, 88 + idx * 25);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStudioCocinaSignTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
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
 * Builds World 6 (Downtown Studio & Tapas) V2 sunlit Madrid industrial loft architecture:
 * - 3 huge matte-black steel multi-pane factory windows across the back wall
 * - Warm-oak window bar counter & black-steel barstools right underneath the factory windows
 * - Chalkboard TAPAS menus on the brick piers between windows
 * - Tall black-steel-and-glass left industrial entrance topped by a glowing neon TAPAS sign
 * - Perimeter matte-black steel truss eaves + warm Edison festoon string lights (open center)
 * - 5-tier progressive decor via `buildWorld6StudioDecor`
 */
export function buildWorld6StudioArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
}): World6StudioArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, wallH = 520, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world6_studio_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const edisonBulbMats: THREE.MeshBasicMaterial[] = [];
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

  // Industrial loft materials
  const matteSteelMat = makeMat('#222126', 0.42, 0.78, 0.92);
  const warmOakMat = makeMat('#BA824E', 0.48, 0.06, 0.68);
  const darkWoodMat = makeMat('#6E4728', 0.52, 0.06, 0.62);
  const brassAccentMat = makeMat('#E5A93C', 0.28, 0.82, 1.2);
  const entryGlassMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#E0F2FE'),
          roughness: 0.12,
          metalness: 0.14,
          transparent: true,
          opacity: 0.36,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#E0F2FE'),
          transparent: true,
          opacity: 0.36,
        })
  );

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const centerX = (leftX + rightX) * 0.5;
  const centerZ = (backZ + frontZ) * 0.5;

  // 1. Perimeter Matte-Black Steel I-Beam Cornice & Open-Center Loft Truss Eave
  const backHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomW + 16, 12, 14)),
    matteSteelMat
  );
  backHeader.position.set(centerX, wallH - 5, backZ + 6);
  staticGroup.add(backHeader);

  // Open-web back steel truss hugging z = backZ + 44 (never crossing the dining center!)
  const trussZ = backZ + 44;
  const trussTopY = wallH - 96;
  const trussBotY = wallH - 126;
  const trussW = roomW - 24;
  const topChord = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trussW, 5, 5)), matteSteelMat);
  topChord.position.set(centerX, trussTopY, trussZ);
  const botChord = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trussW, 5, 5)), matteSteelMat);
  botChord.position.set(centerX, trussBotY, trussZ);
  staticGroup.add(topChord, botChord);

  const strutCount = Math.max(10, Math.floor(trussW / 86));
  const strutLen = Math.hypot(trussW / strutCount, trussTopY - trussBotY);
  const strutAngle = Math.atan2(trussTopY - trussBotY, trussW / strutCount);
  const strutGeo = trackGeo(new THREE.BoxGeometry(strutLen, 3, 3));
  for (let i = 0; i < strutCount; i++) {
    const sx = leftX + 12 + ((i + 0.5) / strutCount) * trussW;
    const strut = new THREE.Mesh(strutGeo, matteSteelMat);
    strut.position.set(sx, (trussTopY + trussBotY) * 0.5, trussZ);
    strut.rotation.z = i % 2 === 0 ? strutAngle : -strutAngle;
    staticGroup.add(strut);
  }

  // Side perimeter steel crown rails
  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX : rightX;
    const sideRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(12, 12, roomD + 14)),
      matteSteelMat
    );
    sideRail.position.set(wx - side * 6, wallH - 5, centerZ);
    staticGroup.add(sideRail);
  });

  // Warm Edison festoon string lights draped cleanly along the back steel truss
  const bulbCount = Math.max(12, Math.floor(roomW / 80));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(4.2, 8, 6));
  for (let i = 0; i < bulbCount; i++) {
    const t = (i + 0.5) / bulbCount;
    const bx = leftX + 36 + t * (roomW - 72);
    const sag = Math.sin(t * Math.PI * 3) * 11;
    const bMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    edisonBulbMats.push(bMat);
    const bulb = new THREE.Mesh(bulbGeo, bMat);
    bulb.position.set(bx, trussBotY - 10 - Math.abs(sag), trussZ + 4);
    staticGroup.add(bulb);
  }

  // 2. Three Huge Matte-Black Steel Multi-Pane Factory Windows (0.17, 0.42, 0.67)
  const winFracs = [0.17, 0.42, 0.67];
  const winW = 196;
  const winSillY = 88;
  const winH = 272;
  const winMidY = winSillY + winH * 0.5;

  winFracs.forEach((frac) => {
    const wx = leftX + roomW * frac;
    // Outer matte-black steel window surround
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(winW + 14, 9, 10)), matteSteelMat);
    topBar.position.set(wx, winSillY + winH + 2, backZ + 5);
    const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(winW + 14, 9, 14)), matteSteelMat);
    botBar.position.set(wx, winSillY - 2, backZ + 6);
    staticGroup.add(topBar, botBar);

    ([-1, 1] as const).forEach((s) => {
      const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9, winH + 8, 10)), matteSteelMat);
      jamb.position.set(wx + s * (winW * 0.5 + 2), winMidY, backZ + 5);
      staticGroup.add(jamb);
    });

    // 4×3 industrial steel grid mullions
    for (let v = 1; v <= 3; v++) {
      const mx = wx - winW * 0.5 + (v / 4) * winW;
      const vBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, winH, 5)), matteSteelMat);
      vBar.position.set(mx, winMidY, backZ + 4);
      staticGroup.add(vBar);
    }
    for (let h = 1; h <= 2; h++) {
      const my = winSillY + (h / 3) * winH;
      const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(winW, 3.2, 5)), matteSteelMat);
      hBar.position.set(wx, my, backZ + 4);
      staticGroup.add(hBar);
    }
  });

  // 3. Warm-Oak Back-Wall Window Bar Counter & Black-Steel Barstools (Panel 4 signature!)
  const barStartX = leftX + roomW * 0.08;
  const barEndX = leftX + roomW * 0.74;
  const barW = barEndX - barStartX;
  const barCenterX = (barStartX + barEndX) * 0.5;
  const barY = 58;
  const barTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(barW, 7, 26)), warmOakMat);
  barTop.position.set(barCenterX, barY, backZ + 17);
  staticGroup.add(barTop);

  const bracketCount = Math.max(4, Math.floor(barW / 180));
  for (let b = 0; b <= bracketCount; b++) {
    const bx = barStartX + 16 + (b / bracketCount) * (barW - 32);
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, barY, 5)), matteSteelMat);
    leg.position.set(bx, barY * 0.5, backZ + 24);
    staticGroup.add(leg);
  }

  // Matte-black steel & oak barstools tucked neatly under the window bar
  const stoolCount = Math.max(5, Math.floor(barW / 110));
  const seatGeo = trackGeo(new THREE.CylinderGeometry(11, 10.5, 3.5, 12));
  const stoolLegGeo = trackGeo(new THREE.CylinderGeometry(1.8, 2.2, 38, 6));
  for (let s = 0; s < stoolCount; s++) {
    const sx = barStartX + 46 + (s / Math.max(1, stoolCount - 1)) * (barW - 92);
    const sz = backZ + 33;
    const seat = new THREE.Mesh(seatGeo, warmOakMat);
    seat.position.set(sx, 39, sz);
    const leg = new THREE.Mesh(stoolLegGeo, matteSteelMat);
    leg.position.set(sx, 19, sz);
    const footRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(7.5, 1.2, 6, 12)),
      matteSteelMat
    );
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.set(sx, 12, sz);
    staticGroup.add(seat, leg, footRing);
  }

  // 4. Chalkboard TAPAS Menus on the Brick Piers between the Factory Windows
  const chalkTexA = trackTex(createChalkboardMenuTex('TAPAS'));
  const chalkTexB = trackTex(createChalkboardMenuTex('SPECIALS'));
  const chalkMatA = trackMat(new THREE.MeshBasicMaterial({ map: chalkTexA, toneMapped: false }));
  const chalkMatB = trackMat(new THREE.MeshBasicMaterial({ map: chalkTexB, toneMapped: false }));

  const chalkA = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(54, 86)), chalkMatA);
  chalkA.position.set(leftX + roomW * 0.295, 168, backZ + 7);
  const chalkB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(54, 86)), chalkMatB);
  chalkB.position.set(leftX + roomW * 0.545, 168, backZ + 7);
  staticGroup.add(chalkA, chalkB);

  // 5. Tall Black-Steel-and-Glass Left Industrial Entrance + Glowing Neon TAPAS Sign
  const doorZ = backZ + roomD * 0.44;
  const doorW = 114;
  const doorH = 192;

  const doorGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5, doorH - 12, doorW - 12)),
    entryGlassMat
  );
  doorGlass.position.set(leftX + 4, doorH * 0.5, doorZ);
  staticGroup.add(doorGlass);

  // Steel perimeter & grid mullions on the industrial entry door
  const doorTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 9, doorW + 10)), matteSteelMat);
  doorTop.position.set(leftX + 6, doorH + 2, doorZ);
  staticGroup.add(doorTop);
  ([-1, 1] as const).forEach((s) => {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, doorH + 6, 9)), matteSteelMat);
    post.position.set(leftX + 6, doorH * 0.5, doorZ + s * (doorW * 0.5 + 2));
    staticGroup.add(post);
  });
  for (let h = 1; h <= 3; h++) {
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6, 3.2, doorW)), matteSteelMat);
    bar.position.set(leftX + 6, (h / 4) * doorH, doorZ);
    staticGroup.add(bar);
  }
  const midPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6, doorH, 4)), matteSteelMat);
  midPost.position.set(leftX + 6, doorH * 0.5, doorZ);
  staticGroup.add(midPost);

  // Glowing pink-and-amber Neon TAPAS sign mounted directly above the industrial entrance
  const neonTex = trackTex(createNeonTapasSignTex());
  const neonMat = trackMat(new THREE.MeshBasicMaterial({ map: neonTex, toneMapped: false }));
  const neonSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(132, 50)), neonMat);
  neonSign.rotation.y = Math.PI * 0.5;
  neonSign.position.set(leftX + 10, doorH + 42, doorZ);
  staticGroup.add(neonSign);

  // Side chalkboard menu next to the front-left entrance
  const sideChalk = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(58, 92)), chalkMatA);
  sideChalk.rotation.y = Math.PI * 0.5;
  sideChalk.position.set(leftX + 7, 134, backZ + roomD * 0.72);
  staticGroup.add(sideChalk);

  // Industrial COCINA sign above the right kitchen pass
  const cocinaTex = trackTex(createStudioCocinaSignTex());
  const cocinaMat = trackMat(new THREE.MeshBasicMaterial({ map: cocinaTex, toneMapped: false }));
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(114, 40)), cocinaMat);
  cocinaSign.position.set(leftX + roomW * 0.87, 306, backZ + 7);
  staticGroup.add(cocinaSign);

  // Matte-black steel accent rail along the left entrance dado
  const leftDado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6, 5, roomD * 0.3)), darkWoodMat);
  leftDado.position.set(leftX + 4, 62, backZ + roomD * 0.82);
  staticGroup.add(leftDado);

  // Brass industrial sconce accent beside the entrance
  const sconce = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8, 10, 10)), brassAccentMat);
  sconce.position.set(leftX + 14, 178, doorZ - doorW * 0.5 - 22);
  staticGroup.add(sconce);

  enablePbrShadowsOnSubtree(staticGroup, usePbr);
  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  // 5b. Full-frame 3D Madrid loft alley & brick facade exterior surround
  const exteriorHandle = buildWorld36ExteriorSurround({
    kind: 'studio',
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    usePbr,
  });
  group.add(exteriorHandle.group);

  // 5b. Invisible shadow-casting industrial loft clerestory roof
  const roofHandle = buildIndoorShadowRoof3D({ leftX, rightX, backZ, frontZ, wallH, style: 'studio-loft', usePbr });
  group.add(roofHandle.group);

  // 6. 5-Tier Progressive Industrial Studio Decor
  const decorHandle: World6StudioDecorHandle = buildWorld6StudioDecor({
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
      const glow = isOutage ? 0.25 : 0.94 + Math.sin(elapsedSec * 3.0) * 0.06;
      edisonBulbMats.forEach((m) => m.color.setRGB(glow, glow * 0.9, glow * 0.65));
      const neonPulse = isOutage ? 0.3 : 0.92 + Math.sin(elapsedSec * 4.2) * 0.08;
      neonMat.color.setRGB(neonPulse, neonPulse * 0.96, neonPulse);
      exteriorHandle.update(elapsedSec, isOutage);
      decorHandle.update(elapsedSec, isDecorUpgraded, isOutage, decorTier);
    },
    dispose() {
      roofHandle.dispose();
      exteriorHandle.dispose();
      decorHandle.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
