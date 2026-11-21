import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  WORLD_STYLIST_PALETTES,
  WorldStylistPalette,
} from '../decor/props/TableCandleCenterpieces';
import { CHAIR_3D_SEAT_Y, TABLE_3D_TOP_Y } from './world1CameraMath';
import {
  createBorderRimGeo,
  createOctagonBlockGeo,
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

export type WorldLegStyle =
  | 'CLASSIC'
  | 'SPLAYED_BRASS'
  | 'STEEL_SLED'
  | 'GOLD_CUFF'
  | 'BRASS_TURNED';

export interface WorldTableShapeSpec {
  isOctagon: boolean;
  tableRx: number;
  clothRx: number;
  borderHex: string;
  legStyle: WorldLegStyle;
}

const AQUATIC_STYLIST_PALETTE: WorldStylistPalette = {
  skirtSide: '#123A82',
  skirtMain: '#1849A3',
  pleatHex: '#2563EB',
  scallopFill: '#FDE68A',
  topMain: '#1D54B5',
  topInner: '#2864CC',
  trimGold: '#FDE047',
  trimAccent: '#67E8F9',
  runnerShadow: '#CBD5E1',
  runnerMain: '#F8FAFC',
  runnerStripe: '#38BDF8',
  tasselFill: '#FACC15',
};

export function getWorldTableShapeSpec(
  theme: Diorama2DThemeSpec,
  isFurnitureUpgraded: boolean,
  th: number
): WorldTableShapeSpec {
  const isAquatic = theme.id === 'underwater';
  const w = theme.worldNumber ?? 1;

  if (isAquatic) {
    return {
      isOctagon: false,
      tableRx: 14,
      clothRx: 11,
      borderHex: isFurnitureUpgraded ? '#FDE047' : '#67E8F9',
      legStyle: 'BRASS_TURNED',
    };
  }

  if (!isFurnitureUpgraded) {
    return {
      isOctagon: false,
      tableRx: 18,
      clothRx: 13,
      borderHex: theme.worldTheme.passAccent,
      legStyle: 'CLASSIC',
    };
  }

  const isOctagon = w === 2 || w === 3 || w === 9;
  const isPill = w === 6 || w === 11;
  const tableRx = isOctagon
    ? 14
    : isPill
      ? Math.round(th * 0.46)
      : w === 10
        ? 9
        : w === 8 || w === 12
          ? 12
          : 18;
  const clothRx = isOctagon
    ? 11
    : isPill
      ? Math.round((th - 14) * 0.45)
      : Math.max(6, tableRx - 5);

  const borderMap: Record<number, string> = {
    1: theme.worldTheme.passAccent,
    2: '#38BDF8',
    3: '#F59E0B',
    4: '#F472B6',
    5: '#38BDF8',
    6: '#FACC15',
    7: '#4ADE80',
    8: '#FDE047',
    9: '#FBBF24',
    10: '#D97706',
    11: '#E2E8F0',
    12: '#FDE047',
  };

  const legStyle: WorldLegStyle =
    w === 6
      ? 'SPLAYED_BRASS'
      : w === 11
        ? 'STEEL_SLED'
        : w === 8 || w === 12
          ? 'GOLD_CUFF'
          : w === 3
            ? 'BRASS_TURNED'
            : 'CLASSIC';

  return {
    isOctagon,
    tableRx,
    clothRx,
    borderHex: borderMap[w] ?? theme.worldTheme.passAccent,
    legStyle,
  };
}

export interface WorldChairBuildResult {
  group: THREE.Group;
  cushionTopMesh: THREE.Mesh;
  cushionFrontMesh: THREE.Mesh;
  backRestMesh: THREE.Mesh;
  backTopMesh: THREE.Mesh;
  armMeshes: THREE.Mesh[];
  streakMesh: THREE.Mesh;
  suitTopMesh: THREE.Mesh;
  suitSideMesh: THREE.Mesh;
}

export interface WorldChairSharedGeos {
  chairFootGeo: THREE.BufferGeometry;
  chairBaseGeo: THREE.BufferGeometry;
  chairSeatTopGeo: THREE.BufferGeometry;
  chairPillBaseGeo: THREE.BufferGeometry;
  chairPillSeatTopGeo: THREE.BufferGeometry;
  chairBackBodyGeo: THREE.BufferGeometry;
  chairBackTopGeo: THREE.BufferGeometry;
  chairArmGeo: THREE.BufferGeometry;
  chairShadowGeo: THREE.BufferGeometry;
  streakDecalGeo: THREE.BufferGeometry;
  suitTopDecalGeo: THREE.BufferGeometry;
  suitSideDecalGeo: THREE.BufferGeometry;
}

export function buildWorldChair3D(params: {
  dir: -1 | 1;
  theme: Diorama2DThemeSpec;
  isFurnitureUpgraded: boolean;
  mats: World1UnlitMaterialPool;
  shadowMat: THREE.Material;
  cMats: {
    top: THREE.Material;
    front: THREE.Material;
    shadow: THREE.Material;
    highlight: THREE.Material;
  };
  shared: WorldChairSharedGeos;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}): WorldChairBuildResult {
  const { dir, theme, isFurnitureUpgraded, mats, shadowMat, cMats, shared, trackLocal } = params;
  const isAquatic = theme.id === 'underwater';
  const w = theme.worldNumber ?? 1;
  const { worldTheme } = theme;
  const chairLegMat = mats.getSolid(worldTheme.chairLeg);
  const chairWoodMat = mats.getSolid(worldTheme.chairWood);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#FACC15');
  const brightGoldMat = mats.getSolid('#FDE047');

  const cGrp = new THREE.Group();

  const cShadow = new THREE.Mesh(shared.chairShadowGeo, shadowMat);
  cShadow.rotation.x = -Math.PI / 2;
  cShadow.position.set(dir * -2, 0.7, 5);
  cGrp.add(cShadow);

  const useUpgraded = isFurnitureUpgraded || isAquatic;
  const usePillSeat = useUpgraded && !isAquatic && (w === 6 || w === 11);

  // 1. World-specific Legs
  if (useUpgraded && !isAquatic && w === 11) {
    // W11 Brushed steel U-sled legs
    const steelMat = mats.getSolid('#94A3B8');
    const steelLightMat = mats.getSolid('#E2E8F0');
    const runnerGeo = trackLocal(new THREE.CylinderGeometry(2.1, 2.1, 26, 8));
    const postGeo = trackLocal(new THREE.CylinderGeometry(2.1, 2.1, 16, 8));
    ([-11, 11] as const).forEach((sz) => {
      const runner = new THREE.Mesh(runnerGeo, steelLightMat);
      runner.rotation.z = Math.PI / 2;
      runner.position.set(0, 2.2, sz);
      cGrp.add(runner);
      ([-10, 10] as const).forEach((sx) => {
        const post = new THREE.Mesh(postGeo, steelMat);
        post.position.set(sx, 9.5, sz);
        cGrp.add(post);
      });
    });
  } else if (useUpgraded && !isAquatic && w === 6) {
    // W6 Mid-century splayed tapered walnut legs with gold brass ferrules
    const splayedLegGeo = trackLocal(new THREE.CylinderGeometry(2.8, 1.8, 17, 8));
    const ferruleGeo = trackLocal(new THREE.CylinderGeometry(2.1, 1.7, 5, 8));
    [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10],
    ].forEach(([fx, fz]) => {
      const leg = new THREE.Mesh(splayedLegGeo, chairLegMat);
      leg.position.set(fx * 1.05, 8.2, fz * 1.05);
      leg.rotation.z = fx < 0 ? -0.18 : 0.18;
      leg.rotation.x = fz < 0 ? 0.18 : -0.18;
      cGrp.add(leg);

      const cuff = new THREE.Mesh(ferruleGeo, goldMat);
      cuff.position.set(fx * 1.18, 2.4, fz * 1.18);
      cuff.rotation.z = leg.rotation.z;
      cuff.rotation.x = leg.rotation.x;
      cGrp.add(cuff);
    });
  } else if (isAquatic) {
    // Aquatic brass nautical pedestal ring + 4 riveted struts
    const brassMat = mats.getSolid('#C9973E');
    const ring = new THREE.Mesh(trackLocal(new THREE.TorusGeometry(12.5, 2.1, 8, 18)), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.4;
    cGrp.add(ring);
    [
      [-9, -9],
      [9, -9],
      [-9, 9],
      [9, 9],
    ].forEach(([fx, fz]) => {
      const leg = new THREE.Mesh(shared.chairFootGeo, chairLegMat);
      leg.position.set(fx, 8, fz);
      cGrp.add(leg);
    });
  } else {
    const showGoldCuffs = useUpgraded && (w === 8 || w === 12);
    const cuffGeo = showGoldCuffs
      ? trackLocal(new THREE.CylinderGeometry(3.4, 3.1, 5.2, 8))
      : null;
    [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10],
    ].forEach(([fx, fz]) => {
      const leg = new THREE.Mesh(shared.chairFootGeo, chairLegMat);
      leg.position.set(fx, 7.5, fz);
      cGrp.add(leg);
      if (cuffGeo) {
        const cuff = new THREE.Mesh(cuffGeo, goldMat);
        cuff.position.set(fx, 2.6, fz);
        cGrp.add(cuff);
      }
    });
  }

  // 2. Seat Cushion Base + Top
  const cushionFrontMesh = new THREE.Mesh(
    usePillSeat ? shared.chairPillBaseGeo : shared.chairBaseGeo,
    cMats.front
  );
  cushionFrontMesh.position.y = CHAIR_3D_SEAT_Y - 21;
  cGrp.add(cushionFrontMesh);

  const cushionTopMesh = new THREE.Mesh(
    usePillSeat ? shared.chairPillSeatTopGeo : shared.chairSeatTopGeo,
    cMats.top
  );
  cushionTopMesh.position.y = CHAIR_3D_SEAT_Y - 3;
  cGrp.add(cushionTopMesh);

  // 3. Armrests (adapted per world)
  const armMeshes: THREE.Mesh[] = [];
  if (!useUpgraded || isAquatic || (w !== 2 && w !== 7 && w !== 10)) {
    ([-13, 13] as const).forEach((az) => {
      const arm = new THREE.Mesh(shared.chairArmGeo, cMats.front);
      arm.position.set(dir * 3, CHAIR_3D_SEAT_Y + 1, az);
      cGrp.add(arm);
      armMeshes.push(arm);
    });
  } else {
    // Slimmer wrought-iron / alpine side rails for W2, W7, W10
    const railGeo = trackLocal(createRoundedBlockGeo(22, 8, 4.5, 2));
    const railMat = w === 2 ? mats.getSolid('#1E293B') : w === 7 ? mats.getSolid('#14532D') : chairWoodMat;
    ([-14, 14] as const).forEach((az) => {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(dir * 3, CHAIR_3D_SEAT_Y + 7, az);
      cGrp.add(rail);
    });
  }

  // 4. Backrest Core (keeps dynamic seatColor swap!) + World-Specific Upgraded Silhouette & Crest
  const backRestMesh = new THREE.Mesh(shared.chairBackBodyGeo, cMats.shadow);
  backRestMesh.position.set(dir * 14, 15.0, 0);
  cGrp.add(backRestMesh);

  const backTopMesh = new THREE.Mesh(shared.chairBackTopGeo, cMats.highlight);
  backTopMesh.position.set(dir * 14, 62.4, 0);
  cGrp.add(backTopMesh);

  if (isAquatic) {
    // Aquatic shell-fluted brass-rimmed ocean chair crest
    const brassMat = mats.getSolid('#D4A34A');
    const pearlMat = mats.getSolid('#67E8F9');
    const shellArch = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(18, 18, 13.5, 16, 1, false, 0, Math.PI)),
      cMats.shadow
    );
    shellArch.rotation.z = Math.PI / 2;
    shellArch.rotation.x = Math.PI / 2;
    shellArch.position.set(dir * 14, 65, 0);
    cGrp.add(shellArch);

    const rimArc = new THREE.Mesh(
      trackLocal(new THREE.TorusGeometry(18, 2.2, 8, 18, Math.PI)),
      brassMat
    );
    rimArc.rotation.y = Math.PI / 2;
    rimArc.position.set(dir * 14, 65, 0);
    cGrp.add(rimArc);

    const pearl = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.2, 10, 8)), pearlMat);
    pearl.position.set(dir * 14, 83.5, 0);
    cGrp.add(pearl);
  } else if (useUpgraded) {
    const bx = dir * 14;
    if (w === 1) {
      // W1: Arched warm wood spindle crest & medallion
      const crest = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(17, 17, 11, 14, 1, false, 0, Math.PI)),
        chairWoodMat
      );
      crest.rotation.z = Math.PI / 2;
      crest.rotation.x = Math.PI / 2;
      crest.position.set(bx, 68, 0);
      cGrp.add(crest);
      const med = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.5, 5.5, 13, 12)), goldMat);
      med.rotation.z = Math.PI / 2;
      med.position.set(bx, 72, 0);
      cGrp.add(med);
    } else if (w === 2) {
      // W2: Wrought-iron Moorish keyhole-arch + golden finial orb
      const ironMat = mats.getSolid('#1E293B');
      const archRing = new THREE.Mesh(trackLocal(new THREE.TorusGeometry(15, 2.6, 8, 18)), ironMat);
      archRing.rotation.y = Math.PI / 2;
      archRing.position.set(bx, 74, 0);
      cGrp.add(archRing);
      const orb = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.4, 10, 8)), goldMat);
      orb.position.set(bx, 90, 0);
      cGrp.add(orb);
      ([-15, 15] as const).forEach((pz) => {
        const stile = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(2.2, 2.2, 54, 8)), ironMat);
        stile.position.set(bx, 48, pz);
        cGrp.add(stile);
      });
    } else if (w === 3) {
      // W3: Walnut + brass clockwork gear medallion crest
      const brassMat = mats.getSolid('#D97706');
      const gearRing = new THREE.Mesh(trackLocal(new THREE.TorusGeometry(10.5, 2.6, 8, 16)), brassMat);
      gearRing.rotation.y = Math.PI / 2;
      gearRing.position.set(bx, 74, 0);
      cGrp.add(gearRing);
      const gearHub = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(5.2, 5.2, 13.5, 12)),
        mats.getSolid('#FBBF24')
      );
      gearHub.rotation.z = Math.PI / 2;
      gearHub.position.set(bx, 74, 0);
      cGrp.add(gearHub);
      const core = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(2.6, 2.6, 14.5, 10)),
        mats.getSolid('#78350F')
      );
      core.rotation.z = Math.PI / 2;
      core.position.set(bx, 74, 0);
      cGrp.add(core);
    } else if (w === 4) {
      // W4: 3-lobe scalloped velvet arch + rosy amethyst jewel
      const lobeGeo = trackLocal(new THREE.CylinderGeometry(9.5, 9.5, 12.5, 12));
      const jewelMat = mats.getSolid('#F472B6');
      [
        [72, -10, 0.86],
        [76, 0, 1.05],
        [72, 10, 0.86],
      ].forEach(([ly, lz, sc]) => {
        const lobe = new THREE.Mesh(lobeGeo, cMats.highlight);
        lobe.rotation.z = Math.PI / 2;
        lobe.scale.set(sc, 1, sc);
        lobe.position.set(bx, ly, lz);
        cGrp.add(lobe);
      });
      const jewel = new THREE.Mesh(trackLocal(new THREE.OctahedronGeometry(4.6, 0)), jewelMat);
      jewel.position.set(bx, 77, 0);
      cGrp.add(jewel);
    } else if (w === 5) {
      // W5: Tall louvered slatted driftwood backrest
      const slatGeo = trackLocal(createRoundedBlockGeo(14.5, 4.2, 34, 1.5));
      for (let i = 0; i < 4; i++) {
        const slat = new THREE.Mesh(slatGeo, chairWoodMat);
        slat.position.set(bx, 68 + i * 6.5, 0);
        cGrp.add(slat);
      }
      ([-16.5, 16.5] as const).forEach((pz) => {
        const post = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(14, 34, 4.2)), chairLegMat);
        post.position.set(bx, 76, pz);
        cGrp.add(post);
      });
    } else if (w === 6) {
      // W6: Mid-century wraparound curved walnut shell backrest
      const shell = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(19, 19, 26, 16, 1, true, -Math.PI * 0.45, Math.PI * 0.9)),
        chairWoodMat
      );
      shell.rotation.y = dir > 0 ? 0 : Math.PI;
      shell.position.set(dir * 3, 58, 0);
      cGrp.add(shell);
      const trim = new THREE.Mesh(trackLocal(createRoundedBlockGeo(14, 5, 38, 2.5)), goldMat);
      trim.position.set(bx, 71, 0);
      cGrp.add(trim);
    } else if (w === 7) {
      // W7: Forest-green iron botanical arch + emerald leaves & blush blossom
      const ironGreen = mats.getSolid('#14532D');
      const leafMat = mats.getSolid('#22C55E');
      const blossomMat = mats.getSolid('#FBCFE8');
      const arch = new THREE.Mesh(
        trackLocal(new THREE.TorusGeometry(16, 2.4, 8, 16, Math.PI)),
        ironGreen
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(bx, 66, 0);
      cGrp.add(arch);
      ([-8, 8] as const).forEach((lz) => {
        const leaf = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.5, 8, 6)), leafMat);
        leaf.scale.set(0.6, 1.35, 0.9);
        leaf.position.set(bx, 77, lz);
        cGrp.add(leaf);
      });
      const flower = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.2, 10, 8)), blossomMat);
      flower.position.set(bx, 81, 0);
      cGrp.add(flower);
    } else if (w === 8) {
      // W8: Smooth arched-crown tufted baroque + gold finial orb
      const crown = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(17.5, 17.5, 13.5, 16, 1, false, 0, Math.PI)),
        cMats.shadow
      );
      crown.rotation.z = Math.PI / 2;
      crown.rotation.x = Math.PI / 2;
      crown.position.set(bx, 66, 0);
      cGrp.add(crown);
      const rim = new THREE.Mesh(
        trackLocal(new THREE.TorusGeometry(17.5, 2.2, 8, 16, Math.PI)),
        brightGoldMat
      );
      rim.rotation.y = Math.PI / 2;
      rim.position.set(bx, 66, 0);
      cGrp.add(rim);
      const finial = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.4, 10, 8)), brightGoldMat);
      finial.position.set(bx, 86, 0);
      cGrp.add(finial);
    } else if (w === 9) {
      // W9: Carved cedar peaked mashrabiya arch + amber diamond
      const cedarMat = mats.getSolid('#7C2D12');
      const amberMat = mats.getSolid('#FBBF24');
      const peak = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(18, 22, 4)), cedarMat);
      peak.rotation.y = Math.PI / 4;
      peak.scale.set(0.52, 1, 1.05);
      peak.position.set(bx, 78, 0);
      cGrp.add(peak);
      const diamond = new THREE.Mesh(trackLocal(new THREE.OctahedronGeometry(5.2, 0)), amberMat);
      diamond.position.set(bx, 78, 0);
      cGrp.add(diamond);
    } else if (w === 10) {
      // W10: Alpine carved timber panel + twin crisp white heart/rosette inlays
      const slab = new THREE.Mesh(trackLocal(createRoundedBlockGeo(14, 18, 36, 4)), chairWoodMat);
      slab.position.set(bx, 65, 0);
      cGrp.add(slab);
      ([-7.5, 7.5] as const).forEach((hz) => {
        const inlay = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(3.4, 3.4, 15.2, 10)), creamMat);
        inlay.rotation.z = Math.PI / 2;
        inlay.position.set(bx, 74, hz);
        cGrp.add(inlay);
      });
    } else if (w === 11) {
      // W11: Vertical scalloped shell backrest with brushed silver rim
      const silverMat = mats.getSolid('#CBD5E1');
      const shell = new THREE.Mesh(
        trackLocal(new THREE.CylinderGeometry(18, 18, 13, 18, 1, false, 0, Math.PI)),
        cMats.highlight
      );
      shell.rotation.z = Math.PI / 2;
      shell.rotation.x = Math.PI / 2;
      shell.position.set(bx, 64, 0);
      cGrp.add(shell);
      const silverRim = new THREE.Mesh(
        trackLocal(new THREE.TorusGeometry(18.2, 2.3, 8, 18, Math.PI)),
        silverMat
      );
      silverRim.rotation.y = Math.PI / 2;
      silverRim.position.set(bx, 64, 0);
      cGrp.add(silverRim);
    } else if (w === 12) {
      // W12: Peaked imperial throne backrest with #FDE047 gold border & 3-point golden crown
      const peak = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(18, 22, 4)), cMats.shadow);
      peak.rotation.y = Math.PI / 4;
      peak.scale.set(0.55, 1, 1.05);
      peak.position.set(bx, 77, 0);
      cGrp.add(peak);
      const band = new THREE.Mesh(trackLocal(createRoundedBlockGeo(14.5, 4.5, 22, 2)), brightGoldMat);
      band.position.set(bx, 83, 0);
      cGrp.add(band);
      ([-7, 0, 7] as const).forEach((cz, idx) => {
        const spike = new THREE.Mesh(
          trackLocal(new THREE.ConeGeometry(3.1, idx === 1 ? 11 : 8, 6)),
          brightGoldMat
        );
        spike.position.set(bx, idx === 1 ? 91 : 89, cz);
        cGrp.add(spike);
      });
    }
  }

  // 5. Chair Streak Multiplier Decal (`x2`..`x4`) & Suit Emblems
  const streakMesh = new THREE.Mesh(shared.streakDecalGeo, creamMat);
  streakMesh.rotation.x = -Math.PI / 2;
  streakMesh.position.set(dir * -2, CHAIR_3D_SEAT_Y + 4.35, 0);
  streakMesh.visible = false;
  cGrp.add(streakMesh);

  const suitTopMesh = new THREE.Mesh(shared.suitTopDecalGeo, creamMat);
  suitTopMesh.rotation.x = -Math.PI / 2;
  suitTopMesh.position.set(dir * 14, 72.65, 0);
  suitTopMesh.visible = false;
  cGrp.add(suitTopMesh);

  const suitSideMesh = new THREE.Mesh(shared.suitSideDecalGeo, creamMat);
  suitSideMesh.rotation.y = dir * (Math.PI / 2);
  suitSideMesh.position.set(dir * 20.85, 44, 0);
  suitSideMesh.visible = false;
  cGrp.add(suitSideMesh);

  return {
    group: cGrp,
    cushionTopMesh,
    cushionFrontMesh,
    backRestMesh,
    backTopMesh,
    armMeshes,
    streakMesh,
    suitTopMesh,
    suitSideMesh,
  };
}

