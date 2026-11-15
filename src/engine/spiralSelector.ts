import { TicketQuestion, VocabDomain } from '../types/game';
import { pickFreshId, ShiftSessionTracker } from './shiftSession';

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
 * 2. Uncollected Almanac words (`!discoveredWordIds.includes(id)`)
 * 3. Weak concepts from `wrongQuestions` (`weakIds`)
 * 4. Optional `preferredId` if explicitly seeded for a Vocab Shift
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
  } = {}
): T {
  const {
    currentShift = 1,
    tracker,
    preferredId,
    discoveredWordIds = [],
    wrongQuestions = [],
    preferredDomains,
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
  for (const item of activePool) {
    const isUnseen = discoveredWordIds.length > 0 && !discSet.has(item.id);
    const isWeak = weakSet.has(item.id);
    const isRecentWindow =
      item.unlockShift !== undefined &&
      item.unlockShift >= Math.max(1, currentShift - 6) &&
      item.unlockShift <= currentShift;

    // Prioritize unseen/weak items strongly, plus recent-shift items ~55% of the time so older words still mix in cleanly!
    if (isUnseen || isWeak || (isRecentWindow && Math.random() < 0.55)) {
      preferSet.add(item.id);
    }
  }

  const chosenId = pickFreshId(
    activePool.map((item) => item.id),
    tracker,
    preferSet.size > 0 ? preferSet : undefined
  );

  return activePool.find((item) => item.id === chosenId) || activePool[0];
}
