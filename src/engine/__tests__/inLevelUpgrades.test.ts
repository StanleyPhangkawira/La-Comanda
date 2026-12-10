import { describe, expect, it } from 'vitest';
import { getShiftNumber } from '../../data/curriculum/worldScale';
import { createInitialEmptyFloorState } from '../shiftTicketHelpers';
import { buildInitialTableSlots } from '../tableProgression';
import {
  applyInLevelUpgradePurchase,
  applyInitialTableUpgradeLocks,
  createInitialInLevelUpgrades,
  getChefSpeedUpgradeCost,
  getInLevelUpgradeUnlocks,
  getPassSlotUnlockCost,
  getStationCdUpgradeCost,
} from '../inLevelUpgrades';

describe('inLevelUpgrades engine', () => {
  it('rolls out upgrade unlocks periodically across Worlds 1-6', () => {
    const w1l1 = getInLevelUpgradeUnlocks(getShiftNumber(1, 1));
    expect(w1l1).toEqual({
      tables: false,
      chef: false,
      passSlots: false,
      drinkCooler: false,
      podium: false,
      vinylPlayer: false,
    });

    const w1l2 = getInLevelUpgradeUnlocks(getShiftNumber(1, 2));
    expect(w1l2.tables).toBe(true);
    expect(w1l2.chef).toBe(false);

    const w1l4 = getInLevelUpgradeUnlocks(getShiftNumber(1, 4));
    expect(w1l4.chef).toBe(true);
    expect(w1l4.passSlots).toBe(false);

    const w2l1 = getInLevelUpgradeUnlocks(getShiftNumber(2, 1));
    expect(w2l1.passSlots).toBe(true);
    expect(w2l1.drinkCooler).toBe(false);

    const w3l1 = getInLevelUpgradeUnlocks(getShiftNumber(3, 1));
    expect(w3l1.drinkCooler).toBe(true);
    expect(w3l1.podium).toBe(false);

    const w4l1 = getInLevelUpgradeUnlocks(getShiftNumber(4, 1));
    expect(w4l1.podium).toBe(true);
    expect(w4l1.vinylPlayer).toBe(false);

    const w5l1 = getInLevelUpgradeUnlocks(getShiftNumber(5, 1));
    expect(w5l1.vinylPlayer).toBe(true);

    const w6l1 = getInLevelUpgradeUnlocks(getShiftNumber(6, 1));
    expect(Object.values(w6l1).every(Boolean)).toBe(true);
  });

  it('locks tables least-chairs-first & farthest from kitchen pass across 1★/2★/3★', () => {
    const base4 = buildInitialTableSlots([2, 2, 2, 4], { levelNumber: 4 });

    const s1 = applyInitialTableUpgradeLocks(base4, {
      levelNumber: 4,
      difficulty: 1,
      tablesUpgradeUnlocked: true,
      canSpawnSixSeatParties: false,
    });
    expect(s1.length).toBe(4);
    expect(s1.filter((t) => t.isLocked).length).toBe(0);

    const s2 = applyInitialTableUpgradeLocks(base4, {
      levelNumber: 4,
      difficulty: 2,
      tablesUpgradeUnlocked: true,
      canSpawnSixSeatParties: false,
    });
    expect(s2.length).toBe(4);
    const locked2 = s2.filter((t) => t.isLocked);
    expect(locked2.length).toBe(1);
    expect(locked2[0].capacity).toBe(2);
    // Farthest 2-seater from kitchen (x=1204) is at x=470
    expect(locked2[0].x).toBe(470);

    const s3 = applyInitialTableUpgradeLocks(base4, {
      levelNumber: 4,
      difficulty: 3,
      tablesUpgradeUnlocked: true,
      canSpawnSixSeatParties: false,
    });
    // 2 locked from original 4 + 1 extra locked table => 2/5 unlocked using canonical coords5!
    expect(s3.length).toBe(5);
    expect(s3.filter((t) => t.isLocked).length).toBe(3);
    const canonical5 = buildInitialTableSlots([2, 2, 2, 4, 2], { levelNumber: 4 });
    expect(s3.map((t) => ({ x: t.x, y: t.y }))).toEqual(
      canonical5.map((t) => ({ x: t.x, y: t.y }))
    );

    // 5-table shift (e.g. Shift 10) at 3★ expands cleanly to canonical 6-table 2x3 grid!
    const base5 = buildInitialTableSlots([2, 2, 2, 4, 2], { levelNumber: 10 });
    const s3Six = applyInitialTableUpgradeLocks(base5, {
      levelNumber: 10,
      difficulty: 3,
      tablesUpgradeUnlocked: true,
      canSpawnSixSeatParties: false,
    });
    expect(s3Six.length).toBe(6);
    const canonical6 = buildInitialTableSlots([2, 2, 2, 4, 2, 2], { levelNumber: 10 });
    expect(s3Six.map((t) => ({ x: t.x, y: t.y }))).toEqual(
      canonical6.map((t) => ({ x: t.x, y: t.y }))
    );
  });

  it('falls back to table size upgrade on compact rooms and blocks 4->6 without 6p guests', () => {
    const base4 = buildInitialTableSlots([2, 2, 4, 4], { levelNumber: 12 });
    // Compact room with no 6p guests -> upgrades a 2-seater -> 4-seater
    const compactNo6 = applyInitialTableUpgradeLocks(base4, {
      levelNumber: 12,
      difficulty: 3,
      tablesUpgradeUnlocked: true,
      canSpawnSixSeatParties: false,
      forceCompact: true,
    });
    expect(compactNo6.length).toBe(4);
    const sizeUp = compactNo6.find((s) => s.sizeUpgradeTarget !== undefined);
    expect(sizeUp?.sizeUpgradeTarget).toBe(4);

    // Compact room with only 4-seaters and NO 6p guests -> no 4->6 upgrade
    const only4 = buildInitialTableSlots([4, 4, 4, 4], { levelNumber: 12 });
    const blocked4to6 = applyInitialTableUpgradeLocks(only4, {
      levelNumber: 12,
      difficulty: 3,
      tablesUpgradeUnlocked: true,
      canSpawnSixSeatParties: false,
      forceCompact: true,
    });
    expect(blocked4to6.every((s) => s.sizeUpgradeTarget === undefined)).toBe(true);

    // Compact room with only 4-seaters AND 6p guests -> 4->6 allowed
    const allowed4to6 = applyInitialTableUpgradeLocks(only4, {
      levelNumber: 100,
      difficulty: 3,
      tablesUpgradeUnlocked: true,
      canSpawnSixSeatParties: true,
      forceCompact: true,
    });
    expect(allowed4to6.some((s) => s.sizeUpgradeTarget === 6)).toBe(true);

    // All 6-seaters -> no size upgrade
    const all6 = buildInitialTableSlots([6, 6, 6, 6], { levelNumber: 380 });
    const noneLeft = applyInitialTableUpgradeLocks(all6, {
      levelNumber: 380,
      difficulty: 3,
      tablesUpgradeUnlocked: true,
      canSpawnSixSeatParties: true,
      forceCompact: true,
    });
    expect(noneLeft.every((s) => s.sizeUpgradeTarget === undefined)).toBe(true);
  });

  it('deducts shiftCash cleanly on upgrades without affecting external score', () => {
    const state = createInitialEmptyFloorState();
    state.shiftCash = 1000;
    state.inLevelUpgrades = createInitialInLevelUpgrades(3, true);
    expect(state.inLevelUpgrades.unlockedPassSlots).toBe(2);

    const passCost = getPassSlotUnlockCost(2, 2)!;
    expect(passCost).toBeGreaterThanOrEqual(180);
    const p1 = applyInLevelUpgradePurchase(state, { type: 'UNLOCK_PASS_SLOT' }, 2);
    expect(p1.purchased).toBe(true);
    expect(p1.nextState.inLevelUpgrades?.unlockedPassSlots).toBe(3);
    expect(p1.nextState.shiftCash).toBe(1000 - passCost);

    const spd1Cost = getChefSpeedUpgradeCost(0, 2)!;
    expect(spd1Cost).toBeGreaterThanOrEqual(360);
    const p2 = applyInLevelUpgradePurchase(p1.nextState, { type: 'CHEF_SPEED' }, 2);
    expect(p2.purchased).toBe(true);
    expect(p2.nextState.inLevelUpgrades?.chefSpeedTier).toBe(1);
    expect(p2.nextState.shiftCash).toBe(1000 - passCost - spd1Cost);

    const coolerCost = getStationCdUpgradeCost('COOLER', 0, 3)!;
    expect(coolerCost).toBeGreaterThanOrEqual(270);
    const p3 = applyInLevelUpgradePurchase(p2.nextState, { type: 'UPGRADE_COOLER_CD' }, 3);
    expect(p3.purchased).toBe(true);
    expect(p3.nextState.inLevelUpgrades?.coolerCdTier).toBe(1);
    expect(p3.nextState.shiftCash).toBe(1000 - passCost - spd1Cost - coolerCost);
  });
});
