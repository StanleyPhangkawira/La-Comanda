import * as THREE from 'three';
import { BistroColor, TableSlot } from '../../types/game';
import { BISTRO_COLOR_THEMES } from '../../engine/tableProgression';
import { Diorama2DThemeSpec, getDioramaThemeForWorld } from '../diorama2d/diorama2dThemes';
import {
  FloorTopologyContext,
  resolveTableSurfaceElevationY,
} from '../../engine/floorTopology';
import { canonToWorld3D } from './world1CameraMath';
import { createRoundedBlockGeo, World1UnlitMaterialPool } from './world1LightingAndMats';
import { enablePbrShadowsOnHierarchy } from './world1StylizedPbr';
import { createChairDecalPool } from './world1ChairDecals';
import { WorldChairSharedGeos } from './world1FurnitureStyles';
import {
  createDishSharedResources,
  syncSeatDish3D,
} from './world1TableDishes3D';
import {
  computeTableDropHighlightVisual,
  dimHexColor,
  TableBodySharedGeos,
} from './world1TableMeshes3D';
import {
  isCounterBarSlot,
  resolveBarLeadSlotIndex,
} from '../../engine/counterBarLogic';
import {
  buildTableVisualBundle,
  getTableBundleDesiredKey,
  TableVisualBundle,
} from './world1TableBundleBuilder';
import { createTableUnlockFxManager } from './world1TableUnlockFx';
import { createTableCleanFxManager } from './world1TableCleanFx';
import { createReadyMenuSharedGeos } from './world1FoodDecaySprites3D';
import { getTableVisualDims } from '../../engine/worldMechanics';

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
  const readyMenuGeos = createReadyMenuSharedGeos(trackShared);

  const bundles = new Map<number, TableVisualBundle>();
  const prevLockedBySlot = new Map<number, boolean>();
  const prevStateBySlot = new Map<number, TableSlot['state']>();
  const unlockFxMgr = createTableUnlockFxManager(group, mats);
  const cleanFxMgr = createTableCleanFxManager(group, mats);

  const getChairMaterials = (seatColor: BistroColor | null, isLocked = false) => {
    const colorTheme = seatColor ? BISTRO_COLOR_THEMES[seatColor] : null;
    const tint = (hex: string) => (isLocked ? dimHexColor(hex, 0.46) : hex);
    if (!colorTheme && mats.stylizedPbr) {
      return {
        top: mats.getSolid(tint('#F5E9D6')),
        front: mats.getSolid(tint('#DEC9AD')),
        shadow: mats.getSolid(tint('#C2A684')),
        highlight: mats.getSolid(tint('#FFFBF2')),
      };
    }
    return {
      top: mats.getSolid(tint(colorTheme ? colorTheme.clothHex : worldTheme.emptyChairTop)),
      front: mats.getSolid(tint(colorTheme ? colorTheme.trimHex : worldTheme.emptyChairFront)),
      shadow: mats.getSolid(tint(colorTheme ? colorTheme.darkHex : worldTheme.emptyChairShadow)),
      highlight: mats.getSolid(tint(colorTheme ? colorTheme.badgeBg : worldTheme.emptyChairHighlight)),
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

  const removeBundle = (slotIndex: number) => {
    const b = bundles.get(slotIndex);
    if (!b) return;
    group.remove(b.root);
    b.disposables.forEach((g) => g.dispose());
    b.localMats.forEach((m) => m.dispose());
    bundles.delete(slotIndex);
  };

  let lastElapsedSec = 0;
  const activeIds = new Set<number>();
  const outlineOpts: {
    active: boolean;
    dt: number;
    elapsedSec: number;
    solid?: boolean;
    fillHex?: string;
    strokeHex?: string;
    fillOpacity?: number;
    strokeWidth?: number;
  } = {
    active: false,
    dt: 0,
    elapsedSec: 0,
  };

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
    activeIds.clear();

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      activeIds.add(slot.slotIndex);
      const wasLocked = prevLockedBySlot.get(slot.slotIndex);
      const nowLocked = Boolean(slot.isLocked);
      prevLockedBySlot.set(slot.slotIndex, nowLocked);
      const prevState = prevStateBySlot.get(slot.slotIndex);
      prevStateBySlot.set(slot.slotIndex, slot.state);

      const desiredKey = getTableBundleDesiredKey(slot, slots, isFurnitureUpgraded);
      let bundle = bundles.get(slot.slotIndex);
      if (!bundle || bundle.key !== desiredKey) {
        if (bundle) removeBundle(slot.slotIndex);
        bundle = buildTableVisualBundle({
          slot,
          allSlots: slots,
          isFurnitureUpgraded,
          theme,
          mats,
          shadowMat,
          flameGlowMat,
          chairSharedGeos,
          tableBodyGeos,
          dishResources,
          readyMenuGeos,
          getChairMaterials,
          applyChairDecals,
          group,
        });
        if (mats.stylizedPbr) {
          enablePbrShadowsOnHierarchy(bundle.root);
        }
        bundles.set(slot.slotIndex, bundle);
      }

      let elevY: number;
      if (
        bundle.cachedElevVal !== undefined &&
        bundle.cachedElevX === slot.x &&
        bundle.cachedElevY === slot.y &&
        bundle.cachedElevTopo === topology
      ) {
        elevY = bundle.cachedElevVal;
      } else {
        elevY = resolveTableSurfaceElevationY(slot, topology);
        bundle.cachedElevX = slot.x;
        bundle.cachedElevY = slot.y;
        bundle.cachedElevTopo = topology;
        bundle.cachedElevVal = elevY;
      }

      if (!dropHighlight?.isStartingPeriod && wasLocked === true && !nowLocked) {
        unlockFxMgr.spawnAt(slot.x, slot.y, elevY);
        bundle.bounceTimerSec = 0.48;
        bundle.bounceDurationSec = 0.48;
        bundle.bounceAmplitude = 0.16;
      } else if (!dropHighlight?.isStartingPeriod && prevState === 'DIRTY' && slot.state === 'EMPTY') {
        const { tw, th } = getTableVisualDims(slot);
        cleanFxMgr.spawnAt(slot.x, slot.y, elevY, tw, th);
        bundle.bounceTimerSec = 0.36;
        bundle.bounceDurationSec = 0.36;
        bundle.bounceAmplitude = 0.11;
      }

      const [wx, , wz] = canonToWorld3D(slot.x, slot.y, 0);
      bundle.root.position.set(wx, elevY, wz);

      // Elastic squash-and-stretch celebration pop on table unlock or clean completion
      if (bundle.bounceTimerSec && bundle.bounceTimerSec > 0) {
        bundle.bounceTimerSec = Math.max(0, bundle.bounceTimerSec - dt);
        const dur = bundle.bounceDurationSec ?? 0.4;
        const amp = bundle.bounceAmplitude ?? 0.12;
        const t = 1 - bundle.bounceTimerSec / dur;
        const wave = Math.sin(t * Math.PI * 2.5) * Math.exp(-t * 3.2) * amp;
        bundle.root.scale.set(1 + wave * 0.85, 1 + wave * 1.25, 1 + wave * 0.85);
      } else if (bundle.root.scale.y !== 1) {
        bundle.root.scale.set(1, 1, 1);
      }

      for (let sIdx = 0; sIdx < bundle.chairNodes.length; sIdx++) {
        const node = bundle.chairNodes[sIdx];
        const nextColor = slot.seatColors[sIdx] ?? null;
        const nextStreak = slot.seatStreaks?.[sIdx] ?? 0;
        if (node.seatColor !== nextColor) {
          node.seatColor = nextColor;
          const cMats = getChairMaterials(nextColor, nowLocked);
          node.cushionTopMesh.material = cMats.top;
          node.cushionFrontMesh.material = cMats.front;
          node.backRestMesh.material = cMats.shadow;
          node.backTopMesh.material = cMats.highlight;
          for (let a = 0; a < node.armMeshes.length; a++) {
            node.armMeshes[a].material = cMats.front;
          }
          node.seatStreak = nextStreak;
          applyChairDecals(node, nextColor, nextStreak);
        } else if (node.seatStreak !== nextStreak) {
          node.seatStreak = nextStreak;
          applyChairDecals(node, nextColor, nextStreak);
        }
      }

      const isBar = isCounterBarSlot(slot);
      const isLocked = nowLocked;
      const isEmpty = slot.state === 'EMPTY';
      const isDirty = slot.state === 'DIRTY';
      const isDecorated = !isBar && !isLocked && Boolean(slot.isDecorated || forceStylizedTables);
      bundle.centerpieceGroup.visible = isEmpty && !isDecorated && !isLocked;
      bundle.stylistGroup.visible = isDecorated && !isDirty && !isLocked;
      if (bundle.stylistGroup.visible) {
        const flicker = 0.92 + Math.sin(elapsedSec * 9.5 + slot.slotIndex) * 0.14;
        for (let f = 0; f < bundle.stylistFlameMeshes.length; f++) {
          bundle.stylistFlameMeshes[f].scale.set(flicker, 1.12 * flicker, flicker);
        }
      }
      // Keep legacy messy-table clutter hidden; finished food-decay plates represent dirty tables
      bundle.dirtyGroup.visible = false;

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
      if (outlineVisual.active || bundle.wasOutlineActive || bundle.dropOutline.mesh.visible) {
        outlineOpts.active = outlineVisual.active;
        outlineOpts.dt = dt;
        outlineOpts.elapsedSec = elapsedSec;
        outlineOpts.solid = outlineVisual.solid;
        outlineOpts.fillHex = outlineVisual.fillHex;
        outlineOpts.strokeHex = outlineVisual.strokeHex;
        outlineOpts.fillOpacity = outlineVisual.fillOpacity;
        outlineOpts.strokeWidth = outlineVisual.strokeWidth;
        bundle.dropOutline.update(outlineOpts);
        bundle.wasOutlineActive = outlineVisual.active || bundle.dropOutline.mesh.visible;
      }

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

      const isCelebrating = party?.phase === 'CELEBRATING_PAYMENT';
      const showFinishedPlates = !showDishes && (isCelebrating || isDirty);
      const dirtyDishes = dishOwnerSlot.dirtyDishes;

      bundle.dishEntries.forEach((entry, sIdx) => {
        const custIdx = isBar
          ? (slot.barSeatIndex ?? 0) - (dishOwnerSlot.barSeatIndex ?? 0)
          : sIdx;
        const cust = seatedList && custIdx >= 0 ? seatedList[custIdx] : null;
        if (showDishes && cust && party) {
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
          return;
        }
        if (showFinishedPlates) {
          const snap =
            dirtyDishes && custIdx >= 0
              ? dirtyDishes[custIdx]
              : cust
              ? { avatarVariant: cust.avatarVariant, dishMode: 'MAIN' as const }
              : null;
          if (snap) {
            entry.root.visible = true;
            syncSeatDish3D(entry, {
              dishMode: snap.dishMode,
              progress: 1,
              avatarVariant: snap.avatarVariant,
              seatIdx: custIdx,
              slotIndex: dishOwnerSlot.slotIndex,
              elapsedSec,
              hideRing: true,
            });
            return;
          }
        }
        entry.root.visible = false;
      });

      const showReadyMenus = Boolean(
        party &&
          !showDishes &&
          party.phase === 'READY_TO_ORDER' &&
          party.orderStatus === 'WAITING_ORDER'
      );

      bundle.readyMenus.forEach((menuGrp, sIdx) => {
        const custIdx = isBar
          ? (slot.barSeatIndex ?? 0) - (dishOwnerSlot.barSeatIndex ?? 0)
          : sIdx;
        const cust = seatedList && custIdx >= 0 ? seatedList[custIdx] : null;
        const shouldShow = Boolean(showReadyMenus && cust);
        if (!shouldShow) {
          menuGrp.visible = false;
          menuGrp.userData.popAge = 0;
          return;
        }
        if (!menuGrp.visible) {
          menuGrp.visible = true;
          menuGrp.userData.popAge = 0;
        }
        const popAge = Math.min(0.24, ((menuGrp.userData.popAge as number) || 0) + dt);
        menuGrp.userData.popAge = popAge;
        const popT = popAge / 0.24;
        const sc = popT < 1 ? 0.4 + 0.72 * Math.sin(popT * Math.PI * 0.68) : 1;
        menuGrp.scale.setScalar(Math.max(0.01, sc));
      });
    }

    for (const id of bundles.keys()) {
      if (!activeIds.has(id)) {
        removeBundle(id);
        prevLockedBySlot.delete(id);
        prevStateBySlot.delete(id);
      }
    }
    unlockFxMgr.update(dt);
    cleanFxMgr.update(dt);
  };

  const dispose = () => {
    unlockFxMgr.dispose();
    cleanFxMgr.dispose();
    Array.from(bundles.keys()).forEach(removeBundle);
    decalPool.dispose();
    sharedGeos.forEach((g) => g.dispose());
    ownedMats.forEach((m) => m.dispose());
  };

  return { group, sync, dispose };
}
