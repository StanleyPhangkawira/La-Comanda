import { getShiftNumber, getWorldForLevel } from '../data/curriculum/worldScale';
import { getUnlockedColorsForLevel } from './progression/colorAndArchetypeRules';
import { buildInitialTableSlots } from './progression/shiftTableLayouts';
import {
  InLevelUpgradeAction,
  InLevelUpgradeUnlocks,
  InLevelUpgradesState,
  StarDifficulty,
  TableCapacity,
  TableSlot,
} from '../types/game';
import type { FloorSimState } from './floorSimHelpers';
import {
  hasCounterBarForLevel,
  hasIndoorPatioForLevel,
  hasPlushBoothsForLevel,
  hasScenicSeatsForLevel,
} from './worldMechanics';

/**
 * Periodic rollout of in-level shift upgrades across Part 1 (Worlds 1–6).
 * All upgrade families are active by World 6 Shift 1.
 */
export const IN_LEVEL_UPGRADE_UNLOCK_SHIFTS = {
  tables: getShiftNumber(1, 2), // Shift 2 (W1 L2)
  chef: getShiftNumber(1, 4), // Shift 4 (W1 L4)
  passSlots: getShiftNumber(2, 1), // Shift 33 (W2 L1)
  drinkCooler: getShiftNumber(3, 1), // Shift 65 (W3 L1)
  podium: getShiftNumber(4, 1), // Shift 97 (W4 L1)
  vinylPlayer: getShiftNumber(5, 1), // Shift 129 (W5 L1)
} as const;

export const FULL_IN_LEVEL_UPGRADES_SHIFT = getShiftNumber(6, 1); // Shift 161 (W6 L1)

export function getInLevelUpgradeUnlocks(
  levelNumber: number,
  isCustomSession = false,
  forceAll = false
): InLevelUpgradeUnlocks {
  if (forceAll) {
    return {
      tables: true,
      chef: true,
      passSlots: true,
      drinkCooler: true,
      podium: true,
      vinylPlayer: true,
    };
  }
  if (isCustomSession) {
    return {
      tables: false,
      chef: false,
      passSlots: false,
      drinkCooler: false,
      podium: false,
      vinylPlayer: false,
    };
  }
  return {
    tables: levelNumber >= IN_LEVEL_UPGRADE_UNLOCK_SHIFTS.tables,
    chef: levelNumber >= IN_LEVEL_UPGRADE_UNLOCK_SHIFTS.chef,
    passSlots: levelNumber >= IN_LEVEL_UPGRADE_UNLOCK_SHIFTS.passSlots,
    drinkCooler: levelNumber >= IN_LEVEL_UPGRADE_UNLOCK_SHIFTS.drinkCooler,
    podium: levelNumber >= IN_LEVEL_UPGRADE_UNLOCK_SHIFTS.podium,
    vinylPlayer: levelNumber >= IN_LEVEL_UPGRADE_UNLOCK_SHIFTS.vinylPlayer,
  };
}

export function scaleUpgradeCost(baseCost: number, worldNumber: number): number {
  const w = Math.max(1, Math.min(12, Math.floor(worldNumber)));
  const scaled = baseCost * (1 + (w - 1) * 0.12);
  return Math.max(25, Math.round(scaled / 5) * 5);
}

export function getInitialUnlockedPassSlots(
  difficulty: StarDifficulty,
  passUpgradeUnlocked: boolean
): number {
  if (!passUpgradeUnlocked || difficulty === 1) return 4;
  return difficulty === 2 ? 3 : 2;
}

export function createInitialInLevelUpgrades(
  difficulty: StarDifficulty = 1,
  passUpgradeUnlocked = false
): InLevelUpgradesState {
  return {
    unlockedPassSlots: getInitialUnlockedPassSlots(difficulty, passUpgradeUnlocked),
    chefSpeedTier: 0,
    coolerCdTier: 0,
    podiumCdTier: 0,
    vinylCdTier: 0,
  };
}

export function getPassSlotUnlockCost(unlockedCount: number, worldNumber: number): number | null {
  if (unlockedCount >= 4) return null;
  const base = unlockedCount <= 2 ? 180 : 255;
  return scaleUpgradeCost(base, worldNumber);
}

export function getChefSpeedUpgradeCost(tier: 0 | 1 | 2, worldNumber: number): number | null {
  if (tier >= 2) return null;
  return scaleUpgradeCost(tier === 0 ? 360 : 660, worldNumber);
}

export function getChefSpeedMultiplier(tier: 0 | 1 | 2): number {
  if (tier === 1) return 1.25;
  if (tier === 2) return 1.75;
  return 1.0;
}

