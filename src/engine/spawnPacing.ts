import { LevelConfig, LevelType, StarDifficulty, TableCapacity } from '../types/game';

export interface SpawnPacingContext {
  baseSpawnIntervalMs: number;
  capacities: TableCapacity[];
  nextPartyWeight?: number;
  levelNumber?: number;
  difficulty?: StarDifficulty;
  levelType?: LevelType;
  hasPhoneOrders?: boolean;
  hasDessertStand?: boolean;
}

/**
 * Estimates average table turnaround time (effective spawn-clock seconds) for a floor.
 * Accounts for reading (5.7s), order quiz (weighted), cooking/pass delivery (~4.2s),
 * eating (6.75s), payment celebration (1.0s), and 1.5s bussing + walking.
 * While the Menu Book is open, spawn timers tick at 0.55x, so each real quiz second
 * consumes ~0.55s of spawn timer budget.
 */
export function estimateAverageTableCycleSec(
  levelNumber: number,
  difficulty: StarDifficulty,
  levelType: LevelType = 'Vocab',
  hasPhoneOrders: boolean = levelNumber >= 7,
  hasDessertStand: boolean = levelNumber >= 41
): number {
  const readSec = 5.7;
  const quizEffectiveSec = levelType === 'Message' ? 4.4 : difficulty === 3 ? 2.8 : 3.2;
  const cookAndServeSec = 4.6;
  const eatSec = 6.75;
  const payAndBusSec = 2.7; // 1.0s celebration + 1.5s scrub + brief step
  const lateMechanicsOverhead =
    (hasPhoneOrders ? 1.1 : 0) +
    (hasDessertStand ? 1.4 : 0) +
    (levelNumber >= 41 ? 0.45 : 0); // photos & multi-tasking overhead

  return readSec + quizEffectiveSec + cookAndServeSec + eatSec + payAndBusSec + lateMechanicsOverhead;
}

/**
 * Computes difficulty-scaled target base spawn interval from a shift's baseSpawnIntervalMs.
 */
export function getDifficultySpawnIntervalMs(
  level: Pick<LevelConfig, 'levelNumber' | 'type' | 'baseSpawnIntervalMs'>,
  difficulty: StarDifficulty
): number {
  if (difficulty === 1) return level.baseSpawnIntervalMs;
  if (difficulty === 2) {
    return Math.max(4600, Math.round(level.baseSpawnIntervalMs * 0.88));
  }
  return Math.max(4100, Math.round(level.baseSpawnIntervalMs * 0.78));
}

/**
 * Computes balanced customer arrival intervals relative to:
 * 1) Active table count (`capacities.length`) & total seats so smaller layouts
 *    (2-5 tables, including early worlds and world-opener resets) never overflow the 6-slot queue.
 * 2) Average table turnover cycle + queue headroom factor so every level is mathematically winnable
 *    while preserving brisk arcade flow as more tables unlock.
 * 3) Next party complexity weight (Weight 1 quick word vs. Weight 5 multi-blank note).
 */
export function computeBalancedSpawnIntervalMs({
  baseSpawnIntervalMs,
  capacities,
  nextPartyWeight = 3,
  levelNumber = 1,
  difficulty = 1,
  levelType = 'Vocab',
  hasPhoneOrders,
  hasDessertStand,
}: SpawnPacingContext): number {
  const tableCount = Math.max(2, capacities.length);
  const phoneEnabled = hasPhoneOrders ?? levelNumber >= 7;
  const dessertEnabled = hasDessertStand ?? levelNumber >= 41;

  // Sustainable floor service interval = cycleSec / tableCount
  const avgCycleSec = estimateAverageTableCycleSec(
    levelNumber,
    difficulty,
    levelType,
    phoneEnabled,
    dessertEnabled
  );
  const sustainablePerPartyMs = (avgCycleSec / tableCount) * 1000;

  // Early tutorial shifts get extra breathing room; 3★ Peak Rush & Rush/Boss tighten closer to throughput
  const tutorialMargin =
    levelNumber <= 2
      ? 1.18
      : levelNumber <= 5
      ? 1.14
      : levelNumber <= 10
      ? 1.09
      : levelNumber <= 20
      ? 1.05
      : 1.02;

  const difficultyMargin = difficulty === 1 ? 1.12 : difficulty === 2 ? 1.02 : 0.94;
  const typeMargin =
    levelType === 'Message' ? 1.08 : levelType === 'Rush' || levelType === 'Boss' ? 0.94 : 1.0;

  // Scale base spawn cadence gently by table density (more tables -> slightly brisker arcade rhythm)
  const tableDensityFactor = Math.max(
    0.72,
    Math.min(1.22, 1.24 - (tableCount - 2) * 0.085)
  );
  const weightFactor = nextPartyWeight === 5 ? 1.16 : nextPartyWeight === 1 ? 0.86 : 1.0;

  const arcadeTargetMs =
    baseSpawnIntervalMs * tableDensityFactor * weightFactor * tutorialMargin * typeMargin * 1.48;

  // Enforce mathematical throughput floor: never spawn faster than the floor + 6-slot queue can safely turn over
  const safeQueueFloorMs =
    sustainablePerPartyMs * difficultyMargin * tutorialMargin * (nextPartyWeight === 5 ? 1.08 : 1.0);

  // Absolute arcade readability bounds so slow shifts stay snappy & fast shifts stay readable
  const hardFloorMs = difficulty === 3 ? 6200 : difficulty === 2 ? 6800 : 7400;
  const hardCeilingMs = levelNumber <= 4 ? 16000 : levelType === 'Message' ? 15200 : 14500;

  const blendedMs = Math.max(arcadeTargetMs, safeQueueFloorMs, hardFloorMs);
  return Math.round(Math.min(hardCeilingMs, blendedMs));
}

