import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './geometryBatchHelper';
import { enablePbrShadowsOnSubtree } from './worlds36DecorShared';
import { buildIndoorShadowRoof3D } from './indoorShadowRoofBuilder';
import type { World1UnlitMaterialPool } from './world1LightingAndMats';
import { buildWorld36ExteriorSurround } from './worlds36ExteriorBuilder';
import {
  buildWorld3ClockworkDecor,
  World3ClockworkDecorHandle,
} from './world3ClockworkDecorBuilder';

export interface World3ClockworkArchHandle {
  group: THREE.Group;
  update: (
    elapsedSec: number,
    isDecorUpgraded: boolean,
    isOutage: boolean,
    decorTier?: number
  ) => void;
  dispose: () => void;
}

function createBrassCocinaSignTex(): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3E2718';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#E5B44C';
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#FFF3C4';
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
 * Builds World 3 (Madrid Clockwork Brasserie) V2 sunlit Belle Époque conservatory architecture:
 * - Sunlit cream-limestone & honey-oak arched pilasters (no dark walls, no beams blocking camera)
 * - Perimeter angled glass-conservatory skylight roof eaves with golden gear filigree at the crown
 * - 3 wide arched sunlit back windows with radial fanlight mullions
 * - Arched wooden-and-glass left side entrance doorway with warm brass lanterns
 * - Warm brass chandeliers tucked neatly along the back skylight eaves
 * - 5-tier progressive decor via `buildWorld3ClockworkDecor`
 */
