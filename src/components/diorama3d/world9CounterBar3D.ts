import * as THREE from 'three';
import { BistroColor, TableSlot } from '../../types/game';
import {
  COUNTER_BAR_SEAT_COUNT,
  COUNTER_BAR_SEAT_SPACING,
} from '../../engine/counterBarLogic';
import { CHAIR_3D_SEAT_Y, TABLE_3D_TOP_Y } from './world1CameraMath';
import {
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import type {
  ChairMaterialQuad,
  ChairVisualNode,
  SpecialSeatingBuildResult,
} from './worldSpecialSeating3D';
import type { TableBodySharedGeos } from './world1TableMeshes3D';

const BAR_CENTER_Z = -24;
const BAR_DEPTH = 46;

/**
 * Unified Seamless N-Stool (4..8) Night-Market Spice Counter Bar.
 *
 * - Stool 0 (`barSeatIndex === 0`) builds ONE continuous seamless cedar + hammered-copper bar
 *   body spanning all `barSeatCount` stools with a single brass footrail, corner pillars,
 *   unified floor shadow, and symmetrical/balanced night-market lanterns & spice bowls along
 *   the back edge — all dynamically scaled to `barSeatCount`.
 * - Every stool slot (`barSeatIndex: 0..N-1`) builds its own independent swivel bar stool at
 *   local `(0, 0, +18)` with per-stool color cushion, suit/streak decals, and dish anchor at
 *   `(0, TABLE_3D_TOP_Y + 0.6, -18)`.
 */
export function buildUnifiedCounterBarStool3D(params: {
  root: THREE.Group;
  slot: TableSlot;
  barSeatCount?: number;
  mats: World1UnlitMaterialPool;
  shadowMat: THREE.MeshBasicMaterial;
  getChairMaterials: (color: BistroColor | null) => ChairMaterialQuad;
  applyChairDecals: (node: ChairVisualNode, color: BistroColor | null, streak: number) => void;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}): SpecialSeatingBuildResult {
  const {
    root,
    slot,
    barSeatCount = COUNTER_BAR_SEAT_COUNT,
    mats,
    shadowMat,
    getChairMaterials,
    applyChairDecals,
    trackLocal,
  } = params;

  const seatCount = Math.max(4, Math.min(8, barSeatCount));
  const stoolSpacing = COUNTER_BAR_SEAT_SPACING;
  const dynamicSlabWidth = seatCount * stoolSpacing + 36;
  const dynamicBodyWidth = dynamicSlabWidth - 8;
  const dynamicCenterOffsetX = ((seatCount - 1) * stoolSpacing) * 0.5;

  const isLeadBarBuilder = (slot.barSeatIndex ?? 0) === 0;

  const cedarDarkMat = mats.getSolid('#3B1D12');
  const cedarMidMat = mats.getSolid('#5E2D1A');
  const cedarPanelMat = mats.getSolid('#7C3F23');
  const copperSideMat = mats.getSolid('#B45320');
  const copperTopMat = mats.getSolid('#D97736');
  const copperInnerMat = mats.getSolid('#E89351');
  const brassMat = mats.getSolid('#F59E0B');
  const brassDarkMat = mats.getSolid('#B45309');

  // Empty centerpieceGroup so per-stool occupied/empty toggling never hides the bar decor
  const centerpieceGroup = new THREE.Group();
  root.add(centerpieceGroup);

  if (isLeadBarBuilder) {
    const ceramicCreamMat = mats.getSolid('#FEF3C7');
    const ceramicTealMat = mats.getSolid('#0F766E');
    const spiceRedMat = mats.getSolid('#DC2626');
    const spiceSaffronMat = mats.getSolid('#FACC15');
    const lanternBulbMat = mats.getSolid('#FEF08A');
    const lanternGlowMat = mats.getAdditive('#FDE68A', 0.42, mats.warmGlowTex);

    // 1. Unified grounded soft shadow beneath the full N-stool counter
    const unifiedShadow = new THREE.Mesh(
      trackLocal(new THREE.PlaneGeometry(dynamicSlabWidth + 22, 98)),
      shadowMat
    );
    unifiedShadow.rotation.x = -Math.PI / 2;
    unifiedShadow.position.set(dynamicCenterOffsetX + 3, 0.7, -4);
    root.add(unifiedShadow);

    // 2. Continuous carved cedar plinth & body (zero vertical seam cuts)
    const barPlinth = new THREE.Mesh(
      trackLocal(new THREE.BoxGeometry(dynamicBodyWidth, 10, BAR_DEPTH - 6)),
      cedarDarkMat
    );
    barPlinth.position.set(dynamicCenterOffsetX, 5, BAR_CENTER_Z - 1);
    root.add(barPlinth);

    const barBody = new THREE.Mesh(
      trackLocal(new THREE.BoxGeometry(dynamicBodyWidth, 56, BAR_DEPTH - 8)),
      cedarMidMat
    );
    barBody.position.set(dynamicCenterOffsetX, 38, BAR_CENTER_Z - 2);
    root.add(barBody);

    // Evenly spaced warm fluted cedar slats across the entire front apron (repeating at ~24px)
    const slatGeo = trackLocal(new THREE.BoxGeometry(9.5, 44, 2.6));
    const slatSpan = dynamicBodyWidth - 36;
    const slatCount = Math.max(8, Math.round(slatSpan / 24) + 1);
    for (let i = 0; i < slatCount; i++) {
      const sx = dynamicCenterOffsetX - slatSpan * 0.5 + (i / (slatCount - 1)) * slatSpan;
      const slat = new THREE.Mesh(slatGeo, cedarPanelMat);
      slat.position.set(sx, 38, BAR_CENTER_Z + (BAR_DEPTH - 8) * 0.5 + 0.8);
      root.add(slat);
    }

    // 3. Seamless hammered-copper overhanging counter slab
    const slabSide = new THREE.Mesh(
      trackLocal(new THREE.BoxGeometry(dynamicSlabWidth, 8.5, BAR_DEPTH + 6)),
      copperSideMat
    );
    slabSide.position.set(dynamicCenterOffsetX, 68.5, BAR_CENTER_Z + 1);
    root.add(slabSide);

    const slabTop = new THREE.Mesh(
      trackLocal(new THREE.BoxGeometry(dynamicSlabWidth - 4, 5.2, BAR_DEPTH + 4)),
      copperTopMat
    );
    slabTop.position.set(dynamicCenterOffsetX, 75.2, BAR_CENTER_Z + 1);
    root.add(slabTop);

    const slabInlay = new THREE.Mesh(
      trackLocal(new THREE.BoxGeometry(dynamicSlabWidth - 14, 2.0, BAR_DEPTH - 8)),
      copperInnerMat
    );
    slabInlay.position.set(dynamicCenterOffsetX, 78.6, BAR_CENTER_Z + 1);
    root.add(slabInlay);

    // Continuous front brass bullnose trim & full-length brass footrail
    const brassLip = new THREE.Mesh(
      trackLocal(new THREE.BoxGeometry(dynamicSlabWidth, 3.2, 3.2)),
      brassMat
    );
    brassLip.position.set(dynamicCenterOffsetX, 74.5, BAR_CENTER_Z + (BAR_DEPTH + 6) * 0.5 + 0.6);
    root.add(brassLip);

    const footRail = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(2.6, 2.6, dynamicBodyWidth + 6, 10)),
      brassMat
    );
    footRail.rotation.z = Math.PI / 2;
    footRail.position.set(dynamicCenterOffsetX, 12, BAR_CENTER_Z + BAR_DEPTH * 0.5 + 6);
    root.add(footRail);

    // Evenly spaced dark-brass footrail brackets
    const bracketGeo = trackLocal(new THREE.BoxGeometry(4, 3.5, 11));
    const bracketCount = Math.max(3, Math.round(dynamicBodyWidth / 140));
    for (let i = 0; i < bracketCount; i++) {
      const bx =
        dynamicCenterOffsetX -
        (dynamicBodyWidth * 0.38) +
        (i / (bracketCount - 1)) * (dynamicBodyWidth * 0.76);
      const br = new THREE.Mesh(bracketGeo, brassDarkMat);
      br.position.set(bx, 12, BAR_CENTER_Z + BAR_DEPTH * 0.5 + 1);
      root.add(br);
    }

    // Sculpted brass end-cap pillars at far left & far right of the unified bar
    const endCapGeo = trackLocal(new THREE.CylinderGeometry(5.5, 6.2, 74, 12));
    const capL = new THREE.Mesh(endCapGeo, brassDarkMat);
    capL.position.set(dynamicCenterOffsetX - dynamicBodyWidth * 0.5 - 2, 37, BAR_CENTER_Z + 1);
    root.add(capL);
    const capR = new THREE.Mesh(endCapGeo, brassDarkMat);
    capR.position.set(dynamicCenterOffsetX + dynamicBodyWidth * 0.5 + 2, 37, BAR_CENTER_Z + 1);
    root.add(capR);

    // 4. Asymmetrical back-edge night-market decor (never collides with guest dishes at z=-18)
    const trayGeo = trackLocal(createRoundedBlockGeo(42, 2.2, 13, 4));
    const jarGeo = trackLocal(new THREE.CylinderGeometry(4.2, 3.5, 7.6, 10));
    const spiceGeo = trackLocal(new THREE.SphereGeometry(3.0, 8, 6));
    const lanternPostGeo = trackLocal(new THREE.CylinderGeometry(2.4, 3.2, 10.5, 8));
    const lanternBulbGeo = trackLocal(new THREE.SphereGeometry(4.0, 8, 6));
    const lanternHaloGeo = trackLocal(new THREE.PlaneGeometry(34, 34));

    const addBackLanternAccent = (localX: number, jarLeftMat: THREE.Material, spiceMat: THREE.Material) => {
      const acc = new THREE.Group();
      acc.position.set(localX, TABLE_3D_TOP_Y + 0.5, BAR_CENTER_Z - 13);
      acc.add(new THREE.Mesh(trayGeo, cedarDarkMat));

      const jar = new THREE.Mesh(jarGeo, jarLeftMat);
      jar.position.set(-11, 4.8, 0);
      acc.add(jar);
      const spice = new THREE.Mesh(spiceGeo, spiceMat);
      spice.position.set(-11, 8.6, 0);
      acc.add(spice);

      const post = new THREE.Mesh(lanternPostGeo, brassMat);
      post.position.set(8, 6.0, 0);
      acc.add(post);
      const bulb = new THREE.Mesh(lanternBulbGeo, lanternBulbMat);
      bulb.position.set(8, 12.8, 0);
      acc.add(bulb);
      const halo = new THREE.Mesh(lanternHaloGeo, lanternGlowMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(8, 13.8, 0);
      acc.add(halo);
      root.add(acc);
    };

    // Left third and right third lantern accents scaled cleanly to any 4..8 stool bar width
    const lanternOffset = dynamicBodyWidth * 0.32;
    addBackLanternAccent(dynamicCenterOffsetX - lanternOffset, ceramicCreamMat, spiceRedMat);
    addBackLanternAccent(dynamicCenterOffsetX + lanternOffset, ceramicTealMat, spiceSaffronMat);

    // Center accent: hammered-brass mortar & spice pot
    const centerDecor = new THREE.Group();
    centerDecor.position.set(dynamicCenterOffsetX, TABLE_3D_TOP_Y + 0.5, BAR_CENTER_Z - 13);
    const mortar = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(6.8, 5.0, 7.5, 12)),
      brassDarkMat
    );
    mortar.position.set(-7, 4.2, 0);
    centerDecor.add(mortar);
    const pestle = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(1.7, 2.2, 11, 8)),
      cedarMidMat
    );
    pestle.position.set(-5.5, 8.2, -1);
    pestle.rotation.z = -0.35;
    centerDecor.add(pestle);
    const teaPot = new THREE.Mesh(
      trackLocal(new THREE.SphereGeometry(5.6, 10, 8)),
      ceramicTealMat
    );
    teaPot.scale.set(1.05, 0.85, 1.05);
    teaPot.position.set(9, 5.2, 0);
    centerDecor.add(teaPot);
    const teaLid = new THREE.Mesh(
      trackLocal(new THREE.SphereGeometry(2.2, 8, 6)),
      brassMat
    );
    teaLid.position.set(9, 10.0, 0);
    centerDecor.add(teaLid);
    root.add(centerDecor);
  }

  // 5. Individual swivel bar stool centered at (0, 0, +18) for THIS stool slot
  const chairNodes: ChairVisualNode[] = [];
  const dishAnchors: Array<{ x: number; y: number; z: number }> = [];

  {
    const sx = 0;
    const seatColor = slot.seatColors[0] ?? null;
    const seatStreak = slot.seatStreaks?.[0] ?? 0;
    const cMats = getChairMaterials(seatColor);

    const sGrp = new THREE.Group();
    sGrp.position.set(sx, 0, 18);

    const sh = new THREE.Mesh(trackLocal(new THREE.PlaneGeometry(44, 40)), shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.8;
    sGrp.add(sh);

    const foot = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(11, 14, 4, 14)),
      brassDarkMat
    );
    foot.position.y = 2;
    sGrp.add(foot);

    const stem = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(3.2, 3.8, 34, 10)),
      cedarDarkMat
    );
    stem.position.y = 19;
    sGrp.add(stem);

    const ring = new THREE.Mesh(
      trackLocal(new THREE.TorusGeometry(10.5, 1.4, 6, 16)),
      brassMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 13;
    sGrp.add(ring);

    const cushionFrontMesh = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(16.5, 15.5, 10, 16)),
      cMats.front
    );
    cushionFrontMesh.position.y = CHAIR_3D_SEAT_Y - 3;
    sGrp.add(cushionFrontMesh);

    const cushionTopMesh = new THREE.Mesh(
      trackLocal(new THREE.CylinderGeometry(15.2, 16.0, 4.5, 16)),
      cMats.top
    );
    cushionTopMesh.position.y = CHAIR_3D_SEAT_Y + 3.2;
    sGrp.add(cushionTopMesh);

    // Low curved rear lumbar lip on the customer-back side (+Z)
    const backRestMesh = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(24, 14, 6, 3)),
      cMats.shadow
    );
    backRestMesh.position.set(0, CHAIR_3D_SEAT_Y + 7, 15.5);
    sGrp.add(backRestMesh);

    const backTopMesh = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(24, 4, 6, 2)),
      cMats.highlight
    );
    backTopMesh.position.set(0, CHAIR_3D_SEAT_Y + 15.5, 15.5);
    sGrp.add(backTopMesh);

    const streakMesh = new THREE.Mesh(trackLocal(new THREE.PlaneGeometry(20, 20)), cMats.top);
    streakMesh.rotation.x = -Math.PI / 2;
    streakMesh.position.set(0, CHAIR_3D_SEAT_Y + 5.8, 0);
    streakMesh.visible = false;
    sGrp.add(streakMesh);

    const suitTopMesh = new THREE.Mesh(trackLocal(new THREE.PlaneGeometry(13, 13)), cMats.top);
    suitTopMesh.rotation.x = -Math.PI / 2;
    suitTopMesh.position.set(0, CHAIR_3D_SEAT_Y + 5.7, 0);
    suitTopMesh.visible = false;
    sGrp.add(suitTopMesh);

    const suitSideMesh = new THREE.Mesh(trackLocal(new THREE.PlaneGeometry(13, 13)), cMats.top);
    suitSideMesh.position.set(0, CHAIR_3D_SEAT_Y + 8, 18.8);
    suitSideMesh.visible = false;
    sGrp.add(suitSideMesh);

    root.add(sGrp);

    const node: ChairVisualNode = {
      seatColor,
      seatStreak,
      cushionTopMesh,
      cushionFrontMesh,
      backRestMesh,
      backTopMesh,
      armMeshes: [],
      streakMesh,
      suitTopMesh,
      suitSideMesh,
    };
    applyChairDecals(node, seatColor, seatStreak);
    chairNodes.push(node);
    dishAnchors.push({ x: sx, y: TABLE_3D_TOP_Y + 0.6, z: BAR_CENTER_Z + 6 });
  }

  return {
    centerpieceGroup,
    chairNodes,
    dishAnchors,
    dirtyOffsetZ: BAR_CENTER_Z + 6,
  };
}