export interface ShiftPacingAuditRow {
  levelNumber: number;
  difficulty: StarDifficulty;
  tableCount: number;
  totalSeats: number;
  targetOrders: number;
  avgIntervalSec: number;
  sustainableIntervalSec: number;
  estimatedPeakQueue: number;
  estimatedShiftMinutes: number;
}

/**
 * Deterministic queue-depth simulator used to verify zero unavoidable queue overflow across all 120 shifts.
 */
export function auditShiftPacing(
  level: Pick<LevelConfig, 'levelNumber' | 'type' | 'baseSpawnIntervalMs'>,
  difficulty: StarDifficulty,
  capacities: TableCapacity[],
  targetOrders: number,
  partyWeights: number[]
): ShiftPacingAuditRow {
  const diffBaseMs = getDifficultySpawnIntervalMs(level, difficulty);
  const avgCycleSec = estimateAverageTableCycleSec(
    level.levelNumber,
    difficulty,
    level.type,
    level.levelNumber >= 7,
    level.levelNumber >= 41
  );

  const intervalsSec = Array.from({ length: Math.max(1, targetOrders - 1) }, (_, idx) => {
    const w = partyWeights[(idx + 1) % Math.max(1, partyWeights.length)] ?? 3;
    return (
      computeBalancedSpawnIntervalMs({
        baseSpawnIntervalMs: diffBaseMs,
        capacities,
        nextPartyWeight: w,
        levelNumber: level.levelNumber,
        difficulty,
        levelType: level.type,
      }) / 1000
    );
  });

  // Discrete event check assuming steady player response (each table turns over in avgCycleSec)
  const tableCount = capacities.length;
  const tableFreeAt = Array.from({ length: tableCount }, () => 0);
  let t = 0;
  let waiting = 1; // Party #1 arrives at t=0
  let peakQueue = 1;

  // Seat party #1
  waiting = 0;
  tableFreeAt[0] = avgCycleSec;

  for (let i = 0; i < intervalsSec.length; i++) {
    t += intervalsSec[i];
    // Free any tables finished by time t and seat waiting parties FIFO
    for (let s = 0; s < tableCount; s++) {
      if (waiting > 0 && tableFreeAt[s] <= t) {
        waiting--;
        tableFreeAt[s] = Math.max(t, tableFreeAt[s]) + avgCycleSec;
      }
    }
    waiting++;
    // Immediately seat newly arrived party if a table is free
    for (let s = 0; s < tableCount; s++) {
      if (waiting > 0 && tableFreeAt[s] <= t) {
        waiting--;
        tableFreeAt[s] = t + avgCycleSec;
      }
    }
    if (waiting > peakQueue) peakQueue = waiting;
  }

  const avgIntervalSec =
    intervalsSec.reduce((a, b) => a + b, 0) / Math.max(1, intervalsSec.length);
  const lastDone = Math.max(t, ...tableFreeAt);

  return {
    levelNumber: level.levelNumber,
    difficulty,
    tableCount,
    totalSeats: capacities.reduce((s, c) => s + c, 0),
    targetOrders,
    avgIntervalSec: Number(avgIntervalSec.toFixed(2)),
    sustainableIntervalSec: Number((avgCycleSec / tableCount).toFixed(2)),
    estimatedPeakQueue: peakQueue,
    estimatedShiftMinutes: Number((lastDone / 60).toFixed(2)),
  };
}
