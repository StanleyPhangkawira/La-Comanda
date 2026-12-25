import { CAMPAIGN_LEVELS, CURRICULUM_STEPS } from '../data/curriculum';
import {
  getCurriculumTierForLevel,
  TOTAL_CAMPAIGN_LEVELS,
} from '../data/curriculum/worldScale';
import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_VERBS,
  extractVocabItemsFromText,
  getUnlockedAdjectivesUpToShift,
  getUnlockedNounsUpToShift,
  getUnlockedVerbsUpToShift,
} from '../data/vocabCatalog';
import {
  AdjectiveEntry,
  LevelConfig,
  NounEntry,
  TicketQuestion,
  VerbEntry,
  VocabItem,
} from '../types/game';
import { StepBuildOutput } from './grammar/types';
import {
  buildPromptFingerprint,
  recordGeneratedTicket,
  ShiftSessionTracker,
} from './shiftSession';
import { pickRandom } from './spanishHelpers';
import { isStepUnlocked } from './vocab/frameUnlockHelpers';

// Anti-repeat ring buffer fallback when no ShiftSessionTracker is passed
const RECENT_PROMPT_KEYS: string[] = [];
const MAX_RECENT_KEYS = 24;

export function getMaxCampaignVocabShift(): number {
  return Math.max(TOTAL_CAMPAIGN_LEVELS, CAMPAIGN_LEVELS.length);
}

export function pickNonRepeatingQuestion(
  keyPrefix: string,
  builder: () => StepBuildOutput,
  tracker?: ShiftSessionTracker
): TicketQuestion {
  let candidate = builder();
  const maxAttempts = tracker ? 24 : 10;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const fp = buildPromptFingerprint(candidate.question);
    const key = `${keyPrefix}|${fp}`;
    const seenGlobally = RECENT_PROMPT_KEYS.includes(key);
    const seenInShiftPrompt = tracker ? tracker.usedPromptKeys.has(fp) : false;
    const seenInShiftFrame =
      tracker && candidate.frameId ? tracker.usedFrameIds.has(candidate.frameId) : false;

    if (!seenGlobally && !seenInShiftPrompt && !seenInShiftFrame) {
      RECENT_PROMPT_KEYS.push(key);
      if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) RECENT_PROMPT_KEYS.shift();
      recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
      return candidate.question;
    }

    if (attempt >= Math.floor(maxAttempts / 2) && !seenGlobally && !seenInShiftPrompt) {
      RECENT_PROMPT_KEYS.push(key);
      if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) RECENT_PROMPT_KEYS.shift();
      recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
      return candidate.question;
    }

    candidate = builder();
  }

  const fallbackFp = buildPromptFingerprint(candidate.question);
  const fallbackKey = `${keyPrefix}|${fallbackFp}`;
  RECENT_PROMPT_KEYS.push(fallbackKey);
  if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) RECENT_PROMPT_KEYS.shift();
  recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
  return candidate.question;
}

export function makeTableLabel(): string {
  const zones = ['MESA', 'MESA', 'MESA', 'BARRA', 'TERRAZA'];
  const zone = pickRandom(zones);
  const num = String(Math.floor(Math.random() * 14) + 1).padStart(2, '0');
  return `${zone} ${num}`;
}

export function getStepTitle(stepId: number): string {
  const found = CURRICULUM_STEPS.find((s) => s.stepNumber === stepId);
  return found ? `Step ${stepId}: ${found.title}` : `Step ${stepId}`;
}

