import { TicketQuestion, WordSrsRecord } from '../types/game';
import { pickFreshId, ShiftSessionTracker, TableGenerationContext } from '../engine/shiftSession';
import { pickRandom, shuffleArray } from '../engine/spanishHelpers';

export interface CourseVocabLike {
  id: string;
}

/**
 * Selects a target item from a course pool with Spanish-parity priority:
 * 1. Due/overdue SRS items from `wordSrsById` (not yet used in this shift)
 * 2. Unseen items not yet in `discoveredWordIds`
 * 3. Fresh items not yet used in `tracker`
 * 4. Random fallback
 */
export function selectDueCourseVocab<T extends CourseVocabLike>(
  pool: T[],
  wordSrsById?: Record<string, WordSrsRecord>,
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  currentShift?: number
): T {
  const byId = new Map<string, T>(pool.map((item) => [item.id, item]));
  const used = tracker?.usedConceptIds;
  const effectiveShift = currentShift ?? tracker?.levelNumber ?? 9999;

  if (wordSrsById) {
    const dueIds: Array<{ id: string; nextDueShift: number; mistakeCount: number }> = [];
    for (const item of pool) {
      if (used?.has(item.id)) continue;
      const rec = wordSrsById[item.id];
      if (rec && rec.nextDueShift <= effectiveShift) {
        dueIds.push({
          id: item.id,
          nextDueShift: rec.nextDueShift,
          mistakeCount: rec.mistakeCount ?? 0,
        });
      }
    }
    if (dueIds.length > 0) {
      dueIds.sort((a, b) => b.mistakeCount - a.mistakeCount || a.nextDueShift - b.nextDueShift);
      const topSlice = dueIds.slice(0, Math.min(4, dueIds.length));
      const picked = byId.get(pickRandom(topSlice).id);
      if (picked) return picked;
    }
  }

  if (discoveredWordIds.length > 0) {
    const discoveredSet = new Set(discoveredWordIds);
    const unseen = pool.filter((item) => !discoveredSet.has(item.id) && !used?.has(item.id));
    if (unseen.length > 0) {
      return pickRandom(unseen);
    }
  }

  const freshId = pickFreshId(
    pool.map((item) => item.id),
    tracker
  );
  if (freshId && byId.has(freshId)) {
    return byId.get(freshId)!;
  }

  return pickRandom(pool);
}

/**
 * Recycles a missed question from the current shift when available and not
 * immediately repeated in the session tracker.
 */
export function pickRecycledWrongQuestion(
  wrongQuestions: TicketQuestion[],
  tracker?: ShiftSessionTracker,
  idPrefix: string = 'retry'
): TicketQuestion | null {
  if (!wrongQuestions || wrongQuestions.length === 0) return null;
  const fresh = wrongQuestions.filter(
    (q) => !q.conceptKey || !tracker?.usedConceptIds.has(q.conceptKey)
  );
  const candidate = fresh.length > 0 ? pickRandom(fresh) : pickRandom(wrongQuestions);
  return {
    ...candidate,
    id: `${idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  };
}

/**
 * Formats a localized table label using TableGenerationContext when available.
 */
export function resolveCourseTableLabel(
  prefix: string,
  tableCtx?: TableGenerationContext,
  fallbackIndex: number = 1
): string {
  const num = tableCtx ? (tableCtx.seatIndex % 8) + 1 : fallbackIndex;
  return `${prefix} ${String(num).padStart(2, '0')}`;
}

/**
 * Guarantees a deduplicated, shuffled choice list that always contains `correct`.
 */
export function dedupeChoices(
  correct: string,
  candidates: string[],
  fallbackPool: string[] = [],
  count: number = 4
): string[] {
  const seen = new Set<string>([correct.trim().toLowerCase()]);
  const result: string[] = [correct];

  for (const cand of [...candidates, ...fallbackPool]) {
    if (result.length >= count) break;
    const trimmed = cand.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  return shuffleArray(result);
}

/**
 * Splits a Japanese sentence along natural clause/particle boundaries
 * (instead of arbitrary fixed character widths) for SCRAMBLE tickets.
 */
export function segmentJapaneseSentence(sentence: string): string[] {
  const clean = sentence.trim().replace(/[。？！?!]+$/g, '');
  if (!clean) return [];

  // Split after punctuation or common Japanese particles/conjunctions while keeping them attached
  const rawParts = clean
    .split(/(?<=、|から|まで|ので|けど|ながら|は|が|を|に|で|へ|と|も|の)/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Merge tiny 1-char fragments with their neighbor so tokens feel natural
  const merged: string[] = [];
  for (const part of rawParts) {
    if (merged.length > 0 && part.length === 1 && !/[はがをにでへとも]/.test(part)) {
      merged[merged.length - 1] += part;
    } else if (merged.length > 0 && merged[merged.length - 1].length === 1) {
      merged[merged.length - 1] += part;
    } else {
      merged.push(part);
    }
  }

  // Cap at 5 chunks by merging trailing segments if overly granular
  while (merged.length > 5) {
    const last = merged.pop()!;
    merged[merged.length - 1] += last;
  }

  return merged;
}
