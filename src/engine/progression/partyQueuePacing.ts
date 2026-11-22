import { TableCapacity } from '../../types/game';
import { computeBalancedSpawnIntervalMs, SpawnPacingContext } from '../spawnPacing';

/**
 * Builds a shuffled quota deck whose party-size buckets (1-2p, 3-4p, 5-6p) match
 * the floor's 2p/4p/6p table proportions within ±10% variance.
 */
export function buildDailyPartySizeQueue(
  totalParties: number,
  capacities: TableCapacity[],
  rng: () => number
): number[] {
  const safeTotal = Math.max(1, totalParties);
  const tableTotal = Math.max(1, capacities.length);
  const c2 = capacities.filter((c) => c === 2).length;
  const c4 = capacities.filter((c) => c === 4).length;
  const c6 = capacities.filter((c) => c === 6).length;

  const activeTiers: Array<{ tier: 2 | 4 | 6; ratio: number }> = [];
  if (c2 > 0) activeTiers.push({ tier: 2, ratio: c2 / tableTotal });
  if (c4 > 0) activeTiers.push({ tier: 4, ratio: c4 / tableTotal });
  if (c6 > 0) activeTiers.push({ tier: 6, ratio: c6 / tableTotal });

  if (activeTiers.length === 0) {
    activeTiers.push({ tier: 2, ratio: 1 });
  }

  // Largest-remainder exact quota allocation
  const rawCounts = activeTiers.map((t) => ({
    tier: t.tier,
    exact: t.ratio * safeTotal,
    count: Math.floor(t.ratio * safeTotal),
  }));
  let assigned = rawCounts.reduce((sum, r) => sum + r.count, 0);
  const byRemainder = [...rawCounts].sort(
    (a, b) => b.exact - b.count - (a.exact - a.count)
  );
  let rIdx = 0;
  while (assigned < safeTotal) {
    byRemainder[rIdx % byRemainder.length].count += 1;
    assigned += 1;
    rIdx += 1;
  }

  // Allow up to ±10% variance across active table tiers without exceeding ±10%
  if (rawCounts.length >= 2) {
    const maxDelta = Math.max(1, Math.floor(safeTotal * 0.1));
    const shiftBudget = Math.min(
      maxDelta,
      Math.floor(rng() * (maxDelta + 1))
    );
    for (let step = 0; step < shiftBudget; step++) {
      const donor = rawCounts[Math.floor(rng() * rawCounts.length)];
      const receiver = rawCounts[Math.floor(rng() * rawCounts.length)];
      if (donor !== receiver && donor.count > 1) {
        const donorNextRatio = (donor.count - 1) / safeTotal;
        const donorBaseRatio = donor.exact / safeTotal;
        const receiverNextRatio = (receiver.count + 1) / safeTotal;
        const receiverBaseRatio = receiver.exact / safeTotal;
        if (
          Math.abs(donorNextRatio - donorBaseRatio) <= 0.105 &&
          Math.abs(receiverNextRatio - receiverBaseRatio) <= 0.105
        ) {
          donor.count -= 1;
          receiver.count += 1;
        }
      }
    }
  }

  const queue: number[] = [];
  for (const bucket of rawCounts) {
    for (let i = 0; i < bucket.count; i++) {
      if (bucket.tier === 6) {
        queue.push(rng() < 0.65 ? 6 : 5);
      } else if (bucket.tier === 4) {
        queue.push(rng() < 0.65 ? 4 : 3);
      } else {
        queue.push(rng() < 0.72 ? 2 : 1);
      }
    }
  }

  // Fisher-Yates shuffle
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return queue;
}

/**
 * Computes balanced customer arrival cadence relative to active table count,
 * turnaround cycle duration, difficulty, and next party weight.
 */
export function getBalancedPartyIntervalMs(
  baseSpawnIntervalMs: number,
  capacities: TableCapacity[],
  nextPartyWeight: number,
  options?: Partial<
    Pick<
      SpawnPacingContext,
      | 'levelNumber'
      | 'difficulty'
      | 'levelType'
      | 'hasPhoneOrders'
      | 'hasDessertStand'
      | 'hasTapasStand'
    >
  >
): number {
  return computeBalancedSpawnIntervalMs({
    baseSpawnIntervalMs,
    capacities,
    nextPartyWeight,
    levelNumber: options?.levelNumber,
    difficulty: options?.difficulty,
    levelType: options?.levelType,
    hasPhoneOrders: options?.hasPhoneOrders,
    hasDessertStand: options?.hasDessertStand,
    hasTapasStand: options?.hasTapasStand,
  });
}