export function attachWordMetadata(
  q: TicketQuestion,
  extraItems: VocabItem[] = []
): TicketQuestion {
  const collected = new Map<string, VocabItem>();
  for (const item of extraItems) {
    collected.set(item.id, item);
  }

  // If explicit tested target word(s) are already provided (Vocab, Word Translation, Review, Almanac),
  // keep `featuredWordIds` strictly scoped to the tested target(s) so background words in carrier
  // sentences never corrupt SRS review scores or prematurely unlock future-shift words.
  if (collected.size > 0) {
    const mergedIds = new Set<string>(collected.keys());
    if (q.featuredWordIds && q.featuredWordIds.length > 0 && !q.sequentialSteps) {
      for (const id of q.featuredWordIds) mergedIds.add(id);
    }
    return {
      ...q,
      featuredWordIds: Array.from(mergedIds),
    };
  }

  if (q.featuredWordIds && q.featuredWordIds.length > 0) {
    return q;
  }

  // For pure grammar / mini-note tickets without explicit target items, extract from the
  // tested answer(s) first (not arbitrary prompt boilerplate).
  const textSources: string[] = [];
  if (q.inputMode === 'MESSAGE_CLOZE' && q.messageBlanks) {
    for (const blank of q.messageBlanks) {
      textSources.push(blank.correctAnswer);
    }
  } else if (q.correctAnswer) {
    textSources.push(q.correctAnswer);
  }
  if (textSources.length === 0) {
    textSources.push(q.spanishPrompt);
  }

  for (const src of textSources) {
    for (const item of extractVocabItemsFromText(src)) {
      collected.set(item.id, item);
    }
  }

  return {
    ...q,
    featuredWordIds: Array.from(collected.keys()),
  };
}

let _nounsByShift: NounEntry[] | null = null;
let _adjsByShift: AdjectiveEntry[] | null = null;
let _verbsByShift: VerbEntry[] | null = null;

function getEarlyFallbackNouns(): NounEntry[] {
  if (!_nounsByShift) {
    _nounsByShift = ALL_NOUNS.slice().sort((a, b) => (a.unlockShift ?? 1) - (b.unlockShift ?? 1));
  }
  return _nounsByShift;
}

function getEarlyFallbackAdjs(): AdjectiveEntry[] {
  if (!_adjsByShift) {
    _adjsByShift = ALL_ADJECTIVES.slice().sort((a, b) => (a.unlockShift ?? 1) - (b.unlockShift ?? 1));
  }
  return _adjsByShift;
}

function getEarlyFallbackVerbs(): VerbEntry[] {
  if (!_verbsByShift) {
    _verbsByShift = ALL_VERBS.slice().sort((a, b) => (a.unlockShift ?? 1) - (b.unlockShift ?? 1));
  }
  return _verbsByShift;
}

export function resolveSafeActiveNouns(maxVocabShift: number): NounEntry[] {
  const raw = getUnlockedNounsUpToShift(maxVocabShift);
  if (raw.length >= 8) return raw;
  const seen = new Set(raw.map((n) => n.id));
  const merged = [...raw];
  for (const fallback of getEarlyFallbackNouns()) {
    if (merged.length >= 12) break;
    if (!seen.has(fallback.id)) {
      seen.add(fallback.id);
      merged.push(fallback);
    }
  }
  return merged;
}

export function resolveSafeActiveAdjs(maxVocabShift: number): AdjectiveEntry[] {
  const raw = getUnlockedAdjectivesUpToShift(maxVocabShift);
  if (raw.length >= 6) return raw;
  const seen = new Set(raw.map((a) => a.id));
  const merged = [...raw];
  for (const fallback of getEarlyFallbackAdjs()) {
    if (merged.length >= 8) break;
    if (!seen.has(fallback.id)) {
      seen.add(fallback.id);
      merged.push(fallback);
    }
  }
  return merged;
}

/**
 * Ensures the active verb pool stays >=6 verbs without ever leaking late-game verbs on early shifts.
 */
export function resolveSafeActiveVerbs(maxVocabShift: number): VerbEntry[] {
  const raw = getUnlockedVerbsUpToShift(maxVocabShift);
  if (raw.length >= 6) return raw;
  const seen = new Set(raw.map((v) => v.id));
  const merged = [...raw];
  for (const fallback of getEarlyFallbackVerbs()) {
    if (merged.length >= 8) break;
    if (!seen.has(fallback.id)) {
      seen.add(fallback.id);
      merged.push(fallback);
    }
  }
  return merged;
}

