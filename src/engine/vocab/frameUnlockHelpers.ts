import { getActiveCourseId } from '../../courses/activeCourse';
import { getCourseCampaignLevels } from '../../courses/courseRegistry';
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

let cachedCourseKey = '';
let cachedLevelCount = -1;
let cachedFirstShiftByStep = new Map<number, number>();

function getStepUnlockMap(): Map<number, number> {
  const courseId = getActiveCourseId();
  const levels = getCourseCampaignLevels(courseId);
  if (cachedCourseKey === courseId && cachedLevelCount === levels.length) {
    return cachedFirstShiftByStep;
  }

  const map = new Map<number, number>();
  for (const level of levels) {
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

  cachedCourseKey = courseId;
  cachedLevelCount = levels.length;
  cachedFirstShiftByStep = map;
  return map;
}

/**
 * Returns the earliest campaign shift that introduces `stepNumber`,
 * derived dynamically from the active course's levels with a safe fallback.
 */
export function getFirstShiftForStep(stepNumber: number): number {
  const found = getStepUnlockMap().get(stepNumber);
  if (found !== undefined) return found;
  return FALLBACK_STEP_UNLOCK_SHIFTS[stepNumber] ?? 1;
}

/**
 * Semantic unlock check replacing hardcoded `shiftNumber > 12 / >= 14 / >= 16` thresholds.
 */
export function isStepUnlocked(stepNumber: number, shiftNumber: number): boolean {
  return shiftNumber >= getFirstShiftForStep(stepNumber);
}

/** True from Tour 1 Tier 2 onward — activates harder scramble distractors cleanly. */
export function hasHarderDistractors(shiftNumber: number): boolean {
  return getCurriculumTierForLevel(shiftNumber) >= 2;
}

/** True once `ser` (Step 6) is unlocked. */
export function hasSerFrameUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(6, shiftNumber);
}

/** True once `estar` (Step 7) is unlocked. */
export function hasEstarFrameUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(7, shiftNumber);
}

/** True once `gustar` (Step 14) is unlocked. */
export function hasGustarFrameUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(14, shiftNumber);
}

/** True once possessives `mi/tu/su` (Step 33) are unlocked. */
export function hasPossessiveFrameUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(33, shiftNumber);
}

/** True once contractions `al/del` (Step 5) are unlocked. */
export function hasContractionsFrameUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(5, shiftNumber);
}

/** True once regular present-tense conjugation (Step 9) is unlocked. */
export function hasPresentConjugationUnlocked(shiftNumber: number): boolean {
  return isStepUnlocked(9, shiftNumber);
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