export function getStationCdUpgradeCost(
  kind: 'COOLER' | 'PODIUM' | 'VINYL',
  tier: 0 | 1 | 2,
  worldNumber: number
): number | null {
  if (tier >= 2) return null;
  const idx = tier === 0 ? 0 : 1;
  const baseByKind = {
    COOLER: [270, 480],
    PODIUM: [285, 510],
    VINYL: [330, 570],
  } as const;
  return scaleUpgradeCost(baseByKind[kind][idx], worldNumber);
}

export function getStationCooldownMultiplier(tier: 0 | 1 | 2): number {
  if (tier === 1) return 0.75;
  if (tier === 2) return 0.55;
  return 1.0;
}

export function supportsCanonicalExtraTable(
  levelNumber: number,
  layoutLength: number,
  difficulty: StarDifficulty,
  isCustomSession: boolean,
  tablesUpgradeUnlocked: boolean
): boolean {
  if (!tablesUpgradeUnlocked || isCustomSession || difficulty !== 3 || layoutLength >= 8) {
    return false;
  }
  return !(
    hasCounterBarForLevel(levelNumber, isCustomSession) ||
    hasPlushBoothsForLevel(levelNumber, isCustomSession) ||
    hasIndoorPatioForLevel(levelNumber, isCustomSession) ||
    hasScenicSeatsForLevel(levelNumber, isCustomSession)
  );
}

/**
 * Applies star-tier table locking & 3-star extra/size-upgrade initialization:
 * - 1★: all tables unlocked
 * - 2★: 1 table starts locked
 * - 3★: 2 tables start locked + 1 extra unlockable table using canonical N+1 coordinates
 *   (or table size upgrade fallback in compact/full/exclusive rooms)
 * Locks least-capacity tables first, tie-broken by farthest distance from the kitchen pass.
 */
export function applyInitialTableUpgradeLocks(
  slots: TableSlot[],
  params: {
    levelNumber: number;
    difficulty: StarDifficulty;
    isCustomSession?: boolean;
    tablesUpgradeUnlocked: boolean;
    canSpawnSixSeatParties: boolean;
    kitchenPassX?: number;
    kitchenPassY?: number;
    forceCompact?: boolean;
    /** Pre-built slot index from canonical N+1 layout when 3★ extra table was already added */
    extraTableSlotIndex?: number;
  }
): TableSlot[] {
  const {
    levelNumber,
    difficulty,
    isCustomSession = false,
    tablesUpgradeUnlocked,
    canSpawnSixSeatParties,
    kitchenPassX = 1204,
    kitchenPassY = 390,
    forceCompact = false,
    extraTableSlotIndex,
  } = params;

  if (!tablesUpgradeUnlocked || isCustomSession || difficulty === 1) {
    return slots;
  }

  const worldNumber = getWorldForLevel(levelNumber);
  let nextSlots = slots.map((s) => ({ ...s }));
  const eligible = nextSlots.filter(
    (s) =>
      (!s.tableVariant || s.tableVariant === 'STANDARD') &&
      s.slotIndex !== extraTableSlotIndex
  );
  if (eligible.length <= 1) return nextSlots;

  // Sort by least chair count first, tie-broken by farthest squared distance from kitchen pass
  const sortedForLock = [...eligible].sort((a, b) => {
    if (a.capacity !== b.capacity) return a.capacity - b.capacity;
    const da = (a.x - kitchenPassX) ** 2 + (a.y - kitchenPassY) ** 2;
    const db = (b.x - kitchenPassX) ** 2 + (b.y - kitchenPassY) ** 2;
    return db - da;
  });

  // Always keep at least 2 unlocked tables playable when possible
  const maxLockable = Math.max(0, eligible.length - 2);
  const lockCount = Math.min(difficulty === 2 ? 1 : 2, maxLockable);
  const lockPrices = [scaleUpgradeCost(225, worldNumber), scaleUpgradeCost(330, worldNumber)];

  for (let i = 0; i < lockCount; i++) {
    const arrIdx = nextSlots.findIndex((s) => s.slotIndex === sortedForLock[i].slotIndex);
    if (arrIdx >= 0) {
      nextSlots[arrIdx].isLocked = true;
      nextSlots[arrIdx].lockPrice = lockPrices[i] ?? lockPrices[lockPrices.length - 1];
    }
  }

  if (difficulty === 3) {
    if (extraTableSlotIndex !== undefined) {
      const extraArrIdx = nextSlots.findIndex((s) => s.slotIndex === extraTableSlotIndex);
      if (extraArrIdx >= 0) {
        nextSlots[extraArrIdx].isLocked = true;
        nextSlots[extraArrIdx].lockPrice = scaleUpgradeCost(420, worldNumber);
      }
      return nextSlots;
    }

    const hasExclusiveSeating = nextSlots.some(
      (s) => s.tableVariant === 'COUNTER_BAR' || s.tableVariant === 'PLUSH_BOOTH'
    );
    const canAddCanonicalExtra =
      !forceCompact &&
      !hasExclusiveSeating &&
      nextSlots.length < 8 &&
      supportsCanonicalExtraTable(levelNumber, nextSlots.length, difficulty, isCustomSession, tablesUpgradeUnlocked);

    if (canAddCanonicalExtra) {
      // Rebuild using canonical N+1 coordinates (coords4..coords8) while preserving existing locks/colors
      const expandedCaps: TableCapacity[] = [...nextSlots.map((s) => s.capacity), 2];
      const canonicalExpanded = buildInitialTableSlots(expandedCaps, { levelNumber, isCustomSession });
      nextSlots = canonicalExpanded.map((canonSlot, idx) => {
        const existing = nextSlots[idx];
        if (!existing) {
          const levelInWorld = ((Math.max(1, levelNumber) - 1) % 32) + 1;
          const colors = getUnlockedColorsForLevel(levelNumber);
          const seatColors =
            levelInWorld >= 17
              ? [colors[0] ?? null, colors[1] ?? colors[0] ?? null]
              : [null, null];
          return {
            ...canonSlot,
            seatColors,
            seatStreaks: seatColors.map((c) => (c ? 1 : 0)),
            isLocked: true,
            lockPrice: scaleUpgradeCost(420, worldNumber),
          };
        }
        return {
          ...existing,
          x: canonSlot.x,
          y: canonSlot.y,
          surfaceElevationY: canonSlot.surfaceElevationY,
        };
      });
    } else {
      // Compact / full / exclusive fallback: attach size upgrade (2->4, or 4->6 only if 6-seat guests can spawn)
      const upgradeCandidate = nextSlots
        .filter((s) => !s.tableVariant || s.tableVariant === 'STANDARD')
        .filter((s) => {
          if (s.capacity === 2) return true;
          if (s.capacity === 4) return canSpawnSixSeatParties;
          return false;
        })
        .sort((a, b) => {
          if (a.capacity !== b.capacity) return a.capacity - b.capacity;
          if (Boolean(a.isLocked) !== Boolean(b.isLocked)) return a.isLocked ? 1 : -1;
          return a.slotIndex - b.slotIndex;
        })[0];

      if (upgradeCandidate) {
        const targetCap: 4 | 6 = upgradeCandidate.capacity === 2 ? 4 : 6;
        const basePrice = targetCap === 4 ? 420 : 540;
        const arrIdx = nextSlots.findIndex((s) => s.slotIndex === upgradeCandidate.slotIndex);
        if (arrIdx >= 0) {
          nextSlots[arrIdx].sizeUpgradeTarget = targetCap;
          nextSlots[arrIdx].sizeUpgradePrice = scaleUpgradeCost(basePrice, worldNumber);
        }
      }
    }
  }

  return nextSlots;
}

