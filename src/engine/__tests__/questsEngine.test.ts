import { describe, expect, it } from 'vitest';
import { DEFAULT_BOOSTERS, DEFAULT_QOL_UNLOCKS, createFreshProgressState } from '../../utils/progressMigration';
import {
  QUEST_FAST_REFRESH_MS,
  QUEST_FREE_REFRESH_MS,
  applyQuestEvents,
  canFreeRefreshQuests,
  claimQuestReward,
  refreshSingleCyclingQuest,
  syncQuestsCalendarAndSlots,
} from '../questsEngine';

describe('questsEngine', () => {
  it('initializes 3 cycling slots, 3 daily quests, and 1 weekly quest', () => {
    const state = createFreshProgressState();
    expect(state.quests.cycling).toHaveLength(3);
    expect(state.quests.daily).toHaveLength(3);
    expect(state.quests.weekly).not.toBeNull();
  });

  it('unlocks 4th cycling slot and cuts refresh cooldown with 100-diamond QoL upgrades', () => {
    const state = createFreshProgressState();
    const qol = { ...DEFAULT_QOL_UNLOCKS, extra_quest_slot: true, fast_quest_refresh: true };
    const synced = syncQuestsCalendarAndSlots(
      state.quests,
      state.starsByShift,
      qol,
      DEFAULT_BOOSTERS,
      Date.now()
    );
    expect(synced.quests.cycling).toHaveLength(4);

    const now = 1_700_000_000_000;
    const withCooldown = { ...synced.quests, lastFreeRefreshAt: now };
    expect(canFreeRefreshQuests(withCooldown, DEFAULT_QOL_UNLOCKS, now + QUEST_FREE_REFRESH_MS - 1000)).toBe(false);
    expect(canFreeRefreshQuests(withCooldown, DEFAULT_QOL_UNLOCKS, now + QUEST_FREE_REFRESH_MS + 1)).toBe(true);
    expect(canFreeRefreshQuests(withCooldown, qol, now + QUEST_FAST_REFRESH_MS + 1)).toBe(true);
  });

  it('cycles claimed quests immediately and awards daily streak + all-3 bonus', () => {
    let state = createFreshProgressState();
    const targetQ = state.quests.cycling[0];
    const oldId = targetQ.id;

    state = {
      ...state,
      quests: {
        ...state.quests,
        cycling: state.quests.cycling.map((q, i) =>
          i === 0 ? { ...q, progress: q.target } : q
        ),
        daily: state.quests.daily.map((q) => ({ ...q, progress: q.target })),
      },
    };

    const afterCycling = claimQuestReward(state, oldId, 1_700_000_000_000);
    expect(afterCycling.diamonds).toBe(targetQ.diamondReward);
    expect(afterCycling.quests.cycling[0].id).not.toBe(oldId);

    // Complete all 3 dailies -> adds individual rewards + 10 bonus & streak = 1
    let cur = afterCycling;
    for (const dq of cur.quests.daily) {
      cur = claimQuestReward(cur, dq.id, 1_700_000_000_000);
    }
    expect(cur.quests.dailyBonusClaimed).toBe(true);
    expect(cur.quests.streak.currentStreak).toBe(1);
    expect(cur.diamonds).toBeGreaterThan(afterCycling.diamonds + 10);
  });

  it('consumes Streak Shield if exactly 1 day is missed and blocks refresh during cooldown', () => {
    const day1 = new Date(2026, 5, 1, 12, 0).getTime();
    const day3 = new Date(2026, 5, 3, 12, 0).getTime();
    const state = createFreshProgressState();
    const questsWithStreak = {
      ...state.quests,
      dailyDate: '2026-06-01',
      streak: {
        currentStreak: 4,
        bestStreak: 4,
        lastCompletedDay: '2026-06-01',
        claimedMilestones: [3],
        shieldUsedOnDay: null,
      },
    };

    const synced = syncQuestsCalendarAndSlots(
      questsWithStreak,
      {},
      DEFAULT_QOL_UNLOCKS,
      { calm_bell: 0, opening_capital: 0, streak_shield: 1 },
      day3
    );
    expect(synced.boosters.streak_shield).toBe(0);
    expect(synced.quests.streak.currentStreak).toBe(4);
    expect(synced.quests.streak.shieldUsedOnDay).toBe('2026-06-03');

    // Refresh works once then rejects during 20m cooldown
    const refreshed = refreshSingleCyclingQuest(state, state.quests.cycling[0].id, day1);
    expect(refreshed.quests.cycling[0].id).not.toBe(state.quests.cycling[0].id);
    const blocked = refreshSingleCyclingQuest(refreshed, refreshed.quests.cycling[1].id, day1 + 5000);
    expect(blocked).toBe(refreshed);
  });

  it('increments matching metrics via applyQuestEvents', () => {
    const state = createFreshProgressState();
    const withFixed = {
      ...state.quests,
      cycling: [
        {
          id: 'q1',
          category: 'CYCLING' as const,
          metric: 'COLOR_MATCH' as const,
          target: 5,
          progress: 0,
          diamondReward: 4,
          claimed: false,
        },
        ...state.quests.cycling.slice(1),
      ],
    };
    const next = applyQuestEvents(withFixed, { colorMatches: 3 });
    expect(next.cycling[0].progress).toBe(3);
  });

  it('scales global quest targets across cycling, daily, and weekly tiers', () => {
    const state = createFreshProgressState();
    for (const q of state.quests.cycling) {
      if (q.metric !== 'COMPLETE_LEVEL_3STAR' && q.metric !== 'COMPLETE_LEVEL_NO_MISTAKE') {
        expect(q.target).toBeGreaterThanOrEqual(5);
      }
    }
    for (const q of state.quests.daily) {
      expect(q.target).toBeGreaterThanOrEqual(6);
    }
    if (state.quests.weekly) {
      expect(state.quests.weekly.target).toBeGreaterThanOrEqual(35);
    }
  });
});
