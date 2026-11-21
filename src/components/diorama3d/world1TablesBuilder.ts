import * as THREE from 'three';
import { BistroColor, TableSlot } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { getSeatOffsetsForCapacity } from '../floor/floorCoords';
import {
  canonToWorld3D,
  CHAIR_3D_SEAT_Y,
  TABLE_3D_TOP_Y,
} from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';
import { createChairDecalPool } from './world1ChairDecals';

export interface World1TablesSyncState {
  slots: TableSlot[];
  isFurnitureUpgraded: boolean;
  selectedSlotIndex: number | null;
  hoveredSlotIndex: number | null;
  elapsedSec: number;
}

export interface World1TablesManagerHandle {
  group: THREE.Group;
  sync: (state: World1TablesSyncState) => void;
  dispose: () => void;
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
  candleGroup: THREE.Group;
  candleFlame: THREE.Mesh;
  dirtyGroup: THREE.Group;
  dishGroups: THREE.Group[];
  disposables: THREE.BufferGeometry[];
}

function getTableDimensions(capacity: number): { tw: number; th: number } {
  if (capacity === 6) return { tw: 152, th: 136 };
  if (capacity >= 4) return { tw: 148, th: 116 };
  return { tw: 130, th: 76 };
}

/**
 * Builds and syncs full-height grounded 3D dining tables (`TABLE_3D_TOP_Y = 34` with 4 sturdy
 * legs, apron skirt, tabletop slab, and inset cloth), cushioned armchairs (`CHAIR_3D_SEAT_Y = 17`)
 * with live streak multiplier (`x2`–`x4`) & geometric suit-emblem decals, centerpieces,
 * candle decor, realistic dirty dishes, and served meal plates across all 17 themes.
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
  const dirtyPlateRimMat = mats.getSolid('#CBD5E1');
  const dirtyPlateWellMat = mats.getSolid('#F1F5F9');
  const sauceBrownMat = mats.getSolid('#92400E');
  const sauceRedMat = mats.getSolid('#B91C1C');
  const napkinMat = mats.getSolid('#EFE4D2');
  const coffeeRingMat = mats.getSolid('#78350F');
  const mugMat = mats.getSolid('#FEF3C7');
  const cutleryMat = mats.getSolid('#94A3B8');
  const foodWarmMat = mats.getSolid('#F59E0B');
  const foodHerbMat = mats.getSolid('#22C55E');
  const flameGlowMat = mats.getAdditive('#FEF08A', 0.55, mats.warmGlowTex);

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  // Shared full-proportion dining table legs & chunky rounded armchair geometries
  const tableLegGeo = trackShared(new THREE.CylinderGeometry(4.6, 3.8, 17, 10));
  const chairFootGeo = trackShared(new THREE.CylinderGeometry(3.2, 2.8, 7.5, 8));
  const chairBaseGeo = trackShared(createRoundedBlockGeo(34, 10, 34, 10));
  const chairSeatTopGeo = trackShared(createRoundedBlockGeo(32, 3.5, 32, 9));
  const chairBackBodyGeo = trackShared(createRoundedBlockGeo(13, 24, 36, 6));
  const chairBackTopGeo = trackShared(createRoundedBlockGeo(13, 5, 36, 6));
  const chairArmGeo = trackShared(createRoundedBlockGeo(24, 8, 7, 3.5));
  const chairShadowGeo = trackShared(new THREE.PlaneGeometry(54, 46));
  const streakDecalGeo = trackShared(new THREE.PlaneGeometry(24, 24));
  const suitTopDecalGeo = trackShared(new THREE.PlaneGeometry(14, 14));
  const suitSideDecalGeo = trackShared(new THREE.PlaneGeometry(17, 17));

  // Shared tabletop detail geometries
  const vaseBaseGeo = trackShared(new THREE.CylinderGeometry(7.5, 6.5, 7, 12));
  const vaseBudGeo = trackShared(new THREE.SphereGeometry(3.2, 8, 6));
  const candleStickGeo = trackShared(new THREE.CylinderGeometry(4.2, 4.8, 14, 10));
  const candleFlameGeo = trackShared(new THREE.SphereGeometry(4, 8, 6));
  const candleHaloGeo = trackShared(new THREE.PlaneGeometry(46, 46));
  const plateGeo = trackShared(new THREE.CylinderGeometry(12.2, 10.6, 2.8, 16));
  const plateWellGeo = trackShared(new THREE.CylinderGeometry(8.8, 8.2, 1.2, 14));
  const smearGeo = trackShared(new THREE.CylinderGeometry(3.6, 3.2, 0.8, 10));
  const cutleryGeo = trackShared(new THREE.BoxGeometry(14, 1.1, 2.2));
  const napkinGeo = trackShared(createRoundedBlockGeo(18, 2.4, 15, 4));
  const mugGeo = trackShared(new THREE.CylinderGeometry(5.5, 4.8, 8, 12));
  const coffeeRingGeo = trackShared(new THREE.TorusGeometry(6.8, 1.1, 6, 16));
  const mealMoundGeo = trackShared(new THREE.SphereGeometry(6.8, 10, 8));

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
    const trackLocal = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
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

    // 2. Full-height sturdy dining table: 4 visible legs + apron skirt + tabletop slab (top Y = 34)
    const legOffX = tw * 0.5 - 16;
    const legOffZ = th * 0.5 - 14;
    [
      [-legOffX, -legOffZ],
      [legOffX, -legOffZ],
      [-legOffX, legOffZ],
      [legOffX, legOffZ],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tableLegGeo, chairLegMat);
      leg.position.set(lx, 8.5, lz);
      root.add(leg);
    });

    const skirt = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(tw, 13, th, 18)),
      tableSideMat
    );
    skirt.position.y = 14.5;
    root.add(skirt);

    const topSlab = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(tw, 4.5, th, 18)),
      tableTopMat
    );
    topSlab.position.y = 26.8;
    root.add(topSlab);

    // 3. Rounded inset cream tablecloth (clothShadow -> clothTop -> clothInner, top Y = 34.0)
    const clothW = tw - 16;
    const clothH = th - 14;
    const clothShadow = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(clothW, 2.4, clothH, 13)),
      clothShadowMat
    );
    clothShadow.position.y = 30.2;
    root.add(clothShadow);

    const clothTop = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(clothW - 4, 2.0, clothH - 4, 12)),
      clothTopMat
    );
    clothTop.position.y = 31.8;
    root.add(clothTop);

    const clothInner = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(clothW - 14, 1.0, clothH - 14, 9)),
      clothInnerMat
    );
    clothInner.position.y = 33.2;
    root.add(clothInner);

    if (isFurnitureUpgraded) {
      const trim = new THREE.Mesh(
        trackLocal(createRoundedBlockGeo(clothW + 3, 1.6, clothH + 3, 14)),
        goldMat
      );
      trim.position.y = 31.1;
      root.add(trim);
    }

    // 4. Empty Table Runner + Terracotta Bud Vase Centerpiece
    const centerpieceGroup = new THREE.Group();
    centerpieceGroup.position.y = TABLE_3D_TOP_Y + 0.5;
    const runner = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(22, 1.2, Math.max(24, th - 26), 4)),
      runnerMat
    );
    centerpieceGroup.add(runner);
    const vaseBase = new THREE.Mesh(vaseBaseGeo, potDarkMat);
    vaseBase.position.y = 3.5;
    centerpieceGroup.add(vaseBase);
    const vaseRim = new THREE.Mesh(vaseBaseGeo, potRimMat);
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

    // 5. Stylist Candle Centerpiece (when table is decorated)
    const candleGroup = new THREE.Group();
    candleGroup.position.y = TABLE_3D_TOP_Y + 0.7;
    const holder = new THREE.Mesh(vaseBaseGeo, goldMat);
    holder.scale.set(1.1, 0.4, 1.1);
    holder.position.y = 1.6;
    candleGroup.add(holder);
    const stick = new THREE.Mesh(candleStickGeo, creamMat);
    stick.position.y = 8.5;
    candleGroup.add(stick);
    const candleFlame = new THREE.Mesh(candleFlameGeo, goldMat);
    candleFlame.position.y = 17.5;
    candleGroup.add(candleFlame);
    const flameHalo = new THREE.Mesh(candleHaloGeo, flameGlowMat);
    flameHalo.rotation.x = -Math.PI / 2;
    flameHalo.position.y = 17.5;
    candleGroup.add(flameHalo);
    candleGroup.visible = false;
    root.add(candleGroup);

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

    // 7. Full-Height Grounded Cushioned Armchairs (seat Y = CHAIR_3D_SEAT_Y = 17) + Decals
    const seats = getSeatOffsetsForCapacity(slot.capacity);
    const chairNodes: TableVisualBundle['chairNodes'] = [];
    const dishGroups: THREE.Group[] = [];

    seats.forEach((seat, sIdx) => {
      const seatColor = slot.seatColors[sIdx] ?? null;
      const seatStreak = slot.seatStreaks?.[sIdx] ?? 0;
      const cMats = getChairMaterials(seatColor);
      const isLeft = seat.side === 'left';
      const dir = isLeft ? -1 : 1;

      const cGrp = new THREE.Group();
      // Grounded at exact canonical seat offset with ZERO fake Z-shift
      cGrp.position.set(seat.x, 0, seat.y);

      const cShadow = new THREE.Mesh(chairShadowGeo, shadowMat);
      cShadow.rotation.x = -Math.PI / 2;
      cShadow.position.set(dir * -2, 0.7, 5);
      cGrp.add(cShadow);

      [
        [-10, -10],
        [10, -10],
        [-10, 10],
        [10, 10],
      ].forEach(([fx, fz]) => {
        const leg = new THREE.Mesh(chairFootGeo, chairLegMat);
        leg.position.set(fx, 3.75, fz);
        cGrp.add(leg);
      });

      const cushionFrontMesh = new THREE.Mesh(chairBaseGeo, cMats.front);
      cushionFrontMesh.position.y = CHAIR_3D_SEAT_Y - 10.5;
      cGrp.add(cushionFrontMesh);

      const cushionTopMesh = new THREE.Mesh(chairSeatTopGeo, cMats.top);
      cushionTopMesh.position.y = CHAIR_3D_SEAT_Y - 1.5;
      cGrp.add(cushionTopMesh);

      const armMeshes: THREE.Mesh[] = [];
      ([-13, 13] as const).forEach((az) => {
        const arm = new THREE.Mesh(chairArmGeo, cMats.front);
        arm.position.set(dir * 3, CHAIR_3D_SEAT_Y + 0.5, az);
        cGrp.add(arm);
        armMeshes.push(arm);
      });

      const backRestMesh = new THREE.Mesh(chairBackBodyGeo, cMats.shadow);
      backRestMesh.position.set(dir * 14, 7.5, 0);
      cGrp.add(backRestMesh);

      const backTopMesh = new THREE.Mesh(chairBackTopGeo, cMats.highlight);
      backTopMesh.position.set(dir * 14, 31.2, 0);
      cGrp.add(backTopMesh);

      // Chair Streak Multiplier Decal (`x2`..`x4`) on seat cushion
      const streakMesh = new THREE.Mesh(streakDecalGeo, creamMat);
      streakMesh.rotation.x = -Math.PI / 2;
      streakMesh.position.set(dir * -2, CHAIR_3D_SEAT_Y + 2.35, 0);
      streakMesh.visible = false;
      cGrp.add(streakMesh);

      // Chair Suit Emblem Decal on top crest & outer backrest face
      const suitTopMesh = new THREE.Mesh(suitTopDecalGeo, creamMat);
      suitTopMesh.rotation.x = -Math.PI / 2;
      suitTopMesh.position.set(dir * 14, 36.45, 0);
      suitTopMesh.visible = false;
      cGrp.add(suitTopMesh);

      const suitSideMesh = new THREE.Mesh(suitSideDecalGeo, creamMat);
      suitSideMesh.rotation.y = dir * (Math.PI / 2);
      suitSideMesh.position.set(dir * 20.85, 22, 0);
      suitSideMesh.visible = false;
      cGrp.add(suitSideMesh);

      root.add(cGrp);
      const node: TableVisualBundle['chairNodes'][number] = {
        seatColor,
        seatStreak,
        cushionTopMesh,
        cushionFrontMesh,
        backRestMesh,
        backTopMesh,
        armMeshes,
        streakMesh,
        suitTopMesh,
        suitSideMesh,
      };
      applyChairDecals(node, seatColor, seatStreak);
      chairNodes.push(node);

      // Served 3D dish positioned right in front of each seated guest on the tabletop
      const dGrp = new THREE.Group();
      dGrp.position.set(seat.dishX, TABLE_3D_TOP_Y + 0.7, seat.dishY);
      dGrp.add(new THREE.Mesh(plateGeo, creamMat));
      const plateInner = new THREE.Mesh(plateGeo, plateRimMat);
      plateInner.scale.set(0.84, 0.5, 0.84);
      plateInner.position.y = 1.5;
      dGrp.add(plateInner);
      const entree = new THREE.Mesh(mealMoundGeo, foodWarmMat);
      entree.scale.set(1.15, 0.65, 1.0);
      entree.position.set(-1.5, 3.6, 0);
      dGrp.add(entree);
      const garnish = new THREE.Mesh(vaseBudGeo, foodHerbMat);
      garnish.position.set(4, 5.0, -1);
      dGrp.add(garnish);
      dGrp.visible = false;
      root.add(dGrp);
      dishGroups.push(dGrp);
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
      candleGroup,
      candleFlame,
      dirtyGroup,
      dishGroups,
      disposables,
    };
  };

  const removeBundle = (slotIndex: number) => {
    const b = bundles.get(slotIndex);
    if (!b) return;
    group.remove(b.root);
    b.disposables.forEach((g) => g.dispose());
    bundles.delete(slotIndex);
  };

  const sync = ({ slots, isFurnitureUpgraded, elapsedSec }: World1TablesSyncState) => {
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

      const [wx, , wz] = canonToWorld3D(slot.x, slot.y, 0);
      bundle.root.position.set(wx, 0, wz);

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
      const isDecorated = Boolean(slot.isDecorated);
      bundle.centerpieceGroup.visible = isEmpty && !isDecorated;
      bundle.candleGroup.visible = isDecorated && !isDirty;
      if (bundle.candleGroup.visible) {
        const flicker = 0.92 + Math.sin(elapsedSec * 9.5 + slot.slotIndex) * 0.14;
        bundle.candleFlame.scale.set(flicker, 1.15 * flicker, flicker);
      }
      bundle.dirtyGroup.visible = isDirty;

      const party = slot.party;
      const showDishes = Boolean(
        party &&
          (party.phase === 'EATING' ||
            party.phase === 'EATING_DESSERT' ||
            (party.tapasEatTimerSec && party.tapasEatTimerSec > 0))
      );
      bundle.dishGroups.forEach((dGrp, sIdx) => {
        const hasGuest = Boolean(
          party && (party.seatedSlots ? party.seatedSlots[sIdx] : sIdx < party.size)
        );
        dGrp.visible = showDishes && hasGuest;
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
