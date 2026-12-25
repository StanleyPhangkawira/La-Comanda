import { TicketQuestion, VocabItem, WordSrsRecord } from '../types/game';
import { pickFreshId, ShiftSessionTracker, TableGenerationContext } from '../engine/shiftSession';
import { pickRandom, shuffleArray } from '../engine/spanishHelpers';
import { selectSrsReviewWord } from '../engine/srsSelector';

export interface CourseVocabLike {
  id: string;
  headword?: string;
  singular?: string;
  kanji?: string;
  kana?: string;
  romaji?: string;
  english?: string;
  wordType?: string;
  kind?: string;
  unlockShift?: number;
}

/**
 * Removes bracketed pronunciation hints like "[mizu]" or "[koohii]" from English glosses
 * so prompts, multiple-choice labels, and typed English answers never leak or require romaji.
 */
export function stripBracketedHints(raw: string): string {
  return raw.replace(/\s*\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
}

function normalizeGlossTokens(raw?: string): Set<string> {
  const tokens = new Set<string>();
  if (!raw) return tokens;
  const cleaned = stripBracketedHints(raw)
    .replace(/\([^)]*\)/g, ' ')
    .toLowerCase();
  for (const part of cleaned.split(/[\/,;]+/)) {
    const trimmed = part
      .replace(/^to\s+/i, '')
      .replace(/^(a|an|the)\s+/i, '')
      .trim();
    if (trimmed.length >= 2) tokens.add(trimmed);
  }
  return tokens;
}

function normalizedForm(raw?: string): string {
  return (raw || '').trim().toLowerCase();
}

/**
 * Returns true if two course vocabulary items could confuse a learner as simultaneous
 * choices (same headword case-insensitively, same kana/romaji homophone, or shared
 * primary English meaning).
 */
export function areCourseVocabEquivalent(a: CourseVocabLike, b: CourseVocabLike): boolean {
  if (a.id === b.id) return true;

  const headA = normalizedForm(a.headword ?? a.singular ?? a.kanji);
  const headB = normalizedForm(b.headword ?? b.singular ?? b.kanji);
  if (headA && headB && headA === headB) return true;

  const kanaA = normalizedForm(a.kana);
  const kanaB = normalizedForm(b.kana);
  if (kanaA && kanaB && kanaA === kanaB) return true;

  const romA = normalizedForm(a.romaji);
  const romB = normalizedForm(b.romaji);
  if (romA && romB && romA === romB) return true;

  const glossA = normalizeGlossTokens(a.english);
  const glossB = normalizeGlossTokens(b.english);
  for (const tok of glossA) {
    if (glossB.has(tok)) return true;
  }

  return false;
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
  const maxPoolShift = pool.reduce((acc, item) => Math.max(acc, item.unlockShift ?? 1), 1);
  const effectiveShift = currentShift ?? tracker?.levelNumber ?? maxPoolShift;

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
 * Selects a review word for non-Spanish Review shifts using the unified SRS
 * world-bucket mix policy (50/50 on x8/x15, 70/30 on x24/x30, 60/40 otherwise).
 */
export function selectCourseReviewTarget(
  unlockedCatalog: VocabItem[],
  currentShift: number,
  wordSrsById?: Record<string, WordSrsRecord>,
  tracker?: ShiftSessionTracker,
  extraExcludeIds?: Set<string>
): VocabItem | null {
  if (unlockedCatalog.length === 0) return null;
  const excludeIds = new Set<string>();
  if (tracker) {
    for (const id of tracker.usedConceptIds) excludeIds.add(id);
  }
  if (extraExcludeIds) {
    for (const id of extraExcludeIds) excludeIds.add(id);
  }
  return selectSrsReviewWord(unlockedCatalog, currentShift, wordSrsById, excludeIds);
}

/**
 * Picks same-POS, non-equivalent distractors before falling back to the broader pool.
 */
export function pickNonEquivalentDistractors<T extends CourseVocabLike>(
  target: T,
  sameTypePool: T[],
  fallbackPool: T[],
  formatChoice: (item: T) => string,
  count: number = 3
): string[] {
  const chosen: T[] = [];
  const tryAdd = (source: T[]) => {
    for (const item of shuffleArray(source)) {
      if (chosen.length >= count) break;
      if (areCourseVocabEquivalent(target, item)) continue;
      if (chosen.some((prev) => areCourseVocabEquivalent(prev, item))) continue;
      chosen.push(item);
    }
  };
  tryAdd(sameTypePool);
  if (chosen.length < count) {
    tryAdd(fallbackPool);
  }
  return chosen.map(formatChoice);
}

/**
 * Extracts up to 2 unlocked vocab IDs genuinely present in a grammar sentence so
 * grammar tickets also award Almanac discovery & SRS progress.
 */
export function extractCourseFeaturedWordIds(
  sentence: string,
  catalog: VocabItem[],
  maxShift: number,
  limit: number = 2
): string[] {
  if (!sentence || catalog.length === 0) return [];
  const lower = sentence.toLowerCase();
  const matched: Array<{ id: string; len: number }> = [];
  const seen = new Set<string>();

  for (const item of catalog) {
    if (item.unlockShift > maxShift) continue;
    const head = item.headword.trim();
    if (head.length < 2) continue;
    const headLower = head.toLowerCase();
    const isLatin = /^[a-zäöüß\s'-]+$/i.test(head);
    const hit = isLatin
      ? new RegExp(`(^|[^a-zäöüß])${headLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-zäöüß]|$)`, 'i').test(lower)
      : sentence.includes(head);
    if (hit && !seen.has(item.id)) {
      seen.add(item.id);
      matched.push({ id: item.id, len: head.length });
    }
  }

  matched.sort((a, b) => b.len - a.len);
  return matched.slice(0, limit).map((m) => m.id);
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

  const rawParts = clean
    .split(/(?<=、|から|まで|ので|けど|ながら|は|が|を|に|で|へ|と|も|の)/)
    .map((s) => s.trim())
    .filter(Boolean);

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

  while (merged.length > 5) {
    const last = merged.pop()!;
    merged[merged.length - 1] += last;
  }

  return merged;
}
