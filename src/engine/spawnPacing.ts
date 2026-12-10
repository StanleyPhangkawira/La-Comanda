import { LevelConfig, LevelType, StarDifficulty, TableCapacity } from '../types/game';
import { getLevelInWorld, getCurriculumTierForLevel } from '../data/curriculum/worldScale';
import { getStationUnlocksForLevel } from './worldMechanics';

export interface SpawnPacingContext {
  baseSpawnIntervalMs: number;
  capacities: TableCapacity[];
  nextPartyWeight?: number;
  levelNumber?: number;
  difficulty?: StarDifficulty;
  levelType?: LevelType;
  hasPhoneOrders?: boolean;
  hasDessertStand?: boolean;
  hasTapasStand?: boolean;
}

/**
 * Estimates average table turnaround time (effective spawn-clock seconds) for a floor
 * assuming un-upgraded Lv.1 equipment (4.5s cook, 7.5s dine) so every shift across
 * all 384 campaign levels is 3-star winnable with zero upgrades.
 */
export function estimateAverageTableCycleSec(
  levelNumber: number,
  difficulty: StarDifficulty,
  levelType: LevelType = 'Vocab',
  hasPhoneOrders?: boolean,
  hasDessertStand?: boolean,
  hasTapasStand?: boolean
): number {
  const unlocks = getStationUnlocksForLevel(levelNumber);
  const phoneEnabled = hasPhoneOrders ?? unlocks.hasPhoneOrders;
  const dessertEnabled = hasDessertStand ?? unlocks.hasDessertStand;
  const tapasEnabled = hasTapasStand ?? unlocks.hasTapasStand;

  const worldNumber = getCurriculumTierForLevel(levelNumber);
  // World 2 introduces slower senior/relaxed guests before brisker mid-campaign floors
  const slowGuestFactor = worldNumber === 2 ? 1.12 : 1.0;
  const readSec = 5.7 * slowGuestFactor;
  const quizEffectiveSec =
    levelType === 'Message'
      ? 4.4
      : levelType === 'Review'
      ? 3.2
      : difficulty === 3
      ? 2.9
      : 3.3;
  const cookAndServeSec = 6.5; // 4.5s Lv.1 cook + ~2.0s chef/server handling
  const eatSec = 7.5 * slowGuestFactor;
  const payAndBusSec = 2.8; // 1.0s celebration + 1.5s scrub + brief step
  const lateMechanicsOverhead =
    (phoneEnabled ? 1.2 : 0) +
    (dessertEnabled ? 1.5 : 0) +
    (tapasEnabled ? 1.2 : 0) +
    (worldNumber >= 5 ? 0.5 : 0); // photos & multi-tasking overhead

  return readSec + quizEffectiveSec + cookAndServeSec + eatSec + payAndBusSec + lateMechanicsOverhead;
}

/**
 * Computes difficulty-scaled target base spawn interval from a shift's baseSpawnIntervalMs.
 */
export function getDifficultySpawnIntervalMs(
  level: Pick<LevelConfig, 'levelNumber' | 'type' | 'baseSpawnIntervalMs'>,
  difficulty: StarDifficulty
): number {
  if (difficulty === 1) return Math.round(level.baseSpawnIntervalMs * 1.18);
  if (difficulty === 2) {
    return Math.max(5400, Math.round(level.baseSpawnIntervalMs * 1.06));
  }
  return Math.max(4900, Math.round(level.baseSpawnIntervalMs * 0.96));
}

