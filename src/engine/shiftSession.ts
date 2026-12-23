import {
  CustomPracticeSession,
  CustomerWeightTier,
  InputMode,
  LevelConfig,
  PracticeFilterMode,
  StepDefinition,
  TicketQuestion,
} from '../types/game';
import { getCourseVocabItemsForShift } from '../courses/courseRegistry';
import {
  getWorldForLevel,
  isMidWorldBoss,
  isWorldBoss,
} from '../data/curriculum/worldScale';

export interface ShiftSessionTracker {
  levelNumber: number;
  sector: number;
  isMessageShift: boolean;
  isVocabShift: boolean;
  isReviewShift: boolean;
  targetOrders: number;
  targetWeight: number;
  maxMessageNotesInShift: number;
  messageNotesServed: number;
  rawRecognitionServed: number;
  maxRawRecognitionInShift: number;
  usedPromptKeys: Set<string>;
  usedFrameIds: Set<string>;
  usedConceptIds: Set<string>;
  recentModes: InputMode[];
  vocabDeck: string[];
  vocabDeckCursor: number;
  scenarioDeck: string[];
  scenarioDeckCursor: number;
  activeStepDeck: number[];
  activeStepCursor: number;
}

export interface TableGenerationContext {
  seatIndex: number;
  partySize: number;
  tableModesSoFar: InputMode[];
  tableHasMessageNote: boolean;
}

function shuffleCopy<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * World-by-world Weight-1 (1-word quick-recall) taper curve.
 * Keeps Weight-1 active through Lv.384 while shifting late-game budget to B1/B2 sentences:
 * - W1–W3: 30%–35%
 * - W4–W6: 22%–26%
 * - W7–W9: 15%–18%
 * - W10–W12: 10%–14%
 */
export function getWeight1ShareForWorld(worldNumber: number, rng: () => number): number {
  const w = Math.max(1, Math.min(12, Math.floor(worldNumber)));
  const bands: Record<number, [number, number]> = {
    1: [0.33, 0.35],
    2: [0.31, 0.34],
    3: [0.30, 0.32],
    4: [0.24, 0.26],
    5: [0.23, 0.25],
    6: [0.22, 0.24],
    7: [0.17, 0.18],
    8: [0.16, 0.17],
    9: [0.15, 0.16],
    10: [0.13, 0.14],
    11: [0.11, 0.13],
    12: [0.10, 0.12],
  };
  const [minShare, maxShare] = bands[w] ?? [0.11, 0.13];
  return minShare + rng() * (maxShare - minShare);
}

/**
 * Generates a randomized sequence of per-party question weights (`5`, `3`, `1`)
 * whose sum strictly equals `targetWeight`:
 * - Weight 5: 3-question Mini-Notes (Message shifts; W2+ Mid-World Boss: 0–1; W2+ World Boss: 0–2)
 * - Weight 1: 1-word translations tapered smoothly from 35% (W1) to 10–14% (W10–W12);
 *   Review shifts pair brisk W1 quick-recall with W3 carrier sentences (no forced W5 notes).
 * - Weight 3: Single-question sentence/grammar carrier orders (fills remaining budget)
 */
