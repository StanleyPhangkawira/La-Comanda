import * as THREE from 'three';
import { BistroColor, TableSlot } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import { getSeatOffsetsForCapacity } from '../floor/floorCoords';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { canonToWorld3D, TABLE_3D_TOP_Y } from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';
import { createChairDecalPool } from './world1ChairDecals';
import {
  buildWorldChair3D,
  buildWorldStylistMakeover3D,
  getWorldTableShapeSpec,
  WorldChairSharedGeos,
} from './world1FurnitureStyles';
import { createFloorOutline, FloorOutlineHandle } from './world1FloorOutline';
import {
  buildSeatDish3D,
  createDishSharedResources,
  DishVisualEntry,
  syncSeatDish3D,
} from './world1TableDishes3D';
import {
  buildDirtyTableClutter3D,
  buildTableBaseAndCloth3D,
  computeTableDropHighlightVisual,
  TableBodySharedGeos,
} from './world1TableMeshes3D';
import { getTableVisualDims } from '../../engine/worldMechanics';
import {
  isCounterBarSlot,
  resolveBarLeadSlotIndex,
} from '../../engine/counterBarLogic';
import {
  buildCounterBarDirtyStoolClutter3D,
  buildPlushBoothSlot3D,
  buildScenicRimAccent3D,
  buildUnifiedCounterBarStool3D,
  ChairVisualNode,
} from './worldSpecialSeating3D';

export interface TableIntroDiffInfo {
  isOldStartingPhase: boolean;
  didFurnitureUpgrade: boolean;
  entriesBySlot: Record<number, 'SAME' | 'ADDED' | 'UPGRADED' | 'RESIZED'>;
}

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
  introDiff?: TableIntroDiffInfo;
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

interface TableVisualBundle {
  key: string;
  root: THREE.Group;
  chairNodes: ChairVisualNode[];
  centerpieceGroup: THREE.Group;
  stylistGroup: THREE.Group;
  stylistFlameMeshes: THREE.Mesh[];
  dirtyGroup: THREE.Group;
  dishEntries: DishVisualEntry[];
  dropOutline: FloorOutlineHandle;
  disposables: THREE.BufferGeometry[];
  localMats: THREE.Material[];
}