/**
 * Compact per-stool dirty dish clutter (fits strictly inside an 88px stool slice
 * so a dirty Counter Bar group never spills onto adjacent occupied stools).
 */
export function buildCounterBarDirtyStoolClutter3D(
  mats: World1UnlitMaterialPool,
  sharedGeos: TableBodySharedGeos
): THREE.Group {
  const dirtyGroup = new THREE.Group();
  dirtyGroup.position.y = TABLE_3D_TOP_Y + 0.6;

  const dirtyPlateRimMat = mats.getSolid('#CBD5E1');
  const dirtyPlateWellMat = mats.getSolid('#F1F5F9');
  const sauceBrownMat = mats.getSolid('#92400E');
  const sauceRedMat = mats.getSolid('#B91C1C');
  const napkinMat = mats.getSolid('#EFE4D2');
  const coffeeRingMat = mats.getSolid('#78350F');
  const mugMat = mats.getSolid('#FEF3C7');
  const cutleryMat = mats.getSolid('#94A3B8');

  const plate = new THREE.Group();
  plate.position.set(-7, 1.4, 1);
  plate.add(new THREE.Mesh(sharedGeos.plateGeo, dirtyPlateRimMat));
  const well = new THREE.Mesh(sharedGeos.plateWellGeo, dirtyPlateWellMat);
  well.position.y = 1.3;
  plate.add(well);
  const smear = new THREE.Mesh(sharedGeos.smearGeo, sauceRedMat);
  smear.scale.set(1.25, 1, 0.85);
  smear.position.set(-1.5, 2.0, 0.8);
  plate.add(smear);
  dirtyGroup.add(plate);

  const fork = new THREE.Mesh(sharedGeos.cutleryGeo, cutleryMat);
  fork.position.set(-5, 3.8, 1.5);
  fork.rotation.y = 0.45;
  dirtyGroup.add(fork);

  const napkin = new THREE.Mesh(sharedGeos.napkinGeo, napkinMat);
  napkin.scale.set(0.8, 1, 0.8);
  napkin.position.set(11, 0.4, 5);
  napkin.rotation.y = -0.3;
  dirtyGroup.add(napkin);

  const mug = new THREE.Mesh(sharedGeos.mugGeo, mugMat);
  mug.position.set(14, 4.2, -5);
  dirtyGroup.add(mug);
  const coffeeTop = new THREE.Mesh(sharedGeos.smearGeo, coffeeRingMat);
  coffeeTop.scale.set(1.0, 1, 1.0);
  coffeeTop.position.set(14, 8.1, -5);
  dirtyGroup.add(coffeeTop);

  const sauceDot = new THREE.Mesh(sharedGeos.smearGeo, sauceBrownMat);
  sauceDot.scale.set(0.65, 1, 0.65);
  sauceDot.position.set(-10, 3.6, -2);
  dirtyGroup.add(sauceDot);

  dirtyGroup.visible = false;
  return dirtyGroup;
}