export function getWorldAppliedGrammarSteps(sector: number): number[] {
  switch (sector) {
    case 1:
      return [1, 2, 3, 4, 6];
    case 2:
      return [7, 8, 9, 10, 33];
    case 3:
      return [11, 12, 14, 16, 17, 34];
    case 4:
      return [5, 13, 22, 23, 35, 36, 37];
    case 5:
      return [15, 19, 20, 21, 24, 25, 26, 38];
    case 6:
      return [18, 27, 28, 29, 30, 31, 32, 39];
    case 7:
      return [41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52];
    case 8:
      return [53, 54, 55, 56, 57];
    case 9:
      return [58, 59, 60, 61];
    case 10:
      return [62, 63, 64, 65];
    case 11:
      return [66, 67, 68, 69];
    default:
      return [70, 71, 72];
  }
}

/**
 * Resolves the grammar step for non-W5 carrier tickets on a `Message` shift.
 * Respects `level.primaryStep` (when present and !== 40) while mixing `legacySteps`.
 */
/**
 * Returns only grammar steps that have ALREADY been introduced at or before `levelNumber`.
 * Prevents early shifts (e.g. Level 1–2) or mid-world shifts from leaking future grammar steps.
 */
export function getUnlockedGrammarStepsForLevel(levelNumber: number, _sector?: number): number[] {
  const tier = getCurriculumTierForLevel(levelNumber);
  const sameTier = getWorldAppliedGrammarSteps(tier).filter((s) => isStepUnlocked(s, levelNumber));
  if (sameTier.length > 0) return sameTier;
  const unlocked: number[] = [];
  for (const lvl of CAMPAIGN_LEVELS) {
    if (lvl.levelNumber > levelNumber) break;
    if (lvl.primaryStep !== null && lvl.primaryStep !== 40 && !unlocked.includes(lvl.primaryStep)) {
      unlocked.push(lvl.primaryStep);
    }
  }
  return unlocked;
}

export function resolveMessageNonNoteStep(level: LevelConfig): number {
  const legacyNonNote = level.legacySteps.filter((s) => s !== 40 && isStepUnlocked(s, level.levelNumber));
  const primaryNonNote =
    level.primaryStep && level.primaryStep !== 40 ? level.primaryStep : null;

  if (primaryNonNote !== null) {
    if (legacyNonNote.length === 0) return primaryNonNote;
    return Math.random() < 0.58 ? primaryNonNote : pickRandom(legacyNonNote);
  }
  if (legacyNonNote.length > 0) return pickRandom(legacyNonNote);
  const unlocked = getUnlockedGrammarStepsForLevel(level.levelNumber, level.sector);
  return unlocked.length > 0 ? pickRandom(unlocked) : 1;
}

/**
 * Resolves the grammar step for seeded grammar drills on a `Vocab` shift.
 * Returns `null` if no grammar steps have been introduced yet (e.g. Levels 1–2),
 * preventing unintroduced grammar from leaking into early Vocab shifts.
 */
export function resolveVocabSeededGrammarStep(level: LevelConfig): number | null {
  const legacyNonNote = level.legacySteps.filter((s) => s !== 40 && isStepUnlocked(s, level.levelNumber));
  const primaryNonNote =
    level.primaryStep && level.primaryStep !== 40 ? level.primaryStep : null;

  if (primaryNonNote !== null && legacyNonNote.length > 0) {
    return Math.random() < 0.55 ? primaryNonNote : pickRandom(legacyNonNote);
  }
  if (primaryNonNote !== null) return primaryNonNote;
  if (legacyNonNote.length > 0) return pickRandom(legacyNonNote);
  const unlocked = getUnlockedGrammarStepsForLevel(level.levelNumber, level.sector);
  return unlocked.length > 0 ? pickRandom(unlocked) : null;
}