export function buildShiftWeightDeck(
  level: LevelConfig,
  targetWeight: number,
  rng: () => number = Math.random
): CustomerWeightTier[] {
  const safeTarget = Math.max(6, Math.round(targetWeight));
  const worldNumber = level.sector || getWorldForLevel(level.levelNumber);
  const deck: CustomerWeightTier[] = [];
  let remaining = safeTarget;

  // 1. Allocate Weight 5 (3-blank Mini-Note) for Message shifts and World 2+ Boss shifts
  const isReviewShift = level.type === 'Review';
  const canHaveNotes =
    !isReviewShift &&
    (level.type === 'Message' || (level.type === 'Boss' && worldNumber >= 2));

  if (canHaveNotes) {
    let minNotes = 0;
    let maxNotes = 0;
    if (level.type === 'Message') {
      minNotes = safeTarget >= 20 ? 2 : 1;
      maxNotes = Math.max(minNotes, Math.min(6, Math.floor((safeTarget * 0.55) / 5)));
    } else if (isMidWorldBoss(level.levelNumber)) {
      // Mid-World Boss (x16): 0–1 Weight-5 notes
      minNotes = 0;
      maxNotes = 1;
    } else if (isWorldBoss(level.levelNumber) || level.type === 'Boss') {
      // World Boss (x32) or legacy Boss capstone: 0–2 Weight-5 notes
      minNotes = 0;
      maxNotes = Math.max(1, Math.min(2, Math.floor((safeTarget * 0.2) / 5)));
    }

    const chosenNotes = minNotes + Math.floor(rng() * (maxNotes - minNotes + 1));
    for (let i = 0; i < chosenNotes && remaining >= 6; i++) {
      deck.push(5);
      remaining -= 5;
    }
  }

  // 2. Allocate tapered Weight-1 share (Review gets a crisp W1 + W3 SRS balance)
  const baseWordShare = getWeight1ShareForWorld(worldNumber, rng);
  const wordShare = isReviewShift
    ? Math.min(0.4, baseWordShare + 0.08)
    : baseWordShare;
  const minWeight1 = worldNumber >= 10 && !isReviewShift ? 1 : 2;
  const desiredWeight1 = Math.max(minWeight1, Math.round(safeTarget * wordShare));
  let allocatedWeight1 = 0;
  while (allocatedWeight1 < desiredWeight1 && remaining > 0) {
    deck.push(1);
    remaining -= 1;
    allocatedWeight1 += 1;
  }

  // 3. Fill remaining budget primarily with Weight 3 sentence/grammar carrier orders
  while (remaining >= 3) {
    deck.push(3);
    remaining -= 3;
  }

  // 4. Resolve any 1 or 2 remainder cleanly with Weight 1 so sum === targetWeight strictly
  while (remaining > 0) {
    deck.push(1);
    remaining -= 1;
  }

  // Shuffle randomly, then gently spread Weight 5 items so two Mini-Notes don't land back-to-back
  const shuffled = shuffleCopy(deck, rng);
  for (let i = 1; i < shuffled.length; i++) {
    if (shuffled[i] === 5 && shuffled[i - 1] === 5) {
      const swapIdx = shuffled.findIndex(
        (w, idx) =>
          w !== 5 &&
          idx !== i &&
          idx !== i - 1 &&
          (idx === 0 || shuffled[idx - 1] !== 5) &&
          (idx === shuffled.length - 1 || shuffled[idx + 1] !== 5)
      );
      if (swapIdx !== -1) {
        [shuffled[i], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[i]];
      }
    }
  }

  return shuffled;
}

export function buildPracticeWeightDeck(targetOrders: number): CustomerWeightTier[] {
  const safeCount = Math.max(4, Math.round(targetOrders));
  return Array.from({ length: safeCount }, () => 3 as CustomerWeightTier);
}

export function createShiftSessionTracker(
  level: LevelConfig,
  targetOrders: number,
  stepDrill: StepDefinition | null = null,
  targetWeight: number = targetOrders * 3,
  customSession: CustomPracticeSession | null = null
): ShiftSessionTracker {
  let focusIds: string[] = [];
  if (customSession?.kind === 'TOPIC') {
    focusIds = [...customSession.topic.vocabIds];
  } else if (customSession?.kind === 'ALMANAC') {
    focusIds = [...customSession.wordIds];
  } else if (!stepDrill && !customSession && level.vocabFocusShift) {
    focusIds = getCourseVocabItemsForShift(level.vocabFocusShift).map((item) => item.id);
  }

  const isCustom = Boolean(stepDrill || customSession);
  const isMessageShift = !isCustom && level.type === 'Message';
  const isVocabShift = !isCustom && level.type === 'Vocab';
  const isReviewShift = !isCustom && level.type === 'Review';
  const worldNumber = level.sector || getWorldForLevel(level.levelNumber);

  const maxMessageNotesInShift = isMessageShift
    ? Math.max(2, Math.min(6, Math.round(targetOrders * 0.55)))
    : !isCustom && level.type === 'Boss' && worldNumber >= 2
    ? isMidWorldBoss(level.levelNumber)
      ? 1
      : 2
    : 0;

  return {
    levelNumber: stepDrill ? stepDrill.stepNumber : level.levelNumber,
    sector: stepDrill ? stepDrill.sector : worldNumber,
    isMessageShift,
    isVocabShift,
    isReviewShift,
    targetOrders,
    targetWeight,
    maxMessageNotesInShift,
    messageNotesServed: 0,
    rawRecognitionServed: 0,
    maxRawRecognitionInShift: Math.max(2, Math.round(targetOrders * 0.45)),
    usedPromptKeys: new Set<string>(),
    usedFrameIds: new Set<string>(),
    usedConceptIds: new Set<string>(),
    recentModes: [],
    vocabDeck: shuffleCopy(focusIds),
    vocabDeckCursor: 0,
    scenarioDeck: [],
    scenarioDeckCursor: 0,
    activeStepDeck: [],
    activeStepCursor: 0,
  };
}

