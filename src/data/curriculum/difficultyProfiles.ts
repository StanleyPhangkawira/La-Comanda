import { LevelConfig, StarDifficulty } from '../../types/game';
import { getDifficultySpawnIntervalMs } from '../../engine/spawnPacing';
import { CAMPAIGN_LEVELS } from './campaignLevels';
import { isMidWorldBoss, isWorldBoss } from './worldScale';

export interface DifficultyProfile {
  difficulty: StarDifficulty;
  label: string;
  description: string;
  targetOrders: number;
  targetWeight: number;
  estimatedMinGuests: number;
  estimatedMaxGuests: number;
  goalScore: number;
  expertScore: number;
  spawnIntervalMs: number;
  heartLossSeconds: number;
}

/**
 * Hidden 1★ weight budget scaling cleanly from 18–24 in World 1 up to 36–54 in late Worlds/Bosses.
 * Works seamlessly across both 120-level (Wave 1–2) and 384-level (Wave 3+) campaign tables.
 */
export function getBaseShiftWeight(level: LevelConfig): number {
  const n = level.levelNumber;
  const maxShifts = Math.max(1, CAMPAIGN_LEVELS.length - 1);
  const worldProgress = Math.max(0, Math.min(1, (n - 1) / maxShifts)); // 0..1
  let base = Math.round(18 + worldProgress * 26); // 18..44 across full campaign

  if (level.type === 'Message') {
    base = Math.max(base, 22 + Math.round(worldProgress * 18));
  } else if (level.type === 'Review') {
    // Dedicated SRS recall shift: slightly higher budget for broader word variety without boss pressure
    base += 2;
  } else if (level.type === 'Rush') {
    base += 5;
  } else if (level.type === 'Boss') {
    if (isMidWorldBoss(n)) {
      base += 4;
    } else if (isWorldBoss(n)) {
      base += 8;
    } else {
      base += 8;
    }
  }

  return Math.max(18, Math.min(54, base));
}

/**
 * Computes playable, balanced pacing for 1★ (Relaxed), 2★ (Busy), and 3★ (Peak Rush).
 */
export function getDifficultyProfile(
  level: LevelConfig,
  difficulty: StarDifficulty
): DifficultyProfile {
  const isMessageHeavy = level.type === 'Message';
  const isReviewShift = level.type === 'Review';
  const baseWeight = getBaseShiftWeight(level);
  const weightMultiplier = difficulty === 1 ? 1 : difficulty === 2 ? 1.35 : 1.7;
  const targetWeight = Math.round(baseWeight * weightMultiplier);

  // Average weight per table-question: Message notes (~2.55), standard (~2.2), Review quick recall (~2.05)
  const avgDivisor = isMessageHeavy ? 2.55 : isReviewShift ? 2.05 : 2.2;
  const approxTables = Math.max(5, Math.round(targetWeight / avgDivisor));
  const estimatedMinGuests = Math.max(4, Math.floor(approxTables * 0.85));
  const estimatedMaxGuests = Math.max(estimatedMinGuests + 2, Math.ceil(approxTables * 1.18));

  const goalScore = Math.floor(Math.round(approxTables * 260) / 6);
  // Lowered significantly to leave room for strategic in-level upgrades & locked tables
  const expertScore = Math.floor(Math.round(approxTables * 260) / 6) * 3;

  const spawnIntervalMs = getDifficultySpawnIntervalMs(level, difficulty);

  if (difficulty === 1) {
    return {
      difficulty: 1,
      label: '1★ Relaxed',
      description: 'Comfortable pace · Ideal for new words',
      targetOrders: approxTables,
      targetWeight,
      estimatedMinGuests,
      estimatedMaxGuests,
      goalScore,
      expertScore,
      spawnIntervalMs,
      heartLossSeconds: isMessageHeavy ? 23 : isReviewShift ? 21 : 20,
    };
  }
  if (difficulty === 2) {
    return {
      difficulty: 2,
      label: '2★ Busy',
      description: 'More tables · Brisk café rhythm',
      targetOrders: approxTables,
      targetWeight,
      estimatedMinGuests,
      estimatedMaxGuests,
      goalScore,
      expertScore,
      spawnIntervalMs,
      heartLossSeconds: isMessageHeavy ? 21 : isReviewShift ? 19 : 18,
    };
  }
  return {
    difficulty: 3,
    label: '3★ Peak Rush',
    description: 'Full house · Fast service challenge',
    targetOrders: approxTables,
    targetWeight,
    estimatedMinGuests,
    estimatedMaxGuests,
    goalScore,
    expertScore,
    spawnIntervalMs,
    heartLossSeconds: isMessageHeavy ? 19 : isReviewShift ? 17 : 16,
  };
}