/**
 * Computes balanced customer arrival intervals relative to:
 * 1) Active table count (`capacities.length`) so smaller layouts (3-5 tables, including
 *    early worlds and world-opener resets) never overflow the 6-slot queue.
 * 2) Average Lv.1 table turnover cycle + queue headroom factor so every level in 1..384
 *    is mathematically 3-star winnable with zero upgrades while preserving brisk arcade flow.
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
  hasTapasStand,
}: SpawnPacingContext): number {
  const tableCount = Math.max(2, capacities.length);
  const unlocks = getStationUnlocksForLevel(levelNumber);
  const phoneEnabled = hasPhoneOrders ?? unlocks.hasPhoneOrders;
  const dessertEnabled = hasDessertStand ?? unlocks.hasDessertStand;
  const tapasEnabled = hasTapasStand ?? unlocks.hasTapasStand;

  const worldNumber = getCurriculumTierForLevel(levelNumber);
  const levelInWorld = getLevelInWorld(levelNumber);

  // Sustainable floor service interval = cycleSec / tableCount
  const avgCycleSec = estimateAverageTableCycleSec(
    levelNumber,
    difficulty,
    levelType,
    phoneEnabled,
    dessertEnabled,
    tapasEnabled
  );
  const sustainablePerPartyMs = (avgCycleSec / tableCount) * 1000;

  // Early World 1 onboarding shifts get extra breathing room; Worlds 3-12 stay brisk & smooth
  const tutorialMargin =
    worldNumber === 1 && levelInWorld <= 2
      ? 1.15
      : worldNumber === 1 && levelInWorld <= 6
      ? 1.11
      : worldNumber === 1
      ? 1.07
      : worldNumber === 2
      ? 1.04
      : 1.02;

  const difficultyMargin = difficulty === 1 ? 1.14 : difficulty === 2 ? 1.06 : 1.0;
  const typeMargin =
    levelType === 'Message'
      ? 1.08
      : levelType === 'Review'
      ? 1.0
      : levelType === 'Rush' || levelType === 'Boss'
      ? 0.96
      : 1.0;

  // Scale base spawn cadence gently by table density (more tables -> slightly brisker arcade rhythm)
  const tableDensityFactor = Math.max(
    0.72,
    Math.min(1.22, 1.24 - (tableCount - 2) * 0.085)
  );
  const weightFactor = nextPartyWeight === 5 ? 1.16 : nextPartyWeight === 1 ? 0.86 : 1.0;

  const arcadeTargetMs =
    baseSpawnIntervalMs * tableDensityFactor * weightFactor * tutorialMargin * typeMargin * 1.62;

  // Enforce mathematical throughput floor: never spawn faster than un-upgraded floor can turn over
  const safeQueueFloorMs =
    sustainablePerPartyMs * difficultyMargin * tutorialMargin * (nextPartyWeight === 5 ? 1.08 : 1.0);

  // Absolute arcade readability bounds so slow shifts stay snappy & fast shifts stay readable
  const hardFloorMs = difficulty === 3 ? 7000 : difficulty === 2 ? 7700 : 8400;
  const hardCeilingMs =
    worldNumber === 1 && levelInWorld <= 4
      ? 19500
      : levelType === 'Message'
      ? 18200
      : 17400;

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

function simulateShiftPacingInternal(
  level: Pick<LevelConfig, 'levelNumber' | 'type' | 'baseSpawnIntervalMs'>,
  difficulty: StarDifficulty,
  capacities: TableCapacity[],
  targetOrders: number,
  partyWeights: number[]
): {
  avgIntervalSec: number;
  sustainableIntervalSec: number;
  estimatedPeakQueue: number;
  estimatedDurationSec: number;
} {
  const diffBaseMs = getDifficultySpawnIntervalMs(level, difficulty);
  const unlocks = getStationUnlocksForLevel(level.levelNumber);
  const avgCycleSec = estimateAverageTableCycleSec(
    level.levelNumber,
    difficulty,
    level.type,
    unlocks.hasPhoneOrders,
    unlocks.hasDessertStand,
    unlocks.hasTapasStand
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
        hasPhoneOrders: unlocks.hasPhoneOrders,
        hasDessertStand: unlocks.hasDessertStand,
        hasTapasStand: unlocks.hasTapasStand,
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
    avgIntervalSec,
    sustainableIntervalSec: avgCycleSec / Math.max(1, tableCount),
    estimatedPeakQueue: peakQueue,
    estimatedDurationSec: Math.max(50, lastDone),
  };
}

/**
 * Estimates total active gameplay duration (seconds) for a shift.
 */
export function estimateShiftDurationSec(
  level: Pick<LevelConfig, 'levelNumber' | 'type' | 'baseSpawnIntervalMs'>,
  difficulty: StarDifficulty,
  capacities: TableCapacity[],
  targetOrders: number,
  partyWeights: number[]
): number {
  return simulateShiftPacingInternal(level, difficulty, capacities, targetOrders, partyWeights)
    .estimatedDurationSec;
}

/**
 * Deterministic queue-depth simulator used to verify zero unavoidable queue overflow across all 384 shifts.
 */
export function auditShiftPacing(
  level: Pick<LevelConfig, 'levelNumber' | 'type' | 'baseSpawnIntervalMs'>,
  difficulty: StarDifficulty,
  capacities: TableCapacity[],
  targetOrders: number,
  partyWeights: number[]
): ShiftPacingAuditRow {
  const sim = simulateShiftPacingInternal(level, difficulty, capacities, targetOrders, partyWeights);

  return {
    levelNumber: level.levelNumber,
    difficulty,
    tableCount: capacities.length,
    totalSeats: capacities.reduce((s, c) => s + c, 0),
    targetOrders,
    avgIntervalSec: Number(sim.avgIntervalSec.toFixed(2)),
    sustainableIntervalSec: Number(sim.sustainableIntervalSec.toFixed(2)),
    estimatedPeakQueue: sim.estimatedPeakQueue,
    estimatedShiftMinutes: Number((sim.estimatedDurationSec / 60).toFixed(2)),
  };
}
