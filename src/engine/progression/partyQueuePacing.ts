import { TableCapacity } from '../../types/game';
import { computeBalancedSpawnIntervalMs, SpawnPacingContext } from '../spawnPacing';

/**
 * Builds a randomly shuffled party-size queue using bag-shuffled batches matching the floor's
 * active table capacities (e.g., [4, 2, 2, 2, 2, 2] yields random permutations of one 3-4p
 * party and five 1-2p parties per 6-party batch) with cross-batch singleton anti-clump guards.
 */
export function buildDailyPartySizeQueue(
  totalParties: number,
  capacities: TableCapacity[],
  rng: () => number
): number[] {
  const safeTotal = Math.max(1, totalParties);
  const baseCaps: TableCapacity[] = capacities.length > 0 ? [...capacities] : [2];
  const hasVariety = baseCaps.some((c) => c !== baseCaps[0]);
  const countByTier = new Map<TableCapacity, number>();
  for (const c of baseCaps) {
    countByTier.set(c, (countByTier.get(c) ?? 0) + 1);
  }

  const queue: number[] = [];
  let prevTier: TableCapacity | null = null;

  while (queue.length < safeTotal) {
    const batch = [...baseCaps];
    // Fisher-Yates shuffle each batch independently
    for (let i = batch.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [batch[i], batch[j]] = [batch[j], batch[i]];
    }

    // Prevent singleton tiers (e.g., a single 4p or 6p table) from appearing back-to-back across batch seams
    if (
      hasVariety &&
      prevTier !== null &&
      batch[0] === prevTier &&
      (countByTier.get(prevTier) ?? 0) === 1
    ) {
      const candidates: number[] = [];
      for (let k = 1; k < batch.length; k++) {
        if (batch[k] !== prevTier) candidates.push(k);
      }
      if (candidates.length > 0) {
        const swapIdx = candidates[Math.floor(rng() * candidates.length)];
        [batch[0], batch[swapIdx]] = [batch[swapIdx], batch[0]];
      }
    }

    for (let i = 0; i < batch.length && queue.length < safeTotal; i++) {
      const cap = batch[i];
      if (cap === 6) {
        queue.push(rng() < 0.65 ? 6 : 5);
      } else if (cap === 4) {
        queue.push(rng() < 0.65 ? 4 : 3);
      } else {
        queue.push(rng() < 0.72 ? 2 : 1);
      }
      prevTier = cap;
    }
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
