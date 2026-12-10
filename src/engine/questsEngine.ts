import {
  BoosterId,
  PlayerProgressState,
  QolUnlockId,
  QuestInstance,
  QuestMetricKind,
  QuestsProgressState,
  ShiftQuestEventDelta,
  ShiftVictoryQuestInfo,
  StarDifficulty,
} from '../types/game';
import {
  buildQuestInstance,
  daysBetweenDayKeys,
  getLocalDayKey,
  getLocalWeekKey,
} from './questBuilder';

export {
  daysBetweenDayKeys,
  getLocalDayKey,
  getLocalWeekKey,
} from './questBuilder';

export const QUEST_FREE_REFRESH_MS = 20 * 60 * 1000;
export const QUEST_FAST_REFRESH_MS = 10 * 60 * 1000;
export const DAILY_ALL_CLEAR_BONUS_DIAMONDS = 10;

export const STREAK_MILESTONES: ReadonlyArray<{ days: number; reward: number }> = [
  { days: 3, reward: 10 },
  { days: 7, reward: 25 },
  { days: 14, reward: 40 },
];

export function createInitialQuestsState(
  starsByShift: Record<number, StarDifficulty>,
  nowMs: number = Date.now()
): QuestsProgressState {
  let seed = 101;
  const used = new Set<QuestMetricKind>();
  const cycling: QuestInstance[] = [];
  for (let i = 0; i < 3; i++) {
    const q = buildQuestInstance('CYCLING', seed++, starsByShift, used);
    used.add(q.metric);
    cycling.push(q);
  }

  const dailyUsed = new Set<QuestMetricKind>();
  const daily: QuestInstance[] = [];
  for (let i = 0; i < 3; i++) {
    const q = buildQuestInstance('DAILY', seed++, starsByShift, dailyUsed);
    dailyUsed.add(q.metric);
    daily.push(q);
  }

  const weekly = buildQuestInstance('WEEKLY', seed++, starsByShift, new Set());

  return {
    cycling,
    daily,
    dailyDate: getLocalDayKey(nowMs),
    dailyBonusClaimed: false,
    weekly,
    weeklyWeekKey: getLocalWeekKey(nowMs),
    streak: {
      currentStreak: 0,
      bestStreak: 0,
      lastCompletedDay: null,
      claimedMilestones: [],
      shieldUsedOnDay: null,
    },
    lastFreeRefreshAt: 0,
    seedCounter: seed,
  };
}

export function syncQuestsCalendarAndSlots(
  quests: QuestsProgressState,
  starsByShift: Record<number, StarDifficulty>,
  qolUnlocks: Record<QolUnlockId, boolean>,
  boosters: Record<BoosterId, number>,
  nowMs: number = Date.now()
): { quests: QuestsProgressState; boosters: Record<BoosterId, number>; changed: boolean } {
  let seed = quests.seedCounter || 200;
  let nextQuests = quests;
  let nextBoosters = boosters;
  let changed = false;

  const desiredCyclingSlots = qolUnlocks.extra_quest_slot ? 4 : 3;
  if (nextQuests.cycling.length < desiredCyclingSlots) {
    const used = new Set(nextQuests.cycling.map((q) => q.metric));
    const additions: QuestInstance[] = [];
    while (nextQuests.cycling.length + additions.length < desiredCyclingSlots) {
      const q = buildQuestInstance('CYCLING', seed++, starsByShift, used);
      used.add(q.metric);
      additions.push(q);
    }
    nextQuests = {
      ...nextQuests,
      cycling: [...nextQuests.cycling, ...additions],
      seedCounter: seed,
    };
    changed = true;
  } else if (nextQuests.cycling.length > desiredCyclingSlots) {
    nextQuests = {
      ...nextQuests,
      cycling: nextQuests.cycling.slice(0, desiredCyclingSlots),
    };
    changed = true;
  }

  const today = getLocalDayKey(nowMs);
  if (nextQuests.dailyDate !== today) {
    const dailyUsed = new Set<QuestMetricKind>();
    const newDaily: QuestInstance[] = [];
    for (let i = 0; i < 3; i++) {
      const q = buildQuestInstance('DAILY', seed++, starsByShift, dailyUsed);
      dailyUsed.add(q.metric);
      newDaily.push(q);
    }

    let nextStreak = nextQuests.streak;
    if (nextStreak.lastCompletedDay && nextStreak.currentStreak > 0) {
      const gap = daysBetweenDayKeys(nextStreak.lastCompletedDay, today);
      if (gap === 2 && nextBoosters.streak_shield > 0) {
        nextBoosters = { ...nextBoosters, streak_shield: nextBoosters.streak_shield - 1 };
        nextStreak = {
          ...nextStreak,
          lastCompletedDay: getLocalDayKey(nowMs - 86_400_000),
          shieldUsedOnDay: today,
        };
      } else if (gap > 1) {
        nextStreak = { ...nextStreak, currentStreak: 0, shieldUsedOnDay: null };
      }
    }

    nextQuests = {
      ...nextQuests,
      daily: newDaily,
      dailyDate: today,
      dailyBonusClaimed: false,
      streak: nextStreak,
      seedCounter: seed,
    };
    changed = true;
  }

  const weekKey = getLocalWeekKey(nowMs);
  if (nextQuests.weeklyWeekKey !== weekKey || !nextQuests.weekly) {
    nextQuests = {
      ...nextQuests,
      weekly: buildQuestInstance('WEEKLY', seed++, starsByShift),
      weeklyWeekKey: weekKey,
      seedCounter: seed,
    };
    changed = true;
  }

  return { quests: nextQuests, boosters: nextBoosters, changed };
}

