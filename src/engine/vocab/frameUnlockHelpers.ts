import { CAMPAIGN_LEVELS } from '../../data/curriculum';
import { getCurriculumTierForLevel } from '../../data/curriculum/worldScale';

const FALLBACK_STEP_UNLOCK_SHIFTS: Record<number, number> = {
  1: 1,
  2: 2,
  3: 6,
  4: 11,
  6: 13,
  7: 16,
  8: 5,
  9: 21,
  10: 24,
};

let cachedLevelCount = -1;
let cachedFirstShiftByStep = new Map<number, number>();

function getStepUnlockMap(): Map<number, number> {
  if (cachedLevelCount === CAMPAIGN_LEVELS.length) {
    return cachedFirstShiftByStep;
  }

  const map = new Map<number, number>();
  for (const level of CAMPAIGN_LEVELS) {
    const candidates: number[] = [];
    if (typeof level.primaryStep === 'number') candidates.push(level.primaryStep);
    for (const s of level.legacySteps) candidates.push(s);

    for (const stepNum of candidates) {
      const existing = map.get(stepNum);
      if (existing === undefined || level.levelNumber < existing) {
        map.set(stepNum, level.levelNumber);
      }
    }
  }

  cachedLevelCount = CAMPAIGN_LEVELS.length;
  cachedFirstShiftByStep = map;
  return map;
}

/**
 * Returns the earliest campaign shift that introduces `stepNumber`,
 * derived dynamically from `CAMPAIGN_LEVELS` with a safe fallback.
 */
export function getFirstShiftForStep(stepNumber: number): number {
  const found = getStepUnlockMap().get(stepNumber);
  if (found !== undefined) return found;
  return FALLBACK_STEP_UNLOCK_SHIFTS[stepNumber] ?? 1;
}

/**
 * Semantic unlock check replacing hardcoded `shiftNumber > 12 / >= 14 / >= 16` thresholds.
 * Examples: `isStepUnlocked(6, shiftNumber)` for `ser`, `isStepUnlocked(7, shiftNumber)` for `estar`.
 */
export function isStepUnlocked(stepNumber: number, shiftNumber: number): boolean {
  return shiftNumber >= getFirstShiftForStep(stepNumber);
}

/** True from World 2 onward — activates harder scramble distractors cleanly across 120 or 384 levels. */
export function hasHarderDistractors(shiftNumber: number): boolean {
  return getCurriculumTierForLevel(shiftNumber) >= 2;
}

/** True once `ser` (Step 6) is unlocked or the player has reached World 2. */
export function hasSerFrameUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(6, shiftNumber) || getCurriculumTierForLevel(shiftNumber) >= 2;
}

/** True once `estar` (Step 7) is unlocked. */
export function hasEstarFrameUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(7, shiftNumber);
}

/** True once regular present-tense conjugation (Step 9) is unlocked or the player is in World 2+. */
export function hasPresentConjugationUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(9, shiftNumber) || getCurriculumTierForLevel(shiftNumber) >= 2;
}

export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findWholeWordMatch(
  text: string,
  candidate: string
): { start: number; span: string } | null {
  if (!candidate) return null;
  const rx = new RegExp(
    `(^|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])${escapeRegExp(candidate)}(?=$|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])`,
    'i'
  );
  const m = rx.exec(text);
  if (!m) return null;
  const start = m.index + m[1].length;
  return { start, span: text.slice(start, start + candidate.length) };
}