export interface UpgradePurchaseResult {
  purchased: boolean;
  cost: number;
  label: string;
  x?: number;
  y?: number;
  nextState: FloorSimState;
}

export function applyInLevelUpgradePurchase(
  prev: FloorSimState,
  action: InLevelUpgradeAction,
  worldNumber: number
): UpgradePurchaseResult {
  const fail = (cost = 0): UpgradePurchaseResult => ({
    purchased: false,
    cost,
    label: '',
    nextState: prev,
  });

  const upgrades = prev.inLevelUpgrades ?? createInitialInLevelUpgrades(1, false);
  const cash = prev.shiftCash ?? 0;

  if (action.type === 'UNLOCK_TABLE') {
    const slot = prev.slots[action.slotIndex];
    if (!slot || !slot.isLocked) return fail();
    const cost = slot.lockPrice ?? scaleUpgradeCost(225, worldNumber);
    if (cash < cost) return fail(cost);
    const nextSlots = prev.slots.map((s, idx) =>
      idx === action.slotIndex ? { ...s, isLocked: false, lockPrice: undefined } : s
    );
    return {
      purchased: true,
      cost,
      label: `T${slot.tableNumber}`,
      x: slot.x,
      y: slot.y,
      nextState: {
        ...prev,
        shiftCash: cash - cost,
        slots: nextSlots,
      },
    };
  }

  if (action.type === 'UPGRADE_TABLE_SIZE') {
    const slot = prev.slots[action.slotIndex];
    if (!slot || slot.isLocked || !slot.sizeUpgradeTarget || slot.state !== 'EMPTY') return fail();
    const cost = slot.sizeUpgradePrice ?? scaleUpgradeCost(slot.sizeUpgradeTarget === 4 ? 420 : 540, worldNumber);
    if (cash < cost) return fail(cost);
    const newCap = slot.sizeUpgradeTarget as TableCapacity;
    const nextSeatColors = Array.from({ length: newCap }, (_, i) => slot.seatColors[i] ?? null);
    const nextSeatStreaks = Array.from({ length: newCap }, (_, i) => slot.seatStreaks?.[i] ?? 0);
    const nextSlots = prev.slots.map((s, idx) =>
      idx === action.slotIndex
        ? {
            ...s,
            capacity: newCap,
            seatColors: nextSeatColors,
            seatStreaks: nextSeatStreaks,
            sizeUpgradeTarget: undefined,
            sizeUpgradePrice: undefined,
          }
        : s
    );
    return {
      purchased: true,
      cost,
      label: `${newCap}p`,
      x: slot.x,
      y: slot.y,
      nextState: {
        ...prev,
        shiftCash: cash - cost,
        slots: nextSlots,
      },
    };
  }

  if (action.type === 'UNLOCK_PASS_SLOT') {
    const unlocked = upgrades.unlockedPassSlots;
    const cost = getPassSlotUnlockCost(unlocked, worldNumber);
    if (cost === null || cash < cost) return fail(cost ?? 0);
    return {
      purchased: true,
      cost,
      label: `${unlocked + 1}/4`,
      nextState: {
        ...prev,
        shiftCash: cash - cost,
        inLevelUpgrades: {
          ...upgrades,
          unlockedPassSlots: Math.min(4, unlocked + 1),
        },
      },
    };
  }

  if (action.type === 'CHEF_SPEED') {
    const cost = getChefSpeedUpgradeCost(upgrades.chefSpeedTier, worldNumber);
    if (cost === null || cash < cost) return fail(cost ?? 0);
    const nextTier = (upgrades.chefSpeedTier + 1) as 1 | 2;
    return {
      purchased: true,
      cost,
      label: nextTier === 1 ? '+25%' : '+75%',
      x: prev.chef.x,
      y: prev.chef.y,
      nextState: {
        ...prev,
        shiftCash: cash - cost,
        inLevelUpgrades: {
          ...upgrades,
          chefSpeedTier: nextTier,
        },
      },
    };
  }

  if (action.type === 'UPGRADE_COOLER_CD') {
    const cost = getStationCdUpgradeCost('COOLER', upgrades.coolerCdTier, worldNumber);
    if (cost === null || cash < cost) return fail(cost ?? 0);
    const nextTier = (upgrades.coolerCdTier + 1) as 1 | 2;
    const nextMult = getStationCooldownMultiplier(nextTier) / getStationCooldownMultiplier(upgrades.coolerCdTier);
    return {
      purchased: true,
      cost,
      label: nextTier === 1 ? '-25% CD' : '-45% CD',
      nextState: {
        ...prev,
        shiftCash: cash - cost,
        coolerCooldownSec: prev.coolerReady ? 0 : Math.max(0.2, prev.coolerCooldownSec * nextMult),
        inLevelUpgrades: {
          ...upgrades,
          coolerCdTier: nextTier,
        },
      },
    };
  }

  if (action.type === 'UPGRADE_PODIUM_CD') {
    const cost = getStationCdUpgradeCost('PODIUM', upgrades.podiumCdTier, worldNumber);
    if (cost === null || cash < cost) return fail(cost ?? 0);
    const nextTier = (upgrades.podiumCdTier + 1) as 1 | 2;
    const nextMult = getStationCooldownMultiplier(nextTier) / getStationCooldownMultiplier(upgrades.podiumCdTier);
    return {
      purchased: true,
      cost,
      label: nextTier === 1 ? '-25% CD' : '-45% CD',
      nextState: {
        ...prev,
        shiftCash: cash - cost,
        podiumCooldownSec: prev.podiumReady ? 0 : Math.max(0.2, prev.podiumCooldownSec * nextMult),
        inLevelUpgrades: {
          ...upgrades,
          podiumCdTier: nextTier,
        },
      },
    };
  }

  if (action.type === 'UPGRADE_VINYL_CD') {
    const cost = getStationCdUpgradeCost('VINYL', upgrades.vinylCdTier, worldNumber);
    if (cost === null || cash < cost) return fail(cost ?? 0);
    const nextTier = (upgrades.vinylCdTier + 1) as 1 | 2;
    const nextMult = getStationCooldownMultiplier(nextTier) / getStationCooldownMultiplier(upgrades.vinylCdTier);
    return {
      purchased: true,
      cost,
      label: nextTier === 1 ? '-25% CD' : '-45% CD',
      nextState: {
        ...prev,
        shiftCash: cash - cost,
        vinylCooldownSec: prev.vinylCooldownSec > 0 ? Math.max(0.2, prev.vinylCooldownSec * nextMult) : 0,
        inLevelUpgrades: {
          ...upgrades,
          vinylCdTier: nextTier,
        },
      },
    };
  }

  return fail();
}