function advanceQuestByEvents(
  q: QuestInstance,
  delta: ShiftQuestEventDelta,
  victory?: ShiftVictoryQuestInfo
): QuestInstance {
  if (q.claimed || q.progress >= q.target) return q;

  let inc = 0;
  switch (q.metric) {
    case 'COLOR_MATCH': inc = delta.colorMatches ?? 0; break;
    case 'HYDRATED': inc = delta.drinksServed ?? 0; break;
    case 'SATISFIED': inc = delta.satisfiedParties ?? 0; break;
    case 'BUS_TABLES': inc = delta.tablesBussed ?? 0; break;
    case 'TAKEOUT_SERVED': inc = delta.takeoutsServed ?? 0; break;
    case 'TREATS_SERVED': inc = delta.treatsServed ?? 0; break;
    case 'CHAIN_MASTER': inc = delta.chainsTriggered ?? 0; break;
    case 'SMARTY_ANSWERS': inc = delta.correctAnswers ?? 0; break;
    case 'UPGRADES_BOUGHT': inc = delta.upgradesBought ?? 0; break;
    case 'SHIFTS_CLEARED': inc = victory ? 1 : 0; break;
    case 'COMPLETE_WORLD_LEVELS':
      inc = victory && (!q.targetWorld || victory.worldNumber === q.targetWorld) ? 1 : 0;
      break;
    case 'COMPLETE_LEVEL_3STAR':
      inc = victory && victory.difficulty === 3 && (!q.targetLevel || victory.levelNumber === q.targetLevel) ? 1 : 0;
      break;
    case 'COMPLETE_LEVEL_NO_MISTAKE':
      inc = victory && victory.zeroMistakes && (!q.targetLevel || victory.levelNumber === q.targetLevel) ? 1 : 0;
      break;
  }

  if (inc <= 0) return q;
  const nextProgress = Math.min(q.target, q.progress + inc);
  return nextProgress === q.progress ? q : { ...q, progress: nextProgress };
}

export function applyQuestEvents(
  quests: QuestsProgressState,
  delta: ShiftQuestEventDelta,
  victory?: ShiftVictoryQuestInfo
): QuestsProgressState {
  const cycling = quests.cycling.map((q) => advanceQuestByEvents(q, delta, victory));
  const daily = quests.daily.map((q) => advanceQuestByEvents(q, delta, victory));
  const weekly = quests.weekly ? advanceQuestByEvents(quests.weekly, delta, victory) : null;
  return { ...quests, cycling, daily, weekly };
}

export function getRefreshCooldownMs(qolUnlocks: Record<QolUnlockId, boolean>): number {
  return qolUnlocks.fast_quest_refresh ? QUEST_FAST_REFRESH_MS : QUEST_FREE_REFRESH_MS;
}

export function getRefreshCooldownRemainingMs(
  quests: QuestsProgressState,
  qolUnlocks: Record<QolUnlockId, boolean>,
  nowMs: number = Date.now()
): number {
  if (!quests.lastFreeRefreshAt) return 0;
  const cd = getRefreshCooldownMs(qolUnlocks);
  return Math.max(0, quests.lastFreeRefreshAt + cd - nowMs);
}

