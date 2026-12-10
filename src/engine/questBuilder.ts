import { WORLDS } from '../data/curriculum/worlds';
import { getWorldTourLevelRange } from '../data/curriculum/worldScale';
import {
  QuestCategory,
  QuestInstance,
  QuestMetricKind,
  StarDifficulty,
} from '../types/game';
import { STATION_UNLOCK_SHIFTS } from './worldMechanics';

export function getLocalDayKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getLocalWeekKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 1 - dayNum);
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-W${m}-${day}`;
}

export function daysBetweenDayKeys(olderDayKey: string, newerDayKey: string): number {
  const parse = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
  };
  const diffMs = parse(newerDayKey) - parse(olderDayKey);
  return Math.round(diffMs / 86_400_000);
}

function hashSeed(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function computeTotalStars(starsByShift: Record<number, StarDifficulty>): number {
  let sum = 0;
  for (const v of Object.values(starsByShift)) sum += v || 0;
  return sum;
}

function getUnlockedWorldNumbers(starsByShift: Record<number, StarDifficulty>): number[] {
  const totalStars = computeTotalStars(starsByShift);
  const unlocked = WORLDS.filter((w) => totalStars >= w.requiredTotalStars).map((w) => w.worldNumber);
  return unlocked.length > 0 ? unlocked : [1];
}

function getHighestUnlockedShiftEstimate(starsByShift: Record<number, StarDifficulty>): number {
  const cleared = Object.keys(starsByShift)
    .map(Number)
    .filter((n) => (starsByShift[n] || 0) > 0);
  return cleared.length > 0 ? Math.max(...cleared) + 1 : 1;
}

export function getEligibleQuestMetrics(
  starsByShift: Record<number, StarDifficulty>,
  category: QuestCategory
): QuestMetricKind[] {
  const unlockedWorlds = getUnlockedWorldNumbers(starsByShift);
  const estShift = getHighestUnlockedShiftEstimate(starsByShift);

  const metrics: QuestMetricKind[] = [
    'COLOR_MATCH',
    'SATISFIED',
    'BUS_TABLES',
    'CHAIN_MASTER',
    'SMARTY_ANSWERS',
    'SHIFTS_CLEARED',
    'COMPLETE_WORLD_LEVELS',
  ];

  if (unlockedWorlds.some((w) => w >= 2) || estShift >= STATION_UNLOCK_SHIFTS.drinkCooler) {
    metrics.push('HYDRATED');
  }
  if (estShift >= STATION_UNLOCK_SHIFTS.phoneOrders) {
    metrics.push('TAKEOUT_SERVED');
  }
  if (estShift >= STATION_UNLOCK_SHIFTS.dessertStand) {
    metrics.push('TREATS_SERVED');
  }
  if (estShift >= 4) {
    metrics.push('UPGRADES_BOUGHT');
  }
  if (category === 'CYCLING') {
    metrics.push('COMPLETE_LEVEL_3STAR', 'COMPLETE_LEVEL_NO_MISTAKE');
  }

  return metrics;
}

export function buildQuestInstance(
  category: QuestCategory,
  seed: number,
  starsByShift: Record<number, StarDifficulty>,
  avoidMetrics: Set<QuestMetricKind> = new Set()
): QuestInstance {
  const h = hashSeed(seed);
  const unlockedWorlds = getUnlockedWorldNumbers(starsByShift);
  const allEligible = getEligibleQuestMetrics(starsByShift, category);
  const preferred = allEligible.filter((m) => !avoidMetrics.has(m));
  const pool = preferred.length > 0 ? preferred : allEligible;
  const metric = pool[h % pool.length];

  const pickedWorld = unlockedWorlds[(h >>> 4) % unlockedWorlds.length];
  const [wStart] = getWorldTourLevelRange(pickedWorld, 1);
  const targetLevel = wStart + ((h >>> 8) % 16);

  const tierFactor = category === 'WEEKLY' ? 5 : category === 'DAILY' ? 1.35 : 1;

  let target = 20;
  let reward = 5;

  switch (metric) {
    case 'COLOR_MATCH':
      target = Math.round((36 + (h % 20)) * tierFactor);
      reward = category === 'WEEKLY' ? 40 : category === 'DAILY' ? 6 : 4;
      break;
    case 'HYDRATED':
      target = Math.round((28 + (h % 16)) * tierFactor);
      reward = category === 'WEEKLY' ? 40 : category === 'DAILY' ? 6 : 5;
      break;
    case 'SATISFIED':
      target = Math.round((28 + (h % 18)) * tierFactor);
      reward = category === 'WEEKLY' ? 45 : category === 'DAILY' ? 7 : 5;
      break;
    case 'BUS_TABLES':
      target = Math.round((45 + (h % 25)) * tierFactor);
      reward = category === 'WEEKLY' ? 35 : category === 'DAILY' ? 5 : 4;
      break;
    case 'TAKEOUT_SERVED':
      target = Math.round((18 + (h % 14)) * tierFactor);
      reward = category === 'WEEKLY' ? 40 : category === 'DAILY' ? 6 : 5;
      break;
    case 'TREATS_SERVED':
      target = Math.round((22 + (h % 16)) * tierFactor);
      reward = category === 'WEEKLY' ? 40 : category === 'DAILY' ? 6 : 5;
      break;
    case 'CHAIN_MASTER':
      target = Math.round((22 + (h % 16)) * tierFactor);
      reward = category === 'WEEKLY' ? 45 : category === 'DAILY' ? 7 : 6;
      break;
    case 'SMARTY_ANSWERS':
      target = Math.round((80 + (h % 40)) * tierFactor);
      reward = category === 'WEEKLY' ? 45 : category === 'DAILY' ? 7 : 5;
      break;
    case 'UPGRADES_BOUGHT':
      target = Math.round((18 + (h % 12)) * tierFactor);
      reward = category === 'WEEKLY' ? 38 : category === 'DAILY' ? 6 : 4;
      break;
    case 'SHIFTS_CLEARED':
      target = category === 'WEEKLY' ? 45 : category === 'DAILY' ? 8 : 6 + (h % 4);
      reward = category === 'WEEKLY' ? 50 : category === 'DAILY' ? 8 : 6;
      break;
    case 'COMPLETE_WORLD_LEVELS':
      target = category === 'WEEKLY' ? 35 : category === 'DAILY' ? 6 : 5 + (h % 4);
      reward = category === 'WEEKLY' ? 45 : category === 'DAILY' ? 7 : 6;
      return {
        id: `q_${category}_${seed}_${h}`,
        category,
        metric,
        target,
        progress: 0,
        diamondReward: reward,
        claimed: false,
        targetWorld: pickedWorld,
      };
    case 'COMPLETE_LEVEL_3STAR':
      return {
        id: `q_${category}_${seed}_${h}`,
        category,
        metric,
        target: 1,
        progress: 0,
        diamondReward: 9,
        claimed: false,
        targetLevel,
      };
    case 'COMPLETE_LEVEL_NO_MISTAKE':
      return {
        id: `q_${category}_${seed}_${h}`,
        category,
        metric,
        target: 1,
        progress: 0,
        diamondReward: 10,
        claimed: false,
        targetLevel,
      };
  }

  return {
    id: `q_${category}_${seed}_${h}`,
    category,
    metric,
    target,
    progress: 0,
    diamondReward: reward,
    claimed: false,
  };
}
