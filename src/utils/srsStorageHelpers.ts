import { WordSrsRecord } from '../types/game';
import { TOTAL_CAMPAIGN_LEVELS } from '../data/curriculum/worldScale';
import { bumpSrsRevision } from '../engine/cache/vocabIndexCache';

/**
 * Interval ladder (in campaign shifts) for consecutive correct no-reveal answers:
 * streak 1 -> +2, streak 2 -> +5, streak 3 -> +12, streak 4 -> +25, streak 5+ -> +50.
 */
export const SRS_INTERVALS = [2, 5, 12, 25, 50] as const;

function sanitizePositiveShift(raw: unknown, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  const floored = Math.floor(raw);
  if (floored < 1) return fallback;
  return Math.min(TOTAL_CAMPAIGN_LEVELS + 100, floored);
}

function sanitizeNonNegativeInt(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) return 0;
  return Math.floor(raw);
}

/**
 * Sanitizes a persisted `wordSrsById` map loaded from localStorage or JSON import.
 */
export function sanitizeWordSrsById(raw: unknown): Record<string, WordSrsRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean: Record<string, WordSrsRecord> = {};
  for (const [key, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!key || !entry || typeof entry !== 'object') continue;
    const rec = entry as Partial<WordSrsRecord>;
    const wordId = typeof rec.wordId === 'string' && rec.wordId.trim() ? rec.wordId.trim() : key;
    clean[wordId] = {
      wordId,
      seenCount: sanitizeNonNegativeInt(rec.seenCount),
      correctStreak: sanitizeNonNegativeInt(rec.correctStreak),
      mistakeCount: sanitizeNonNegativeInt(rec.mistakeCount),
      lastSeenShift: sanitizePositiveShift(rec.lastSeenShift, 1),
      nextDueShift: sanitizePositiveShift(rec.nextDueShift, 1),
    };
  }
  return clean;
}

/**
 * Pure SRS update helper invoked when a ticket featuring vocabulary word IDs is answered.
 * - Correct without reveal: increments `correctStreak` and schedules `nextDueShift` along `SRS_INTERVALS`.
 * - Wrong or revealed: resets `correctStreak` to 0, increments `mistakeCount`, and sets `nextDueShift = shift + 1`.
 */
export function updateWordSrsRecords(
  existing: Record<string, WordSrsRecord> | undefined,
  wordIds: string[],
  currentShift: number,
  wasCorrectWithoutReveal: boolean
): Record<string, WordSrsRecord> {
  const uniqueIds = Array.from(
    new Set(wordIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
  );
  if (uniqueIds.length === 0) {
    return existing ? { ...existing } : {};
  }

  const safeShift = Math.max(1, Math.floor(Number.isFinite(currentShift) ? currentShift : 1));
  const next: Record<string, WordSrsRecord> = existing ? { ...existing } : {};

  for (const wordId of uniqueIds) {
    const prev = next[wordId];
    const seenCount = (prev?.seenCount ?? 0) + 1;

    if (wasCorrectWithoutReveal) {
      const prevStreak = prev?.correctStreak ?? 0;
      const nextStreak = prevStreak + 1;
      const intervalIdx = Math.min(prevStreak, SRS_INTERVALS.length - 1);
      const interval = SRS_INTERVALS[intervalIdx];
      next[wordId] = {
        wordId,
        seenCount,
        correctStreak: nextStreak,
        mistakeCount: prev?.mistakeCount ?? 0,
        lastSeenShift: safeShift,
        nextDueShift: safeShift + interval,
      };
    } else {
      next[wordId] = {
        wordId,
        seenCount,
        correctStreak: 0,
        mistakeCount: (prev?.mistakeCount ?? 0) + 1,
        lastSeenShift: safeShift,
        nextDueShift: safeShift + 1,
      };
    }
  }

  bumpSrsRevision();
  return next;
}
