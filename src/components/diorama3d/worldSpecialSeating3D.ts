import * as THREE from 'three';
import { BistroColor, TableSlot } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { getSeatOffsetsForTableSlot, getTableVisualDims } from '../../engine/worldMechanics';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import {
  CHAIR_3D_SEAT_Y,
  TABLE_3D_SKIRT_BOTTOM_Y,
  TABLE_3D_TOP_Y,
} from './world1CameraMath';
import {
  createBorderRimGeo,
  createRoundedBlockGeo,
  World1SolidMaterial,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';

export interface ChairVisualNode {
  seatColor: BistroColor | null;
  seatStreak: number;
  cushionTopMesh: THREE.Mesh;
  cushionFrontMesh: THREE.Mesh;
  backRestMesh: THREE.Mesh;
  backTopMesh: THREE.Mesh;
  armMeshes: THREE.Mesh[];
  streakMesh: THREE.Mesh;
  suitTopMesh: THREE.Mesh;
  suitSideMesh: THREE.Mesh;
}

export interface ChairMaterialQuad {
  top: World1SolidMaterial;
  front: World1SolidMaterial;
  shadow: World1SolidMaterial;
  highlight: World1SolidMaterial;
}

export interface SpecialSeatingBuildResult {
  centerpieceGroup: THREE.Group;
  chairNodes: ChairVisualNode[];
  dishAnchors: Array<{ x: number; y: number; z: number }>;
  dirtyOffsetZ: number;
}

export { buildUnifiedCounterBarStool3D, buildCounterBarDirtyStoolClutter3D } from './world9CounterBar3D';

/**
 * WORLD 12 (Shifts 112–120): Imperial Plush Velvet Lounge Booth.
 * Fixed-color deep tufted velvet banquettes flanking a royal gold-trimmed tabletop,
 * with rolled gold-piped armrests, gilded finials, embroidered pillows, and lock-crest medallion.
 */
export function buildPlushBoothSlot3D(params: {
  root: THREE.Group;
  slot: TableSlot;
  theme: Diorama2DThemeSpec;
  mats: World1UnlitMaterialPool;
  shadowMat: THREE.MeshBasicMaterial;
  getChairMaterials: (color: BistroColor | null) => ChairMaterialQuad;
  applyChairDecals: (node: ChairVisualNode, color: BistroColor | null, streak: number) => void;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}): SpecialSeatingBuildResult {
  const {
    root,
    slot,
    mats,
    getChairMaterials,
    applyChairDecals,
    trackLocal,
  } = params;

  const { tw, th } = getTableVisualDims(slot);
  const obsidianWoodMat = mats.getSolid('#23132B');
  const royalPlumMat = mats.getSolid('#3B1D4A');
  const ivoryMarbleMat = mats.getSolid('#FFFBEB');
  const ivoryInnerMat = mats.getSolid('#FEF3C7');
  const goldMat = mats.getSolid('#FACC15');
  const goldDeepMat = mats.getSolid('#CA8A04');
  const creamPillowMat = mats.getSolid('#FEF9C3');

  // Royal pedestal table with brass cuffs & gilded apron
  const pedestalBase = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(tw * 0.56, 10, th * 0.58, 10)),
    obsidianWoodMat
  );
  pedestalBase.position.y = 0;
  root.add(pedestalBase);

  const pedestalStem = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(tw * 0.3, 46, th * 0.44, 8)),
    royalPlumMat
  );
  pedestalStem.position.y = 10;
  root.add(pedestalStem);

  const skirtLip = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(tw - 2, 7, th - 2, 10)),
    goldDeepMat
  );
  skirtLip.position.y = TABLE_3D_SKIRT_BOTTOM_Y;
  root.add(skirtLip);

  const skirt = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(tw, 43, th, 11)),
    royalPlumMat
  );
  skirt.position.y = 24;
  root.add(skirt);

  const topSlab = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(tw, 10, th, 11)),
    obsidianWoodMat
  );
  topSlab.position.y = 65;
  root.add(topSlab);

  const clothTop = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(tw - 14, 4.4, th - 12, 8)),
    ivoryMarbleMat
  );
  clothTop.position.y = 74.8;
  root.add(clothTop);

  const clothInner = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(tw - 24, 2.0, th - 22, 6)),
    ivoryInnerMat
  );
  clothInner.position.y = 78.2;
  root.add(clothInner);

  // Double gilded border rim on tabletop
  const goldRim = new THREE.Mesh(
    trackLocal(createBorderRimGeo(tw - 10, 2.8, th - 8, 9, 4.0, false)),
    goldMat
  );
  goldRim.position.y = 78.0;
  root.add(goldRim);

  // Front gilded brass lock-crest emblem signaling colorLocked velvet booth
  const crestPlate = new THREE.Mesh(
    trackLocal(new THREE.CylinderGeometry(9.5, 9.5, 3.2, 16)),
    goldMat
  );
  crestPlate.rotation.x = Math.PI / 2;
  crestPlate.position.set(0, 46, th * 0.5 + 1.4);
  root.add(crestPlate);

  const crestInner = new THREE.Mesh(
    trackLocal(new THREE.CylinderGeometry(5.8, 5.8, 3.8, 12)),
    obsidianWoodMat
  );
  crestInner.rotation.x = Math.PI / 2;
  crestInner.position.set(0, 46, th * 0.5 + 1.6);
  root.add(crestInner);

  // Centerpiece: gilded candelabra-style royal bud stand
  const centerpieceGroup = new THREE.Group();
  centerpieceGroup.position.set(0, TABLE_3D_TOP_Y + 0.5, 0);
  const runner = new THREE.Mesh(
    trackLocal(createRoundedBlockGeo(24, 1.4, th - 28, 4)),
    mats.getSolid(
      slot.seatColors[0] ? BISTRO_COLOR_THEMES[slot.seatColors[0]].trimHex : '#F59E0B'
    )
  );
  centerpieceGroup.add(runner);
  const standBase = new THREE.Mesh(
    trackLocal(new THREE.CylinderGeometry(8.5, 10, 5, 12)),
    goldMat
  );
  standBase.position.y = 2.5;
  centerpieceGroup.add(standBase);
  const standStem = new THREE.Mesh(
    trackLocal(new THREE.CylinderGeometry(2.6, 3.2, 13, 10)),
    goldDeepMat
  );
  standStem.position.y = 10;
  centerpieceGroup.add(standStem);
  const standOrb = new THREE.Mesh(
    trackLocal(new THREE.SphereGeometry(5.5, 10, 8)),
    creamPillowMat
  );
  standOrb.position.y = 18;
  centerpieceGroup.add(standOrb);
  root.add(centerpieceGroup);

  // Two continuous flanking tufted velvet banquettes (left & right sides)
  const boothSpanZ = th + 20;
  const boothCenterX = 114;
  const plinthGeo = trackLocal(createRoundedBlockGeo(52, 20, boothSpanZ, 10));
  const kickplateGeo = trackLocal(new THREE.BoxGeometry(53, 5, boothSpanZ - 6));
  const armBlockGeo = trackLocal(createRoundedBlockGeo(50, 44, 14, 6));
  const finialGeo = trackLocal(new THREE.SphereGeometry(5.2, 10, 8));
  const backFrameGeo = trackLocal(createRoundedBlockGeo(14, 74, boothSpanZ + 2, 6));
  const pillowGeo = trackLocal(createRoundedBlockGeo(11, 14, 14, 4));

  const primaryVelvet = getChairMaterials(slot.seatColors[0] ?? null);
  const sideArmsByDir: Record<'-1' | '1', THREE.Mesh[]> = { '-1': [], '1': [] };

  ([-1, 1] as const).forEach((dir) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(dir * boothCenterX, 0, 0);

    const plinth = new THREE.Mesh(plinthGeo, obsidianWoodMat);
    bGrp.add(plinth);

    const kick = new THREE.Mesh(kickplateGeo, goldDeepMat);
    kick.position.set(0, 3.2, 0);
    bGrp.add(kick);

    // Outer mahogany frame behind velvet backrest
    const backFrame = new THREE.Mesh(backFrameGeo, obsidianWoodMat);
    backFrame.position.set(dir * 22, 12, 0);
    bGrp.add(backFrame);

    // Rolled armrests & gilded finials at front and back ends
    ([-1, 1] as const).forEach((zDir) => {
      const arm = new THREE.Mesh(armBlockGeo, primaryVelvet.front);
      arm.position.set(0, 14, zDir * (boothSpanZ * 0.5 - 6));
      bGrp.add(arm);
      sideArmsByDir[String(dir) as '-1' | '1'].push(arm);

      const finial = new THREE.Mesh(finialGeo, goldMat);
      finial.position.set(dir * 20, 90, zDir * (boothSpanZ * 0.5 - 5));
      bGrp.add(finial);

      const pillow = new THREE.Mesh(pillowGeo, creamPillowMat);
      pillow.position.set(dir * 9, CHAIR_3D_SEAT_Y + 9, zDir * (boothSpanZ * 0.5 - 16));
      pillow.rotation.z = dir * -0.18;
      bGrp.add(pillow);
    });

    root.add(bGrp);
  });

  // Per-seat velvet tufted cushion & backrest segments hooked into ChairVisualNode
  const seats = getSeatOffsetsForTableSlot(slot);
  const perSideCount = Math.max(1, Math.floor(seats.length / 2));
  const segDepth = Math.max(30, (boothSpanZ - 26) / perSideCount - 2);

  const cushionFrontGeo = trackLocal(createRoundedBlockGeo(40, 18, segDepth, 8));
  const cushionTopGeo = trackLocal(createRoundedBlockGeo(38, 7, segDepth - 2, 7));
  const backTuftGeo = trackLocal(createRoundedBlockGeo(15, 50, segDepth, 6));
  const backTopGeo = trackLocal(createRoundedBlockGeo(16, 10, segDepth, 6));
  const streakDecalGeo = trackLocal(new THREE.PlaneGeometry(22, 22));
  const suitTopDecalGeo = trackLocal(new THREE.PlaneGeometry(14, 14));
  const suitSideDecalGeo = trackLocal(new THREE.PlaneGeometry(16, 16));

  const chairNodes: ChairVisualNode[] = [];
  const dishAnchors: Array<{ x: number; y: number; z: number }> = [];

  seats.forEach((seat, sIdx) => {
    const seatColor = slot.seatColors[sIdx] ?? null;
    const seatStreak = slot.seatStreaks?.[sIdx] ?? 0;
    const cMats = getChairMaterials(seatColor);
    const dir: -1 | 1 = seat.side === 'left' ? -1 : 1;

    const segGrp = new THREE.Group();
    segGrp.position.set(dir * boothCenterX, 0, seat.y);

    const cushionFrontMesh = new THREE.Mesh(cushionFrontGeo, cMats.front);
    cushionFrontMesh.position.set(-dir * 4, 20, 0);
    segGrp.add(cushionFrontMesh);

    const cushionTopMesh = new THREE.Mesh(cushionTopGeo, cMats.top);
    cushionTopMesh.position.set(-dir * 4, CHAIR_3D_SEAT_Y - 1.5, 0);
    segGrp.add(cushionTopMesh);

    const backRestMesh = new THREE.Mesh(backTuftGeo, cMats.shadow);
    backRestMesh.position.set(dir * 14, 28, 0);
    segGrp.add(backRestMesh);

    const backTopMesh = new THREE.Mesh(backTopGeo, cMats.highlight);
    backTopMesh.position.set(dir * 14, 78, 0);
    segGrp.add(backTopMesh);

    const streakMesh = new THREE.Mesh(streakDecalGeo, cMats.top);
    streakMesh.rotation.x = -Math.PI / 2;
    streakMesh.position.set(-dir * 4, CHAIR_3D_SEAT_Y + 6.0, 0);
    streakMesh.visible = false;
    segGrp.add(streakMesh);

    const suitTopMesh = new THREE.Mesh(suitTopDecalGeo, cMats.top);
    suitTopMesh.rotation.x = -Math.PI / 2;
    suitTopMesh.position.set(dir * 14, 88.6, 0);
    suitTopMesh.visible = false;
    segGrp.add(suitTopMesh);

    const suitSideMesh = new THREE.Mesh(suitSideDecalGeo, cMats.top);
    suitSideMesh.rotation.y = dir === -1 ? Math.PI / 2 : -Math.PI / 2;
    suitSideMesh.position.set(dir * 6.2, 58, 0);
    suitSideMesh.visible = false;
    segGrp.add(suitSideMesh);

    root.add(segGrp);

    const node: ChairVisualNode = {
      seatColor,
      seatStreak,
      cushionTopMesh,
      cushionFrontMesh,
      backRestMesh,
      backTopMesh,
      armMeshes: sIdx < 2 ? sideArmsByDir[String(dir) as '-1' | '1'] : [],
      streakMesh,
      suitTopMesh,
      suitSideMesh,
    };
    applyChairDecals(node, seatColor, seatStreak);
    chairNodes.push(node);

    dishAnchors.push({
      x: dir * (tw * 0.5 - 26),
      y: TABLE_3D_TOP_Y + 0.5,
      z: seat.y,
    });
  });

  return {
    centerpieceGroup,
    chairNodes,
    dishAnchors,
    dirtyOffsetZ: 0,
  };
}

