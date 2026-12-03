import { TicketQuestion, VocabDomain, WordSrsRecord } from '../types/game';
import { pickFreshId, ShiftSessionTracker } from './shiftSession';
import { getSrsPriorityTier } from './srsSelector';

export interface SpiralSelectableItem {
  id: string;
  unlockShift?: number;
  domain?: VocabDomain;
}

/**
 * Builds a Set of concept/word IDs extracted from recent player mistakes (`wrongQuestions`)
 * so both grammar drills and spiral vocab review naturally revisit weak items.
 */
export function buildWeakConceptIdSet(wrongQuestions: TicketQuestion[] = []): Set<string> {
  const weak = new Set<string>();
  for (const wq of wrongQuestions) {
    if (wq.conceptKey) {
      for (const part of wq.conceptKey.split('|')) {
        if (part) weak.add(part);
      }
    }
    if (wq.featuredWordIds) {
      for (const id of wq.featuredWordIds) {
        weak.add(id);
      }
    }
  }
  return weak;
}

/**
 * Selects a fresh concept ID from `pool`, naturally mixing older unlocked words alongside
 * current-shift words whenever relevant, while giving priority to:
 * 1. Concepts not yet used in this shift (`tracker.usedConceptIds`)
 * 2. Overdue/mistake SRS words (`wordSrsById` when provided)
 * 3. Uncollected Almanac words (`!discoveredWordIds.includes(id)`)
 * 4. Weak concepts from `wrongQuestions` (`weakIds`)
 * 5. Optional `preferredId` if explicitly seeded for a Vocab Shift
 */
export function selectSpiralItem<T extends SpiralSelectableItem>(
  pool: T[],
  options: {
    currentShift?: number;
    tracker?: ShiftSessionTracker;
    preferredId?: string;
    discoveredWordIds?: string[];
    wrongQuestions?: TicketQuestion[];
    preferredDomains?: VocabDomain[];
    wordSrsById?: Record<string, WordSrsRecord>;
  } = {}
): T {
  const {
    currentShift = 1,
    tracker,
    preferredId,
    discoveredWordIds = [],
    wrongQuestions = [],
    preferredDomains,
    wordSrsById,
  } = options;

  if (preferredId) {
    const exact = pool.find((item) => item.id === preferredId);
    if (exact) return exact;
  }

  const discSet = new Set(discoveredWordIds);
  const weakSet = buildWeakConceptIdSet(wrongQuestions);

  // Domain-compatible items when preferredDomains are supplied, falling back gracefully
  const domainFiltered =
    preferredDomains && preferredDomains.length > 0
      ? pool.filter((item) => item.domain && preferredDomains.includes(item.domain))
      : [];
  const activePool = domainFiltered.length >= 3 ? domainFiltered : pool;

  const preferSet = new Set<string>();
  const srsOverdueMistakeSet = new Set<string>();
  const srsOverdueSet = new Set<string>();

  for (const item of activePool) {
    const isUnseen = discoveredWordIds.length > 0 && !discSet.has(item.id);
    const isWeak = weakSet.has(item.id);
    const isRecentWindow =
      item.unlockShift !== undefined &&
      item.unlockShift >= Math.max(1, currentShift - 6) &&
      item.unlockShift <= currentShift;

    let isSrsBoosted = false;
    if (wordSrsById) {
      const srsTier = getSrsPriorityTier(item.id, currentShift, wordSrsById);
      if (srsTier === 0) {
        srsOverdueMistakeSet.add(item.id);
        isSrsBoosted = true;
      } else if (srsTier === 1) {
        srsOverdueSet.add(item.id);
        isSrsBoosted = Math.random() < 0.72;
      }
    }

    // Prioritize unseen/weak/SRS-overdue items strongly, plus recent-shift items ~55% of the time
    if (isUnseen || isWeak || isSrsBoosted || (isRecentWindow && Math.random() < 0.55)) {
      preferSet.add(item.id);
    }
  }

  // Gentle SRS priority boost on regular Vocab & Grammar shifts when due words exist
  let effectivePreferSet: Set<string> | undefined = preferSet.size > 0 ? preferSet : undefined;
  if (wordSrsById) {
    const unusedMistakeOverdue = Array.from(srsOverdueMistakeSet).filter(
      (id) => !tracker?.usedConceptIds.has(id)
    );
    const unusedOverdue = Array.from(srsOverdueSet).filter(
      (id) => !tracker?.usedConceptIds.has(id)
    );

    if (unusedMistakeOverdue.length > 0 && Math.random() < 0.55) {
      effectivePreferSet = new Set(unusedMistakeOverdue);
    } else if (unusedOverdue.length > 0 && Math.random() < 0.35) {
      effectivePreferSet = new Set(unusedOverdue);
    }
  }

  const chosenId = pickFreshId(
    activePool.map((item) => item.id),
    tracker,
    effectivePreferSet
  );

  return activePool.find((item) => item.id === chosenId) || activePool[0];
}