export function canFreeRefreshQuests(
  quests: QuestsProgressState,
  qolUnlocks: Record<QolUnlockId, boolean>,
  nowMs: number = Date.now()
): boolean {
  return getRefreshCooldownRemainingMs(quests, qolUnlocks, nowMs) === 0;
}

export function refreshSingleCyclingQuest(
  prev: PlayerProgressState,
  questId: string,
  nowMs: number = Date.now()
): PlayerProgressState {
  if (!canFreeRefreshQuests(prev.quests, prev.qolUnlocks, nowMs)) return prev;
  const idx = prev.quests.cycling.findIndex((q) => q.id === questId);
  if (idx < 0 || prev.quests.cycling[idx].claimed) return prev;

  const seed = (prev.quests.seedCounter || 300) + 1;
  const avoid = new Set(prev.quests.cycling.map((q) => q.metric));
  const replacement = buildQuestInstance('CYCLING', seed, prev.starsByShift, avoid);
  const nextCycling = prev.quests.cycling.map((q, i) => (i === idx ? replacement : q));

  return {
    ...prev,
    quests: {
      ...prev.quests,
      cycling: nextCycling,
      lastFreeRefreshAt: nowMs,
      seedCounter: seed,
    },
  };
}

export function claimQuestReward(
  prev: PlayerProgressState,
  questId: string,
  nowMs: number = Date.now()
): PlayerProgressState {
  let rewardDiamonds = 0;
  let nextQuests = prev.quests;
  let seed = prev.quests.seedCounter || 400;

  const cIdx = prev.quests.cycling.findIndex((q) => q.id === questId);
  if (cIdx >= 0) {
    const target = prev.quests.cycling[cIdx];
    if (target.claimed || target.progress < target.target) return prev;
    rewardDiamonds = target.diamondReward;
    const avoid = new Set(prev.quests.cycling.map((q) => q.metric));
    const replacement = buildQuestInstance('CYCLING', ++seed, prev.starsByShift, avoid);
    const nextCycling = prev.quests.cycling.map((q, i) => (i === cIdx ? replacement : q));
    nextQuests = { ...nextQuests, cycling: nextCycling, seedCounter: seed };
  } else {
    const dIdx = prev.quests.daily.findIndex((q) => q.id === questId);
    if (dIdx >= 0) {
      const target = prev.quests.daily[dIdx];
      if (target.claimed || target.progress < target.target) return prev;
      rewardDiamonds = target.diamondReward;
      const nextDaily = prev.quests.daily.map((q, i) =>
        i === dIdx ? { ...q, claimed: true } : q
      );
      let dailyBonusClaimed = nextQuests.dailyBonusClaimed;
      let nextStreak = nextQuests.streak;

      const allDailyClaimed = nextDaily.every((q) => q.claimed);
      if (allDailyClaimed && !dailyBonusClaimed) {
        dailyBonusClaimed = true;
        rewardDiamonds += DAILY_ALL_CLEAR_BONUS_DIAMONDS;
        const today = getLocalDayKey(nowMs);
        const gap = nextStreak.lastCompletedDay
          ? daysBetweenDayKeys(nextStreak.lastCompletedDay, today)
          : 99;
        const nextCount = gap === 1 ? nextStreak.currentStreak + 1 : gap === 0 ? Math.max(1, nextStreak.currentStreak) : 1;
        const claimedMilestones = [...nextStreak.claimedMilestones];
        for (const ms of STREAK_MILESTONES) {
          if (nextCount >= ms.days && !claimedMilestones.includes(ms.days)) {
            claimedMilestones.push(ms.days);
            rewardDiamonds += ms.reward;
          }
        }
        nextStreak = {
          currentStreak: nextCount,
          bestStreak: Math.max(nextStreak.bestStreak, nextCount),
          lastCompletedDay: today,
          claimedMilestones,
          shieldUsedOnDay: null,
        };
      }

      nextQuests = {
        ...nextQuests,
        daily: nextDaily,
        dailyBonusClaimed,
        streak: nextStreak,
      };
    } else if (prev.quests.weekly && prev.quests.weekly.id === questId) {
      const target = prev.quests.weekly;
      if (target.claimed || target.progress < target.target) return prev;
      rewardDiamonds = target.diamondReward;
      nextQuests = {
        ...nextQuests,
        weekly: { ...target, claimed: true },
      };
    } else {
      return prev;
    }
  }

  return {
    ...prev,
    diamonds: prev.diamonds + rewardDiamonds,
    quests: nextQuests,
  };
}
