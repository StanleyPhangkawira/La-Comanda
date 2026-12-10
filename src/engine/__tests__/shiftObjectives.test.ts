import { describe, expect, it } from 'vitest';
import { CAMPAIGN_LEVELS } from '../../data/curriculum/campaignLevels';
import {
  applyShiftObjectiveDelta,
  createInitialShiftObjectiveState,
  finalizeShiftObjectiveOnShiftEnd,
  getShiftObjectiveForLevel,
} from '../shiftObjectives';

describe('shiftObjectives engine', () => {
  it('assigns objectives only to selected quiet Vocab/Grammar shifts across Worlds 1–12', () => {
    const withObjectives = CAMPAIGN_LEVELS.filter(
      (lvl) => getShiftObjectiveForLevel(lvl, 1, null) !== null
    );
    expect(withObjectives.length).toBeGreaterThanOrEqual(36);
    for (const lvl of withObjectives) {
      expect(['Vocab', 'Grammar']).toContain(lvl.type);
    }

    // Never assigns to Review / Boss / Rush / Message or Custom Practice
    const w1Review = CAMPAIGN_LEVELS.find((l) => l.type === 'Review')!;
    const w1Boss = CAMPAIGN_LEVELS.find((l) => l.type === 'Boss')!;
    expect(getShiftObjectiveForLevel(w1Review, 2, null)).toBeNull();
    expect(getShiftObjectiveForLevel(w1Boss, 3, null)).toBeNull();
    expect(
      getShiftObjectiveForLevel(withObjectives[0], 1, {
        kind: 'ALMANAC',
        title: 'Custom',
        subtitle: 'Custom',
        wordIds: ['n_cafe'],
        inputMode: 'MIXED',
        difficulty: 1,
      })
    ).toBeNull();
  });

  it('respects station unlock gates and feasible bounds across 1★–3★', () => {
    for (const lvl of CAMPAIGN_LEVELS) {
      for (const diff of [1, 2, 3] as const) {
        const def = getShiftObjectiveForLevel(lvl, diff, null);
        if (!def) continue;
        if (def.kind === 'HYDRATED') {
          expect(lvl.levelNumber).toBeGreaterThanOrEqual(17);
        }
        if (def.kind === 'FANCY') {
          expect(lvl.levelNumber).toBeGreaterThanOrEqual(97);
        }
        expect(def.target).toBeGreaterThanOrEqual(1);
        expect(def.target).toBeLessThanOrEqual(Math.max(10, lvl.targetOrders));
        expect(def.cashBonus).toBeGreaterThan(0);
      }
    }
  });

  it('tracks SMARTY streaks and resets on wrong answer until completed', () => {
    const state = createInitialShiftObjectiveState({
      kind: 'SMARTY',
      target: 3,
      cashBonus: 150,
    })!;

    let next = applyShiftObjectiveDelta(state, {}, 'CORRECT', {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 0,
    })!;
    expect(next.progress).toBe(1);

    next = applyShiftObjectiveDelta(next, {}, 'WRONG', {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 0,
    })!;
    expect(next.progress).toBe(0);
    expect(next.completed).toBe(false);

    for (let i = 0; i < 3; i++) {
      next = applyShiftObjectiveDelta(next, {}, 'CORRECT', {
        angryDepartures: 0,
        unlockedTableCount: 4,
        decoratedUnlockedTableCount: 0,
      })!;
    }
    expect(next.completed).toBe(true);
    expect(next.progress).toBe(3);

    // Remains completed even if a later answer is wrong
    next = applyShiftObjectiveDelta(next, {}, 'WRONG', {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 0,
    })!;
    expect(next.completed).toBe(true);
  });

  it('evaluates FANCY and FLAWLESS_HOST cleanly at shift end', () => {
    const fancy = createInitialShiftObjectiveState({ kind: 'FANCY', target: 1, cashBonus: 200 })!;
    const partial = applyShiftObjectiveDelta(fancy, {}, null, {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 3,
    })!;
    expect(partial.completed).toBe(false);
    const full = applyShiftObjectiveDelta(partial, {}, null, {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 4,
    })!;
    expect(full.completed).toBe(true);

    const flawless = createInitialShiftObjectiveState({
      kind: 'FLAWLESS_HOST',
      target: 1,
      cashBonus: 180,
    })!;
    expect(finalizeShiftObjectiveOnShiftEnd(flawless, 0).passed).toBe(true);
    expect(finalizeShiftObjectiveOnShiftEnd(flawless, 1).passed).toBe(false);
  });

  it('resets CHAIN_MASTER to 0 when the chain breaks and gates BIG_SPENDER at 4-5 upgrades', () => {
    const chain = createInitialShiftObjectiveState({
      kind: 'CHAIN_MASTER',
      target: 4,
      cashBonus: 180,
    })!;
    const active = applyShiftObjectiveDelta(chain, { chainsTriggered: 1 }, null, {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 0,
      actionChainCount: 3,
    })!;
    expect(active.progress).toBe(3);
    expect(active.completed).toBe(false);

    // Chain stops (actionChainCount drops back to 1) -> resets to 0
    const broken = applyShiftObjectiveDelta(active, {}, null, {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 0,
      actionChainCount: 1,
    })!;
    expect(broken.progress).toBe(0);
    expect(broken.completed).toBe(false);

    // Reaching target locks completed = true even if chain later stops
    const finished = applyShiftObjectiveDelta(broken, { chainsTriggered: 1 }, null, {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 0,
      actionChainCount: 4,
    })!;
    expect(finished.completed).toBe(true);
    const afterDone = applyShiftObjectiveDelta(finished, {}, null, {
      angryDepartures: 0,
      unlockedTableCount: 4,
      decoratedUnlockedTableCount: 0,
      actionChainCount: 1,
    })!;
    expect(afterDone.completed).toBe(true);

    // BIG_SPENDER targets 4 (2★) / 5 (3★) and only appears from Shift 65+
    const spenderLvl = CAMPAIGN_LEVELS.find((l) => l.levelNumber >= 65)!;
    for (const lvl of CAMPAIGN_LEVELS) {
      for (const diff of [1, 2, 3] as const) {
        const def = getShiftObjectiveForLevel(lvl, diff, null);
        if (def?.kind === 'BIG_SPENDER') {
          expect(lvl.levelNumber).toBeGreaterThanOrEqual(65);
          expect(diff).toBeGreaterThanOrEqual(2);
          expect(def.target).toBe(diff === 3 ? 5 : 4);
        }
      }
    }
    expect(spenderLvl).toBeDefined();
  });
});