/**
 * WORLD 11 (Shifts 102–110): Subtle gilded harbor-compass perimeter rim & sunlit glow
 * beneath Scenic Edge tables overlooking La Concha Bay (visual cue without wordy UI).
 */
export function buildScenicRimAccent3D(params: {
  tw: number;
  th: number;
  mats: World1UnlitMaterialPool;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}): THREE.Group {
  const { tw, th, mats, trackLocal } = params;
  const g = new THREE.Group();
  g.name = 'scenic_rim_accent';

  const brassRimMat = mats.getSolid('#F59E0B');
  const seafoamGlowMat = mats.getAdditive('#FEF08A', 0.22, mats.warmGlowTex);

  const rim = new THREE.Mesh(
    trackLocal(createBorderRimGeo(tw + 38, 1.8, th + 26, 22, 3.2, false)),
    brassRimMat
  );
  rim.position.set(0, 1.1, 0);
  g.add(rim);

  const studGeo = trackLocal(new THREE.CylinderGeometry(4.2, 4.2, 2.2, 10));
  const corners: Array<[number, number]> = [
    [-(tw + 32) * 0.5, -(th + 20) * 0.5],
    [(tw + 32) * 0.5, -(th + 20) * 0.5],
    [-(tw + 32) * 0.5, (th + 20) * 0.5],
    [(tw + 32) * 0.5, (th + 20) * 0.5],
  ];
  corners.forEach(([cx, cz]) => {
    const stud = new THREE.Mesh(studGeo, brassRimMat);
    stud.position.set(cx, 1.4, cz);
    g.add(stud);
  });

  const halo = new THREE.Mesh(
    trackLocal(new THREE.PlaneGeometry(tw + 84, th + 68)),
    seafoamGlowMat
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(0, 0.9, 0);
  g.add(halo);

  return g;
}