export function buildWorld3ClockworkArch(params: {
  mats: World1UnlitMaterialPool;
  leftX: number;
  rightX: number;
  backZ: number;
  frontZ: number;
  wallH?: number;
  usePbr: boolean;
}): World3ClockworkArchHandle {
  const { mats: matPool, leftX, rightX, backZ, frontZ, wallH = 520, usePbr } = params;
  const group = new THREE.Group();
  group.name = 'world3_clockwork_arch_3d';
  const staticGroup = new THREE.Group();
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const bulbMats: THREE.MeshBasicMaterial[] = [];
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

  // Sunlit Belle Époque materials
  const honeyOakMat = makeMat('#B8844E', 0.44, 0.08, 0.72);
  const warmWalnutMat = makeMat('#7E512A', 0.42, 0.1, 0.76);
  const limestoneMat = makeMat('#F8F0DF', 0.74, 0.03, 0.5);
  const limestoneTrimMat = makeMat('#EADBC0', 0.68, 0.04, 0.54);
  const brassMat = makeMat('#E5B44C', 0.24, 0.86, 1.35);
  const darkIronMat = makeMat('#3B312B', 0.45, 0.68, 0.85);
  const skylightGlassMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#E0F2FE'),
          roughness: 0.1,
          metalness: 0.14,
          envMapIntensity: 1.25,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#E0F2FE'),
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
  );
  const doorGlassMat = trackMat(
    usePbr
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#FFF7DC'),
          roughness: 0.15,
          metalness: 0.1,
          transparent: true,
          opacity: 0.55,
        })
      : new THREE.MeshBasicMaterial({
          color: new THREE.Color('#FFF7DC'),
          transparent: true,
          opacity: 0.55,
        })
  );

  const roomW = rightX - leftX;
  const roomD = frontZ - backZ;
  const centerX = (leftX + rightX) * 0.5;
  const centerZ = (backZ + frontZ) * 0.5;

  // 1. Honey-oak & limestone crown cornice + dado wainscoting rail (scales cleanly to wallH)
  const dadoY = 74;
  const crownBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomW + 18, 16, 16)),
    honeyOakMat
  );
  crownBack.position.set(centerX, wallH - 6, backZ + 6);
  staticGroup.add(crownBack);

  const brassCorniceBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomW + 12, 3.5, 18)),
    brassMat
  );
  brassCorniceBack.position.set(centerX, wallH - 15, backZ + 7);
  staticGroup.add(brassCorniceBack);

  const dadoBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW, 8, 9)), honeyOakMat);
  dadoBack.position.set(centerX, dadoY, backZ + 4);
  staticGroup.add(dadoBack);

  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX : rightX;
    const crownSide = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 16, roomD + 16)),
      honeyOakMat
    );
    crownSide.position.set(wx - side * 6, wallH - 6, centerZ);
    staticGroup.add(crownSide);

    const brassTrimSide = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(18, 3.5, roomD + 10)),
      brassMat
    );
    brassTrimSide.position.set(wx - side * 7, wallH - 15, centerZ);
    staticGroup.add(brassTrimSide);

    const dadoSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9, 8, roomD)), honeyOakMat);
    dadoSide.position.set(wx - side * 4, dadoY, centerZ);
    staticGroup.add(dadoSide);
  });

  // 2. Perimeter Angled Glass-Conservatory Skylight Eaves (open center — zero camera obstruction)
  const backEaveDepth = 68;
  const sideEaveWidth = 54;
  const eaveRise = 44;
  const eaveSlopeAngle = Math.atan2(eaveRise, backEaveDepth);
  const backGlassLen = Math.hypot(backEaveDepth, eaveRise);

  // Back sloped conservatory glass pane
  const backGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW - 24, backGlassLen)),
    skylightGlassMat
  );
  backGlass.position.set(centerX, wallH + eaveRise * 0.48, backZ + backEaveDepth * 0.5);
  backGlass.rotation.x = Math.PI * 0.5 - eaveSlopeAngle;
  staticGroup.add(backGlass);

  // Inner ridge rail along the conservatory glass opening edge
  const backRidgeBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomW - 12, 8, 8)),
    warmWalnutMat
  );
  backRidgeBeam.position.set(centerX, wallH + eaveRise, backZ + backEaveDepth);
  staticGroup.add(backRidgeBeam);

  // Sloped honey-oak glazing ribs along the back skylight eave
  const ribCount = Math.max(7, Math.floor(roomW / 145));
  const ribGeo = trackGeo(new THREE.BoxGeometry(5.5, 6, backGlassLen + 4));
  for (let i = 0; i <= ribCount; i++) {
    const rx = leftX + 24 + (i / ribCount) * (roomW - 48);
    const rib = new THREE.Mesh(ribGeo, warmWalnutMat);
    rib.position.set(rx, wallH + eaveRise * 0.48, backZ + backEaveDepth * 0.5);
    rib.rotation.x = -eaveSlopeAngle;
    staticGroup.add(rib);
  }

  // Golden clockwork gear filigree mounted at the sunlit back skylight crown
  const skylightGearSpecs = [
    { dx: 0, dy: 14, r: 22 },
    { dx: -30, dy: 8, r: 14 },
    { dx: 30, dy: 8, r: 14 },
    { dx: -52, dy: 3, r: 9 },
    { dx: 52, dy: 3, r: 9 },
  ];
  skylightGearSpecs.forEach((g) => {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(g.r, 2.4, 8, 20)),
      brassMat
    );
    ring.position.set(centerX + g.dx, wallH + g.dy, backZ + 28);
    staticGroup.add(ring);
    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(g.r * 0.28, g.r * 0.28, 3.5, 10)),
      brassMat
    );
    hub.rotation.x = Math.PI * 0.5;
    hub.position.set(centerX + g.dx, wallH + g.dy, backZ + 28);
    staticGroup.add(hub);
  });

  // Left & Right narrow perimeter skylight eaves (stay within 46u of side walls)
  const sideGlassLen = Math.hypot(sideEaveWidth, eaveRise * 0.85);
  const sideSlopeAngle = Math.atan2(eaveRise * 0.85, sideEaveWidth);
  const sideRibCount = Math.max(5, Math.floor(roomD / 145));
  const sideRibGeo = trackGeo(new THREE.BoxGeometry(sideGlassLen + 4, 5.5, 5.5));

  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX : rightX;
    const glass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(sideGlassLen, roomD - 40)),
      skylightGlassMat
    );
    glass.position.set(wx - side * sideEaveWidth * 0.5, wallH + eaveRise * 0.42, centerZ);
    glass.rotation.x = Math.PI * 0.5;
    glass.rotation.y = side * sideSlopeAngle;
    staticGroup.add(glass);

    const ridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7, 7, roomD - 20)),
      warmWalnutMat
    );
    ridge.position.set(wx - side * sideEaveWidth, wallH + eaveRise * 0.85, centerZ);
    staticGroup.add(ridge);

    for (let i = 0; i <= sideRibCount; i++) {
      const rz = backZ + 24 + (i / sideRibCount) * (roomD - 48);
      const rib = new THREE.Mesh(sideRibGeo, warmWalnutMat);
      rib.position.set(wx - side * sideEaveWidth * 0.5, wallH + eaveRise * 0.42, rz);
      rib.rotation.z = -side * sideSlopeAngle;
      staticGroup.add(rib);
    }
  });

  // 3. Three Wide Arched Sunlit Back Windows (matching World 3 visual openings: 0.16, 0.42, 0.66)
  const windowFracs = [0.16, 0.42, 0.66];
  const winW = 174;
  const winSillY = 96;
  const winH = 248;
  const winRadius = winW * 0.5;
  const archCenterY = winSillY + winH - winRadius + 16;

  windowFracs.forEach((frac) => {
    const wx = leftX + roomW * frac;
    // Molded limestone & honey-oak surround
    const archTrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(winRadius + 4, 6.5, 10, 26, Math.PI)),
      honeyOakMat
    );
    archTrim.position.set(wx, archCenterY, backZ + 5);
    staticGroup.add(archTrim);

    const innerBrassArch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(winRadius - 3, 2.2, 8, 24, Math.PI)),
      brassMat
    );
    innerBrassArch.position.set(wx, archCenterY, backZ + 6);
    staticGroup.add(innerBrassArch);

    // Side jambs + sunlit stone sill
    const jambH = archCenterY - winSillY;
    ([-1, 1] as const).forEach((s) => {
      const jamb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(10, jambH, 10)),
        honeyOakMat
      );
      jamb.position.set(wx + s * (winRadius + 3), winSillY + jambH * 0.5, backZ + 5);
      staticGroup.add(jamb);
    });
    const sill = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winW + 24, 10, 18)),
      limestoneTrimMat
    );
    sill.position.set(wx, winSillY - 3, backZ + 9);
    staticGroup.add(sill);

    // Radial fanlight & crisp French-window mullions
    const transom = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winW - 4, 4, 5)),
      warmWalnutMat
    );
    transom.position.set(wx, archCenterY, backZ + 4);
    staticGroup.add(transom);

    ([-0.32, 0, 0.32] as const).forEach((mf) => {
      const mullion = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.2, jambH, 4.5)),
        warmWalnutMat
      );
      mullion.position.set(wx + mf * winW, winSillY + jambH * 0.5, backZ + 4);
      staticGroup.add(mullion);
    });
    const crossBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winW - 6, 3.2, 4.5)),
      warmWalnutMat
    );
    crossBar.position.set(wx, winSillY + jambH * 0.52, backZ + 4);
    staticGroup.add(crossBar);

    for (let sp = 1; sp <= 5; sp++) {
      const ang = (sp / 6) * Math.PI;
      const spoke = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(winRadius - 4, 2.5, 4)),
        warmWalnutMat
      );
      spoke.position.set(
        wx + Math.cos(ang) * (winRadius * 0.5),
        archCenterY + Math.sin(ang) * (winRadius * 0.5),
        backZ + 4
      );
      spoke.rotation.z = ang;
      staticGroup.add(spoke);
    }
  });

  // 4. Sculpted Side-Wall Arched Entrance Doorway (Left) & Molded Pilasters (Both Sides)
  const doorZ = backZ + roomD * 0.36;
  const doorW = 104;
  const doorArchY = 148;
  const doorR = doorW * 0.5;
  // Arched recessed doorway on left wall
  const doorRecess = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8, doorArchY, doorW)),
    warmWalnutMat
  );
  doorRecess.position.set(leftX + 3, doorArchY * 0.5, doorZ);
  staticGroup.add(doorRecess);

  const doorPane = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4, doorArchY - 26, doorW - 22)),
    doorGlassMat
  );
  doorPane.position.set(leftX + 6, doorArchY * 0.5 + 8, doorZ);
  staticGroup.add(doorPane);

  const doorArchFrame = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(doorR + 4, 7.5, 10, 24, Math.PI)),
    limestoneTrimMat
  );
  doorArchFrame.rotation.y = Math.PI * 0.5;
  doorArchFrame.position.set(leftX + 7, doorArchY, doorZ);
  staticGroup.add(doorArchFrame);

  ([-1, 1] as const).forEach((s) => {
    const col = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(14, doorArchY + 6, 14)),
      limestoneTrimMat
    );
    col.position.set(leftX + 7, doorArchY * 0.5, doorZ + s * (doorR + 6));
    staticGroup.add(col);
  });

  // Molded limestone & honey-oak pilasters + warm wall lanterns along both side walls
  const pilasterCount = Math.max(4, Math.round(roomD / 210));
  const pilasterGeo = trackGeo(new THREE.BoxGeometry(11, wallH - 22, 16));
  const capGeo = trackGeo(new THREE.BoxGeometry(16, 10, 22));
  const sconceBackGeo = trackGeo(new THREE.CylinderGeometry(6, 5, 16, 8));
  const sconceBulbGeo = trackGeo(new THREE.SphereGeometry(6.5, 10, 8));

  ([-1, 1] as const).forEach((side) => {
    const wx = side < 0 ? leftX : rightX;
    for (let i = 0; i <= pilasterCount; i++) {
      const pz = backZ + 28 + (i / pilasterCount) * (roomD - 56);
      // Skip pilaster if it overlaps the left arched doorway or side-wall bookshelves
      if (side < 0 && Math.abs(pz - doorZ) < doorR + 18) continue;
      if (side < 0 && Math.abs(pz - (backZ + roomD * 0.58)) < 68) continue;
      if (side > 0 && Math.abs(pz - (backZ + roomD * 0.34)) < 72) continue;

      const pil = new THREE.Mesh(pilasterGeo, limestoneMat);
      pil.position.set(wx - side * 5, (wallH - 22) * 0.5, pz);
      staticGroup.add(pil);

      const cap = new THREE.Mesh(capGeo, honeyOakMat);
      cap.position.set(wx - side * 7, wallH - 24, pz);
      staticGroup.add(cap);

      // Warm brass wall lantern on alternating pilasters
      if (i > 0 && i < pilasterCount) {
        const backPlate = new THREE.Mesh(sconceBackGeo, brassMat);
        backPlate.position.set(wx - side * 12, 162, pz);
        staticGroup.add(backPlate);

        const bMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
        bulbMats.push(bMat);
        const bulb = new THREE.Mesh(sconceBulbGeo, bMat);
        bulb.position.set(wx - side * 18, 170, pz);
        staticGroup.add(bulb);
      }
    }
  });

  // 5. Warm Brass Multi-Globe Chandeliers tucked cleanly under the back skylight eaves
  const chandelierXs = [leftX + roomW * 0.16, leftX + roomW * 0.66];
  const chandZ = backZ + 44;
  const chandTopY = wallH + 14;
  const chandBodyY = Math.min(wallH - 84, 380);

  chandelierXs.forEach((cx) => {
    const chain = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.6, 1.6, chandTopY - chandBodyY, 6)),
      brassMat
    );
    chain.position.set(cx, (chandTopY + chandBodyY) * 0.5, chandZ);
    staticGroup.add(chain);

    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(22, 2.4, 8, 18)), brassMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(cx, chandBodyY, chandZ);
    staticGroup.add(ring);

    const globeGeo = trackGeo(new THREE.SphereGeometry(5.5, 10, 8));
    for (let g = 0; g < 5; g++) {
      const ang = (g / 5) * Math.PI * 2;
      const gMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff5d6 }));
      bulbMats.push(gMat);
      const globe = new THREE.Mesh(globeGeo, gMat);
      globe.position.set(cx + Math.cos(ang) * 22, chandBodyY + 5, chandZ + Math.sin(ang) * 22);
      staticGroup.add(globe);
    }
  });

  // 6. Brass-Framed COCINA Sign above the right-side kitchen pass
  const cocinaTex = trackTex(createBrassCocinaSignTex());
  const cocinaMat = trackMat(
    new THREE.MeshBasicMaterial({ map: cocinaTex, toneMapped: false })
  );
  const cocinaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(118, 42)), cocinaMat);
  cocinaSign.position.set(leftX + roomW * 0.85, 296, backZ + 7);
  staticGroup.add(cocinaSign);

  const cocinaFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(126, 48, 5)), brassMat);
  cocinaFrame.position.set(leftX + roomW * 0.85, 296, backZ + 4);
  staticGroup.add(cocinaFrame);

  // Right wall kept clean for shelves & plate gallery (no stray floating rings)

  enablePbrShadowsOnSubtree(staticGroup, usePbr);
  mergeStaticMeshesByMaterial(staticGroup, trackGeo);

  // 6b. Full-frame 3D exterior boulevard & courtyard surround (eliminates void edges)
  const exteriorHandle = buildWorld36ExteriorSurround({
    kind: 'clockwork',
    leftX,
    rightX,
    backZ,
    frontZ,
    wallH,
    usePbr,
  });
  group.add(exteriorHandle.group);

  // 6b. Invisible shadow-casting Belle Époque conservatory skylight roof
  const roofHandle = buildIndoorShadowRoof3D({ leftX, rightX, backZ, frontZ, wallH, style: 'clockwork-skylight', usePbr });
  group.add(roofHandle.group);

  // 7. 5-Tier Progressive Decor (Clockwork niche, bubbling courtyard fountain, citrus trees, shelves, etc.)
  const decorHandle: World3ClockworkDecorHandle = buildWorld3ClockworkDecor({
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
      const flicker = isOutage ? 0.25 : 0.94 + Math.sin(elapsedSec * 2.8) * 0.06;
      bulbMats.forEach((m) => m.color.setRGB(flicker, flicker * 0.94, flicker * 0.78));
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
