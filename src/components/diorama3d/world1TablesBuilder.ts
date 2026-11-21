import * as THREE from 'three';
import { BistroColor, TableSlot } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { getSeatOffsetsForCapacity } from '../floor/floorCoords';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import {
  canonToWorld3D,
  CHAIR_3D_SEAT_Y,
  TABLE_3D_SKIRT_BOTTOM_Y,
  TABLE_3D_TOP_Y,
} from './world1CameraMath';
import {
  createBorderRimGeo,
  createOctagonBlockGeo,
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import { createChairDecalPool } from './world1ChairDecals';
import {
  buildWorldChair3D,
  buildWorldStylistMakeover3D,
  getWorldTableShapeSpec,
  WorldChairSharedGeos,
} from './world1FurnitureStyles';
import { createFloorOutline, FloorOutlineHandle } from './world1FloorOutline';

export interface TableDropHighlightInfo {
  activeDragType: 'PARTY' | 'DRINK' | 'DESSERT' | 'TAPAS' | 'STYLIST' | 'TRAY' | null;
  dragPartySize: number;
  dragTraySlotIndex: number | null;
  isTrayForPackaging: boolean;
  isDrinkArmed: boolean;
  isDessertArmed: boolean;
  isTapasArmed: boolean;
  isStylistArmed: boolean;
  serverCarryingDessert: boolean;
  serverCarryingTapas: boolean;
  heldTraySlotIndices: number[];
  selectedTraySlotIndex: number | null;
  isStartingPeriod: boolean;
  tableEditorMode: boolean;
}

export interface World1TablesSyncState {
  slots: TableSlot[];
  isFurnitureUpgraded: boolean;
  forceStylizedTables?: boolean;
  selectedSlotIndex: number | null;
  hoveredSlotIndex: number | null;
  elapsedSec: number;
  topology?: FloorTopologyContext;
  dropHighlight?: TableDropHighlightInfo;
}

export interface World1TablesManagerHandle {
  group: THREE.Group;
  sync: (state: World1TablesSyncState) => void;
  dispose: () => void;
}

interface DishVisualEntry {
  root: THREE.Group;
  ringMat: THREE.ShaderMaterial;
  mealGroup: THREE.Group;
  mealFoodCluster: THREE.Group;
  mealCrumbsGroup: THREE.Group;
  coffeeGroup: THREE.Group;
  coffeeLiquidGroup: THREE.Group;
  dessertGroup: THREE.Group;
  dessertTartCluster: THREE.Group;
  dessertFinishGroup: THREE.Group;
  tapasGroup: THREE.Group;
  tapasCubes: THREE.Mesh[];
  tapasSkewer: THREE.Group;
  steamGroup: THREE.Group;
  steamPuffs: [THREE.Mesh, THREE.Mesh];
}

interface TableVisualBundle {
  key: string;
  root: THREE.Group;
  chairNodes: Array<{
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
  }>;
  centerpieceGroup: THREE.Group;
  stylistGroup: THREE.Group;
  stylistFlameMeshes: THREE.Mesh[];
  dirtyGroup: THREE.Group;
  dishEntries: DishVisualEntry[];
  dropOutline: FloorOutlineHandle;
  disposables: THREE.BufferGeometry[];
  localMats: THREE.Material[];
}

const PROGRESS_RING_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const PROGRESS_RING_FRAG = `
uniform float uProgress;
uniform vec3 uTrackColor;
uniform float uTrackOpacity;
uniform vec3 uArcColor;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float r0 = 0.78;
  float hw = 0.072;
  float aa = max(fwidth(r), 0.015);
  float trackAlpha = (1.0 - smoothstep(hw - aa, hw + aa, abs(r - r0))) * uTrackOpacity;

  float rem = clamp(1.0 - uProgress, 0.0, 1.0);
  float arcAlpha = 0.0;
  if (rem > 0.002) {
    float cwAngle = atan(p.x, p.y);
    float frac = mod(cwAngle + 6.28318530718, 6.28318530718) / 6.28318530718;
    float ringMask = 1.0 - smoothstep(hw + 0.008 - aa, hw + 0.008 + aa, abs(r - r0));
    if (rem >= 0.998) {
      arcAlpha = ringMask;
    } else {
      float angAa = aa / max(r0, 0.1) / 6.28318530718;
      float sweepMask = 1.0 - smoothstep(rem - angAa, rem + angAa, frac);
      vec2 capStart = vec2(0.0, r0);
      float endRad = rem * 6.28318530718;
      vec2 capEnd = vec2(sin(endRad) * r0, cos(endRad) * r0);
      float dCaps = min(length(p - capStart), length(p - capEnd)) - (hw + 0.008);
      float capMask = 1.0 - smoothstep(-aa, aa, dCaps);
      arcAlpha = max(ringMask * sweepMask, capMask);
    }
  }

  float outAlpha = max(trackAlpha, arcAlpha);
  if (outAlpha <= 0.004) discard;
  vec3 trackPremul = uTrackColor * trackAlpha;
  vec3 outPremul = mix(trackPremul, uArcColor, arcAlpha);
  gl_FragColor = vec4(outPremul / outAlpha, outAlpha);
  #include <colorspace_fragment>
}
`;

const MAIN_TRACK_COLOR = new THREE.Color('#E5DAC8');
const MAIN_ARC_COLOR = new THREE.Color('#2E9E6B');
const DESSERT_TRACK_COLOR = new THREE.Color('#FBCFE8');
const DESSERT_ARC_COLOR = new THREE.Color('#EC4899');
const TAPAS_TRACK_COLOR = new THREE.Color('#FED7AA');
const TAPAS_ARC_COLOR = new THREE.Color('#EA580C');

function getTableDimensions(capacity: number): { tw: number; th: number } {
  if (capacity === 6) return { tw: 152, th: 136 };
  if (capacity >= 4) return { tw: 148, th: 116 };
  return { tw: 130, th: 76 };
}

/**
 * Builds and syncs 2x-tall grounded 3D dining tables (`TABLE_3D_TOP_Y = 80` with 4 sturdy
 * visible legs, deep beveled apron skirt, tabletop slab, and inset cloth),
 * cushioned armchairs (`CHAIR_3D_SEAT_Y = 34`) with live streak multiplier (`x2`–`x4`) & suit-emblem
 * decals, centerpieces, candle decor, realistic dirty dishes, and animated eating-progress plates.
 */
export function buildWorld1TablesManager(
  mats: World1UnlitMaterialPool,
  theme: Diorama2DThemeSpec = getDioramaThemeForWorld(1),
  maxAnisotropy = 4
): World1TablesManagerHandle {
  const { worldTheme } = theme;
  const group = new THREE.Group();
  group.name = `tables_group_${theme.id}`;

  const decalPool = createChairDecalPool(maxAnisotropy);
  const sharedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackShared = <T extends THREE.BufferGeometry>(g: T): T => {
    sharedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  // Exact theme palette materials
  const tableSideMat = mats.getSolid(worldTheme.tableSide);
  const tableTopMat = mats.getSolid(worldTheme.tableTop);
  const clothShadowMat = mats.getSolid(worldTheme.clothShadow);
  const clothTopMat = mats.getSolid(worldTheme.clothTop);
  const clothInnerMat = mats.getSolid(worldTheme.clothInner);
  const runnerMat = mats.getSolid(worldTheme.runnerColor);
  const chairLegMat = mats.getSolid(worldTheme.chairLeg);
  const potDarkMat = mats.getSolid(worldTheme.potDark);
  const potRimMat = mats.getSolid(worldTheme.potRim);
  const berryAMat = mats.getSolid(worldTheme.berryA);
  const berryBMat = mats.getSolid(worldTheme.berryB);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#F7BA55');
  const plateRimMat = mats.getSolid('#E2E8F0');
  const plateBevelMat = mats.getSolid('#D5C8B2');
  const plateWarmWellMat = mats.getSolid('#F3EBDD');
  const dirtyPlateRimMat = mats.getSolid('#CBD5E1');
  const dirtyPlateWellMat = mats.getSolid('#F1F5F9');
  const sauceBrownMat = mats.getSolid('#92400E');
  const sauceRedMat = mats.getSolid('#B91C1C');
  const napkinMat = mats.getSolid('#EFE4D2');
  const coffeeRingMat = mats.getSolid('#78350F');
  const mugMat = mats.getSolid('#FEF3C7');
  const cutleryMat = mats.getSolid('#94A3B8');
  const foodWarmMat = mats.getSolid('#F29F3D');
  const foodCrustMat = mats.getSolid('#C26D1F');
  const foodTomatoMat = mats.getSolid('#E04D2E');
  const foodHerbMat = mats.getSolid('#59A852');
  const foodButterMat = mats.getSolid('#FDE68A');
  const coffeeDarkMat = mats.getSolid('#6F4E37');
  const coffeeCreamMat = mats.getSolid('#E6CCB2');
  const dessertWellMat = mats.getSolid('#FCE7F3');
  const tartCrustMat = mats.getSolid('#D97706');
  const tartGoldMat = mats.getSolid('#F59E0B');
  const berryRedMat = mats.getSolid('#E11D48');
  const mintLeafMat = mats.getSolid('#16A34A');
  const tapasRimMat = mats.getSolid('#C2410C');
  const tapasOuterMat = mats.getSolid('#7C2D12');
  const tapasWellMat = mats.getSolid('#FFF7ED');
  const tapasYellowMat = mats.getSolid('#FBBF24');
  const oliveGreenMat = mats.getSolid('#65A30D');
  const salsaRedMat = mats.getSolid('#DC2626');
  const steamMat = mats.getSolid('#FFFDF7', 0.78);
  const flameGlowMat = mats.getAdditive('#FEF08A', 0.55, mats.warmGlowTex);

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  // Shared 2x-tall Y dining table legs & chunky rounded armchair geometries (X/Z footprint unchanged)
  const tableLegGeo = trackShared(new THREE.CylinderGeometry(4.8, 4.0, 32, 12));
  const chairFootGeo = trackShared(new THREE.CylinderGeometry(3.2, 2.8, 15, 8));
  const chairBaseGeo = trackShared(createRoundedBlockGeo(34, 20, 34, 10));
  const chairSeatTopGeo = trackShared(createRoundedBlockGeo(32, 7, 32, 9));
  const chairPillBaseGeo = trackShared(createRoundedBlockGeo(34, 20, 34, 15));
  const chairPillSeatTopGeo = trackShared(createRoundedBlockGeo(32, 7, 32, 14));
  const chairBackBodyGeo = trackShared(createRoundedBlockGeo(13, 48, 36, 6));
  const chairBackTopGeo = trackShared(createRoundedBlockGeo(13, 10, 36, 6));
  const chairArmGeo = trackShared(createRoundedBlockGeo(24, 16, 7, 3.5));
  const chairShadowGeo = trackShared(new THREE.PlaneGeometry(54, 46));
  const streakDecalGeo = trackShared(new THREE.PlaneGeometry(24, 24));
  const suitTopDecalGeo = trackShared(new THREE.PlaneGeometry(14, 14));
  const suitSideDecalGeo = trackShared(new THREE.PlaneGeometry(17, 17));
  const chairSharedGeos: WorldChairSharedGeos = {
    chairFootGeo,
    chairBaseGeo,
    chairSeatTopGeo,
    chairPillBaseGeo,
    chairPillSeatTopGeo,
    chairBackBodyGeo,
    chairBackTopGeo,
    chairArmGeo,
    chairShadowGeo,
    streakDecalGeo,
    suitTopDecalGeo,
    suitSideDecalGeo,
  };

  // Shared tabletop detail & eating dish geometries
  const vaseBaseGeo = trackShared(new THREE.CylinderGeometry(7.5, 6.5, 7, 12));
  const vaseBudGeo = trackShared(new THREE.SphereGeometry(3.2, 8, 6));
  const ringPlaneGeo = trackShared(new THREE.PlaneGeometry(40, 40));
  const plateGeo = trackShared(new THREE.CylinderGeometry(12.2, 10.6, 2.4, 16));
  const plateWellGeo = trackShared(new THREE.CylinderGeometry(8.8, 8.2, 1.2, 14));
  const smearGeo = trackShared(new THREE.CylinderGeometry(3.6, 3.2, 0.8, 10));
  const cutleryGeo = trackShared(new THREE.BoxGeometry(14, 1.1, 2.2));
  const napkinGeo = trackShared(createRoundedBlockGeo(18, 2.4, 15, 4));
  const mugGeo = trackShared(new THREE.CylinderGeometry(5.5, 4.8, 8, 12));
  const coffeeRingGeo = trackShared(new THREE.TorusGeometry(6.8, 1.1, 6, 16));
  const mealMoundGeo = trackShared(new THREE.SphereGeometry(6.8, 10, 8));
  const garnishDotGeo = trackShared(new THREE.SphereGeometry(2.1, 8, 6));
  const coffeeDiscGeo = trackShared(new THREE.CylinderGeometry(4.5, 4.5, 0.9, 12));
  const cremaDiscGeo = trackShared(new THREE.CylinderGeometry(2.2, 2.2, 0.9, 10));
  const tartBaseGeo = trackShared(new THREE.CylinderGeometry(6.0, 7.2, 5.2, 12));
  const tartCreamGeo = trackShared(new THREE.CylinderGeometry(5.6, 5.6, 1.5, 12));
  const strawberryGeo = trackShared(new THREE.SphereGeometry(2.5, 8, 6));
  const tapasCubeGeo = trackShared(new THREE.BoxGeometry(4.4, 3.2, 4.0));
  const skewerStickGeo = trackShared(new THREE.CylinderGeometry(0.5, 0.5, 11, 6));
  const steamPuffGeo = trackShared(new THREE.SphereGeometry(1.75, 7, 6));

  const bundles = new Map<number, TableVisualBundle>();

  const getChairMaterials = (seatColor: BistroColor | null) => {
    const colorTheme = seatColor ? BISTRO_COLOR_THEMES[seatColor] : null;
    return {
      top: mats.getSolid(colorTheme ? colorTheme.clothHex : worldTheme.emptyChairTop),
      front: mats.getSolid(colorTheme ? colorTheme.trimHex : worldTheme.emptyChairFront),
      shadow: mats.getSolid(colorTheme ? colorTheme.darkHex : worldTheme.emptyChairShadow),
      highlight: mats.getSolid(colorTheme ? colorTheme.badgeBg : worldTheme.emptyChairHighlight),
    };
  };

  const applyChairDecals = (
    node: TableVisualBundle['chairNodes'][number],
    seatColor: BistroColor | null,
    streak: number
  ) => {
    if (seatColor) {
      const suitMat = decalPool.getSuitMat(seatColor);
      node.suitTopMesh.material = suitMat;
      node.suitSideMesh.material = suitMat;
      node.suitTopMesh.visible = true;
      node.suitSideMesh.visible = true;

      if (streak >= 2) {
        node.streakMesh.material = decalPool.getStreakMat(seatColor, streak);
        node.streakMesh.visible = true;
      } else {
        node.streakMesh.visible = false;
      }
    } else {
      node.suitTopMesh.visible = false;
      node.suitSideMesh.visible = false;
      node.streakMesh.visible = false;
    }
  };

  const buildTableBundle = (slot: TableSlot, isFurnitureUpgraded: boolean): TableVisualBundle => {
    const { tw, th } = getTableDimensions(slot.capacity);
    const disposables: THREE.BufferGeometry[] = [];
    const localMats: THREE.Material[] = [];
    const trackLocal = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackLocalMat = <T extends THREE.Material>(m: T): T => {
      localMats.push(m);
      return m;
    };

    const root = new THREE.Group();
    root.name = `table_3d_${slot.slotIndex}`;

    // 1. Soft floor contact shadow directly under grounded table footprint
    const shadow = new THREE.Mesh(
      trackLocal(new THREE.PlaneGeometry(tw + 38, th + 32)),
      shadowMat
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(4, 0.7, 5);
    root.add(shadow);

    // 1b. Floor-level drop-highlight outline (y = 1.4, occluded by 3D table & chairs above it)
    const dropOutline = createFloorOutline({
      width: tw + 116,
      height: th + 48,
      radius: 32,
      y: 1.4,
      z: 3,
    });
    trackLocal(dropOutline.geo);
    trackLocalMat(dropOutline.mat);
    root.add(dropOutline.mesh);

    const shapeSpec = getWorldTableShapeSpec(theme, isFurnitureUpgraded, th);
    const isAquatic = theme.id === 'underwater';
    const makeTableBlock = (width: number, height: number, depth: number, radius: number) =>
      trackLocal(
        shapeSpec.isOctagon
          ? createOctagonBlockGeo(width, height, depth, radius)
          : createRoundedBlockGeo(width, height, depth, radius)
      );

    // 2. Per-world 2x-tall grounded dining table: world-specific legs + beveled apron skirt + tabletop slab (top Y = 80)
    const legOffX = tw * 0.5 - (shapeSpec.isOctagon ? 24 : 20);
    const legOffZ = th * 0.5 - (shapeSpec.isOctagon ? 12 : 8.5);
    const legCoords: Array<[number, number]> = [
      [-legOffX, -legOffZ],
      [legOffX, -legOffZ],
      [-legOffX, legOffZ],
      [legOffX, legOffZ],
    ];

    if (shapeSpec.legStyle === 'STEEL_SLED') {
      const steelMat = mats.getSolid('#94A3B8');
      const steelLightMat = mats.getSolid('#E2E8F0');
      const sledBarGeo = trackLocal(new THREE.CylinderGeometry(3.4, 3.4, th - 18, 10));
      const postGeo = trackLocal(new THREE.CylinderGeometry(3.6, 3.6, 32, 10));
      ([-legOffX, legOffX] as const).forEach((lx) => {
        const bar = new THREE.Mesh(sledBarGeo, steelLightMat);
        bar.rotation.x = Math.PI / 2;
        bar.position.set(lx, 3.6, 0);
        root.add(bar);
        ([-legOffZ, legOffZ] as const).forEach((lz) => {
          const post = new THREE.Mesh(postGeo, steelMat);
          post.position.set(lx, 17, lz);
          root.add(post);
        });
      });
    } else if (shapeSpec.legStyle === 'SPLAYED_BRASS') {
      const splayedGeo = trackLocal(new THREE.CylinderGeometry(4.4, 2.8, 34, 10));
      const cuffGeo = trackLocal(new THREE.CylinderGeometry(3.2, 2.7, 9, 10));
      const brassMat = mats.getSolid('#FACC15');
      legCoords.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(splayedGeo, chairLegMat);
        leg.position.set(lx, 16, lz);
        leg.rotation.z = lx < 0 ? -0.14 : 0.14;
        leg.rotation.x = lz < 0 ? 0.14 : -0.14;
        root.add(leg);
        const cuff = new THREE.Mesh(cuffGeo, brassMat);
        cuff.position.set(lx * 1.04, 4.5, lz * 1.08);
        cuff.rotation.z = leg.rotation.z;
        cuff.rotation.x = leg.rotation.x;
        root.add(cuff);
      });
    } else {
      const hasCuff = shapeSpec.legStyle === 'GOLD_CUFF' || shapeSpec.legStyle === 'BRASS_TURNED';
      const cuffGeo = hasCuff ? trackLocal(new THREE.CylinderGeometry(5.2, 4.5, 9, 12)) : null;
      const cuffMat =
        shapeSpec.legStyle === 'BRASS_TURNED' ? mats.getSolid('#D4A34A') : mats.getSolid('#FACC15');
      legCoords.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(tableLegGeo, chairLegMat);
        leg.position.set(lx, 16, lz);
        root.add(leg);
        if (cuffGeo) {
          const cuff = new THREE.Mesh(cuffGeo, cuffMat);
          cuff.position.set(lx, 4.5, lz);
          root.add(cuff);
        }
      });
    }

    const skirtLip = new THREE.Mesh(
      makeTableBlock(tw - 2, 8.0, th - 2, Math.max(8, shapeSpec.tableRx - 1)),
      chairLegMat
    );
    skirtLip.position.y = TABLE_3D_SKIRT_BOTTOM_Y;
    root.add(skirtLip);

    const skirt = new THREE.Mesh(
      makeTableBlock(tw, 43.0, th, shapeSpec.tableRx),
      isAquatic ? mats.getSolid('#133C8A') : tableSideMat
    );
    skirt.position.y = 24.0;
    root.add(skirt);

    const topSlab = new THREE.Mesh(
      makeTableBlock(tw, 10.4, th, shapeSpec.tableRx),
      isAquatic ? mats.getSolid('#1D54B5') : tableTopMat
    );
    topSlab.position.y = 65.0;
    root.add(topSlab);

    // 3. Rounded / Octagonal / Pill Inset Tablecloth (top Y = 80.0)
    const clothW = isAquatic ? tw - 4 : tw - 16;
    const clothH = isAquatic ? th - 4 : th - 14;
    const clothShadow = new THREE.Mesh(
      makeTableBlock(clothW, 5.2, clothH, shapeSpec.clothRx),
      isAquatic ? mats.getSolid('#174296') : clothShadowMat
    );
    clothShadow.position.y = 72.4;
    root.add(clothShadow);

    const clothTop = new THREE.Mesh(
      makeTableBlock(clothW - 4, 4.0, clothH - 4, Math.max(5, shapeSpec.clothRx - 1)),
      isAquatic ? mats.getSolid('#215AC2') : clothTopMat
    );
    clothTop.position.y = 75.6;
    root.add(clothTop);

    const clothInner = new THREE.Mesh(
      makeTableBlock(clothW - 14, 2.0, clothH - 14, Math.max(4, shapeSpec.clothRx - 4)),
      isAquatic ? mats.getSolid('#2B68D6') : clothInnerMat
    );
    clothInner.position.y = 78.4;
    root.add(clothInner);

    // Aquatic royal-blue scalloped skirt tassels + overhanging crisp white runner (image_4bc7625a inspiration)
    if (isAquatic) {
      const aqGoldMat = mats.getSolid('#F7BA55');
      const aqWhiteMat = mats.getSolid('#F8FAFC');
      const aqRunner = new THREE.Mesh(
        trackLocal(createRoundedBlockGeo(28, 1.5, th + 2, 3)),
        aqWhiteMat
      );
      aqRunner.position.y = 79.4;
      root.add(aqRunner);
      const aqRunnerFront = new THREE.Mesh(
        trackLocal(new THREE.BoxGeometry(28, 42, 2.5)),
        aqWhiteMat
      );
      aqRunnerFront.position.set(0, 56, th * 0.5 + 0.8);
      root.add(aqRunnerFront);
      const aqBeadGeo = trackLocal(new THREE.SphereGeometry(3.4, 8, 6));
      const beadCount = Math.max(5, Math.round(tw / 22));
      for (let i = 0; i < beadCount; i++) {
        const bx = -(tw - 22) * 0.5 + (i / (beadCount - 1)) * (tw - 22);
        const bead = new THREE.Mesh(aqBeadGeo, aqGoldMat);
        bead.position.set(bx, 24.5, th * 0.5 + 1.2);
        root.add(bead);
      }
    }

    // World-unique upgraded perimeter inlay trim (matches SVG parity per world)
    if (isFurnitureUpgraded) {
      const borderMat = mats.getSolid(shapeSpec.borderHex);
      const trimRim = new THREE.Mesh(
        trackLocal(
          createBorderRimGeo(
            clothW + 2,
            2.4,
            clothH + 2,
            shapeSpec.clothRx + 1,
            3.6,
            shapeSpec.isOctagon
          )
        ),
        borderMat
      );
      trimRim.position.y = 78.4;
      root.add(trimRim);
    }

    // 4. Empty Table Runner + Terracotta Bud Vase Centerpiece
    const centerpieceGroup = new THREE.Group();
    centerpieceGroup.position.y = TABLE_3D_TOP_Y + 0.5;
    if (!isAquatic) {
      const runner = new THREE.Mesh(
        trackLocal(createRoundedBlockGeo(22, 1.2, Math.max(24, th - 26), 4)),
        runnerMat
      );
      centerpieceGroup.add(runner);
    }
    const vaseBase = new THREE.Mesh(vaseBaseGeo, isAquatic ? goldMat : potDarkMat);
    vaseBase.position.y = 3.5;
    centerpieceGroup.add(vaseBase);
    const vaseRim = new THREE.Mesh(vaseBaseGeo, isAquatic ? creamMat : potRimMat);
    vaseRim.scale.set(1.06, 0.35, 1.06);
    vaseRim.position.y = 7.2;
    centerpieceGroup.add(vaseRim);
    const budA = new THREE.Mesh(vaseBudGeo, berryAMat);
    budA.position.set(-3, 9.6, -2);
    centerpieceGroup.add(budA);
    const budB = new THREE.Mesh(vaseBudGeo, berryBMat);
    budB.position.set(3, 9.2, 1);
    centerpieceGroup.add(budB);
    root.add(centerpieceGroup);

    // 5. Full Luxury Bistro Stylist Table Makeover (draped cloth + pleats + tassels + world centerpiece)
    const stylistBuild = buildWorldStylistMakeover3D({
      tw,
      th,
      theme,
      shapeSpec,
      mats,
      flameGlowMat,
      trackLocal,
    });
    const stylistGroup = stylistBuild.group;
    stylistGroup.visible = false;
    root.add(stylistGroup);

    // 6. Realistic Dirty Table Clutter Group
    const dirtyGroup = new THREE.Group();
    dirtyGroup.position.y = TABLE_3D_TOP_Y + 0.6;

    const addDirtyPlate = (
      px: number,
      py: number,
      pz: number,
      tiltZ: number,
      sauceMat: THREE.Material
    ) => {
      const pGrp = new THREE.Group();
      pGrp.position.set(px, py, pz);
      pGrp.rotation.z = tiltZ;
      const rim = new THREE.Mesh(plateGeo, dirtyPlateRimMat);
      pGrp.add(rim);
      const well = new THREE.Mesh(plateWellGeo, dirtyPlateWellMat);
      well.position.y = 1.3;
      pGrp.add(well);
      const smear1 = new THREE.Mesh(smearGeo, sauceMat);
      smear1.scale.set(1.3, 1, 0.85);
      smear1.position.set(-2.2, 2.0, 1.1);
      pGrp.add(smear1);
      const smear2 = new THREE.Mesh(smearGeo, sauceBrownMat);
      smear2.scale.set(0.7, 1, 0.7);
      smear2.position.set(3.2, 2.0, -1.8);
      pGrp.add(smear2);
      dirtyGroup.add(pGrp);
    };

    addDirtyPlate(-24, 1.4, -7, 0, sauceRedMat);
    addDirtyPlate(-21, 4.1, -5, 0.08, sauceBrownMat);
    addDirtyPlate(22, 1.4, 7, 0, sauceBrownMat);

    const fork = new THREE.Mesh(cutleryGeo, cutleryMat);
    fork.position.set(20, 4.1, 6);
    fork.rotation.y = 0.52;
    dirtyGroup.add(fork);
    const knife = new THREE.Mesh(cutleryGeo, cutleryMat);
    knife.position.set(24, 4.4, 8);
    knife.rotation.y = -0.78;
    dirtyGroup.add(knife);

    const napkin = new THREE.Mesh(napkinGeo, napkinMat);
    napkin.position.set(-5, 0.4, 13);
    napkin.rotation.y = 0.34;
    dirtyGroup.add(napkin);

    const ring = new THREE.Mesh(coffeeRingGeo, coffeeRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(8, 0.6, -12);
    dirtyGroup.add(ring);
    const mug = new THREE.Mesh(mugGeo, mugMat);
    mug.position.set(14, 4.2, -13);
    dirtyGroup.add(mug);
    const coffeeTop = new THREE.Mesh(smearGeo, coffeeRingMat);
    coffeeTop.scale.set(1.05, 1, 1.05);
    coffeeTop.position.set(14, 8.1, -13);
    dirtyGroup.add(coffeeTop);

    dirtyGroup.visible = false;
    root.add(dirtyGroup);

    // 7. 2x-Tall Grounded Cushioned Armchairs (seat Y = CHAIR_3D_SEAT_Y = 34) + Decals
    const seats = getSeatOffsetsForCapacity(slot.capacity);
    const chairNodes: TableVisualBundle['chairNodes'] = [];
    const dishEntries: DishVisualEntry[] = [];

    seats.forEach((seat, sIdx) => {
      const seatColor = slot.seatColors[sIdx] ?? null;
      const seatStreak = slot.seatStreaks?.[sIdx] ?? 0;
      const cMats = getChairMaterials(seatColor);
      const isLeft = seat.side === 'left';
      const dir: -1 | 1 = isLeft ? -1 : 1;

      const chairBuilt = buildWorldChair3D({
        dir,
        theme,
        isFurnitureUpgraded,
        mats,
        shadowMat,
        cMats,
        shared: chairSharedGeos,
        trackLocal,
      });
      chairBuilt.group.position.set(seat.x, 0, seat.y);
      root.add(chairBuilt.group);

      const node: TableVisualBundle['chairNodes'][number] = {
        seatColor,
        seatStreak,
        cushionTopMesh: chairBuilt.cushionTopMesh,
        cushionFrontMesh: chairBuilt.cushionFrontMesh,
        backRestMesh: chairBuilt.backRestMesh,
        backTopMesh: chairBuilt.backTopMesh,
        armMeshes: chairBuilt.armMeshes,
        streakMesh: chairBuilt.streakMesh,
        suitTopMesh: chairBuilt.suitTopMesh,
        suitSideMesh: chairBuilt.suitSideMesh,
      };
      applyChairDecals(node, seatColor, seatStreak);
      chairNodes.push(node);

      // Served 3D dish + circular eating progress ring + staged food + steam wisps
      const dGrp = new THREE.Group();
      dGrp.position.set(seat.dishX, TABLE_3D_TOP_Y + 0.5, seat.dishY);

      const ringMat = trackLocalMat(
        new THREE.ShaderMaterial({
          vertexShader: PROGRESS_RING_VERT,
          fragmentShader: PROGRESS_RING_FRAG,
          uniforms: {
            uProgress: { value: 0 },
            uTrackColor: { value: MAIN_TRACK_COLOR.clone() },
            uTrackOpacity: { value: 0.65 },
            uArcColor: { value: MAIN_ARC_COLOR.clone() },
          },
          transparent: true,
          depthWrite: false,
        })
      );
      const ringMesh = new THREE.Mesh(ringPlaneGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.25;
      dGrp.add(ringMesh);

      // A. Main Plated Entree Group
      const mealGroup = new THREE.Group();
      const mShadowPlate = new THREE.Mesh(plateGeo, plateBevelMat);
      mShadowPlate.scale.set(1.02, 0.65, 1.02);
      mShadowPlate.position.y = 0.7;
      mealGroup.add(mShadowPlate);
      const mPlate = new THREE.Mesh(plateGeo, creamMat);
      mPlate.position.y = 1.3;
      mealGroup.add(mPlate);
      const mWell = new THREE.Mesh(plateWellGeo, plateWarmWellMat);
      mWell.position.y = 2.1;
      mealGroup.add(mWell);

      const mealFoodCluster = new THREE.Group();
      const entreeCrust = new THREE.Mesh(mealMoundGeo, foodCrustMat);
      entreeCrust.scale.set(1.12, 0.52, 0.92);
      entreeCrust.position.set(0, 3.0, 0.5);
      mealFoodCluster.add(entreeCrust);
      const entreeBody = new THREE.Mesh(mealMoundGeo, foodWarmMat);
      entreeBody.scale.set(1.08, 0.55, 0.88);
      entreeBody.position.set(0, 3.6, 0);
      mealFoodCluster.add(entreeBody);
      const tomato = new THREE.Mesh(garnishDotGeo, foodTomatoMat);
      tomato.scale.set(0.95, 0.7, 0.95);
      tomato.position.set(-2.5, 5.2, -1.2);
      mealFoodCluster.add(tomato);
      const herb = new THREE.Mesh(garnishDotGeo, foodHerbMat);
      herb.scale.set(0.85, 0.65, 0.85);
      herb.position.set(2.8, 5.1, 0.2);
      mealFoodCluster.add(herb);
      const butter = new THREE.Mesh(garnishDotGeo, foodButterMat);
      butter.scale.set(0.65, 0.55, 0.65);
      butter.position.set(0.2, 5.4, 2.0);
      mealFoodCluster.add(butter);
      mealGroup.add(mealFoodCluster);

      const mealCrumbsGroup = new THREE.Group();
      const c1 = new THREE.Mesh(garnishDotGeo, foodCrustMat);
      c1.scale.set(0.42, 0.35, 0.42);
      c1.position.set(-2.5, 2.8, -1.2);
      mealCrumbsGroup.add(c1);
      const c2 = new THREE.Mesh(garnishDotGeo, sauceBrownMat);
      c2.scale.set(0.38, 0.32, 0.38);
      c2.position.set(2.8, 2.8, 1.4);
      mealCrumbsGroup.add(c2);
      const mealFork = new THREE.Mesh(cutleryGeo, cutleryMat);
      mealFork.scale.set(0.92, 0.85, 0.85);
      mealFork.position.set(0, 3.2, 0);
      mealFork.rotation.y = 0.62;
      mealCrumbsGroup.add(mealFork);
      mealCrumbsGroup.visible = false;
      mealGroup.add(mealCrumbsGroup);
      dGrp.add(mealGroup);

      // B. Coffee / Drink Mug Variant (dishSeed % 3 === 0)
      const coffeeGroup = new THREE.Group();
      const cSaucer = new THREE.Mesh(plateGeo, creamMat);
      cSaucer.scale.set(0.9, 0.7, 0.9);
      cSaucer.position.y = 0.9;
      coffeeGroup.add(cSaucer);
      const cMug = new THREE.Mesh(mugGeo, creamMat);
      cMug.scale.set(1.05, 0.68, 1.05);
      cMug.position.y = 3.6;
      coffeeGroup.add(cMug);
      const coffeeLiquidGroup = new THREE.Group();
      coffeeLiquidGroup.position.y = 6.2;
      const cLiquid = new THREE.Mesh(coffeeDiscGeo, coffeeDarkMat);
      coffeeLiquidGroup.add(cLiquid);
      const cCrema = new THREE.Mesh(cremaDiscGeo, coffeeCreamMat);
      cCrema.position.set(-0.9, 0.25, -0.8);
      coffeeLiquidGroup.add(cCrema);
      coffeeGroup.add(coffeeLiquidGroup);
      coffeeGroup.visible = false;
      dGrp.add(coffeeGroup);

      // C. Berry Tart Dessert Group (EATING_DESSERT)
      const dessertGroup = new THREE.Group();
      const dSaucer = new THREE.Mesh(plateGeo, creamMat);
      dSaucer.scale.set(0.98, 0.8, 0.98);
      dSaucer.position.y = 1.1;
      dessertGroup.add(dSaucer);
      const dWell = new THREE.Mesh(plateWellGeo, dessertWellMat);
      dWell.position.y = 2.0;
      dessertGroup.add(dWell);
      const dessertTartCluster = new THREE.Group();
      const tartBase = new THREE.Mesh(tartBaseGeo, tartCrustMat);
      tartBase.position.y = 4.6;
      dessertTartCluster.add(tartBase);
      const tartTop = new THREE.Mesh(tartBaseGeo, tartGoldMat);
      tartTop.scale.set(0.9, 0.85, 0.9);
      tartTop.position.y = 5.0;
      dessertTartCluster.add(tartTop);
      const tartCream = new THREE.Mesh(tartCreamGeo, creamMat);
      tartCream.position.y = 7.4;
      dessertTartCluster.add(tartCream);
      const berry = new THREE.Mesh(strawberryGeo, berryRedMat);
      berry.scale.set(0.95, 1.15, 0.95);
      berry.position.set(0, 9.6, 0);
      dessertTartCluster.add(berry);
      const mint = new THREE.Mesh(garnishDotGeo, mintLeafMat);
      mint.scale.set(1.15, 0.45, 0.72);
      mint.position.set(3.2, 9.0, -0.6);
      dessertTartCluster.add(mint);
      dessertGroup.add(dessertTartCluster);
      const dessertFinishGroup = new THREE.Group();
      const dCrumb = new THREE.Mesh(garnishDotGeo, berryRedMat);
      dCrumb.scale.set(0.45, 0.35, 0.45);
      dCrumb.position.set(-1.5, 2.7, 1.0);
      dessertFinishGroup.add(dCrumb);
      const dFork = new THREE.Mesh(cutleryGeo, cutleryMat);
      dFork.scale.set(0.85, 0.8, 0.8);
      dFork.position.set(0.4, 3.0, 0);
      dFork.rotation.y = -0.58;
      dessertFinishGroup.add(dFork);
      dessertFinishGroup.visible = false;
      dessertGroup.add(dessertFinishGroup);
      dessertGroup.visible = false;
      dGrp.add(dessertGroup);

      // D. Savory Tapas Cazuela Group (pre-meal tapasEatTimerSec > 0)
      const tapasGroup = new THREE.Group();
      const tOuter = new THREE.Mesh(plateGeo, tapasOuterMat);
      tOuter.scale.set(1.04, 0.7, 0.9);
      tOuter.position.y = 0.8;
      tapasGroup.add(tOuter);
      const tRim = new THREE.Mesh(plateGeo, tapasRimMat);
      tRim.scale.set(1.02, 0.85, 0.88);
      tRim.position.y = 1.5;
      tapasGroup.add(tRim);
      const tWell = new THREE.Mesh(plateWellGeo, tapasWellMat);
      tWell.scale.set(1.05, 1.0, 0.9);
      tWell.position.y = 2.3;
      tapasGroup.add(tWell);
      const tSalsa = new THREE.Mesh(garnishDotGeo, salsaRedMat);
      tSalsa.scale.set(1.4, 0.3, 0.9);
      tSalsa.position.set(0, 2.9, 0.4);
      tapasGroup.add(tSalsa);

      const tapasCubes: THREE.Mesh[] = [];
      const cubeSpecs: Array<[number, number, THREE.Material]> = [
        [-3.8, -2.0, tartGoldMat],
        [1.4, -2.4, tapasYellowMat],
        [3.6, 1.4, tartCrustMat],
        [-2.2, 2.0, tartGoldMat],
      ];
      cubeSpecs.forEach(([cx, cz, cMat]) => {
        const cube = new THREE.Mesh(tapasCubeGeo, cMat);
        cube.position.set(cx, 4.1, cz);
        tapasGroup.add(cube);
        tapasCubes.push(cube);
      });
      const tapasSkewer = new THREE.Group();
      const stick = new THREE.Mesh(skewerStickGeo, tapasOuterMat);
      stick.rotation.z = Math.PI / 2;
      stick.rotation.y = 0.22;
      stick.position.set(-0.5, 6.2, -1.8);
      tapasSkewer.add(stick);
      const olive = new THREE.Mesh(garnishDotGeo, oliveGreenMat);
      olive.position.set(-1.6, 6.4, -1.6);
      tapasSkewer.add(olive);
      const manchego = new THREE.Mesh(garnishDotGeo, foodButterMat);
      manchego.scale.set(0.85, 0.85, 0.85);
      manchego.position.set(2.2, 6.2, -2.1);
      tapasSkewer.add(manchego);
      tapasGroup.add(tapasSkewer);
      tapasGroup.visible = false;
      dGrp.add(tapasGroup);

      // E. Animated Rising Steam Wisps (stage <= 1 while EATING)
      const steamGroup = new THREE.Group();
      const steamA = new THREE.Mesh(steamPuffGeo, steamMat);
      const steamB = new THREE.Mesh(steamPuffGeo, steamMat);
      steamGroup.add(steamA, steamB);
      steamGroup.visible = false;
      dGrp.add(steamGroup);

      dGrp.visible = false;
      root.add(dGrp);
      dishEntries.push({
        root: dGrp,
        ringMat,
        mealGroup,
        mealFoodCluster,
        mealCrumbsGroup,
        coffeeGroup,
        coffeeLiquidGroup,
        dessertGroup,
        dessertTartCluster,
        dessertFinishGroup,
        tapasGroup,
        tapasCubes,
        tapasSkewer,
        steamGroup,
        steamPuffs: [steamA, steamB],
      });
    });

    // Grounded at exact canonical (wx, 0, wz) — ZERO fake Z-shift!
    const [wx, , wz] = canonToWorld3D(slot.x, slot.y, 0);
    root.position.set(wx, 0, wz);
    group.add(root);

    return {
      key: `${slot.capacity}_${isFurnitureUpgraded ? 1 : 0}`,
      root,
      chairNodes,
      centerpieceGroup,
      stylistGroup,
      stylistFlameMeshes: stylistBuild.flameMeshes,
      dirtyGroup,
      dishEntries,
      dropOutline,
      disposables,
      localMats,
    };
  };

  const removeBundle = (slotIndex: number) => {
    const b = bundles.get(slotIndex);
    if (!b) return;
    group.remove(b.root);
    b.disposables.forEach((g) => g.dispose());
    b.localMats.forEach((m) => m.dispose());
    bundles.delete(slotIndex);
  };

  let lastElapsedSec = 0;

  const sync = ({
    slots,
    isFurnitureUpgraded,
    forceStylizedTables = false,
    selectedSlotIndex,
    hoveredSlotIndex,
    elapsedSec,
    topology,
    dropHighlight,
  }: World1TablesSyncState) => {
    const dt =
      lastElapsedSec > 0
        ? Math.min(0.05, Math.max(0.001, elapsedSec - lastElapsedSec))
        : 0.016;
    lastElapsedSec = elapsedSec;
    const activeIds = new Set<number>();

    slots.forEach((slot) => {
      activeIds.add(slot.slotIndex);
      const desiredKey = `${slot.capacity}_${isFurnitureUpgraded ? 1 : 0}`;
      let bundle = bundles.get(slot.slotIndex);
      if (!bundle || bundle.key !== desiredKey) {
        if (bundle) removeBundle(slot.slotIndex);
        bundle = buildTableBundle(slot, isFurnitureUpgraded);
        bundles.set(slot.slotIndex, bundle);
      }

      const elevY = topology ? getFloorElevationAt(slot.x, slot.y, topology) : 0;
      const [wx, , wz] = canonToWorld3D(slot.x, slot.y, 0);
      bundle.root.position.set(wx, elevY, wz);

      // Sync chair upholstery colors AND streak multiplier / suit emblem decals
      bundle.chairNodes.forEach((node, sIdx) => {
        const nextColor = slot.seatColors[sIdx] ?? null;
        const nextStreak = slot.seatStreaks?.[sIdx] ?? 0;
        if (node.seatColor !== nextColor) {
          node.seatColor = nextColor;
          const cMats = getChairMaterials(nextColor);
          node.cushionTopMesh.material = cMats.top;
          node.cushionFrontMesh.material = cMats.front;
          node.backRestMesh.material = cMats.shadow;
          node.backTopMesh.material = cMats.highlight;
          node.armMeshes.forEach((arm) => {
            arm.material = cMats.front;
          });
          node.seatStreak = nextStreak;
          applyChairDecals(node, nextColor, nextStreak);
        } else if (node.seatStreak !== nextStreak) {
          node.seatStreak = nextStreak;
          applyChairDecals(node, nextColor, nextStreak);
        }
      });

      const isEmpty = slot.state === 'EMPTY';
      const isDirty = slot.state === 'DIRTY';
      const isDecorated = Boolean(slot.isDecorated || forceStylizedTables);
      bundle.centerpieceGroup.visible = isEmpty && !isDecorated;
      bundle.stylistGroup.visible = isDecorated && !isDirty;
      if (bundle.stylistGroup.visible) {
        const flicker = 0.92 + Math.sin(elapsedSec * 9.5 + slot.slotIndex) * 0.14;
        for (let f = 0; f < bundle.stylistFlameMeshes.length; f++) {
          const fm = bundle.stylistFlameMeshes[f];
          fm.scale.set(flicker, 1.12 * flicker, flicker);
        }
      }
      bundle.dirtyGroup.visible = isDirty;

      // Floor-level drop-highlight outline (appear -> middle -> disappear animation)
      const isHovered = hoveredSlotIndex === slot.slotIndex;
      const isSelected = selectedSlotIndex === slot.slotIndex;
      const party = slot.party;
      const dh = dropHighlight;
      const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
      const isFinishingDecor = Boolean(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0);
      const isStarting = Boolean(dh?.isStartingPeriod);
      const isEditor = Boolean(dh?.tableEditorMode);

      const isValidPartyDrop =
        !isStarting &&
        dh?.activeDragType === 'PARTY' &&
        dh.dragPartySize <= slot.capacity &&
        isEmpty &&
        !isSettingUpDecor &&
        !isFinishingDecor;

      const isValidStylistDrop =
        !isStarting &&
        (dh?.activeDragType === 'STYLIST' || dh?.isStylistArmed) &&
        isEmpty &&
        !slot.isDecorated &&
        !isSettingUpDecor &&
        !isFinishingDecor;

      const isInvalidHoverDrop =
        (dh?.activeDragType === 'PARTY' &&
          isHovered &&
          (!isEmpty || isSettingUpDecor || slot.capacity < dh.dragPartySize)) ||
        (dh?.activeDragType === 'STYLIST' &&
          isHovered &&
          (!isEmpty || slot.isDecorated || isSettingUpDecor));

      const isValidDrinkTarget =
        Boolean(dh && (dh.activeDragType === 'DRINK' || dh.isDrinkArmed)) &&
        slot.state === 'OCCUPIED' &&
        party !== null &&
        party.phase !== 'CELEBRATING_PAYMENT';

      const isValidDessertTarget =
        Boolean(dh && (dh.activeDragType === 'DESSERT' || dh.isDessertArmed || dh.serverCarryingDessert)) &&
        slot.state === 'OCCUPIED' &&
        party?.phase === 'WAITING_DESSERT';

      const needsPreMealTapas = Boolean(
        party &&
          party.wantsTapas &&
          !party.tapasServed &&
          (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
          party.orderStatus !== 'SERVED'
      );
      const isValidTapasTarget =
        Boolean(dh && (dh.activeDragType === 'TAPAS' || dh.isTapasArmed || dh.serverCarryingTapas)) &&
        slot.state === 'OCCUPIED' &&
        needsPreMealTapas;

      const isValidTrayDrop = Boolean(
        dh &&
          (dh.heldTraySlotIndices.includes(slot.slotIndex) ||
            (dh.activeDragType === 'TRAY' &&
              !dh.isTrayForPackaging &&
              dh.dragTraySlotIndex === slot.slotIndex) ||
            dh.selectedTraySlotIndex === slot.slotIndex)
      );

      const showDropOutline =
        !isEditor &&
        (isValidPartyDrop ||
          isValidStylistDrop ||
          isInvalidHoverDrop ||
          isValidDrinkTarget ||
          isValidDessertTarget ||
          isValidTapasTarget ||
          isValidTrayDrop ||
          isSelected);

      const fillHex = isInvalidHoverDrop
        ? '#F43F5E'
        : isValidDessertTarget
        ? '#F472B6'
        : isValidTapasTarget
        ? '#FB923C'
        : isValidStylistDrop
        ? '#FBBF24'
        : isValidDrinkTarget
        ? '#38BDF8'
        : isValidTrayDrop || isSelected
        ? '#F7BA55'
        : '#34D399';
      const strokeHex = isInvalidHoverDrop
        ? '#F43F5E'
        : isValidDessertTarget
        ? '#F9A8D4'
        : isValidTapasTarget
        ? '#FDBA74'
        : isValidStylistDrop
        ? '#FDE68A'
        : isValidDrinkTarget
        ? '#7AD0E3'
        : isValidTrayDrop || isSelected
        ? '#FDE68A'
        : '#34D399';

      bundle.dropOutline.update({
        active: showDropOutline,
        dt,
        elapsedSec,
        solid: isHovered || isSelected,
        fillHex,
        strokeHex,
        fillOpacity: isHovered || isSelected ? 0.30 : 0.15,
        strokeWidth: isHovered ? 4.2 : 3.0,
      });
      const isEatingMain = party?.phase === 'EATING';
      const isEatingDessert = party?.phase === 'EATING_DESSERT';
      const isEatingTapas = Boolean(party?.tapasEatTimerSec && party.tapasEatTimerSec > 0);
      const showDishes = Boolean(party && (isEatingMain || isEatingDessert || isEatingTapas));

      const eatProgress =
        party && (isEatingMain || isEatingDessert)
          ? Math.min(
              1,
              Math.max(
                0,
                1 - party.phaseTimerSec / Math.max(0.1, party.phaseTotalSec ?? 6.75)
              )
            )
          : 0;
      const tapasProgress =
        party && isEatingTapas
          ? Math.min(
              1,
              Math.max(
                0,
                1 -
                  (party.tapasEatTimerSec ?? 0) /
                    Math.max(0.1, party.tapasEatTotalSec ?? 2.2)
              )
            )
          : 0;

      const seatedList = party ? party.seatedSlots ?? party.customers : null;

      bundle.dishEntries.forEach((entry, sIdx) => {
        const cust = seatedList ? seatedList[sIdx] : null;
        if (!showDishes || !cust || !party) {
          entry.root.visible = false;
          return;
        }
        entry.root.visible = true;

        const dishMode: 'TAPAS' | 'DESSERT' | 'MAIN' = isEatingTapas
          ? 'TAPAS'
          : isEatingDessert
          ? 'DESSERT'
          : 'MAIN';
        const progress = dishMode === 'TAPAS' ? tapasProgress : eatProgress;
        const stage =
          progress < 0.28 ? 0 : progress < 0.62 ? 1 : progress < 0.88 ? 2 : 3;

        // Sync circular progress ring uniform colors & fill fraction
        entry.ringMat.uniforms.uProgress.value = progress;
        if (dishMode === 'DESSERT') {
          entry.ringMat.uniforms.uTrackColor.value.copy(DESSERT_TRACK_COLOR);
          entry.ringMat.uniforms.uArcColor.value.copy(DESSERT_ARC_COLOR);
          entry.ringMat.uniforms.uTrackOpacity.value = 0.65;
        } else if (dishMode === 'TAPAS') {
          entry.ringMat.uniforms.uTrackColor.value.copy(TAPAS_TRACK_COLOR);
          entry.ringMat.uniforms.uArcColor.value.copy(TAPAS_ARC_COLOR);
          entry.ringMat.uniforms.uTrackOpacity.value = 0.68;
        } else {
          entry.ringMat.uniforms.uTrackColor.value.copy(MAIN_TRACK_COLOR);
          entry.ringMat.uniforms.uArcColor.value.copy(MAIN_ARC_COLOR);
          entry.ringMat.uniforms.uTrackOpacity.value = 0.65;
        }

        const isDrink = (cust.avatarVariant + sIdx) % 3 === 0;
        entry.mealGroup.visible = dishMode === 'MAIN' && !isDrink;
        entry.coffeeGroup.visible = dishMode === 'MAIN' && isDrink;
        entry.dessertGroup.visible = dishMode === 'DESSERT';
        entry.tapasGroup.visible = dishMode === 'TAPAS';

        if (entry.mealGroup.visible) {
          if (stage < 3) {
            entry.mealFoodCluster.visible = true;
            entry.mealCrumbsGroup.visible = false;
            const foodScale = stage === 0 ? 1.0 : stage === 1 ? 0.72 : 0.44;
            entry.mealFoodCluster.scale.set(foodScale, foodScale, foodScale);
            entry.mealFoodCluster.position.set(stage === 1 ? 1.4 : stage === 2 ? 2.4 : 0, 0, 0);
          } else {
            entry.mealFoodCluster.visible = false;
            entry.mealCrumbsGroup.visible = true;
          }
        } else if (entry.coffeeGroup.visible) {
          const drinkScale =
            stage === 0 ? 1.0 : stage === 1 ? 0.74 : stage === 2 ? 0.44 : 0.22;
          entry.coffeeLiquidGroup.scale.set(drinkScale, 1, drinkScale);
          entry.coffeeLiquidGroup.position.y = 6.2 - stage * 0.45;
        } else if (entry.dessertGroup.visible) {
          if (stage < 3) {
            entry.dessertTartCluster.visible = true;
            entry.dessertFinishGroup.visible = false;
            const tartScale = stage === 0 ? 1.0 : stage === 1 ? 0.74 : 0.46;
            entry.dessertTartCluster.scale.set(tartScale, tartScale, tartScale);
          } else {
            entry.dessertTartCluster.visible = false;
            entry.dessertFinishGroup.visible = true;
          }
        } else if (entry.tapasGroup.visible) {
          entry.tapasCubes.forEach((cube, cIdx) => {
            cube.visible = cIdx < 4 - stage;
          });
          entry.tapasSkewer.visible = stage <= 1;
        }

        // Animated rising steam wisps during active eating (stage <= 1)
        const showSteam = dishMode === 'MAIN' && stage <= 1;
        entry.steamGroup.visible = showSteam;
        if (showSteam) {
          const baseScale = stage === 0 ? 1.0 : 0.68;
          entry.steamPuffs.forEach((puff, pIdx) => {
            const cycle = (elapsedSec * 1.15 + sIdx * 0.37 + slot.slotIndex * 0.23 + pIdx * 0.5) % 1;
            const riseY = 7.5 + cycle * 11.0;
            const swayX = (pIdx === 0 ? -2.6 : 2.6) + Math.sin(cycle * Math.PI * 2) * 1.4;
            const s = Math.sin(cycle * Math.PI) * baseScale;
            puff.position.set(swayX, riseY, pIdx === 0 ? -1.5 : 1.0);
            puff.scale.setScalar(Math.max(0.01, s));
          });
        }
      });
    });

    Array.from(bundles.keys()).forEach((id) => {
      if (!activeIds.has(id)) removeBundle(id);
    });
  };

  const dispose = () => {
    Array.from(bundles.keys()).forEach(removeBundle);
    decalPool.dispose();
    sharedGeos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, sync, dispose };
}
