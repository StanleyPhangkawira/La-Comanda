import * as THREE from 'three';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { DioramaRoomSize } from '../diorama2d/dioramaPerspective';
import { getDioramaStationCoords } from '../diorama2d/scene/dioramaStationCoords';
import { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import {
  canonToWorld3D,
  getActive3DRoomDims,
  WORLD1_CANON_CX,
  WORLD1_CANON_CY,
} from './world1CameraMath';
import {
  createRoundedBlockGeo,
  createWallRoundedPanelGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

export interface World1ArchPropsUpdateState {
  isDecorUpgraded: boolean;
  doorOpen: boolean;
  isOutage: boolean;
  elapsedSec: number;
}

export interface World1ArchPropsHandle {
  group: THREE.Group;
  update: (state: World1ArchPropsUpdateState) => void;
  dispose: () => void;
}

function makeDoorSignTexture(label: string, bgHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 84, 18);
    ctx.fill();
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#FFFDF7';
    ctx.font = '900 44px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean flat-bottomed trapezoidal range hood canopy extruded along +Z from the back wall.
 * Guarantees crisp rectangular underside strictly ABOVE the COCINA sign with zero downward spike.
 */
function createTrapezoidHoodGeo(
  bottomW: number,
  topW: number,
  height: number,
  depth: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-bottomW * 0.5, 0);
  shape.lineTo(bottomW * 0.5, 0);
  shape.lineTo(topW * 0.5, height);
  shape.lineTo(-topW * 0.5, height);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
}

/**
 * Builds color-faithful 3D architectural props across all 12 worlds + 5 extra themes:
 * - For INDOOR worlds: Back-Wall Windows, 8 Glowing Sconces, 4 Side-Wall Plaques,
 *   Porcelain Wall Plates, and Flat-Bottomed COCINA Range Hood
 * - For ALL worlds (INDOOR & OPEN_AIR): 4 World-Themed 3D Corner Planters & Entrance Door
 */
export interface BuildWorld1ArchPropsOptions {
  roomSize?: DioramaRoomSize;
  customShape?: CustomRoomShape | null;
}

export function buildWorld1ArchProps(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1),
  options: BuildWorld1ArchPropsOptions = {}
): World1ArchPropsHandle {
  const { roomSize = 'STANDARD', customShape = null } = options;
  const { worldTheme, layoutMode } = theme;
  const roomShape: CustomRoomShape = customShape ?? theme.roomShape;
  const isOpenAir = layoutMode === 'OPEN_AIR';
  const isAquatic = theme.id === 'underwater';
  const dims = getActive3DRoomDims(roomSize);
  const coords = getDioramaStationCoords(roomSize);
  const group = new THREE.Group();
  group.name = `arch_props_${theme.id}`;

  const geometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTextures.push(t);
    return t;
  };

  const backZ = dims.topY - WORLD1_CANON_CY;
  const frontZ = dims.botY - WORLD1_CANON_CY;
  const leftX = dims.leftX - WORLD1_CANON_CX;
  const rightX = dims.rightX - WORLD1_CANON_CX;
  const roomW = dims.width;
  const roomD = dims.depth;

  const sconceGlowMats: THREE.MeshBasicMaterial[] = [];
  const sconceBulbMats: THREE.MeshBasicMaterial[] = [];
  const windowBeamMats: THREE.MeshBasicMaterial[] = [];
  const windowHaloMats: THREE.MeshBasicMaterial[] = [];
  const upgradedNodes: THREE.Object3D[] = [];

  // Shared materials using exact theme palette hexes
  const frameMat = mats.getSolid(worldTheme.windowFrame);
  const shutterLightMat = mats.getSolid(worldTheme.shutterLight);
  const shutterDarkMat = mats.getSolid(worldTheme.shutterDark);
  const flowerBoxLightMat = mats.getSolid(worldTheme.flowerBoxLight);
  const flowerBoxDarkMat = mats.getSolid(worldTheme.flowerBoxDark);
  const skyGlassMat = trackMat(new THREE.MeshBasicMaterial({ map: mats.skyGlassTex }));
  const potDarkMat = mats.getSolid(worldTheme.potDark);
  const potRimMat = mats.getSolid(worldTheme.potRim);
  const soilMat = mats.getSolid('#422618');
  const leafDarkMat = mats.getSolid(worldTheme.leafDark);
  const leafMidMat = mats.getSolid(worldTheme.leafMid);
  const leafLightMat = mats.getSolid(worldTheme.leafLight);
  const berryAMat = mats.getSolid(worldTheme.berryA);
  const berryBMat = mats.getSolid(worldTheme.berryB);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#F7BA55');
  const trunkMat = mats.getSolid('#6E4325');
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  const budDotGeo = trackGeo(new THREE.SphereGeometry(3.4, 8, 6));

  // =========================================================================
  // 1-5. INDOOR WALL FIXTURES (Omitted on OPEN_AIR worlds & bespoke Aquatic dome!)
  // =========================================================================
  if (!isOpenAir && !isAquatic) {
  const winStyle = worldTheme.windowStyle;
  const winW = 170;
  const winH = 316;
  const winCenterY = 298;

  const winFrameOuterGeo = trackGeo(createWallRoundedPanelGeo(winW, winH, 16, 14));
  const winGlassGeo = trackGeo(new THREE.PlaneGeometry(winW - 22, winH - 24));
  const portholeOuterGeo = trackGeo(new THREE.CylinderGeometry(86, 86, 16, 28));
  const portholeInnerGeo = trackGeo(new THREE.CircleGeometry(72, 26));
  const portholeRimGeo = trackGeo(new THREE.TorusGeometry(76, 8, 10, 28));
  const archCapGeo = trackGeo(
    new THREE.CylinderGeometry(winW * 0.5, winW * 0.5, 16, 24, 1, false, 0, Math.PI)
  );
  const mullionVGeo = trackGeo(new THREE.BoxGeometry(8, winH - 18, 6));
  const mullionHGeo = trackGeo(new THREE.BoxGeometry(winW - 18, 8, 6));
  const thinMullionVGeo = trackGeo(new THREE.BoxGeometry(5, winH - 20, 5));
  const thinMullionHGeo = trackGeo(new THREE.BoxGeometry(winW - 20, 5, 5));
  const shutterBodyGeo = trackGeo(createWallRoundedPanelGeo(20, winH - 12, 10, 5));
  const shutterSlatGeo = trackGeo(new THREE.BoxGeometry(14, 5, 3));
  const fBoxBodyGeo = trackGeo(createRoundedBlockGeo(winW + 4, 24, 26, 6));
  const fBoxLipGeo = trackGeo(createRoundedBlockGeo(winW + 12, 8, 30, 5));
  const winHaloGeo = trackGeo(new THREE.PlaneGeometry(winW * 1.48, winH * 1.24));
  const sunbeamGeo = trackGeo(new THREE.PlaneGeometry(winW * 1.02, 340));
  const bushLeafGeo = trackGeo(new THREE.SphereGeometry(10.5, 10, 8));

  const backChamfer =
    roomShape === 'OCTAGON' || roomShape === 'COURTYARD' ? 90 : roomShape === 'TERRACE' ? 56 : 0;
  // Anchor default window & hood positions to room bounds (independent of Chef's Table position)
  const kitchenBackWx = rightX - 154;
  const winSpanLeft = leftX + backChamfer + 150;
  const winSpanRight = Math.min(rightX - backChamfer - 150, kitchenBackWx - 190);
  const winCount = winSpanRight - winSpanLeft >= 780 ? 3 : winSpanRight - winSpanLeft >= 450 ? 2 : 1;
  const winWorldXs: number[] = [];
  for (let i = 0; i < winCount; i++) {
    const t = winCount === 1 ? 0.5 : i / (winCount - 1);
    winWorldXs.push(winSpanLeft + t * Math.max(0, winSpanRight - winSpanLeft));
  }

  winWorldXs.forEach((winWorldX, idx) => {
    const winGrp = new THREE.Group();
    winGrp.name = `window_3d_${idx}`;
    winGrp.position.set(winWorldX, winCenterY, backZ + 2);

    if (winStyle === 'porthole') {
      const outer = new THREE.Mesh(portholeOuterGeo, frameMat);
      outer.rotation.x = Math.PI / 2;
      outer.position.set(0, 12, 8);
      winGrp.add(outer);

      const glass = new THREE.Mesh(portholeInnerGeo, skyGlassMat);
      glass.position.set(0, 12, 16.5);
      winGrp.add(glass);

      const rim = new THREE.Mesh(portholeRimGeo, goldMat);
      rim.position.set(0, 12, 17);
      winGrp.add(rim);

      const barH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(144, 7, 5)), frameMat);
      barH.position.set(0, 12, 18);
      winGrp.add(barH);
      const barV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7, 144, 5)), frameMat);
      barV.position.set(0, 12, 18);
      winGrp.add(barV);
    } else {
      const frameMesh = new THREE.Mesh(winFrameOuterGeo, frameMat);
      winGrp.add(frameMesh);

      if (winStyle === 'arched' || winStyle === 'stained' || winStyle === 'greenhouse') {
        const arch = new THREE.Mesh(archCapGeo, frameMat);
        arch.rotation.z = Math.PI / 2;
        arch.rotation.x = Math.PI / 2;
        arch.position.set(0, winH * 0.5 - 6, 8);
        winGrp.add(arch);
      }

      const glassMesh = new THREE.Mesh(winGlassGeo, skyGlassMat);
      glassMesh.position.set(0, 0, 16.5);
      winGrp.add(glassMesh);

      if (winStyle === 'stained') {
        // Colorful stained-glass accent diamonds along top pane
        [-42, 0, 42].forEach((sx, si) => {
          const gem = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(24, 24, 2)),
            si % 2 === 0 ? berryAMat : berryBMat
          );
          gem.rotation.z = Math.PI / 4;
          gem.position.set(sx, 86, 17.6);
          winGrp.add(gem);
        });
      }

      if (winStyle === 'clockwork') {
        const gearRing = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(46, 5, 8, 22)),
          goldMat
        );
        gearRing.position.set(0, 12, 18.2);
        winGrp.add(gearRing);
        const hand1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 34, 4)), goldMat);
        hand1.position.set(0, 26, 19);
        winGrp.add(hand1);
        const hand2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 5, 4)), goldMat);
        hand2.position.set(10, 12, 19);
        winGrp.add(hand2);
      } else if (winStyle === 'loft' || winStyle === 'greenhouse') {
        // Multi-pane grid mullions
        [-38, 38].forEach((mx) => {
          const mv = new THREE.Mesh(thinMullionVGeo, frameMat);
          mv.position.set(mx, 0, 18.5);
          winGrp.add(mv);
        });
        [-70, 0, 70].forEach((my) => {
          const mh = new THREE.Mesh(thinMullionHGeo, frameMat);
          mh.position.set(0, my, 18.5);
          winGrp.add(mh);
        });
      } else {
        // Classic cross mullions
        const mV = new THREE.Mesh(mullionVGeo, frameMat);
        mV.position.set(0, 0, 18.5);
        winGrp.add(mV);
        const mH = new THREE.Mesh(mullionHGeo, frameMat);
        mH.position.set(0, 8, 18.5);
        winGrp.add(mH);
      }

      // Slim shutters for café, arched, stained, starry styles
      if (winStyle === 'café' || winStyle === 'arched' || winStyle === 'stained' || winStyle === 'starry') {
        ([-1, 1] as const).forEach((dir) => {
          const shGrp = new THREE.Group();
          shGrp.position.set(dir * (winW * 0.5 + 11), 2, 4);
          shGrp.add(new THREE.Mesh(shutterBodyGeo, shutterLightMat));
          for (let s = 0; s < 5; s++) {
            const slat = new THREE.Mesh(shutterSlatGeo, shutterDarkMat);
            slat.position.set(0, -108 + s * 54, 10.5);
            shGrp.add(slat);
          }
          winGrp.add(shGrp);
        });
      }
    }

    // Subtle soft additive glow halo right on the glass
    const haloMat = mats.getAdditive(worldTheme.skyTop, 0.24, mats.windowGlowTex);
    windowHaloMats.push(haloMat);
    const haloMesh = new THREE.Mesh(winHaloGeo, haloMat);
    haloMesh.position.set(0, 0, 18.8);
    winGrp.add(haloMesh);

    // Compact wooden flower box at bottom sill
    const boxY = -winH * 0.5 - 6;
    const boxBody = new THREE.Mesh(fBoxBodyGeo, flowerBoxDarkMat);
    boxBody.position.set(0, boxY, 16);
    winGrp.add(boxBody);
    const boxLip = new THREE.Mesh(fBoxLipGeo, flowerBoxLightMat);
    boxLip.position.set(0, boxY + 19, 17);
    winGrp.add(boxLip);

    for (let i = -3; i <= 3; i++) {
      const bx = i * 21;
      const bush = new THREE.Mesh(bushLeafGeo, i % 2 === 0 ? leafMidMat : leafDarkMat);
      bush.scale.set(1.15, 0.9, 0.9);
      bush.position.set(bx, boxY + 29, 18);
      winGrp.add(bush);
      if (Math.abs(i) % 2 === 1 || i === 0) {
        const bud = new THREE.Mesh(budDotGeo, i % 2 === 0 ? berryBMat : berryAMat);
        bud.position.set(bx, boxY + 35, 24);
        winGrp.add(bud);
      }
    }

    // Gentle additive sunlight shaft angling cleanly down toward dining floor
    const beamMat = mats.getAdditive('#FFFBEB', 0.15, mats.sunbeamTex);
    windowBeamMats.push(beamMat);
    const beamMesh = new THREE.Mesh(sunbeamGeo, beamMat);
    beamMesh.position.set(12, -winH * 0.36, 108);
    beamMesh.rotation.x = -0.78;
    beamMesh.rotation.z = -0.06;
    winGrp.add(beamMesh);

    group.add(winGrp);
  });

  // =========================================================================
  // 2. EIGHT COMPACT GLOWING WALL SCONCES (4 Back Wall + 4 Side Walls)
  // =========================================================================
  const sconceMountGeo = trackGeo(new THREE.BoxGeometry(10, 18, 8));
  const sconceShadeGeo = trackGeo(new THREE.CylinderGeometry(8, 15, 16, 12));
  const sconceBulbGeo = trackGeo(new THREE.SphereGeometry(6.5, 10, 8));
  const sconceHaloGeo = trackGeo(new THREE.PlaneGeometry(176, 148));
  const sideSconceHaloGeo = trackGeo(new THREE.PlaneGeometry(132, 110));
  const brassDarkMat = mats.getSolid('#B45309');
  const brassShadeMat = mats.getSolid('#F7BA55');

  const createSconce = (isSide: boolean): THREE.Group => {
    const sGrp = new THREE.Group();
    const glowMat = mats.getAdditive('#FEF08A', isSide ? 0.42 : 0.48, mats.warmGlowTex);
    sconceGlowMats.push(glowMat);
    const halo = new THREE.Mesh(isSide ? sideSconceHaloGeo : sconceHaloGeo, glowMat);
    halo.position.set(0, -18, 3);
    sGrp.add(halo);

    const mount = new THREE.Mesh(sconceMountGeo, brassDarkMat);
    mount.position.set(0, 6, 6);
    sGrp.add(mount);

    const shade = new THREE.Mesh(sconceShadeGeo, brassShadeMat);
    shade.position.set(0, 0, 14);
    sGrp.add(shade);

    const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color('#FEF9C3') }));
    sconceBulbMats.push(bulbMat);
    const bulb = new THREE.Mesh(sconceBulbGeo, bulbMat);
    bulb.position.set(0, -8, 14);
    sGrp.add(bulb);
    return sGrp;
  };

  const backSconceLeft = leftX + backChamfer + 70;
  const backSconceRight = rightX - backChamfer - 70;
  const backSconceXs: number[] = [];
  if (winWorldXs.length === 0) {
    [0.08, 0.34, 0.62, 0.88].forEach((u) => {
      backSconceXs.push(backSconceLeft + u * Math.max(200, backSconceRight - backSconceLeft));
    });
  } else {
    // Place sconces cleanly in the gaps outside & between windows (never overlapping!)
    backSconceXs.push(Math.max(backSconceLeft, winWorldXs[0] - winW * 0.5 - 52));
    for (let i = 0; i < winWorldXs.length - 1; i++) {
      backSconceXs.push((winWorldXs[i] + winWorldXs[i + 1]) * 0.5);
    }
    backSconceXs.push(Math.min(backSconceRight, winWorldXs[winWorldXs.length - 1] + winW * 0.5 + 52));
  }
  backSconceXs.forEach((sx, idx) => {
    const sconce = createSconce(false);
    sconce.name = `back_sconce_${idx}`;
    sconce.position.set(sx, 280, backZ + 2);
    group.add(sconce);
  });

  const isChamfered = roomShape !== 'RECT';
  const sideSconceUs = isChamfered ? [0.22, 0.5] : [0.16, 0.52];
  const sidePlaqueUs = isChamfered ? [0.36, 0.64] : [0.34, 0.7];

  (['left', 'right'] as const).forEach((side) => {
    const wallX = side === 'left' ? leftX + 2 : rightX - 2;
    const rotY = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
    const maxZSpan = side === 'left' && roomShape === 'L_LOUNGE' ? roomD * 0.68 : roomD;
    sideSconceUs.forEach((u, idx) => {
      const wz = backZ + u * maxZSpan;
      const sconce = createSconce(true);
      sconce.name = `${side}_sconce_${idx}`;
      sconce.position.set(wallX, 280, wz);
      sconce.rotation.y = rotY;
      group.add(sconce);
    });
  });

  // =========================================================================
  // 3. FOUR 3D SIDE-WALL FRAMED ART PLAQUES
  // =========================================================================
  const plaqueOuterGeo = trackGeo(new THREE.BoxGeometry(156, 196, 12));
  const plaqueInnerGeo = trackGeo(new THREE.PlaneGeometry(126, 152));
  const awningAMat = mats.getSolid(worldTheme.awningA);
  const awningBMat = mats.getSolid(worldTheme.awningB);

  (['left', 'right'] as const).forEach((side) => {
    const wallX = side === 'left' ? leftX + 6 : rightX - 6;
    const rotY = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
    const maxZSpan = side === 'left' && roomShape === 'L_LOUNGE' ? roomD * 0.68 : roomD;
    sidePlaqueUs.forEach((uMid, idx) => {
      const wz = backZ + uMid * maxZSpan;
      const pGrp = new THREE.Group();
      pGrp.name = `${side}_plaque_${idx}`;
      pGrp.position.set(wallX, 270, wz);
      pGrp.rotation.y = rotY;

      pGrp.add(new THREE.Mesh(plaqueOuterGeo, frameMat));
      const inner = new THREE.Mesh(plaqueInnerGeo, idx === 0 ? awningBMat : awningAMat);
      inner.position.set(0, 0, 6.6);
      pGrp.add(inner);
      group.add(pGrp);
    });
  });

  // =========================================================================
  // 4. DECORATIVE PORCELAIN WALL PLATES (Upgraded Decor Only)
  // =========================================================================
  const plateGeo = trackGeo(new THREE.CylinderGeometry(24, 24, 6, 20));
  const plateRingGeo = trackGeo(new THREE.TorusGeometry(16, 2.2, 8, 20));
  const plateCenterGeo = trackGeo(new THREE.CylinderGeometry(7, 7, 7, 14));
  [leftX + backChamfer + 82, rightX - backChamfer - 110].forEach((px, idx) => {
    const plateGrp = new THREE.Group();
    plateGrp.name = `back_plate_${idx}`;
    plateGrp.position.set(px, 328, backZ + 5);
    const disc = new THREE.Mesh(plateGeo, creamMat);
    disc.rotation.x = Math.PI / 2;
    plateGrp.add(disc);
    const ring = new THREE.Mesh(plateRingGeo, awningAMat);
    ring.position.z = 3.2;
    plateGrp.add(ring);
    const ctr = new THREE.Mesh(plateCenterGeo, awningBMat);
    ctr.rotation.x = Math.PI / 2;
    ctr.position.z = 0.6;
    plateGrp.add(ctr);
    upgradedNodes.push(plateGrp);
    group.add(plateGrp);
  });

  // =========================================================================
  // 5. FLAT-BOTTOMED TRAPEZOID COCINA RANGE HOOD & COPPER SKILLETS
  //    (Tracks active Kitchen alcove X dynamically on back wall)
  // =========================================================================
  const hoodX = Math.max(leftX + 180, Math.min(rightX - 140, kitchenBackWx));
  const hoodGrp = new THREE.Group();
  hoodGrp.name = 'cocina_range_hood';
  hoodGrp.position.set(hoodX, 0, backZ + 2);

  const hoodDarkMat = mats.getSolid('#64748B');
  const hoodMidMat = mats.getSolid('#94A3B8');
  const hoodLipMat = mats.getSolid('#CBD5E1');

  // Vertical flue duct above canopy (worldY 470..1120)
  const flue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(56, 650, 34)), hoodDarkMat);
  flue.position.set(0, 795, 17);
  hoodGrp.add(flue);

  // Clean flat-bottomed trapezoid canopy (worldY 408..472) — ZERO downward overlap with COCINA
  const canopy = new THREE.Mesh(
    trackGeo(createTrapezoidHoodGeo(178, 108, 64, 44)),
    hoodMidMat
  );
  canopy.position.set(0, 408, 0);
  hoodGrp.add(canopy);

  const hoodLip = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(184, 12, 50, 5)),
    hoodLipMat
  );
  hoodLip.position.set(0, 398, 25);
  hoodGrp.add(hoodLip);

  const hoodGlowMat = mats.getAdditive('#FEF08A', 0.28, mats.warmGlowTex);
  sconceGlowMats.push(hoodGlowMat);
  const hoodUnderGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(148, 24)), hoodGlowMat);
  hoodUnderGlow.position.set(0, 386, 16);
  hoodGrp.add(hoodUnderGlow);

  // Hanging copper skillets right of COCINA arch (canonX = 1392)
  const rackGrp = new THREE.Group();
  rackGrp.position.set(114, 372, 8);
  rackGrp.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 6, 6)), mats.getSolid('#92400E')));
  const pan1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11, 11, 4, 16)),
    mats.getSolid('#D97706')
  );
  pan1.rotation.x = Math.PI / 2;
  pan1.position.set(-9, -32, 3);
  rackGrp.add(pan1);
  const pan2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 4, 16)),
    mats.getSolid('#B45309')
  );
  pan2.rotation.x = Math.PI / 2;
  pan2.position.set(10, -38, 3);
  rackGrp.add(pan2);
  hoodGrp.add(rackGrp);
  group.add(hoodGrp);
  } // end if (!isOpenAir)

  // =========================================================================
  // 6. FOUR WORLD-THEMED 3D CORNER PLANTERS (Adapted per roomShape & dims)
  // =========================================================================
  const plantStyle = worldTheme.plantStyle;
  const potBodyGeo = trackGeo(new THREE.CylinderGeometry(23, 17, 36, 18));
  const potRimGeo = trackGeo(new THREE.CylinderGeometry(26.5, 25.5, 11, 18));
  const potSoilGeo = trackGeo(new THREE.CylinderGeometry(21, 21, 3, 16));
  const leafPetalGeo = trackGeo(new THREE.SphereGeometry(13.5, 10, 8));
  const frondGeo = trackGeo(new THREE.BoxGeometry(28, 3.5, 9));
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(3.8, 5.2, 26, 8));
  const bloomGeo = trackGeo(new THREE.SphereGeometry(4.4, 8, 6));
  const planterShadowGeo = trackGeo(new THREE.PlaneGeometry(76, 56));

  coords.planters.forEach(({ pid, x, y }) => {
    let [wx, , wz] = canonToWorld3D(x, y, 0);
    // Keep front-left planter clear of L-Lounge notch when that shape is active
    if (roomShape === 'L_LOUNGE' && pid === 'bl') {
      wx = Math.max(wx, leftX + roomW * 0.22 + 52);
    }
    wx = Math.max(leftX + 48, Math.min(rightX - 48, wx));
    wz = Math.max(backZ + 44, Math.min(frontZ - 36, wz));
    const pGrp = new THREE.Group();
    pGrp.name = `planter_3d_${pid}`;
    pGrp.position.set(wx, 0, wz);

    const sh = new THREE.Mesh(planterShadowGeo, shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(6, 0.8, 6);
    pGrp.add(sh);

    const body = new THREE.Mesh(potBodyGeo, potDarkMat);
    body.position.y = 18;
    pGrp.add(body);

    const rim = new THREE.Mesh(potRimGeo, potRimMat);
    rim.position.y = 38;
    pGrp.add(rim);

    const soil = new THREE.Mesh(potSoilGeo, soilMat);
    soil.position.y = 43.2;
    pGrp.add(soil);

    if (isAquatic) {
      // Sculpted wavy seaweed / kelp blades matching Aquatic Restaurant planters
      const kelpBladeGeo = trackGeo(createRoundedBlockGeo(8.5, 42, 3.2, 3));
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const blade = new THREE.Mesh(
          kelpBladeGeo,
          i % 3 === 0 ? leafDarkMat : i % 3 === 1 ? leafMidMat : leafLightMat
        );
        blade.scale.y = 0.85 + (i % 3) * 0.25;
        blade.position.set(Math.cos(ang) * 7, 42, Math.sin(ang) * 7);
        blade.rotation.y = ang;
        blade.rotation.z = Math.cos(ang) * 0.16;
        pGrp.add(blade);
      }
    } else if (plantStyle === 'palm' || plantStyle === 'monstera') {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 54;
      pGrp.add(trunk);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(frondGeo, i % 2 === 0 ? leafMidMat : leafLightMat);
        frond.position.set(Math.cos(ang) * 14, 66 + (i % 2) * 4, Math.sin(ang) * 14);
        frond.rotation.y = -ang;
        frond.rotation.z = -0.28;
        pGrp.add(frond);
      }
    } else if (plantStyle === 'topiary' || plantStyle === 'bonsai') {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 52;
      pGrp.add(trunk);
      const lowerTier = new THREE.Mesh(leafPetalGeo, leafDarkMat);
      lowerTier.scale.set(1.5, 0.9, 1.4);
      lowerTier.position.set(plantStyle === 'bonsai' ? -6 : 0, 62, 0);
      pGrp.add(lowerTier);
      const upperTier = new THREE.Mesh(leafPetalGeo, leafLightMat);
      upperTier.scale.set(1.1, 0.85, 1.1);
      upperTier.position.set(plantStyle === 'bonsai' ? 7 : 0, 76, 2);
      pGrp.add(upperTier);
    } else {
      // Classic bush, olive, citrus, hibiscus star-rosette crown
      const crownOffsets: Array<[number, number, number, number, THREE.Material]> = [
        [-15, 51, 3, 1.0, leafDarkMat],
        [15, 51, 3, 1.0, leafDarkMat],
        [0, 52, -13, 1.05, leafDarkMat],
        [-9, 58, 10, 0.96, leafMidMat],
        [10, 57, 9, 0.94, leafMidMat],
        [0, 62, 0, 1.08, leafLightMat],
        [-7, 66, -3, 0.82, leafLightMat],
        [7, 65, -2, 0.8, leafLightMat],
      ];
      crownOffsets.forEach(([lx, ly, lz, sc, mat]) => {
        const leaf = new THREE.Mesh(leafPetalGeo, mat);
        leaf.scale.set(sc * 1.12, sc * 0.85, sc * 1.02);
        leaf.position.set(lx, ly, lz);
        pGrp.add(leaf);
      });

      const buds: Array<[number, number, number, THREE.Material]> = [
        [-11, 61, 14, berryAMat],
        [11, 63, 11, berryBMat],
        [1, 56, 17, berryAMat],
      ];
      buds.forEach(([bx, by, bz, mat]) => {
        const fl = new THREE.Mesh(bloomGeo, mat);
        fl.position.set(bx, by, bz);
        pGrp.add(fl);
        const center = new THREE.Mesh(budDotGeo, creamMat);
        center.scale.setScalar(0.55);
        center.position.set(bx, by + 1.5, bz + 2.5);
        pGrp.add(center);
      });
    }

    group.add(pGrp);
  });

  // =========================================================================
  // 7. 3D ENTRANCE DOOR (Bottom-Left Carpet Threshold)
  // =========================================================================
  const [doorWx, , doorWz] = canonToWorld3D(coords.doorX, coords.doorY, 0);
  const doorGrp = new THREE.Group();
  doorGrp.name = 'entrance_door_3d';
  doorGrp.position.set(doorWx, 0, doorWz);

  const doorWoodMat = mats.getSolid(worldTheme.doorWood);
  const doorGlassMat = mats.getSolid(worldTheme.doorGlass);
  const openSignTex = trackTex(makeDoorSignTexture('OPEN', '#10B981'));
  const closedSignTex = trackTex(makeDoorSignTexture('CLOSED', '#E11D48'));
  const doorSignMat = trackMat(new THREE.MeshBasicMaterial({ map: openSignTex }));

  doorGrp.add(new THREE.Mesh(trackGeo(createRoundedBlockGeo(138, 12, 22, 6)), doorWoodMat));
  const doorGlassStrip = new THREE.Mesh(
    trackGeo(createRoundedBlockGeo(108, 6, 12, 4)),
    doorGlassMat
  );
  doorGlassStrip.position.set(0, 11, 0);
  doorGrp.add(doorGlassStrip);

  const doorSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(66, 26)), doorSignMat);
  doorSign.rotation.x = -Math.PI / 2;
  doorSign.position.set(0, 17.8, 2);
  doorGrp.add(doorSign);

  group.add(doorGrp);

  let lastDoorOpen: boolean | null = null;

  const update = ({
    isDecorUpgraded,
    doorOpen,
    isOutage,
    elapsedSec,
  }: World1ArchPropsUpdateState) => {
    upgradedNodes.forEach((n) => {
      n.visible = isDecorUpgraded;
    });

    if (lastDoorOpen !== doorOpen) {
      lastDoorOpen = doorOpen;
      doorSignMat.map = doorOpen ? openSignTex : closedSignTex;
      doorSignMat.needsUpdate = true;
    }

    const sconcePulse = isOutage ? 0.06 : 0.44 + Math.sin(elapsedSec * 2.1) * 0.04;
    sconceGlowMats.forEach((m, idx) => {
      const localBreath = Math.sin(elapsedSec * 2.1 + idx * 0.9) * 0.03;
      m.opacity = isOutage ? 0.05 : Math.max(0.28, sconcePulse + localBreath);
    });
    const bulbHex = isOutage ? 0x6b5b4b : 0xfef9c3;
    sconceBulbMats.forEach((m) => m.color.setHex(bulbHex));

    const winPulse = 0.22 + Math.sin(elapsedSec * 0.8) * 0.03;
    windowHaloMats.forEach((m) => {
      m.opacity = winPulse;
    });
    windowBeamMats.forEach((m) => {
      m.opacity = isOutage ? 0.1 : 0.14 + Math.sin(elapsedSec * 0.7) * 0.02;
    });
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    ownedMaterials.forEach((m) => m.dispose());
    ownedTextures.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