export function buildPromptFingerprint(
  q: Pick<TicketQuestion, 'spanishPrompt' | 'correctAnswer'>
): string {
  return `${q.spanishPrompt.trim().toLowerCase()}|${q.correctAnswer.trim().toLowerCase()}`;
}

export function pickFreshId(
  candidateIds: string[],
  tracker?: ShiftSessionTracker,
  preferIds?: Set<string>
): string | null {
  if (candidateIds.length === 0) return null;
  if (!tracker) {
    if (preferIds && preferIds.size > 0) {
      const preferred = candidateIds.filter((id) => preferIds.has(id));
      if (preferred.length > 0 && Math.random() < 0.78) {
        return preferred[Math.floor(Math.random() * preferred.length)];
      }
    }
    return candidateIds[Math.floor(Math.random() * candidateIds.length)];
  }

  const unused = candidateIds.filter((id) => !tracker.usedConceptIds.has(id));
  const pool = unused.length > 0 ? unused : candidateIds;

  if (preferIds && preferIds.size > 0) {
    const preferred = pool.filter((id) => preferIds.has(id));
    if (preferred.length > 0 && Math.random() < 0.78) {
      return preferred[Math.floor(Math.random() * preferred.length)];
    }
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

export function drawNextShiftVocabId(
  candidateIds: string[],
  tracker?: ShiftSessionTracker,
  discoveredWordIds: string[] = []
): string | null {
  if (candidateIds.length === 0) return null;
  if (!tracker) {
    const discSet = new Set(discoveredWordIds);
    const unseen = candidateIds.filter((id) => !discSet.has(id));
    const pool = unseen.length > 0 && Math.random() < 0.75 ? unseen : candidateIds;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (tracker.vocabDeck.length === 0) {
    const discSet = new Set(discoveredWordIds);
    const unseen = shuffleCopy(candidateIds.filter((id) => !discSet.has(id)));
    const seen = shuffleCopy(candidateIds.filter((id) => discSet.has(id)));
    tracker.vocabDeck = [...unseen, ...seen];
    tracker.vocabDeckCursor = 0;
  }

  while (tracker.vocabDeckCursor < tracker.vocabDeck.length) {
    const nextId = tracker.vocabDeck[tracker.vocabDeckCursor];
    tracker.vocabDeckCursor += 1;
    if (candidateIds.includes(nextId) && !tracker.usedConceptIds.has(nextId)) {
      return nextId;
    }
  }

  const unused = candidateIds.filter((id) => !tracker.usedConceptIds.has(id));
  if (unused.length > 0) {
    return unused[Math.floor(Math.random() * unused.length)];
  }
  return candidateIds[Math.floor(Math.random() * candidateIds.length)];
}

export function drawNextScenarioId(
  availableScenarioIds: string[],
  tracker?: ShiftSessionTracker
): string {
  if (availableScenarioIds.length === 0) return 'fallback';
  if (!tracker) {
    return availableScenarioIds[Math.floor(Math.random() * availableScenarioIds.length)];
  }

  const unused = availableScenarioIds.filter((id) => !tracker.usedFrameIds.has(id));
  if (unused.length > 0) {
    return unused[Math.floor(Math.random() * unused.length)];
  }
  return availableScenarioIds[Math.floor(Math.random() * availableScenarioIds.length)];
}

export function shouldServeMessageNote(
  level: LevelConfig,
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext
): boolean {
  if (tableCtx?.tableHasMessageNote) return false;
  if (level.type === 'Review') return false;

  if (level.type === 'Message') {
    if (!tracker) return Math.random() < 0.35;
    if (tracker.messageNotesServed >= tracker.maxMessageNotesInShift) return false;
    const totalServed = tracker.usedPromptKeys.size;
    const remainingOrders = Math.max(1, tracker.targetOrders - totalServed);
    const remainingNotesNeeded = tracker.maxMessageNotesInShift - tracker.messageNotesServed;
    if (remainingNotesNeeded >= remainingOrders) return true;
    const lastMode = tracker.recentModes[tracker.recentModes.length - 1];
    if (lastMode === 'MESSAGE_CLOZE' && remainingOrders > remainingNotesNeeded + 1) {
      return false;
    }
    return Math.random() < Math.min(0.55, remainingNotesNeeded / remainingOrders + 0.12);
  }

  const worldNumber = level.sector || getWorldForLevel(level.levelNumber);
  if (level.type === 'Boss' && worldNumber >= 2) {
    if (tracker && tracker.messageNotesServed >= tracker.maxMessageNotesInShift) return false;
    const lastMode = tracker?.recentModes[tracker.recentModes.length - 1];
    if (lastMode === 'MESSAGE_CLOZE') return false;
    return Math.random() < (isMidWorldBoss(level.levelNumber) ? 0.14 : 0.2);
  }

  return false;
}

export function chooseWeightedInputMode(
  allowed: InputMode[],
  filterMode: PracticeFilterMode,
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext
): InputMode {
  if (allowed.length === 0) return 'FOUR_CHOICE';
  if (allowed.length === 1) return allowed[0];

  if (filterMode === 'CHOICE_ONLY') {
    const choiceModes = allowed.filter((m) => m === 'BINARY_TOGGLE' || m === 'FOUR_CHOICE');
    if (choiceModes.length > 0) {
      return choiceModes[Math.floor(Math.random() * choiceModes.length)];
    }
    return 'FOUR_CHOICE';
  }

  if (filterMode === 'WORD_BANK') {
    if (allowed.includes('SCRAMBLE')) return 'SCRAMBLE';
    if (allowed.includes('CLOZE')) return 'CLOZE';
  }

  if (filterMode === 'FILL_BLANKS' || filterMode === 'WRITING_CLOZE') {
    if (allowed.includes('CLOZE')) return 'CLOZE';
    if (allowed.includes('FOUR_CHOICE')) return 'FOUR_CHOICE';
    if (allowed.includes('SCRAMBLE')) return 'SCRAMBLE';
  }

  const baseWeight: Record<InputMode, number> = {
    FOUR_CHOICE: 34,
    CLOZE: 30,
    SCRAMBLE: 28,
    BINARY_TOGGLE: 11,
    MESSAGE_CLOZE: 10,
  };

  const lastGlobal = tracker?.recentModes[tracker.recentModes.length - 1];
  const prevGlobal = tracker?.recentModes[tracker.recentModes.length - 2];
  const tableUsed = new Set(tableCtx?.tableModesSoFar || []);

  const weighted = allowed.map((mode) => {
    let w = baseWeight[mode] || 15;
    if (tableUsed.has(mode)) {
      w *= 0.28;
    }
    if (mode === lastGlobal) {
      w *= mode === prevGlobal ? 0.15 : 0.45;
    }
    return { mode, w };
  });

  const total = weighted.reduce((acc, item) => acc + item.w, 0);
  let r = Math.random() * total;
  for (const item of weighted) {
    r -= item.w;
    if (r <= 0) return item.mode;
  }
  return weighted[0].mode;
}

export function recordGeneratedTicket(
  tracker: ShiftSessionTracker | undefined,
  question: TicketQuestion,
  frameId?: string,
  primaryConceptId?: string
): void {
  if (!tracker) return;
  tracker.usedPromptKeys.add(buildPromptFingerprint(question));
  if (frameId) {
    tracker.usedFrameIds.add(frameId);
  }
  if (primaryConceptId) {
    tracker.usedConceptIds.add(primaryConceptId);
  }
  if (question.isWordTranslation && question.featuredWordIds) {
    for (const wid of question.featuredWordIds) {
      tracker.usedConceptIds.add(wid);
    }
  }
  if (question.inputMode === 'MESSAGE_CLOZE' && !question.isWordTranslation) {
    tracker.messageNotesServed += 1;
  }
  if (question.isWordTranslation) {
    tracker.rawRecognitionServed += 1;
  }
  tracker.recentModes.push(question.inputMode);
  if (tracker.recentModes.length > 8) {
    tracker.recentModes.shift();
  }
}