export interface WorldStylistMakeoverResult {
  group: THREE.Group;
  flameMeshes: THREE.Mesh[];
}

/**
 * Builds the full luxury Bistro Stylist 3D table transformation:
 * - Full draped world-themed velvet/damask skirt overhanging the table apron
 * - Vertical skirt pleats, pearl/gold scalloped hem, and 4 corner tassels
 * - Double perimeter trim piping + overhanging center runner with pointed flap
 * - Unique sculpted 3D glowing centerpiece for all 12 campaign worlds + Aquatic bonus world
 */
export function buildWorldStylistMakeover3D(params: {
  tw: number;
  th: number;
  theme: Diorama2DThemeSpec;
  shapeSpec: WorldTableShapeSpec;
  mats: World1UnlitMaterialPool;
  flameGlowMat: THREE.Material;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}): WorldStylistMakeoverResult {
  const { tw, th, theme, shapeSpec, mats, flameGlowMat, trackLocal } = params;
  const isAquatic = theme.id === 'underwater';
  const w = Math.max(1, Math.min(12, theme.worldNumber ?? 1));
  const palette: WorldStylistPalette = isAquatic
    ? AQUATIC_STYLIST_PALETTE
    : WORLD_STYLIST_PALETTES[w] ?? WORLD_STYLIST_PALETTES[8];

  const group = new THREE.Group();
  const flameMeshes: THREE.Mesh[] = [];

  const skirtMat = mats.getSolid(palette.skirtSide);
  const pleatMat = mats.getSolid(palette.pleatHex);
  const scallopMat = mats.getSolid(palette.scallopFill);
  const topMainMat = mats.getSolid(palette.topMain);
  const topInnerMat = mats.getSolid(palette.topInner);
  const trimGoldMat = mats.getSolid(palette.trimGold);
  const trimAccentMat = mats.getSolid(palette.trimAccent);
  const runnerMainMat = mats.getSolid(palette.runnerMain);
  const runnerShadowMat = mats.getSolid(palette.runnerShadow);
  const runnerStripeMat = mats.getSolid(palette.runnerStripe);
  const tasselMat = mats.getSolid(palette.tasselFill);

  const makeFootprint = (width: number, height: number, depth: number, radius: number) =>
    trackLocal(
      shapeSpec.isOctagon
        ? createOctagonBlockGeo(width, height, depth, radius)
        : createRoundedBlockGeo(width, height, depth, radius)
    );

  // 1. Draped Velvet/Damask Skirt overhanging table apron (y = 20..76)
  const drapeW = tw + 5;
  const drapeD = th + 5;
  const drapeRx = shapeSpec.tableRx;
  const skirt = new THREE.Mesh(makeFootprint(drapeW, 56, drapeD, drapeRx), skirtMat);
  skirt.position.y = 20.5;
  group.add(skirt);

  // 2. Pleated Skirt Folds + Scalloped Hem Beads along Front & Sides
  const frontPleats = Math.max(5, Math.round(tw / 24));
  const frontSpan = tw - 28;
  const pleatGeo = trackLocal(createRoundedBlockGeo(7, 52, 3.2, 1.5));
  const scallopGoldGeo = trackLocal(new THREE.SphereGeometry(4.4, 8, 6));
  const scallopPearlGeo = trackLocal(new THREE.SphereGeometry(3.2, 8, 6));

  for (let i = 0; i < frontPleats; i++) {
    const t = frontPleats === 1 ? 0.5 : i / (frontPleats - 1);
    const px = -frontSpan * 0.5 + t * frontSpan;
    const pleat = new THREE.Mesh(pleatGeo, pleatMat);
    pleat.position.set(px, 22, drapeD * 0.5 + 0.3);
    group.add(pleat);

    const scGold = new THREE.Mesh(scallopGoldGeo, trimGoldMat);
    scGold.position.set(px, 21.5, drapeD * 0.5 + 1.2);
    group.add(scGold);

    const scPearl = new THREE.Mesh(scallopPearlGeo, scallopMat);
    scPearl.position.set(px, 23.2, drapeD * 0.5 + 2.4);
    group.add(scPearl);
  }

  // Corner draped tassels (front-left and front-right)
  const tasselTopGeo = trackLocal(new THREE.SphereGeometry(3.2, 8, 6));
  const tasselBodyGeo = trackLocal(new THREE.ConeGeometry(4.2, 11, 8));
  ([-1, 1] as const).forEach((sx) => {
    const tx = sx * (drapeW * 0.5 - (shapeSpec.isOctagon ? 12 : 6));
    const tz = drapeD * 0.5 - (shapeSpec.isOctagon ? 6 : 2);
    const bead = new THREE.Mesh(tasselTopGeo, trimAccentMat);
    bead.position.set(tx, 21.5, tz);
    group.add(bead);
    const cone = new THREE.Mesh(tasselBodyGeo, tasselMat);
    cone.position.set(tx, 14.5, tz);
    group.add(cone);
  });

  // 3. Sumptuous Cloth Top Surface + Double Perimeter Piping (sits right at TABLE_3D_TOP_Y = 80)
  const clothTop = new THREE.Mesh(makeFootprint(drapeW, 4.2, drapeD, drapeRx), topMainMat);
  clothTop.position.y = 75.8;
  group.add(clothTop);

  const clothInner = new THREE.Mesh(
    makeFootprint(drapeW - 10, 1.4, drapeD - 10, Math.max(5, drapeRx - 3)),
    topInnerMat
  );
  clothInner.position.y = 79.2;
  group.add(clothInner);

  const outerPiping = new THREE.Mesh(
    trackLocal(
      createBorderRimGeo(drapeW - 12, 1.3, drapeD - 12, Math.max(5, drapeRx - 4), 2.6, shapeSpec.isOctagon)
    ),
    trimGoldMat
  );
  outerPiping.position.y = 79.8;
  group.add(outerPiping);

  const innerPiping = new THREE.Mesh(
    trackLocal(
      createBorderRimGeo(drapeW - 22, 1.1, drapeD - 22, Math.max(4, drapeRx - 7), 1.5, shapeSpec.isOctagon)
    ),
    trimAccentMat
  );
  innerPiping.position.y = 79.9;
  group.add(innerPiping);

  // 4. Overhanging Striped Center Runner + Pointed Front Flap
  const runnerTop = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(34, 1.4, drapeD + 1.5, 4)),
    runnerMainMat
  );
  runnerTop.position.y = 80.1;
  group.add(runnerTop);

  ([-13.5, 13.5] as const).forEach((rx) => {
    const stripe = new THREE.Mesh(
      trackLocal(new THREE.BoxGeometry(2.0, 1.5, drapeD - 4)),
      runnerStripeMat
    );
    stripe.position.set(rx, 80.25, 0);
    group.add(stripe);
  });

  const runnerFrontBack = new THREE.Mesh(
    trackLocal(new THREE.BoxGeometry(34, 52, 2.2)),
    runnerShadowMat
  );
  runnerFrontBack.position.set(0, 52, drapeD * 0.5 + 1.4);
  group.add(runnerFrontBack);

  const runnerFront = new THREE.Mesh(
    trackLocal(new THREE.BoxGeometry(32, 48, 2.2)),
    runnerMainMat
  );
  runnerFront.position.set(0, 55, drapeD * 0.5 + 2.2);
  group.add(runnerFront);

  // Pointed triangular overhang flap at front bottom of runner
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-16, 0);
  flapShape.lineTo(16, 0);
  flapShape.lineTo(0, -14);
  flapShape.closePath();
  const flapGeo = trackLocal(new THREE.ExtrudeGeometry(flapShape, { depth: 2.2, bevelEnabled: false }));
  const flap = new THREE.Mesh(flapGeo, runnerMainMat);
  flap.position.set(0, 31, drapeD * 0.5 + 1.1);
  group.add(flap);

  // 5. Unique Sculpted 3D World Centerpiece (sitting upright on tabletop at y = 81.4)
  const cp = new THREE.Group();
  cp.position.y = TABLE_3D_TOP_Y + 1.5;

  const halo = new THREE.Mesh(trackLocal(new THREE.PlaneGeometry(54, 54)), flameGlowMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 14;
  cp.add(halo);

  const addFlame = (fx: number, fy: number, fz: number, r = 3.2, hex = '#F97316') => {
    const fl = new THREE.Mesh(
      trackLocal(new THREE.ConeGeometry(r, r * 2.4, 8)),
      mats.getSolid(hex)
    );
    fl.position.set(fx, fy, fz);
    cp.add(fl);
    flameMeshes.push(fl);
  };

  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#FACC15');
  const brassMat = mats.getSolid('#D97706');
  const leafMat = mats.getSolid('#16A34A');

  if (isAquatic) {
    // Aquatic: Glowing Coral-Reef Pearl Glass Orb + Nautical Brass Pedestal
    const base = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(9.5, 11.5, 4.5, 14)), brassMat);
    base.position.y = 2.25;
    cp.add(base);
    const bowl = new THREE.Mesh(
      trackLocal(new THREE.SphereGeometry(8.5, 14, 10)),
      mats.getSolid('#67E8F9', 0.65)
    );
    bowl.position.y = 11.5;
    cp.add(bowl);
    const pearl = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.4, 10, 8)), creamMat);
    pearl.position.y = 11.5;
    cp.add(pearl);
    flameMeshes.push(pearl);
    const coralL = new THREE.Mesh(
      trackLocal(new THREE.ConeGeometry(3.2, 11, 7)),
      mats.getSolid('#FB7185')
    );
    coralL.position.set(-7.5, 8.5, 2);
    coralL.rotation.z = 0.28;
    cp.add(coralL);
    const coralR = new THREE.Mesh(
      trackLocal(new THREE.ConeGeometry(2.8, 9.5, 7)),
      mats.getSolid('#2DD4BF')
    );
    coralR.position.set(7.5, 7.5, -2);
    coralR.rotation.z = -0.25;
    cp.add(coralR);
  } else if (w === 1) {
    // W1: Sunlit Clay Terracotta Candle Trio + Wildflowers
    const dish = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(9, 7, 5, 12)), mats.getSolid('#C2410C'));
    dish.position.set(-5, 2.5, 0);
    cp.add(dish);
    [
      [-8.5, 9, -1],
      [-5, 11.5, 0.5],
      [-1.5, 8, -0.5],
    ].forEach(([cx, ch, cz]) => {
      const c = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(1.8, 1.9, ch, 8)), creamMat);
      c.position.set(cx, 4.5 + ch * 0.5, cz);
      cp.add(c);
      addFlame(cx, 5.5 + ch, cz, 2.0);
    });
    const pot = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.5, 3.6, 7.5, 10)), mats.getSolid('#E07A5F'));
    pot.position.set(9.5, 3.75, 1);
    cp.add(pot);
    const bud1 = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.4, 8, 6)), creamMat);
    bud1.position.set(8.5, 10.5, 0);
    cp.add(bud1);
    const bud2 = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.0, 8, 6)), mats.getSolid('#E11D48'));
    bud2.position.set(11.5, 9.5, 2.5);
    cp.add(bud2);
  } else if (w === 2) {
    // W2: Pierced Moorish Andalusian Cobalt Lantern + Orange Blossoms
    const lBase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(7.5, 8.5, 3.5, 8)), mats.getSolid('#1E293B'));
    lBase.position.set(-5, 1.8, 0);
    cp.add(lBase);
    const lBody = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(6.2, 6.2, 13, 6)), mats.getSolid('#1E3A8A'));
    lBody.position.set(-5, 10, 0);
    cp.add(lBody);
    const lCore = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.2, 4.2, 10, 6)), mats.getSolid('#FEF08A'));
    lCore.position.set(-5, 10, 0);
    cp.add(lCore);
    flameMeshes.push(lCore);
    const lDome = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(7.2, 8, 6)), mats.getSolid('#0F172A'));
    lDome.position.set(-5, 20.5, 0);
    cp.add(lDome);
    const vase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4, 4.8, 8, 10)), mats.getSolid('#DBEAFE'));
    vase.position.set(9.5, 4, 0.5);
    cp.add(vase);
    const orange = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.2, 8, 6)), mats.getSolid('#F97316'));
    orange.position.set(11, 10.5, 1.5);
    cp.add(orange);
    const blossom = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.0, 8, 6)), creamMat);
    blossom.position.set(8, 11.5, -1);
    cp.add(blossom);
  } else if (w === 3) {
    // W3: Clockwork Brass Gear Twin-Globe Oil Lamp + Pocket Watch
    const gearBase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(9.5, 10.5, 4, 12)), brassMat);
    gearBase.position.set(-4, 2, 0);
    cp.add(gearBase);
    const stem = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(2.2, 3, 12, 8)), goldMat);
    stem.position.set(-4, 9.5, 0);
    cp.add(stem);
    ([-5, 5] as const).forEach((gx) => {
      const globe = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.2, 10, 8)), mats.getSolid('#FEF08A'));
      globe.position.set(-4 + gx, 16, 0);
      cp.add(globe);
      flameMeshes.push(globe);
    });
    const watch = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.5, 5.5, 2.5, 14)), goldMat);
    watch.position.set(10, 1.5, 2);
    cp.add(watch);
    const dial = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.2, 4.2, 2.8, 12)), creamMat);
    dial.position.set(10, 1.6, 2);
    cp.add(dial);
  } else if (w === 4) {
    // W4: Stained-Glass Dome Lantern + Citrus Vase
    const ped = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(6, 8, 6, 10)), mats.getSolid('#581C87'));
    ped.position.set(-4.5, 3, 0);
    cp.add(ped);
    const dome = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(7.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.65)), mats.getSolid('#F472B6'));
    dome.position.set(-4.5, 11.5, 0);
    cp.add(dome);
    const glow = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5, 10, 8)), mats.getSolid('#FEF08A'));
    glow.position.set(-4.5, 9.5, 0);
    cp.add(glow);
    flameMeshes.push(glow);
    const vase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.5, 3.8, 8, 10)), mats.getSolid('#9333EA'));
    vase.position.set(9.5, 4, 1);
    cp.add(vase);
    const citrus = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(3.6, 8, 6)), mats.getSolid('#FACC15'));
    citrus.position.set(9.5, 10.5, 1);
    cp.add(citrus);
  } else if (w === 5) {
    // W5: Brass Gimbal Hurricane Lantern + Pink Seashell
    const base = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(7, 8.5, 4, 12)), brassMat);
    base.position.set(-4.5, 2, 0);
    cp.add(base);
    const glass = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(5.5, 5.5, 13, 12)),
      mats.getSolid('#E0F2FE', 0.6)
    );
    glass.position.set(-4.5, 10.5, 0);
    cp.add(glass);
    addFlame(-4.5, 11, 0, 2.8, '#FDE047');
    const cap = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4, 7, 4, 12)), mats.getSolid('#1E3A8A'));
    cap.position.set(-4.5, 18.5, 0);
    cp.add(cap);
    const shell = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.4, 10, 8)), mats.getSolid('#FDA4AF'));
    shell.scale.set(1.2, 0.72, 1.0);
    shell.position.set(9.5, 3.6, 2);
    cp.add(shell);
  } else if (w === 6) {
    // W6: Mid-Century Dual-Taper Brass Candelabra + Ceramic Leaf Vase
    const bar = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(16, 2.2, 3)), goldMat);
    bar.position.set(-4, 7, 0);
    cp.add(bar);
    const foot = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4, 6, 7, 10)), mats.getSolid('#27272A'));
    foot.position.set(-4, 3.5, 0);
    cp.add(foot);
    ([-10, 2] as const).forEach((tx) => {
      const taper = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(1.5, 1.7, 12, 8)), creamMat);
      taper.position.set(tx, 14, 0);
      cp.add(taper);
      addFlame(tx, 21.5, 0, 2.0);
    });
    const cVase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.5, 3.5, 10, 10)), mats.getSolid('#14B8A6'));
    cVase.position.set(10.5, 5, 0.5);
    cp.add(cVase);
    const leaf = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.5, 8, 6)), leafMat);
    leaf.scale.set(0.6, 1.4, 0.9);
    leaf.position.set(10.5, 13.5, 0.5);
    cp.add(leaf);
  } else if (w === 7) {
    // W7: Glass Bell-Jar Cloche + Tropical Hibiscus
    const wood = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(9, 9.5, 3.2, 14)), mats.getSolid('#78350F'));
    wood.position.set(-4, 1.6, 0);
    cp.add(wood);
    const cloche = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(7.2, 7.6, 14, 14)),
      mats.getSolid('#ECFDF5', 0.45)
    );
    cloche.position.set(-4, 10, 0);
    cp.add(cloche);
    const innerCandle = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(2.8, 3, 8, 10)), creamMat);
    innerCandle.position.set(-4, 7, 0);
    cp.add(innerCandle);
    addFlame(-4, 13, 0, 2.4);
    const hib = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.2, 10, 8)), mats.getSolid('#EC4899'));
    hib.scale.set(1.15, 0.75, 1.15);
    hib.position.set(9.5, 6.5, 1.5);
    cp.add(hib);
    const stem = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(3.8, 4.2, 5, 10)), leafMat);
    stem.position.set(9.5, 2.5, 1.5);
    cp.add(stem);
  } else if (w === 8) {
    // W8: 3-Branch Turned Brass Candelabra + Crystal Rose Vase
    const base = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5, 8, 8, 12)), goldMat);
    base.position.set(-4, 4, 0);
    cp.add(base);
    const armBar = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(18, 2.2, 2.6)), goldMat);
    armBar.position.set(-4, 10, 0);
    cp.add(armBar);
    [
      [-12, 10],
      [-4, 13.5],
      [4, 10],
    ].forEach(([cx, ch]) => {
      const stick = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(1.5, 1.7, ch, 8)), creamMat);
      stick.position.set(cx, 10 + ch * 0.5, 0);
      cp.add(stick);
      addFlame(cx, 11.5 + ch, 0, 2.0, '#FDE047');
    });
    const vase = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(3.8, 3.2, 8.5, 10)), mats.getSolid('#E0F2FE', 0.72));
    vase.position.set(11, 4.2, 1);
    cp.add(vase);
    const rose = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4, 10, 8)), mats.getSolid('#E11D48'));
    rose.position.set(11, 11, 1);
    cp.add(rose);
  } else if (w === 9) {
    // W9: Pointed Amber Filigree Lantern + Saffron Spice Bowl
    const lantern = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(6.5, 5.5, 14, 8)), mats.getSolid('#9A3412'));
    lantern.position.set(-4.5, 7.5, 0);
    cp.add(lantern);
    const glow = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.5, 4.5, 11, 8)), mats.getSolid('#FBBF24'));
    glow.position.set(-4.5, 7.5, 0);
    cp.add(glow);
    flameMeshes.push(glow);
    const spire = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(7.2, 10, 8)), brassMat);
    spire.position.set(-4.5, 19.5, 0);
    cp.add(spire);
    const bowl = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(6.5, 4.2, 5.2, 12)), brassMat);
    bowl.position.set(9.5, 2.6, 1.5);
    cp.add(bowl);
    const spice = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.8, 10, 8)), mats.getSolid('#EA580C'));
    spice.scale.set(1, 0.55, 1);
    spice.position.set(9.5, 5.4, 1.5);
    cp.add(spice);
  } else if (w === 10) {
    // W10: Chalet Beeswax Log Trio + Winterberries
    const log = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.5, 5.5, 22, 10)), mats.getSolid('#5C3A21'));
    log.rotation.z = Math.PI / 2;
    log.position.set(0, 3.8, 0);
    cp.add(log);
    [
      [-7, 9.5],
      [0, 12.5],
      [7, 8.5],
    ].forEach(([cx, ch]) => {
      const wax = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(2.1, 2.2, ch, 8)), mats.getSolid('#FEF3C7'));
      wax.position.set(cx, 6.8 + ch * 0.5, 0);
      cp.add(wax);
      addFlame(cx, 8 + ch, 0, 2.1);
    });
    ([-10, 10] as const).forEach((bx) => {
      const berry = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(2.6, 8, 6)), mats.getSolid('#DC2626'));
      berry.position.set(bx, 5.5, 4.5);
      cp.add(berry);
    });
  } else if (w === 11) {
    // W11: Striped Lighthouse Beacon + White Hydrangea
    const tower = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.2, 6.8, 16, 12)), creamMat);
    tower.position.set(-4.5, 8, 0);
    cp.add(tower);
    const stripe = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.1, 5.9, 5, 12)), mats.getSolid('#1D4ED8'));
    stripe.position.set(-4.5, 8.5, 0);
    cp.add(stripe);
    const beacon = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.2, 10, 8)), mats.getSolid('#FEF08A'));
    beacon.position.set(-4.5, 18.2, 0);
    cp.add(beacon);
    flameMeshes.push(beacon);
    const dome = new THREE.Mesh(trackLocal(new THREE.ConeGeometry(5, 4.5, 10)), mats.getSolid('#1E3A8A'));
    dome.position.set(-4.5, 22.8, 0);
    cp.add(dome);
    const pot = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.8, 4, 6.5, 10)), mats.getSolid('#94A3B8'));
    pot.position.set(9.5, 3.25, 1);
    cp.add(pot);
    const hydr = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(5.4, 10, 8)), creamMat);
    hydr.position.set(9.5, 9.5, 1);
    cp.add(hydr);
  } else {
    // W12: Imperial Crown 3-Branch Candelabra + Golden Goblet & Orchids
    const ped = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(5.5, 9, 8.5, 12)), mats.getSolid('#FDE047'));
    ped.position.set(-4, 4.25, 0);
    cp.add(ped);
    const bar = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(20, 2.6, 3.2)), mats.getSolid('#FDE047'));
    bar.position.set(-4, 11, 0);
    cp.add(bar);
    [
      [-13, 10],
      [-4, 14.5],
      [5, 10],
    ].forEach(([cx, ch]) => {
      const stick = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(1.7, 1.9, ch, 8)), creamMat);
      stick.position.set(cx, 11 + ch * 0.5, 0);
      cp.add(stick);
      addFlame(cx, 12.5 + ch, 0, 2.2, '#FDE047');
    });
    const goblet = new THREE.Mesh(trackLocal(new THREE.CylinderGeometry(4.8, 2.8, 9, 12)), goldMat);
    goblet.position.set(11.5, 4.5, 1);
    cp.add(goblet);
    const orchid = new THREE.Mesh(trackLocal(new THREE.SphereGeometry(4.4, 10, 8)), mats.getSolid('#C084FC'));
    orchid.position.set(11.5, 11, 1);
    cp.add(orchid);
  }

  group.add(cp);
  return { group, flameMeshes };
}