/**
 * Builds and syncs grounded 3D dining tables, cushioned armchairs with live streak/suit decals,
 * centerpieces, Stylist makeovers, dirty clutter, drop outlines, and animated eating plates.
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

  const flameGlowMat = mats.getAdditive('#FEF08A', 0.55, mats.warmGlowTex);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mats.softShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  const chairSharedGeos: WorldChairSharedGeos = {
    chairFootGeo: trackShared(new THREE.CylinderGeometry(3.2, 2.8, 15, 8)),
    chairBaseGeo: trackShared(createRoundedBlockGeo(34, 20, 34, 10)),
    chairSeatTopGeo: trackShared(createRoundedBlockGeo(32, 7, 32, 9)),
    chairPillBaseGeo: trackShared(createRoundedBlockGeo(34, 20, 34, 15)),
    chairPillSeatTopGeo: trackShared(createRoundedBlockGeo(32, 7, 32, 14)),
    chairBackBodyGeo: trackShared(createRoundedBlockGeo(13, 48, 36, 6)),
    chairBackTopGeo: trackShared(createRoundedBlockGeo(13, 10, 36, 6)),
    chairArmGeo: trackShared(createRoundedBlockGeo(24, 16, 7, 3.5)),
    chairShadowGeo: trackShared(new THREE.PlaneGeometry(54, 46)),
    streakDecalGeo: trackShared(new THREE.PlaneGeometry(24, 24)),
    suitTopDecalGeo: trackShared(new THREE.PlaneGeometry(14, 14)),
    suitSideDecalGeo: trackShared(new THREE.PlaneGeometry(17, 17)),
  };

  const plateGeo = trackShared(new THREE.CylinderGeometry(12.2, 10.6, 2.4, 16));
  const plateWellGeo = trackShared(new THREE.CylinderGeometry(8.8, 8.2, 1.2, 14));
  const cutleryGeo = trackShared(new THREE.BoxGeometry(14, 1.1, 2.2));
  const mugGeo = trackShared(new THREE.CylinderGeometry(5.5, 4.8, 8, 12));

  const tableBodyGeos: TableBodySharedGeos = {
    tableLegGeo: trackShared(new THREE.CylinderGeometry(4.8, 4.0, 32, 12)),
    vaseBaseGeo: trackShared(new THREE.CylinderGeometry(7.5, 6.5, 7, 12)),
    vaseBudGeo: trackShared(new THREE.SphereGeometry(3.2, 8, 6)),
    plateGeo,
    plateWellGeo,
    smearGeo: trackShared(new THREE.CylinderGeometry(3.6, 3.2, 0.8, 10)),
    cutleryGeo,
    napkinGeo: trackShared(createRoundedBlockGeo(18, 2.4, 15, 4)),
    mugGeo,
    coffeeRingGeo: trackShared(new THREE.TorusGeometry(6.8, 1.1, 6, 16)),
  };

  const dishResources = createDishSharedResources(mats, trackShared, {
    plateGeo,
    plateWellGeo,
    cutleryGeo,
    mugGeo,
  });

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

  const buildTableBundle = (
    slot: TableSlot,
    allSlots: TableSlot[],
    isFurnitureUpgraded: boolean
  ): TableVisualBundle => {
    const { tw, th } = getTableVisualDims(slot);
    const variant = slot.tableVariant ?? 'STANDARD';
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

    if (variant !== 'COUNTER_BAR') {
      const shadowW = variant === 'PLUSH_BOOTH' ? tw + 116 : tw + 38;
      const shadowD = th + 32;
      const shadow = new THREE.Mesh(trackLocal(new THREE.PlaneGeometry(shadowW, shadowD)), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(4, 0.7, 5);
      root.add(shadow);
    }

    if (slot.isScenic) {
      root.add(buildScenicRimAccent3D({ tw, th, mats, trackLocal }));
    }

    const outlineW =
      variant === 'COUNTER_BAR' ? 104 : variant === 'PLUSH_BOOTH' ? tw + 150 : tw + 116;
    const outlineH = variant === 'COUNTER_BAR' ? 106 : th + 48;
    const dropOutline = createFloorOutline({
      width: outlineW,
      height: outlineH,
      radius: variant === 'COUNTER_BAR' ? 20 : 32,
      y: 1.4,
      z: variant === 'COUNTER_BAR' ? -2 : 3,
    });
    trackLocal(dropOutline.geo);
    trackLocalMat(dropOutline.mat);
    root.add(dropOutline.mesh);

    const shapeSpec = getWorldTableShapeSpec(theme, isFurnitureUpgraded, th);
    let centerpieceGroup: THREE.Group;
    let chairNodes: ChairVisualNode[] = [];
    const dishEntries: DishVisualEntry[] = [];
    let dirtyOffsetZ = 0;

    if (variant === 'COUNTER_BAR') {
      const built = buildUnifiedCounterBarStool3D({
        root,
        slot,
        barSeatCount: allSlots.filter((s) => s.tableVariant === 'COUNTER_BAR').length,
        mats,
        shadowMat,
        getChairMaterials,
        applyChairDecals,
        trackLocal,
      });
      centerpieceGroup = built.centerpieceGroup;
      chairNodes = built.chairNodes;
      dirtyOffsetZ = built.dirtyOffsetZ;
      built.dishAnchors.forEach((anchor) => {
        const dishEntry = buildSeatDish3D(
          dishResources,
          trackLocalMat,
          anchor.x,
          anchor.y,
          anchor.z
        );
        root.add(dishEntry.root);
        dishEntries.push(dishEntry);
      });
    } else if (variant === 'PLUSH_BOOTH') {
      const built = buildPlushBoothSlot3D({
        root,
        slot,
        theme,
        mats,
        shadowMat,
        getChairMaterials,
        applyChairDecals,
        trackLocal,
      });
      centerpieceGroup = built.centerpieceGroup;
      chairNodes = built.chairNodes;
      dirtyOffsetZ = built.dirtyOffsetZ;
      built.dishAnchors.forEach((anchor) => {
        const dishEntry = buildSeatDish3D(
          dishResources,
          trackLocalMat,
          anchor.x,
          anchor.y,
          anchor.z
        );
        root.add(dishEntry.root);
        dishEntries.push(dishEntry);
      });
    } else {
      const baseBuilt = buildTableBaseAndCloth3D({
        root,
        tw,
        th,
        theme,
        shapeSpec,
        isFurnitureUpgraded,
        mats,
        sharedGeos: tableBodyGeos,
        trackLocal,
      });
      centerpieceGroup = baseBuilt.centerpieceGroup;

      const seats = getSeatOffsetsForCapacity(slot.capacity);
      seats.forEach((seat, sIdx) => {
        const seatColor = slot.seatColors[sIdx] ?? null;
        const seatStreak = slot.seatStreaks?.[sIdx] ?? 0;
        const cMats = getChairMaterials(seatColor);
        const dir: -1 | 1 = seat.side === 'left' ? -1 : 1;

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

        const node: ChairVisualNode = {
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

        const dishEntry = buildSeatDish3D(
          dishResources,
          trackLocalMat,
          seat.dishX,
          TABLE_3D_TOP_Y + 0.5,
          seat.dishY
        );
        root.add(dishEntry.root);
        dishEntries.push(dishEntry);
      });
    }

    const stylistBuild = buildWorldStylistMakeover3D({
      tw: variant === 'COUNTER_BAR' ? 148 : tw,
      th: variant === 'COUNTER_BAR' ? 42 : th,
      theme,
      shapeSpec,
      mats,
      flameGlowMat,
      trackLocal,
    });
    const stylistGroup = stylistBuild.group;
    if (variant === 'COUNTER_BAR') {
      stylistGroup.position.z = -24;
    }
    stylistGroup.visible = false;
    root.add(stylistGroup);

    const dirtyGroup =
      variant === 'COUNTER_BAR'
        ? buildCounterBarDirtyStoolClutter3D(mats, tableBodyGeos)
        : buildDirtyTableClutter3D(mats, tableBodyGeos);
    dirtyGroup.position.z = dirtyOffsetZ;
    root.add(dirtyGroup);

    const [wx, , wz] = canonToWorld3D(slot.x, slot.y, 0);
    root.position.set(wx, 0, wz);
    group.add(root);

    return {
      key: `${slot.capacity}_${variant}_${slot.barSeatIndex ?? 0}_${slot.isScenic ? 1 : 0}_${isFurnitureUpgraded ? 1 : 0}`,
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

    const barSeatCount = slots.filter((s) => s.tableVariant === 'COUNTER_BAR').length;
    slots.forEach((slot) => {
      activeIds.add(slot.slotIndex);
      const barKey =
        slot.tableVariant === 'COUNTER_BAR' && (slot.barSeatIndex ?? 0) === 0
          ? `_${barSeatCount}`
          : '';
      const desiredKey = `${slot.capacity}_${slot.tableVariant ?? 'STANDARD'}_${slot.barSeatIndex ?? 0}${barKey}_${slot.isScenic ? 1 : 0}_${isFurnitureUpgraded ? 1 : 0}`;
      let bundle = bundles.get(slot.slotIndex);
      if (!bundle || bundle.key !== desiredKey) {
        if (bundle) removeBundle(slot.slotIndex);
        bundle = buildTableBundle(slot, slots, isFurnitureUpgraded);
        bundles.set(slot.slotIndex, bundle);
      }

      const elevY = topology ? getFloorElevationAt(slot.x, slot.y, topology) : 0;
      const [wx, , wz] = canonToWorld3D(slot.x, slot.y, 0);
      bundle.root.position.set(wx, elevY, wz);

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

      const isBar = isCounterBarSlot(slot);
      const isEmpty = slot.state === 'EMPTY';
      const isDirty = slot.state === 'DIRTY';
      const isDecorated = !isBar && Boolean(slot.isDecorated || forceStylizedTables);
      bundle.centerpieceGroup.visible = isEmpty && !isDecorated;
      bundle.stylistGroup.visible = isDecorated && !isDirty;
      if (bundle.stylistGroup.visible) {
        const flicker = 0.92 + Math.sin(elapsedSec * 9.5 + slot.slotIndex) * 0.14;
        for (let f = 0; f < bundle.stylistFlameMeshes.length; f++) {
          bundle.stylistFlameMeshes[f].scale.set(flicker, 1.12 * flicker, flicker);
        }
      }
      bundle.dirtyGroup.visible = isDirty;

      const outlineVisual = computeTableDropHighlightVisual({
        slot,
        allSlots: slots,
        isHovered: hoveredSlotIndex === slot.slotIndex,
        hoveredSlotIndex,
        isSelected: selectedSlotIndex === slot.slotIndex,
        dropHighlight,
      });
      if (outlineVisual.layoutOverride) {
        const lo = outlineVisual.layoutOverride;
        bundle.dropOutline.setLayout(lo.width, lo.height, lo.offsetX, lo.offsetZ, lo.radius);
      }
      bundle.dropOutline.update({ ...outlineVisual, dt, elapsedSec });

      // For Counter Bar stools, resolve the owning lead slot so each stool renders its own guest's dish
      const dishOwnerSlot = isBar
        ? slots[resolveBarLeadSlotIndex(slots, slot.slotIndex)] ?? slot
        : slot;
      const party = dishOwnerSlot.party;
      const isEatingMain = party?.phase === 'EATING';
      const isEatingDessert = party?.phase === 'EATING_DESSERT';
      const isEatingTapas = Boolean(party?.tapasEatTimerSec && party.tapasEatTimerSec > 0);
      const showDishes = Boolean(party && (isEatingMain || isEatingDessert || isEatingTapas));

      const eatProgress =
        party && (isEatingMain || isEatingDessert)
          ? Math.min(1, Math.max(0, 1 - party.phaseTimerSec / Math.max(0.1, party.phaseTotalSec ?? 6.75)))
          : 0;
      const tapasProgress =
        party && isEatingTapas
          ? Math.min(
              1,
              Math.max(
                0,
                1 - (party.tapasEatTimerSec ?? 0) / Math.max(0.1, party.tapasEatTotalSec ?? 2.2)
              )
            )
          : 0;
      const seatedList = party ? party.seatedSlots ?? party.customers : null;

      bundle.dishEntries.forEach((entry, sIdx) => {
        const custIdx = isBar
          ? (slot.barSeatIndex ?? 0) - (dishOwnerSlot.barSeatIndex ?? 0)
          : sIdx;
        const cust = seatedList && custIdx >= 0 ? seatedList[custIdx] : null;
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
        syncSeatDish3D(entry, {
          dishMode,
          progress: dishMode === 'TAPAS' ? tapasProgress : eatProgress,
          avatarVariant: cust.avatarVariant,
          seatIdx: custIdx,
          slotIndex: dishOwnerSlot.slotIndex,
          elapsedSec,
        });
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
