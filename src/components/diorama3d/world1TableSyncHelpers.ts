import * as THREE from 'three';
import { TableSlot } from '../../types/game';
import { resolveBarLeadSlotIndex } from '../../engine/counterBarLogic';
import { World1UnlitMaterialPool } from './world1LightingAndMats';
import { dimHexColor } from './world1TableMeshes3D';
import { syncSeatDish3D } from './world1TableDishes3D';
import type { TableVisualBundle } from './world1TableBundleBuilder';

/**
 * Toggles locked/dimmed vs normal unlocked table & chair materials IN-PLACE without
 * destroying or rebuilding 3D table geometry, eliminating the mid-frame stutter right
 * when a table's golden unlock bounce plays.
 */
export function applyTableLockedMaterialsInPlace(
  bundle: TableVisualBundle,
  isLocked: boolean,
  mats: World1UnlitMaterialPool
): void {
  if (bundle.appliedLockedState === isLocked) return;
  bundle.appliedLockedState = isLocked;

  const chairMeshSet = new Set<THREE.Object3D>();
  for (let i = 0; i < bundle.chairNodes.length; i++) {
    const cn = bundle.chairNodes[i];
    chairMeshSet.add(cn.cushionTopMesh);
    chairMeshSet.add(cn.cushionFrontMesh);
    chairMeshSet.add(cn.backRestMesh);
    chairMeshSet.add(cn.backTopMesh);
    chairMeshSet.add(cn.streakMesh);
    chairMeshSet.add(cn.suitTopMesh);
    chairMeshSet.add(cn.suitSideMesh);
    for (let a = 0; a < cn.armMeshes.length; a++) {
      chairMeshSet.add(cn.armMeshes[a]);
    }
  }

  const excludedRoots = new Set<THREE.Object3D>([
    bundle.dropOutline.mesh,
    bundle.stylistGroup,
    bundle.dirtyGroup,
  ]);
  for (let i = 0; i < bundle.dishEntries.length; i++) excludedRoots.add(bundle.dishEntries[i].root);
  for (let i = 0; i < bundle.readyMenus.length; i++) excludedRoots.add(bundle.readyMenus[i]);

  const walk = (obj: THREE.Object3D) => {
    if (excludedRoots.has(obj)) return;
    if (obj instanceof THREE.Mesh && !chairMeshSet.has(obj)) {
      const mat = obj.material;
      if (
        !Array.isArray(mat) &&
        (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshBasicMaterial) &&
        !mat.map &&
        mat.opacity >= 0.99
      ) {
        let baseHex = obj.userData.unlockedHex as string | undefined;
        if (!baseHex) {
          baseHex = `#${mat.color.getHexString()}`;
          obj.userData.unlockedHex = baseHex;
        }
        obj.material = mats.getSolid(isLocked ? dimHexColor(baseHex, 0.46) : baseHex);
      }
    }
    for (let i = 0; i < obj.children.length; i++) {
      walk(obj.children[i]);
    }
  };
  walk(bundle.root);
}

/**
 * Zero-closure per-frame sync for a table's eating progress rings, 5-state hand-painted
 * dish decay sprites, steam puffs, and `READY_TO_ORDER` closed tabletop menus.
 */
export function syncTableDishesAndMenus(params: {
  bundle: TableVisualBundle;
  slot: TableSlot;
  allSlots: TableSlot[];
  isBar: boolean;
  isDirty: boolean;
  dt: number;
  elapsedSec: number;
}): void {
  const { bundle, slot, allSlots, isBar, isDirty, dt, elapsedSec } = params;
  const dishOwnerSlot = isBar
    ? allSlots[resolveBarLeadSlotIndex(allSlots, slot.slotIndex)] ?? slot
    : slot;
  const party = dishOwnerSlot.party;
  const isEatingMain = party?.phase === 'EATING';
  const isEatingDessert = party?.phase === 'EATING_DESSERT';
  const isEatingTapas = Boolean(party?.tapasEatTimerSec && party.tapasEatTimerSec > 0);
  const showDishes = Boolean(party && (isEatingMain || isEatingDessert || isEatingTapas));

  const eatProgress =
    party && (isEatingMain || isEatingDessert)
      ? Math.min(
          1,
          Math.max(0, 1 - party.phaseTimerSec / Math.max(0.1, party.phaseTotalSec ?? 6.75))
        )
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

  const dishEntries = bundle.dishEntries;
  for (let sIdx = 0; sIdx < dishEntries.length; sIdx++) {
    const entry = dishEntries[sIdx];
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
      continue;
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
        continue;
      }
    }
    entry.root.visible = false;
  }

  const showReadyMenus = Boolean(
    party &&
      !showDishes &&
      party.phase === 'READY_TO_ORDER' &&
      party.orderStatus === 'WAITING_ORDER'
  );

  const readyMenus = bundle.readyMenus;
  for (let sIdx = 0; sIdx < readyMenus.length; sIdx++) {
    const menuGrp = readyMenus[sIdx];
    const custIdx = isBar
      ? (slot.barSeatIndex ?? 0) - (dishOwnerSlot.barSeatIndex ?? 0)
      : sIdx;
    const cust = seatedList && custIdx >= 0 ? seatedList[custIdx] : null;
    const shouldShow = Boolean(showReadyMenus && cust);
    if (!shouldShow) {
      if (menuGrp.visible) {
        menuGrp.visible = false;
        menuGrp.userData.popAge = 0;
      }
      continue;
    }
    if (!menuGrp.visible) {
      menuGrp.visible = true;
      menuGrp.userData.popAge = 0;
    }
    const popAge = Math.min(0.24, ((menuGrp.userData.popAge as number) || 0) + dt);
    if (popAge !== menuGrp.userData.popAge) {
      menuGrp.userData.popAge = popAge;
      const popT = popAge / 0.24;
      const sc = popT < 1 ? 0.4 + 0.72 * Math.sin(popT * Math.PI * 0.68) : 1;
      menuGrp.scale.setScalar(Math.max(0.01, sc));
    }
  }
}
