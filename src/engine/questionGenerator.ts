import {
  SUBJECT_PRONOUNS,
  SER_CONJUGATION,
  ESTAR_CONJUGATION,
  HABER_PRESENT,
  REFLEXIVE_PRONOUNS,
  DINER_DISH_LABELS,
} from '../data/lexicon';
import {
  ALL_NOUNS,
  ALL_ADJECTIVES,
  ALL_VERBS,
  ALMANAC_CATALOG,
  getVocabItemsForShift,
  getUnlockedNounsUpToShift,
  getUnlockedAdjectivesUpToShift,
  getUnlockedVerbsUpToShift,
  extractVocabItemsFromText,
  findVocabItemForToken,
  getSpanishSynonyms,
  getEnglishMeaningVariants,
} from '../data/vocabCatalog';
import { CURRICULUM_STEPS } from '../data/curriculum';
import {
  AlmanacDrillInputMode,
  TicketQuestion,
  InputMode,
  CustomerWeightTier,
  NounEntry,
  AdjectiveEntry,
  VerbEntry,
  VerbPerson,
  PracticeFilterMode,
  LevelConfig,
  TopicDefinition,
  VocabItem,
} from '../types/game';
import {
  ShiftSessionTracker,
  TableGenerationContext,
  buildPromptFingerprint,
  chooseWeightedInputMode,
  pickFreshId,
  recordGeneratedTicket,
  shouldServeMessageNote,
} from './shiftSession';
import { buildModularMessageCloze } from './messageScenarios';
import {
  buildAlmanacTranslationTicket,
  buildContextualVocabTicket,
  buildTopicTicket,
  buildWordTranslationTicket,
} from './contextualVocab';

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function withIndefiniteArticle(phrase: string): string {
  const trimmed = phrase.trim();
  const startsWithVowel = /^[aeiou]/i.test(trimmed);
  return `${startsWithVowel ? 'an' : 'a'} ${trimmed}`;
}

function cleanAdjEnglish(eng: string): string {
  return eng.split('/')[0].trim();
}

function getEnglishComparative(adjEnglish: string): string {
  const clean = cleanAdjEnglish(adjEnglish);
  const irregularMap: Record<string, string> = {
    hot: 'hotter',
    cold: 'colder',
    fresh: 'fresher',
    spicy: 'spicier',
    sweet: 'sweeter',
    salty: 'saltier',
    tasty: 'tastier',
    clean: 'cleaner',
    dirty: 'dirtier',
    large: 'larger',
    small: 'smaller',
    new: 'newer',
    old: 'older',
    cheap: 'cheaper',
    kind: 'kinder',
    fast: 'faster',
  };
  return irregularMap[clean] || `more ${clean}`;
}

// Anti-repeat ring buffer fallback when no ShiftSessionTracker is passed
const RECENT_PROMPT_KEYS: string[] = [];
const MAX_RECENT_KEYS = 24;

interface BuiltTicketWithMeta {
  question: TicketQuestion;
  frameId?: string;
  conceptId?: string;
}

function pickNonRepeatingQuestion(
  keyPrefix: string,
  builder: () => BuiltTicketWithMeta,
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
      if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) {
        RECENT_PROMPT_KEYS.shift();
      }
      recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
      return candidate.question;
    }

    // After half the attempts, allow reusing a frameId so long as the prompt itself is unique
    if (
      attempt >= Math.floor(maxAttempts / 2) &&
      !seenGlobally &&
      !seenInShiftPrompt
    ) {
      RECENT_PROMPT_KEYS.push(key);
      if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) {
        RECENT_PROMPT_KEYS.shift();
      }
      recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
      return candidate.question;
    }

    candidate = builder();
  }

  const fallbackFp = buildPromptFingerprint(candidate.question);
  const fallbackKey = `${keyPrefix}|${fallbackFp}`;
  RECENT_PROMPT_KEYS.push(fallbackKey);
  if (RECENT_PROMPT_KEYS.length > MAX_RECENT_KEYS) {
    RECENT_PROMPT_KEYS.shift();
  }
  recordGeneratedTicket(tracker, candidate.question, candidate.frameId, candidate.conceptId);
  return candidate.question;
}

function defArt(noun: NounEntry, plural = false): string {
  if (plural) return noun.gender === 'm' ? 'los' : 'las';
  if (noun.id === 'n_agua') return 'el';
  return noun.gender === 'm' ? 'el' : 'la';
}

function indefArt(noun: NounEntry, plural = false): string {
  if (plural) return noun.gender === 'm' ? 'unos' : 'unas';
  if (noun.id === 'n_agua') return 'un';
  return noun.gender === 'm' ? 'un' : 'una';
}

function getDop(noun: NounEntry, plural = false): 'lo' | 'la' | 'los' | 'las' {
  if (plural) return noun.gender === 'm' ? 'los' : 'las';
  return noun.gender === 'm' ? 'lo' : 'la';
}

interface NaturalEnglishSubject {
  text: string;
  note: string;
  withNote: string;
  bePresent: string;
  havePresent: string;
  possessive: string;
  is3rdSg: boolean;
}

function getNaturalEnglishSubject(
  subj: (typeof SUBJECT_PRONOUNS)[number]
): NaturalEnglishSubject {
  switch (subj.pronoun) {
    case 'yo':
      return {
        text: 'I',
        note: '',
        withNote: 'I',
        bePresent: 'am',
        havePresent: 'have',
        possessive: 'my',
        is3rdSg: false,
      };
    case 'tú':
      return {
        text: 'you',
        note: ' (informal)',
        withNote: 'you (informal)',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'your',
        is3rdSg: false,
      };
    case 'él':
      return {
        text: 'he',
        note: '',
        withNote: 'he',
        bePresent: 'is',
        havePresent: 'has',
        possessive: 'his',
        is3rdSg: true,
      };
    case 'ella':
      return {
        text: 'she',
        note: '',
        withNote: 'she',
        bePresent: 'is',
        havePresent: 'has',
        possessive: 'her',
        is3rdSg: true,
      };
    case 'usted':
      return {
        text: 'you',
        note: ' (formal)',
        withNote: 'you (formal)',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'your',
        is3rdSg: false,
      };
    case 'nosotros':
      return {
        text: 'we',
        note: '',
        withNote: 'we',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'our',
        is3rdSg: false,
      };
    case 'nosotras':
      return {
        text: 'we',
        note: ' (all women)',
        withNote: 'we (all women)',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'our',
        is3rdSg: false,
      };
    case 'vosotros':
      return {
        text: 'you all',
        note: ' (informal, Spain)',
        withNote: 'you all (informal, Spain)',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'your',
        is3rdSg: false,
      };
    case 'vosotras':
      return {
        text: 'you all',
        note: ' (all women, Spain)',
        withNote: 'you all (all women, Spain)',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'your',
        is3rdSg: false,
      };
    case 'ellos':
      return {
        text: 'they',
        note: '',
        withNote: 'they',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'their',
        is3rdSg: false,
      };
    case 'ellas':
      return {
        text: 'they',
        note: ' (all women)',
        withNote: 'they (all women)',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'their',
        is3rdSg: false,
      };
    case 'ustedes':
      return {
        text: 'you all',
        note: ' (formal)',
        withNote: 'you all (formal)',
        bePresent: 'are',
        havePresent: 'have',
        possessive: 'your',
        is3rdSg: false,
      };
    default:
      return {
        text: 'I',
        note: '',
        withNote: 'I',
        bePresent: 'am',
        havePresent: 'have',
        possessive: 'my',
        is3rdSg: false,
      };
  }
}

function getEnglishVerbBase(verb: VerbEntry): string {
  const map: Record<string, string> = {
    tomar: 'drink',
    llevar: 'bring',
    pensar: 'think',
    poder: 'can',
    probar: 'try',
    hacer: 'make',
    poner: 'set',
    salir: 'leave',
    decir: 'say',
    ver: 'see',
  };
  return map[verb.infinitive] || verb.englishInf.split('/')[0].trim();
}

function conjugateEnglishPresent(verb: VerbEntry, is3rdSg: boolean): string {
  const base = getEnglishVerbBase(verb);
  if (base === 'can') return 'can';
  if (!is3rdSg) return base;
  if (base === 'have') return 'has';
  if (base === 'go') return 'goes';
  if (/(ch|sh|s|x|z|o)$/i.test(base)) return `${base}es`;
  if (/[^aeiou]y$/i.test(base)) return `${base.slice(0, -1)}ies`;
  return `${base}s`;
}

function getEnglishGoingToInf(verb: VerbEntry): string {
  const base = getEnglishVerbBase(verb);
  return base === 'can' ? 'be able to' : base;
}

function getEnglishPastParticiple(verb: VerbEntry): string {
  const irregular: Record<string, string> = {
    tomar: 'drunk',
    comer: 'eaten',
    beber: 'drunk',
    escribir: 'written',
    hablar: 'spoken',
    salir: 'left',
    venir: 'come',
    ir: 'gone',
    ver: 'seen',
    hacer: 'made',
    poner: 'put',
    decir: 'said',
    abrir: 'opened',
    volver: 'returned',
  };
  return irregular[verb.infinitive] || verb.englishPast;
}

// Abstract/weather/time/body nouns excluded from generic "buy/bring/prepare" dynamic pairing
const NON_PHYSICAL_OBJECT_IDS = new Set([
  'nx_semana',
  'nx_dia',
  'nx_hora',
  'nx_minuto',
  'nx_tarde',
  'nx_noche',
  'nx_euro',
  'nx_dinero',
  'nx_precio',
  'nx_talla',
  'nx_sol',
  'nx_lluvia',
  'nx_viento',
  'nx_nieve',
  'nx_nube',
  'nx_primavera',
  'nx_verano',
  'nx_otono',
  'nx_invierno',
  'nx_reunion',
  'nx_clase',
  'nx_examen',
  'nx_pregunta',
  'nx_respuesta',
  'nx_musica',
  'nx_deporte',
  'nx_futbol',
  'nx_fiesta',
  'nx_concierto',
  'nx_cabeza',
  'nx_estomago',
  'nx_garganta',
  'nx_espalda',
  'nx_pie',
  'nx_mano',
  'nx_fiebre',
  'nx_dolor',
  'nx_vacaciones',
  'nx_recuerdo',
  'nx_costumbre',
  'nx_cumpleanos',
  'nx_viaje',
]);

function getDynamicComplementsForVerb(
  verb: VerbEntry,
  activeNouns: NounEntry[]
): Array<{ es: string; en: string; dop: 'lo' | 'la' | 'los' | 'las' }> {
  const results = [...verb.sampleObjects];
  const physicalObjects = activeNouns.filter(
    (n) =>
      (n.category === 'food' || n.category === 'drink' || n.category === 'object' || n.category === 'kitchen') &&
      !NON_PHYSICAL_OBJECT_IDS.has(n.id)
  );
  const foods = activeNouns.filter((n) => n.category === 'food');
  const drinks = activeNouns.filter((n) => n.category === 'drink');
  const places = activeNouns.filter((n) => n.category === 'place');

  switch (verb.infinitive) {
    case 'tomar':
    case 'beber':
      for (const n of drinks) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'comer':
    case 'cocinar':
    case 'probar':
    case 'compartir':
      for (const n of foods) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'preparar':
      for (const n of [...foods, ...drinks].slice(0, 12)) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'comprar':
    case 'vender':
    case 'querer':
    case 'preferir':
    case 'llevar':
    case 'tener':
      for (const n of physicalObjects.slice(0, 16)) {
        const usePl = n.category === 'object' && Math.random() < 0.35;
        results.push({
          es: `${defArt(n, usePl)} ${usePl ? n.plural : n.singular}`,
          en: `the ${usePl ? n.englishPl : n.englishSg}`,
          dop: getDop(n, usePl),
        });
      }
      break;
    case 'limpiar':
      for (const n of activeNouns.filter((x) => x.category === 'kitchen' || x.id === 'nx_casa' || x.id === 'nx_salon' || x.id === 'nx_bano' || x.id === 'nx_cama')) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'abrir':
    case 'cerrar':
      for (const n of activeNouns.filter((x) => x.id === 'n61' || x.id === 'n62' || x.id === 'n63' || x.id === 'nx_tienda' || x.id === 'n58' || x.id === 'nx_maleta' || x.id === 'nx_oficina')) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'ir':
      for (const p of places) {
        const prep = p.gender === 'm' ? 'al' : 'a la';
        results.push({ es: `${prep} ${p.singular}`, en: `to the ${p.englishSg}`, dop: getDop(p) });
      }
      break;
    case 'ver':
      for (const n of physicalObjects.slice(0, 10)) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      for (const p of places.slice(0, 5)) {
        results.push({ es: `${defArt(p)} ${p.singular}`, en: `the ${p.englishSg}`, dop: getDop(p) });
      }
      break;
    default:
      break;
  }

  // Deduplicate by Spanish phrase
  const seen = new Set<string>();
  return results.filter((r) => {
    if (seen.has(r.es)) return false;
    seen.add(r.es);
    return true;
  });
}

/**
 * Returns trap tokens to mix into SCRAMBLE word banks across 80 shifts.
 */
export function getTrapWordCountForLevel(levelNumber: number): number {
  if (levelNumber <= 12) return 0;
  if (levelNumber <= 35) return 1;
  if (levelNumber <= 60) return 2;
  return 3;
}

const GENERIC_TRAP_POOL = [
  'muy',
  'más',
  'sin',
  'para',
  'pero',
  'ya',
  'no',
  'tan',
  'los',
  'las',
  'unos',
  'unas',
  'son',
  'están',
  'es',
  'está',
  'con',
  'en',
  'de',
  'al',
  'del',
];

function addTrapTokens(
  realTokens: string[],
  levelNumber: number,
  contextCandidates: string[] = []
): string[] {
  const trapCount = getTrapWordCountForLevel(levelNumber);
  if (trapCount <= 0) {
    return shuffleArray(realTokens);
  }

  const realLower = new Set(realTokens.map((t) => t.toLowerCase()));
  const chosenTraps: string[] = [];
  const chosenLower = new Set<string>();

  const combinedCandidates = [...contextCandidates, ...shuffleArray(GENERIC_TRAP_POOL)];

  for (const cand of combinedCandidates) {
    if (chosenTraps.length >= trapCount) break;
    const lower = cand.trim().toLowerCase();
    if (!lower || realLower.has(lower) || chosenLower.has(lower)) continue;
    chosenTraps.push(cand.trim());
    chosenLower.add(lower);
  }

  return shuffleArray([...realTokens, ...chosenTraps]);
}

function getAdjectiveForm(adj: AdjectiveEntry, gender: 'm' | 'f', number: 'sg' | 'pl'): string {
  if (gender === 'm' && number === 'sg') return adj.m_sg;
  if (gender === 'f' && number === 'sg') return adj.f_sg;
  if (gender === 'm' && number === 'pl') return adj.m_pl;
  return adj.f_pl;
}

function getMatchingAdjectives(
  noun: NounEntry,
  adjPool: AdjectiveEntry[],
  copulaFilter?: 'ser' | 'estar'
): AdjectiveEntry[] {
  const matches = adjPool.filter((a) => {
    const catMatch = a.applicableCategories.includes(noun.category);
    const copMatch = !copulaFilter || a.copula === copulaFilter || a.copula === 'both';
    return catMatch && copMatch;
  });
  if (matches.length > 0) return matches;
  const fallback = ALL_ADJECTIVES.filter((a) => {
    const catMatch = a.applicableCategories.includes(noun.category);
    const copMatch = !copulaFilter || a.copula === copulaFilter || a.copula === 'both';
    return catMatch && copMatch;
  });
  return fallback.length > 0 ? fallback : adjPool;
}

function makeTableLabel(): string {
  const zones = ['MESA', 'MESA', 'MESA', 'BARRA', 'TERRAZA'];
  const zone = pickRandom(zones);
  const num = String(Math.floor(Math.random() * 14) + 1).padStart(2, '0');
  return `${zone} ${num}`;
}

function getStepTitle(stepId: number): string {
  const found = CURRICULUM_STEPS.find((s) => s.stepNumber === stepId);
  return found ? `Step ${stepId}: ${found.title}` : `Step ${stepId}`;
}

function attachWordMetadata(
  q: TicketQuestion,
  extraItems: VocabItem[] = []
): TicketQuestion {
  const collected = new Map<string, VocabItem>();
  for (const item of extraItems) {
    collected.set(item.id, item);
  }

  const textSources = [q.spanishPrompt];
  if (q.inputMode === 'MESSAGE_CLOZE' && q.messageSegments && q.messageBlanks) {
    textSources.push(...q.messageSegments);
    for (const blank of q.messageBlanks) {
      textSources.push(blank.correctAnswer);
    }
  } else if (q.correctAnswer) {
    textSources.push(q.correctAnswer);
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

/**
 * Generates contextual sentence blanks, sentence scrambles, and applied orders
 * targeting a specific Vocab Shift—replacing plain flashcard translation trivia.
 */
export function generateVocabQuestion(
  vocabShift: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `vocab_${vocabShift}`,
    () => {
      const built = buildContextualVocabTicket(
        vocabShift,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      return {
        question: attachWordMetadata(
          built.question,
          targetItem ? [targetItem] : []
        ),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

export function generateWordTranslationQuestion(
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `word_tr_${maxShift}`,
    () => {
      const built = buildWordTranslationTicket(
        maxShift,
        focusShift,
        filterMode,
        discoveredWordIds,
        tracker
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      return {
        question: attachWordMetadata(
          built.question,
          targetItem ? [targetItem] : []
        ),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Generates questions strictly scoped to a chosen conversational TopicDefinition.
 */
export function generateQuestionForTopic(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `topic_${topic.topicNumber}`,
    () => {
      const built = buildTopicTicket(
        topic,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx
      );
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      return {
        question: attachWordMetadata(
          built.question,
          targetItem ? [targetItem] : []
        ),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Generates exclusively 1-to-1 Spanish <-> English translation tickets from Almanac word IDs.
 */
export function generateAlmanacTranslationQuestion(
  wordIds: string[],
  inputMode: AlmanacDrillInputMode = 'MIXED',
  tracker?: ShiftSessionTracker
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `almanac_${inputMode}`,
    () => {
      const built = buildAlmanacTranslationTicket(wordIds, inputMode, tracker);
      const targetItem = ALMANAC_CATALOG.find((w) => w.id === built.targetWordId);
      return {
        question: attachWordMetadata(
          built.question,
          targetItem ? [targetItem] : []
        ),
        frameId: built.frameId,
        conceptId: built.targetWordId,
      };
    },
    tracker
  );
}

/**
 * Procedurally composes connected 2–3 sentence Mini-Notes (MESSAGE_CLOZE)
 * from 28+ modular scenario blueprints per world progression.
 */
export function generateMessageClozeQuestion(
  shiftNumber: number,
  worldNumber: number,
  tracker?: ShiftSessionTracker
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `msg_w${worldNumber}_s${shiftNumber}`,
    () => {
      const built = buildModularMessageCloze(shiftNumber, worldNumber, tracker);
      return {
        question: attachWordMetadata(built.question),
        frameId: built.frameId,
      };
    },
    tracker
  );
}

function getWorldAppliedGrammarSteps(sector: number): number[] {
  switch (sector) {
    case 1:
      return [1, 2, 3];
    case 2:
      return [4, 6, 7, 8, 33];
    case 3:
      return [9, 10, 16, 34];
    case 4:
      return [11, 12, 14, 17, 18, 35];
    case 5:
      return [13, 22, 23, 36];
    case 6:
      return [19, 20, 21, 37, 38];
    case 7:
      return [15, 24, 25, 26, 27, 28];
    default:
      return [29, 30, 31, 39];
  }
}

/**
 * Unified level-aware ticket generator supporting Vocab Shifts, Grammar Shifts,
 * Message Mini-Notes (blended 3-blank + single-blank/scramble), Rushes, and Bosses.
 */
export function generateQuestionForLevel(
  level: LevelConfig,
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  requestedWeight?: CustomerWeightTier
): TicketQuestion {
  // Explicit Weight-1 1-word translation ticket
  if (requestedWeight === 1) {
    return generateWordTranslationQuestion(
      level.levelNumber,
      level.vocabFocusShift,
      filterMode,
      discoveredWordIds,
      tracker
    );
  }

  // Explicit Weight-5 Mini-Note or unrequested Message Note check
  if (
    requestedWeight === 5 ||
    (requestedWeight === undefined && shouldServeMessageNote(level, tracker, tableCtx))
  ) {
    return generateMessageClozeQuestion(level.levelNumber, level.sector, tracker);
  }

  if (level.type === 'Message') {
    const rawSteps =
      level.legacySteps.length > 0 ? level.legacySteps : getWorldAppliedGrammarSteps(level.sector);
    const nonNoteSteps = rawSteps.filter((s) => s !== 40);
    const fallbackSteps =
      nonNoteSteps.length > 0 ? nonNoteSteps : getWorldAppliedGrammarSteps(level.sector);
    const chosenStep = pickRandom(fallbackSteps);
    return generateQuestionForStep(
      chosenStep,
      filterMode,
      level.levelNumber,
      level.levelNumber,
      tracker,
      tableCtx
    );
  }

  // Vocab shifts: mix ~65% contextual sentence blanks/scrambles with ~35%
  // focus-word-seeded grammar drills (or 100% contextual on Shift 1 greetings).
  if (level.type === 'Vocab' && level.vocabFocusShift) {
    const shiftWords = getVocabItemsForShift(level.vocabFocusShift);
    const grammarFriendlyIds = shiftWords
      .filter((w) => w.wordType === 'noun' || w.wordType === 'adjective' || w.wordType === 'verb')
      .map((w) => w.id);

    const canRunSeededGrammar = level.levelNumber >= 2 && grammarFriendlyIds.length > 0;
    const grammarShare = level.primaryStep ? 0.42 : 0.32;

    if (canRunSeededGrammar && Math.random() < grammarShare) {
      const targetWordId =
        pickFreshId(grammarFriendlyIds, tracker) || pickRandom(grammarFriendlyIds);
      const grammarPool = level.primaryStep
        ? [level.primaryStep]
        : level.legacySteps.length > 0
        ? level.legacySteps
        : getWorldAppliedGrammarSteps(level.sector);
      const chosenStep = pickRandom(grammarPool);
      return generateQuestionForStep(
        chosenStep,
        filterMode,
        level.levelNumber,
        level.levelNumber,
        tracker,
        tableCtx,
        targetWordId
      );
    }

    return generateVocabQuestion(
      level.vocabFocusShift,
      filterMode,
      discoveredWordIds,
      tracker,
      tableCtx
    );
  }

  if (level.vocabFocusShift && Math.random() < 0.25) {
    const shiftWords = getVocabItemsForShift(level.vocabFocusShift);
    const hasUnseen = shiftWords.some((w) => !discoveredWordIds.includes(w.id));
    if (hasUnseen) {
      return generateVocabQuestion(
        level.vocabFocusShift,
        filterMode,
        discoveredWordIds,
        tracker,
        tableCtx
      );
    }
  }

  const rawEffectiveStep = stepId || level.primaryStep || level.legacySteps[0] || 1;
  const effectiveStep =
    requestedWeight === 3 && rawEffectiveStep === 40
      ? pickRandom(getWorldAppliedGrammarSteps(level.sector))
      : rawEffectiveStep;
  return generateQuestionForStep(
    effectiveStep,
    filterMode,
    level.levelNumber,
    level.levelNumber,
    tracker,
    tableCtx
  );
}

/**
 * 100% Procedural, expandable Spanish grammar & sentence generator across all 40 Curriculum Steps.
 * Scoped to vocabulary unlocked up to `maxVocabShift`.
 */
export function generateQuestionForStep(
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  levelNumber: number = 1,
  maxVocabShift: number = 80,
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  preferredConceptId?: string
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `step_${stepId}`,
    () => {
      const qId = `q_${stepId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const tableLabel = makeTableLabel();
      const dishName = pickRandom(DINER_DISH_LABELS);
      const stepTitle = getStepTitle(stepId);

      const activeNouns = getUnlockedNounsUpToShift(maxVocabShift);
      const activeAdjs = getUnlockedAdjectivesUpToShift(maxVocabShift);
      const activeVerbs = getUnlockedVerbsUpToShift(maxVocabShift);

      const pickNoun = (pool: NounEntry[]): NounEntry => {
        if (preferredConceptId) {
          const match = pool.find((n) => n.id === preferredConceptId);
          if (match) return match;
        }
        const chosenId = pickFreshId(
          pool.map((n) => n.id),
          tracker
        );
        return pool.find((n) => n.id === chosenId) || pickRandom(pool);
      };

      const pickVerb = (pool: VerbEntry[]): VerbEntry => {
        if (preferredConceptId) {
          const match = pool.find((v) => v.id === preferredConceptId);
          if (match) return match;
        }
        const chosenId = pickFreshId(
          pool.map((v) => v.id),
          tracker
        );
        return pool.find((v) => v.id === chosenId) || pickRandom(pool);
      };

      const pickAdj = (pool: AdjectiveEntry[]): AdjectiveEntry => {
        if (preferredConceptId) {
          const match = pool.find((a) => a.id === preferredConceptId);
          if (match) return match;
        }
        const chosenId = pickFreshId(
          pool.map((a) => a.id),
          tracker
        );
        return pool.find((a) => a.id === chosenId) || pickRandom(pool);
      };

      const chooseMode = (allowed: InputMode[]): InputMode =>
        chooseWeightedInputMode(allowed, filterMode, tracker, tableCtx);

      let chosenConceptId: string | undefined = preferredConceptId;
      let chosenFrameId: string | undefined;

      const buildQuestion = (): TicketQuestion => {
        switch (stepId) {
        // STEP 1: Gender & Definite Articles (el, la)
        case 1: {
          const regularNouns = activeNouns.filter((n) => n.id !== 'n_agua');
          const noun = pickNoun(regularNouns.length > 0 ? regularNouns : activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const correctArt = noun.gender === 'm' ? 'el' : 'la';
          const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s1_${mode}`;
          const explanation = `"${noun.singular}" (${noun.englishSg}) is ${
            noun.gender === 'm' ? 'masculine' : 'feminine'
          } singular, so it takes "${correctArt}".`;

          if (mode === 'SCRAMBLE') {
            const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, 'ser'));
            const adjForm = getAdjectiveForm(adj, noun.gender, 'sg');
            const wrongArt = noun.gender === 'm' ? 'la' : 'el';
            const tokens = [correctArt, noun.singular, 'es', adjForm];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `The ${noun.englishSg} is ${cleanAdjEnglish(adj.english)}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [wrongArt, 'los', 'las', 'son']),
              correctAnswer: tokens.join(' '),
              explanation: `"${noun.singular}" takes "${correctArt}" + "es" + "${adjForm}".`,
            };
          }
          if (mode === 'BINARY_TOGGLE') {
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'BINARY_TOGGLE',
              tableLabel,
              dishName,
              englishPrompt: `How do you say "the ${noun.englishSg}"?`,
              spanishPrompt: `___ ${noun.singular}`,
              choices: ['el', 'la'],
              correctAnswer: correctArt,
              explanation,
            };
          }
          if (mode === 'CLOZE') {
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'CLOZE',
              tableLabel,
              dishName,
              englishPrompt: `Type the Spanish article for "the ${noun.englishSg}".`,
              spanishPrompt: `___ ${noun.singular}`,
              correctAnswer: correctArt,
              acceptedAlternatives: [`${correctArt} ${noun.singular}`],
              explanation,
            };
          }
          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'FOUR_CHOICE',
            tableLabel,
            dishName,
            englishPrompt: `How do you say "the ${noun.englishSg}"?`,
            spanishPrompt: `___ ${noun.singular}`,
            choices: shuffleArray(['el', 'la', 'los', 'las']),
            correctAnswer: correctArt,
            explanation,
          };
        }

        // STEP 2: Indefinite Articles & Plurals
        case 2: {
          const noun = pickNoun(activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const isPlural = Math.random() < 0.6;
          const targetNoun = isPlural ? noun.plural : noun.singular;
          const targetEng = isPlural
            ? `some ${noun.englishPl}`
            : withIndefiniteArticle(noun.englishSg);
          const correctArt = indefArt(noun, isPlural);
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s2_${mode}_${isPlural ? 'pl' : 'sg'}`;

          if (mode === 'CLOZE') {
            if (isPlural) {
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'CLOZE',
                tableLabel,
                dishName,
                englishPrompt: `Complete the plural noun for "some ${noun.englishPl}" (${noun.singular}).`,
                spanishPrompt: `${correctArt} ___`,
                correctAnswer: noun.plural,
                acceptedAlternatives: [`${correctArt} ${noun.plural}`],
                explanation: `Vowels add -s; consonants add -es (${noun.singular} → ${noun.plural}).`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'CLOZE',
              tableLabel,
              dishName,
              englishPrompt: `Type the indefinite article for "${targetEng}".`,
              spanishPrompt: `___ ${targetNoun}`,
              correctAnswer: correctArt,
              acceptedAlternatives: [`${correctArt} ${targetNoun}`],
              explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} singular, so it uses "${correctArt}".`,
            };
          }
          if (mode === 'SCRAMBLE') {
            const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs));
            const adjEnglish = cleanAdjEnglish(adj.english);
            const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
            const wrongArt =
              noun.gender === 'm' ? (isPlural ? 'unas' : 'una') : isPlural ? 'unos' : 'un';
            const wrongAdj = getAdjectiveForm(
              adj,
              noun.gender === 'm' ? 'f' : 'm',
              isPlural ? 'pl' : 'sg'
            );
            const phraseEng = isPlural
              ? `some ${adjEnglish} ${noun.englishPl}`
              : withIndefiniteArticle(`${adjEnglish} ${noun.englishSg}`);
            const tokens = [correctArt, targetNoun, adjForm];

            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish phrase:',
              spanishPrompt: `"${phraseEng}"`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [wrongArt, wrongAdj, 'los', 'las']),
              correctAnswer: tokens.join(' '),
              explanation: `Put the article (${correctArt}) + noun (${targetNoun}) + adjective (${adjForm}).`,
            };
          }
          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'FOUR_CHOICE',
            tableLabel,
            dishName,
            englishPrompt: `How do you say "${targetEng}"?`,
            spanishPrompt: `___ ${targetNoun}`,
            choices: shuffleArray(['un', 'una', 'unos', 'unas']),
            correctAnswer: correctArt,
            explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
              isPlural ? 'plural' : 'singular'
            }, so it uses "${correctArt}".`,
          };
        }

        // STEP 3: Adjective Agreement & Position
        case 3: {
          const noun = pickNoun(activeNouns);
          const isPlural = Math.random() < 0.5;
          const numberKey = isPlural ? 'pl' : 'sg';
          const candidates = getMatchingAdjectives(noun, activeAdjs).filter(
            (a) => a.m_sg !== a.f_sg || isPlural
          );
          const adj = pickAdj(candidates.length > 0 ? candidates : activeAdjs);
          chosenConceptId = chosenConceptId || adj.id;
          const adjEnglish = cleanAdjEnglish(adj.english);
          const correctAdj = getAdjectiveForm(adj, noun.gender, numberKey);
          const art = defArt(noun, isPlural);
          const targetNoun = isPlural ? noun.plural : noun.singular;
          const targetEng = `the ${adjEnglish} ${isPlural ? noun.englishPl : noun.englishSg}`;

          const allForms = Array.from(new Set([adj.m_sg, adj.f_sg, adj.m_pl, adj.f_pl]));
          const mode = chooseMode(
            allForms.length === 4
              ? ['FOUR_CHOICE', 'SCRAMBLE', 'CLOZE']
              : ['BINARY_TOGGLE', 'SCRAMBLE', 'CLOZE']
          );
          chosenFrameId = `s3_${mode}_${isPlural ? 'pl' : 'sg'}`;

          if (mode === 'SCRAMBLE') {
            const wrongForms = allForms.filter((f) => f !== correctAdj);
            const wrongArt = noun.gender === 'm' ? (isPlural ? 'las' : 'la') : isPlural ? 'los' : 'el';
            const tokens = [art, targetNoun, correctAdj];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish phrase:',
              spanishPrompt: `"${targetEng}"`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [...wrongForms, wrongArt, 'muy']),
              correctAnswer: tokens.join(' '),
              explanation: `Adjectives go after the noun and match gender and number: "${art} ${targetNoun} ${correctAdj}".`,
            };
          }
          if (mode === 'CLOZE') {
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'CLOZE',
              tableLabel,
              dishName,
              englishPrompt: `How do you say "${targetEng}"? (${adj.m_sg})`,
              spanishPrompt: `${art} ${targetNoun} ___`,
              correctAnswer: correctAdj,
              explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
                isPlural ? 'plural' : 'singular'
              }, so "${adj.m_sg}" becomes "${correctAdj}".`,
            };
          }
          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: allForms.length === 4 ? 'FOUR_CHOICE' : 'BINARY_TOGGLE',
            tableLabel,
            dishName,
            englishPrompt: `How do you say "${targetEng}"?`,
            spanishPrompt: `${art} ${targetNoun} ___`,
            choices: shuffleArray(allForms),
            correctAnswer: correctAdj,
            explanation: `"${targetNoun}" (${noun.gender === 'm' ? 'masc.' : 'fem.'} ${
              isPlural ? 'plural' : 'singular'
            }) needs "${correctAdj}".`,
          };
        }

        // STEP 4: Subject Pronouns
        case 4: {
          const subj = pickRandom(SUBJECT_PRONOUNS);
          const nat = getNaturalEnglishSubject(subj);
          const verb = pickVerb(activeVerbs);
          chosenConceptId = chosenConceptId || verb.id;
          const conj = verb.present[subj.personKey];
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const engVerb = conjugateEnglishPresent(verb, nat.is3rdSg);
          const distractors = shuffleArray(
            SUBJECT_PRONOUNS.filter((p) => p.pronoun !== subj.pronoun).map((p) => p.pronoun)
          ).slice(0, 3);

          const promptSentence = `${capitalize(nat.text)}${nat.note} ${engVerb} ${obj.en}.`;
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s4_${mode}_${subj.personKey}`;

          if (mode === 'SCRAMBLE') {
            const tokens = [subj.pronoun, conj, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence (include the subject pronoun):',
              spanishPrompt: promptSentence,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                ...distractors.slice(0, 2),
                verb.infinitive,
              ]),
              correctAnswer: tokens.join(' '),
              explanation: `"${nat.withNote}" is "${subj.pronoun}", paired with "${conj}".`,
            };
          }
          if (mode === 'CLOZE') {
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'CLOZE',
              tableLabel,
              dishName,
              englishPrompt: promptSentence,
              spanishPrompt: `___ ${conj} ${obj.es}.`,
              correctAnswer: subj.pronoun,
              strictGrammaticalAccent: subj.pronoun === 'tú' || subj.pronoun === 'él',
              explanation: `"${nat.withNote}" is "${subj.pronoun}" in Spanish.`,
            };
          }
          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'FOUR_CHOICE',
            tableLabel,
            dishName,
            englishPrompt: promptSentence,
            spanishPrompt: `___ ${conj} ${obj.es}.`,
            choices: shuffleArray([subj.pronoun, ...distractors]),
            correctAnswer: subj.pronoun,
            explanation: `"${subj.pronoun}" means "${nat.withNote}" and matches "${conj}".`,
          };
        }

        // STEP 5: Prepositions & Mandatory Contractions (al, del, con, sin)
        case 5: {
          const branch = Math.random();
          if (branch < 0.3) {
            // con vs sin food/drink pairings
            const pair = pickRandom([
              { id: 'cafe_azucar', baseEs: 'Un café', baseEn: 'A coffee', addEs: 'azúcar', addEn: 'sugar', isWith: Math.random() < 0.5 },
              { id: 'te_leche', baseEs: 'Un té', baseEn: 'A tea', addEs: 'leche', addEn: 'milk', isWith: Math.random() < 0.5 },
              { id: 'pan_queso', baseEs: 'Pan', baseEn: 'Bread', addEs: 'queso', addEn: 'cheese', isWith: true },
              { id: 'agua_limon', baseEs: 'Agua', baseEn: 'Water', addEs: 'limón', addEn: 'lemon', isWith: Math.random() < 0.5 },
              { id: 'ensalada_salsa', baseEs: 'Una ensalada', baseEn: 'A salad', addEs: 'salsa', addEn: 'sauce', isWith: Math.random() < 0.5 },
            ]);
            const ans = pair.isWith ? 'con' : 'sin';
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s5_${pair.id}_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = [...pair.baseEs.split(' '), ans, pair.addEs];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish order:',
                spanishPrompt: `${pair.baseEn} ${pair.isWith ? 'with' : 'without'} ${pair.addEn}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [pair.isWith ? 'sin' : 'con', 'al', 'del']),
                correctAnswer: tokens.join(' '),
                explanation: `"Con" means "with" and "sin" means "without".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${pair.baseEn} ${pair.isWith ? 'with' : 'without'} ${pair.addEn}, please.`,
              spanishPrompt: `${pair.baseEs} ___ ${pair.addEs}, por favor.`,
              choices: mode === 'BINARY_TOGGLE' ? ['con', 'sin'] : shuffleArray(['con', 'sin', 'al', 'del']),
              correctAnswer: ans,
              explanation: `"Con" means "with" and "sin" means "without".`,
            };
          }

          const placeNouns = activeNouns.filter(
            (n) => (n.category === 'place' || n.category === 'person' || n.category === 'kitchen') && n.id !== 'n_agua'
          );
          const noun = pickNoun(placeNouns.length > 0 ? placeNouns : activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const isTo = Math.random() < 0.55;
          const correct = noun.gender === 'm' ? (isTo ? 'al' : 'del') : isTo ? 'a la' : 'de la';
          const wrongUncontracted =
            noun.gender === 'm' ? (isTo ? 'a el' : 'de el') : isTo ? 'al' : 'del';

          const verbFrame = isTo
            ? pickRandom([
                { es: 'Voy', en: 'I go' },
                { es: 'Caminamos', en: 'We walk' },
                { es: 'Llevo el bolso', en: 'I carry the bag' },
                { es: 'Entramos', en: 'We enter' },
              ])
            : pickRandom([
                { es: 'La puerta', en: 'The door' },
                { es: 'La llave', en: 'The key' },
                { es: 'Salimos', en: 'We leave' },
                { es: 'El menú', en: 'The menu' },
              ]);

          const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s5_contr_${isTo ? 'to' : 'from'}_${mode}`;
          if (mode === 'SCRAMBLE') {
            const artTokens = correct.split(' ');
            const phraseTokens = isTo
              ? ['Vamos', ...artTokens, noun.singular]
              : ['La', 'puerta', ...artTokens, noun.singular];
            const phraseEn = isTo
              ? `We go to the ${noun.englishSg}`
              : `The door of the ${noun.englishSg}`;
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish phrase:',
              spanishPrompt: `"${phraseEn}"`,
              scrambleTokens: addTrapTokens(phraseTokens, levelNumber, [
                noun.gender === 'm' ? 'el' : 'al',
                isTo ? 'del' : 'al',
                'los',
              ]),
              correctAnswer: phraseTokens.join(' '),
              explanation:
                noun.gender === 'm'
                  ? `"${isTo ? 'a' : 'de'} + el ${noun.singular}" contracts into "${correct}".`
                  : `Feminine singular uses "${correct}".`,
            };
          }

          const sentenceEs = `${verbFrame.es} ___ ${noun.singular}.`;
          const sentenceEn = isTo
            ? `${verbFrame.en} to the ${noun.englishSg}.`
            : `${verbFrame.en} of/from the ${noun.englishSg}.`;

          if (mode === 'BINARY_TOGGLE') {
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'BINARY_TOGGLE',
              tableLabel,
              dishName,
              englishPrompt: sentenceEn,
              spanishPrompt: sentenceEs,
              choices: shuffleArray([correct, wrongUncontracted]),
              correctAnswer: correct,
              explanation:
                noun.gender === 'm'
                  ? `"${isTo ? 'a' : 'de'} + el ${noun.singular}" always combines into "${correct}".`
                  : `"${noun.singular}" is feminine, so use "${correct}".`,
            };
          }
          if (mode === 'CLOZE') {
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'CLOZE',
              tableLabel,
              dishName,
              englishPrompt: sentenceEn,
              spanishPrompt: sentenceEs,
              correctAnswer: correct,
              explanation:
                noun.gender === 'm'
                  ? `Masculine singular combines into "${correct}".`
                  : `Feminine singular uses "${correct}".`,
            };
          }
          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'FOUR_CHOICE',
            tableLabel,
            dishName,
            englishPrompt: sentenceEn,
            spanishPrompt: sentenceEs,
            choices: shuffleArray(['al', 'del', 'a la', 'de la']),
            correctAnswer: correct,
            explanation: `"${isTo ? 'to' : 'from/of'} the ${noun.englishSg}" is "${correct} ${noun.singular}".`,
          };
        }

        // STEP 6: The Verb Ser
        case 6: {
          const pattern = Math.random();
          if (pattern < 0.42) {
            const noun = pickNoun(activeNouns);
            chosenConceptId = chosenConceptId || noun.id;
            const isPlural = Math.random() < 0.45;
            const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, 'ser'));
            const adjEnglish = cleanAdjEnglish(adj.english);
            const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
            const art = defArt(noun, isPlural);
            const targetNoun = isPlural ? noun.plural : noun.singular;
            const correctSer = isPlural ? 'son' : 'es';
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s6_desc_${mode}`;

            if (mode === 'SCRAMBLE') {
              const tokens = [art, targetNoun, correctSer, adjForm];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
                  isPlural ? 'are' : 'is'
                } ${adjEnglish}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  isPlural ? 'es' : 'son',
                  isPlural ? 'están' : 'está',
                  'muy',
                ]),
                correctAnswer: tokens.join(' '),
                explanation: `"${capitalize(art)} ${targetNoun}" takes "${correctSer}" (from ser) + "${adjForm}".`,
              };
            }

            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
                isPlural ? 'are' : 'is'
              } ${adjEnglish}.`,
              spanishPrompt: `${capitalize(art)} ${targetNoun} ___ ${adjForm}.`,
              choices: shuffleArray(['es', 'son', 'eres', 'somos']),
              correctAnswer: correctSer,
              explanation: `"${capitalize(art)} ${targetNoun}" takes "${correctSer}" (from ser).`,
            };
          } else if (pattern < 0.72) {
            const subj = pickRandom(SUBJECT_PRONOUNS);
            const nat = getNaturalEnglishSubject(subj);
            const correctSer = SER_CONJUGATION[subj.personKey];
            const role = pickRandom([
              { id: 'est', mSg: 'estudiante', fSg: 'estudiante', mPl: 'estudiantes', fPl: 'estudiantes', enSg: 'a student', enPl: 'students' },
              { id: 'prof', mSg: 'profesor', fSg: 'profesora', mPl: 'profesores', fPl: 'profesoras', enSg: 'a teacher', enPl: 'teachers' },
              { id: 'med', mSg: 'médico', fSg: 'médica', mPl: 'médicos', fPl: 'médicas', enSg: 'a doctor', enPl: 'doctors' },
              { id: 'coc', mSg: 'cocinero', fSg: 'cocinera', mPl: 'cocineros', fPl: 'cocineras', enSg: 'a chef', enPl: 'chefs' },
              { id: 'ami', mSg: 'amigo', fSg: 'amiga', mPl: 'amigos', fPl: 'amigas', enSg: 'a friend', enPl: 'friends' },
            ]);
            const roleEs =
              subj.number === 'pl'
                ? subj.gender === 'f'
                  ? role.fPl
                  : role.mPl
                : subj.gender === 'f'
                ? role.fSg
                : role.mSg;
            const distractors = shuffleArray(
              Object.values(SER_CONJUGATION).filter((v) => v !== correctSer)
            ).slice(0, 3);
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s6_role_${role.id}_${mode}`;

            if (mode === 'SCRAMBLE') {
              const tokens = [subj.pronoun, correctSer, roleEs];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${
                  subj.number === 'pl' ? role.enPl : role.enSg
                }.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  ...distractors.slice(0, 2),
                  ESTAR_CONJUGATION[subj.personKey],
                ]),
                correctAnswer: tokens.join(' '),
                acceptedAlternatives: [`${correctSer} ${roleEs}`],
                explanation: `Identity & profession with "${subj.pronoun}" uses "ser" → "${correctSer}".`,
              };
            }

            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${
                subj.number === 'pl' ? role.enPl : role.enSg
              }.`,
              spanishPrompt: `${capitalize(subj.pronoun)} ___ ${roleEs}.`,
              choices: shuffleArray([correctSer, ...distractors]),
              correctAnswer: correctSer,
              explanation: `Identity & profession with "${subj.pronoun}" uses "ser" → "${correctSer}".`,
            };
          } else if (pattern < 0.88) {
            // Origin with ser + de
            const itemPool = activeNouns.filter(
              (n) => (n.category === 'food' || n.category === 'drink' || n.category === 'object') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
            );
            const item = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
            chosenConceptId = chosenConceptId || item.id;
            const origin = pickRandom(['España', 'México', 'Madrid', 'esta ciudad']);
            const isPl = Math.random() < 0.35;
            const ans = isPl ? 'son' : 'es';
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']);
            chosenFrameId = `s6_orig_${mode}`;
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `The ${isPl ? item.englishPl : item.englishSg} ${isPl ? 'are' : 'is'} from ${origin === 'esta ciudad' ? 'this city' : origin}.`,
              spanishPrompt: `${capitalize(defArt(item, isPl))} ${isPl ? item.plural : item.singular} ___ de ${origin}.`,
              choices:
                mode === 'BINARY_TOGGLE'
                  ? [ans, isPl ? 'están' : 'está']
                  : shuffleArray(['es', 'son', isPl ? 'están' : 'está', 'somos']),
              correctAnswer: ans,
              explanation: `Origin ("from...") always uses "ser" → "${ans}".`,
            };
          } else {
            // Time of day with ser
            const hour = pickRandom([
              { es: 'la una', en: 'one', ans: 'Es', wrong: ['Son', 'Está', 'Están'] },
              { es: 'las dos', en: 'two', ans: 'Son', wrong: ['Es', 'Están', 'Está'] },
              { es: 'las tres', en: 'three', ans: 'Son', wrong: ['Es', 'Están', 'Está'] },
              { es: 'las cinco', en: 'five', ans: 'Son', wrong: ['Es', 'Están', 'Está'] },
              { es: 'las ocho', en: 'eight', ans: 'Son', wrong: ['Es', 'Están', 'Está'] },
            ]);
            const tod = pickRandom([
              { es: 'de la mañana', en: 'in the morning' },
              { es: 'de la tarde', en: 'in the afternoon' },
              { es: 'de la noche', en: 'at night' },
            ]);
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE']);
            chosenFrameId = `s6_time_${hour.en}_${mode}`;
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `It is ${hour.en} ${tod.en}.`,
              spanishPrompt: `___ ${hour.es} ${tod.es}.`,
              choices: shuffleArray([hour.ans, ...hour.wrong]),
              correctAnswer: hour.ans,
              explanation: `Telling time uses "ser" ("Es la una" for 1:00; "Son las..." for 2:00–12:00).`,
            };
          }
        }

        // STEP 7: The Verb Estar
        case 7: {
          const branch = Math.random();
          if (branch < 0.45) {
            const nounPool = activeNouns.filter(
              (n) =>
                (n.category === 'food' || n.category === 'drink' || n.category === 'kitchen' || n.category === 'place' || n.category === 'object') &&
                !NON_PHYSICAL_OBJECT_IDS.has(n.id)
            );
            const noun = pickNoun(nounPool.length > 0 ? nounPool : activeNouns);
            chosenConceptId = chosenConceptId || noun.id;
            const isPlural = Math.random() < 0.4;
            const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, 'estar'));
            const adjEnglish = cleanAdjEnglish(adj.english);
            const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
            const art = defArt(noun, isPlural);
            const targetNoun = isPlural ? noun.plural : noun.singular;
            const correctEstar = isPlural ? 'están' : 'está';
            const wrongSer = isPlural ? 'son' : 'es';
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s7_state_${mode}`;

            if (mode === 'SCRAMBLE') {
              const tokens = [art, targetNoun, correctEstar, adjForm];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
                  isPlural ? 'are' : 'is'
                } ${adjEnglish} right now.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  wrongSer,
                  isPlural ? 'está' : 'están',
                  'muy',
                ]),
                correctAnswer: tokens.join(' '),
                strictGrammaticalAccent: true,
                explanation: `Current state (${adjEnglish}) uses "estar" (${correctEstar}) + "${adjForm}".`,
              };
            }

            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
                isPlural ? 'are' : 'is'
              } ${adjEnglish} right now.`,
              spanishPrompt: `${capitalize(art)} ${targetNoun} ___ ${adjForm}.`,
              choices:
                mode === 'BINARY_TOGGLE'
                  ? [correctEstar, wrongSer]
                  : shuffleArray(['está', 'están', 'es', 'son']),
              correctAnswer: correctEstar,
              strictGrammaticalAccent: true,
              explanation: `Current state or condition (${adjEnglish}) uses "estar" (${correctEstar}), not "ser".`,
            };
          } else {
            const subj = pickRandom(SUBJECT_PRONOUNS);
            const nat = getNaturalEnglishSubject(subj);
            const conjEstar = ESTAR_CONJUGATION[subj.personKey];
            const distractors = shuffleArray(
              Object.values(ESTAR_CONJUGATION).filter((v) => v !== conjEstar)
            ).slice(0, 3);

            const places = activeNouns.filter((n) => n.category === 'place');
            const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
            const placeArt = defArt(place);
            const useMood = Math.random() < 0.4;

            if (useMood) {
              const moodPool = activeAdjs.filter(
                (a) => a.copula === 'estar' && a.applicableCategories.includes('person')
              );
              const moodAdj =
                moodPool.length > 0 ? pickAdj(moodPool) : ALL_ADJECTIVES.find((a) => a.id === 'a34')!;
              chosenConceptId = chosenConceptId || moodAdj.id;
              const moodForm = getAdjectiveForm(moodAdj, subj.gender, subj.number);
              const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
              chosenFrameId = `s7_mood_${mode}`;

              if (mode === 'SCRAMBLE') {
                const tokens = ['Hoy', subj.pronoun, conjEstar, moodForm];
                return {
                  id: qId,
                  stepId,
                  stepTitle,
                  inputMode: 'SCRAMBLE',
                  tableLabel,
                  dishName,
                  englishPrompt: 'Build the Spanish sentence:',
                  spanishPrompt: `Today ${nat.withNote} ${nat.bePresent} ${cleanAdjEnglish(moodAdj.english)}.`,
                  scrambleTokens: addTrapTokens(tokens, levelNumber, [
                    SER_CONJUGATION[subj.personKey],
                    ...distractors.slice(0, 2),
                  ]),
                  correctAnswer: tokens.join(' '),
                  acceptedAlternatives: [`Hoy ${conjEstar} ${moodForm}`],
                  strictGrammaticalAccent: conjEstar.includes('á'),
                  explanation: `Moods and feelings use "estar" → "${conjEstar}" + "${moodForm}".`,
                };
              }

              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: mode,
                tableLabel,
                dishName,
                englishPrompt: `Today ${nat.withNote} ${nat.bePresent} ${cleanAdjEnglish(moodAdj.english)}.`,
                spanishPrompt: `Hoy ${subj.pronoun} ___ ${moodForm}.`,
                choices: shuffleArray([conjEstar, ...distractors]),
                correctAnswer: conjEstar,
                strictGrammaticalAccent: conjEstar.includes('á'),
                explanation: `Moods and feelings use "estar" → "${conjEstar}" for "${subj.pronoun}".`,
              };
            }

            chosenConceptId = chosenConceptId || place.id;
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s7_loc_${mode}`;

            if (mode === 'SCRAMBLE') {
              const tokens = [subj.pronoun, conjEstar, 'en', placeArt, place.singular];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} in the ${place.englishSg}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  SER_CONJUGATION[subj.personKey],
                  ...distractors.slice(0, 1),
                  'de',
                ]),
                correctAnswer: tokens.join(' '),
                acceptedAlternatives: [`${conjEstar} en ${placeArt} ${place.singular}`],
                strictGrammaticalAccent: conjEstar.includes('á'),
                explanation: `Locations always use "estar" → "${conjEstar}" + "en ${placeArt} ${place.singular}".`,
              };
            }

            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} in the ${place.englishSg} right now.`,
              spanishPrompt: `${capitalize(subj.pronoun)} ___ en ${placeArt} ${place.singular} ahora.`,
              choices: shuffleArray([conjEstar, ...distractors]),
              correctAnswer: conjEstar,
              strictGrammaticalAccent: conjEstar.includes('á'),
              explanation: `Locations always use "estar" → "${conjEstar}" for "${subj.pronoun}".`,
            };
          }
        }

        // STEP 8: Existence with Hay vs Estar
        case 8: {
          const places = activeNouns.filter((n) => n.category === 'place');
          const place = pickRandom(
            places.length > 0
              ? places
              : [{ singular: 'mesa', plural: 'mesas', gender: 'f', englishSg: 'table', englishPl: 'tables', id: 'n33', category: 'kitchen' } as NounEntry]
          );
          const itemNouns = activeNouns.filter((n) => n.id !== place.id && !NON_PHYSICAL_OBJECT_IDS.has(n.id));
          const noun = pickNoun(itemNouns.length > 0 ? itemNouns : activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const isPlural = Math.random() < 0.55;
          const targetNoun = isPlural ? noun.plural : noun.singular;
          const placePrep = `en ${defArt(place)} ${place.singular}`;
          const placeEn = `in the ${place.englishSg}`;

          // 35% specific-location contrast ("The X is/are in the Y" -> está/están vs hay)
          if (Math.random() < 0.35) {
            const ans = isPlural ? 'están' : 'está';
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s8_estar_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = [defArt(noun, isPlural), targetNoun, ans, 'en', defArt(place), place.singular];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${isPlural ? 'are' : 'is'} ${placeEn}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['hay', isPlural ? 'está' : 'están']),
                correctAnswer: tokens.join(' '),
                strictGrammaticalAccent: true,
                explanation: `Specific known items use "estar" (${ans}), not "hay".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${isPlural ? 'are' : 'is'} ${placeEn}.`,
              spanishPrompt: `${capitalize(defArt(noun, isPlural))} ${targetNoun} ___ ${placePrep}.`,
              choices: mode === 'BINARY_TOGGLE' ? [ans, 'hay'] : shuffleArray(['está', 'están', 'hay', 'son']),
              correctAnswer: ans,
              strictGrammaticalAccent: true,
              explanation: `Specific known items ("the ${isPlural ? noun.englishPl : noun.englishSg}") use "estar" (${ans}), not "hay".`,
            };
          }

          const quantSpec = isPlural
            ? pickRandom([
                { es: 'dos', en: 'two' },
                { es: 'tres', en: 'three' },
                { es: 'cuatro', en: 'four' },
                { es: 'muchos', en: 'many' },
                { es: 'unos', en: 'some' },
              ])
            : { es: indefArt(noun, false), en: '' };

          const fixedQuant =
            quantSpec.es === 'muchos' && noun.gender === 'f'
              ? 'muchas'
              : quantSpec.es === 'unos' && noun.gender === 'f'
              ? 'unas'
              : quantSpec.es;

          const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s8_hay_${mode}`;
          if (mode === 'SCRAMBLE') {
            const tokens = ['Hay', fixedQuant, targetNoun, 'en', defArt(place), place.singular];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `There ${isPlural ? 'are' : 'is'} ${
                isPlural ? `${quantSpec.en} ${noun.englishPl}` : withIndefiniteArticle(noun.englishSg)
              } ${placeEn}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [isPlural ? 'están' : 'está', 'es']),
              correctAnswer: tokens.join(' '),
              explanation: `"Hay" means both "there is" and "there are".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `There ${isPlural ? 'are' : 'is'} ${
              isPlural ? `${quantSpec.en} ${noun.englishPl}` : withIndefiniteArticle(noun.englishSg)
            } ${placeEn}.`,
            spanishPrompt: `___ ${fixedQuant} ${targetNoun} ${placePrep}.`,
            choices: mode === 'BINARY_TOGGLE' ? ['Hay', isPlural ? 'Están' : 'Está'] : shuffleArray(['Hay', 'Está', 'Están', 'Son']),
            correctAnswer: 'Hay',
            explanation: `"Hay" means both "there is" and "there are".`,
          };
        }

        // STEPS 9–13: Present Tense Verbs
        case 9:
        case 10:
        case 11:
        case 12:
        case 13: {
          const typeFilter =
            stepId === 9
              ? (v: VerbEntry) => v.type === 'ar'
              : stepId === 10
              ? (v: VerbEntry) => v.type === 'er' || v.type === 'ir'
              : stepId === 11
              ? (v: VerbEntry) => v.type === 'stem_e_ie'
              : stepId === 12
              ? (v: VerbEntry) => v.type === 'stem_o_ue'
              : (v: VerbEntry) => v.type === 'irregular';

          const filteredVerbs = activeVerbs.filter(typeFilter);
          const verb = pickVerb(filteredVerbs.length > 0 ? filteredVerbs : ALL_VERBS.filter(typeFilter));
          chosenConceptId = chosenConceptId || verb.id;
          const pool =
            (stepId === 11 || stepId === 12) && Math.random() < 0.8
              ? SUBJECT_PRONOUNS.filter((p) => p.personKey !== 'nosotros' && p.personKey !== 'vosotros')
              : SUBJECT_PRONOUNS;
          const subj = pickRandom(pool);
          const nat = getNaturalEnglishSubject(subj);
          const correctConj = verb.present[subj.personKey];
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const engVerb = conjugateEnglishPresent(verb, nat.is3rdSg);
          const distractors = shuffleArray(
            Array.from(new Set(Object.values(verb.present))).filter((v) => v !== correctConj)
          ).slice(0, 3);

          const timeMod = pickRandom([
            { es: '', en: '' },
            { es: 'hoy', en: 'today' },
            { es: 'siempre', en: 'always' },
            { es: 'todos los días', en: 'every day' },
          ]);

          const naturalSentence = `${capitalize(nat.text)}${nat.note} ${
            timeMod.en === 'always' ? 'always ' : ''
          }${engVerb} ${obj.en}${timeMod.en && timeMod.en !== 'always' ? ` ${timeMod.en}` : ''}.`;

          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s${stepId}_${subj.personKey}_${mode}`;
          if (mode === 'SCRAMBLE') {
            const tokens = [subj.pronoun, correctConj, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(nat.text)}${nat.note} ${engVerb} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                ...distractors.slice(0, 2),
                'el',
                'la',
                'muy',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[correctConj, ...obj.es.split(' ')].join(' ')],
              explanation: `"${subj.pronoun}" + "${correctConj}" (${verb.infinitive}) + "${obj.es}".`,
            };
          }

          const spanishGap =
            timeMod.es === 'siempre'
              ? `${capitalize(subj.pronoun)} siempre ___ ${obj.es}.`
              : `${capitalize(subj.pronoun)} ___ ${obj.es}${timeMod.es ? ` ${timeMod.es}` : ''}.`;

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt:
              mode === 'CLOZE' ? `${naturalSentence} (${verb.infinitive})` : naturalSentence,
            spanishPrompt: spanishGap,
            choices: shuffleArray([correctConj, ...distractors]),
            correctAnswer: correctConj,
            acceptedAlternatives: [`${subj.pronoun} ${correctConj}`],
            strictGrammaticalAccent:
              correctConj.includes('á') || correctConj.includes('é') || correctConj.includes('í'),
            explanation: `For "${subj.pronoun}", "${verb.infinitive}" is "${correctConj}".`,
          };
        }

        // STEP 14: Gustar & STEP 15: Verbs Like Gustar
        case 14:
        case 15: {
          const receiver = pickRandom([
            { phrase: 'A mí me', en: 'I', is3rdSg: false, iop: 'me' },
            { phrase: 'A ti te', en: 'You', is3rdSg: false, iop: 'te' },
            { phrase: 'A mi hermana le', en: 'My sister', is3rdSg: true, iop: 'le' },
            { phrase: 'Al cliente le', en: 'The customer', is3rdSg: true, iop: 'le' },
            { phrase: 'A nosotros nos', en: 'We', is3rdSg: false, iop: 'nos' },
            { phrase: 'A mis amigos les', en: 'My friends', is3rdSg: false, iop: 'les' },
          ]);

          // Step 15: include doler with unlocked body parts!
          if (stepId === 15 && Math.random() < 0.45) {
            const bodyParts = activeNouns.filter(
              (n) =>
                n.domain === 'health' &&
                n.id !== 'nx_hospital' &&
                n.id !== 'nx_farmacia' &&
                n.id !== 'nx_medicina' &&
                n.id !== 'nx_medico' &&
                n.id !== 'nx_fiebre' &&
                n.id !== 'nx_dolor'
            );
            const fallbackParts = [
              { singular: 'cabeza', plural: 'cabezas', gender: 'f', englishSg: 'head', englishPl: 'heads', id: 'nx_cabeza', category: 'object' } as NounEntry,
              { singular: 'pie', plural: 'pies', gender: 'm', englishSg: 'foot', englishPl: 'feet', id: 'nx_pie', category: 'object' } as NounEntry,
            ];
            const part = pickNoun(bodyParts.length > 0 ? bodyParts : fallbackParts);
            chosenConceptId = chosenConceptId || part.id;
            const isPl = part.id === 'nx_pie' || part.id === 'nx_mano';
            const ans = isPl ? 'duelen' : 'duele';
            const art = defArt(part, isPl);
            const targetNoun = isPl ? part.plural : part.singular;
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s15_doler_${mode}`;

            if (mode === 'SCRAMBLE') {
              const tokens = [...receiver.phrase.split(' '), ans, art, targetNoun];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `${receiver.en === 'I' ? 'My' : receiver.en === 'We' ? 'Our' : `${receiver.en}'s`} ${
                  isPl ? part.englishPl : part.englishSg
                } ${isPl ? 'hurt' : 'hurts'}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [isPl ? 'duele' : 'duelen', 'doler']),
                correctAnswer: tokens.join(' '),
                explanation: `"${art} ${targetNoun}" is ${isPl ? 'plural' : 'singular'}, so "doler" becomes "${ans}".`,
              };
            }

            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${receiver.en === 'I' ? 'My' : receiver.en === 'We' ? 'Our' : `${receiver.en}'s`} ${
                isPl ? part.englishPl : part.englishSg
              } ${isPl ? 'hurt' : 'hurts'}.`,
              spanishPrompt: `${receiver.phrase} ___ ${art} ${targetNoun}.`,
              choices:
                mode === 'BINARY_TOGGLE'
                  ? ['duele', 'duelen']
                  : shuffleArray(['duele', 'duelen', 'doler', 'duelo']),
              correctAnswer: ans,
              explanation: `"${art} ${targetNoun}" is ${isPl ? 'plural' : 'singular'}, so "doler" becomes "${ans}".`,
            };
          }

          // Infinitive activity with gustar/encantar
          if (Math.random() < 0.25) {
            const infVerb = pickVerb(activeVerbs);
            chosenConceptId = chosenConceptId || infVerb.id;
            const baseVerb = stepId === 14 ? 'gustar' : 'encantar';
            const sgForm = baseVerb === 'gustar' ? 'gusta' : 'encanta';
            const plForm = baseVerb === 'gustar' ? 'gustan' : 'encantan';
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s${stepId}_inf_${mode}`;

            if (mode === 'SCRAMBLE') {
              const tokens = [...receiver.phrase.split(' '), sgForm, infVerb.infinitive];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `${receiver.en} ${
                  baseVerb === 'gustar'
                    ? receiver.is3rdSg ? 'likes' : 'like'
                    : receiver.is3rdSg ? 'loves' : 'love'
                } to ${getEnglishVerbBase(infVerb)}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [plForm, baseVerb]),
                correctAnswer: tokens.join(' '),
                explanation: `Before an infinitive ("${infVerb.infinitive}"), always use singular "${sgForm}".`,
              };
            }

            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${receiver.en} ${
                baseVerb === 'gustar'
                  ? receiver.is3rdSg ? 'likes' : 'like'
                  : receiver.is3rdSg ? 'loves' : 'love'
              } to ${getEnglishVerbBase(infVerb)}.`,
              spanishPrompt: `${receiver.phrase} ___ ${infVerb.infinitive}.`,
              choices:
                mode === 'BINARY_TOGGLE'
                  ? [sgForm, plForm]
                  : shuffleArray([sgForm, plForm, baseVerb, baseVerb === 'gustar' ? 'gusto' : 'encanto']),
              correctAnswer: sgForm,
              explanation: `Before an action (infinitive like "${infVerb.infinitive}"), always use singular "${sgForm}".`,
            };
          }

          const gustarNouns = activeNouns.filter(
            (n) => (n.category === 'food' || n.category === 'drink' || n.category === 'object') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
          );
          const noun = pickNoun(gustarNouns.length > 0 ? gustarNouns : activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const isPlural = Math.random() < 0.5;
          const art = defArt(noun, isPlural);
          const targetNoun = isPlural ? noun.plural : noun.singular;
          const baseVerb = stepId === 14 ? 'gustar' : pickRandom(['encantar', 'interesar']);
          const sgForm = baseVerb === 'gustar' ? 'gusta' : baseVerb === 'encantar' ? 'encanta' : 'interesa';
          const plForm = baseVerb === 'gustar' ? 'gustan' : baseVerb === 'encantar' ? 'encantan' : 'interesan';
          const correctForm = isPlural ? plForm : sgForm;
          const otherSg = baseVerb === 'gustar' ? 'gusto' : baseVerb === 'encantar' ? 'encanto' : 'intereso';

          const englishVerb =
            baseVerb === 'gustar'
              ? receiver.is3rdSg ? 'likes' : 'like'
              : baseVerb === 'encantar'
              ? receiver.is3rdSg ? 'loves' : 'love'
              : receiver.is3rdSg ? 'is interested in' : 'are interested in';

          const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s${stepId}_${baseVerb}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const tokens = [...receiver.phrase.split(' '), correctForm, art, targetNoun];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${receiver.en} ${englishVerb} the ${isPlural ? noun.englishPl : noun.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                isPlural ? sgForm : plForm,
                baseVerb,
              ]),
              correctAnswer: tokens.join(' '),
              explanation: `"${art} ${targetNoun}" is ${isPlural ? 'plural' : 'singular'}, so use "${correctForm}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${receiver.en} ${englishVerb} the ${
              isPlural ? noun.englishPl : noun.englishSg
            }.`,
            spanishPrompt: `${receiver.phrase} ___ ${art} ${targetNoun}.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? [sgForm, plForm]
                : shuffleArray([sgForm, plForm, baseVerb, otherSg]),
            correctAnswer: correctForm,
            explanation: `Because "${art} ${targetNoun}" is ${
              isPlural ? 'plural' : 'singular'
            }, use "${correctForm}".`,
          };
        }

        // STEP 16: Reflexive Verbs & Daily Routine
        case 16: {
          const subj = pickRandom(SUBJECT_PRONOUNS);
          const nat = getNaturalEnglishSubject(subj);
          const refPronoun = REFLEXIVE_PRONOUNS[subj.personKey];
          const timeSlot = pickRandom([
            { es: 'temprano', en: 'early' },
            { es: 'a las siete', en: 'at seven' },
            { es: 'a las ocho', en: 'at eight' },
            { es: 'antes de salir', en: 'before going out' },
          ]);
          const routineVerbs = [
            {
              id: 'ref_levantarse',
              enSg: `gets up ${timeSlot.en}`,
              enPl: `get up ${timeSlot.en}`,
              complement: timeSlot.es,
              forms: { 'yo': 'levanto', 'tú': 'levantas', 'él/ella/ud.': 'levanta', 'nosotros': 'levantamos', 'vosotros': 'levantáis', 'ellos/ellas/uds.': 'levantan' },
            },
            {
              id: 'ref_despertarse',
              enSg: `wakes up ${timeSlot.en}`,
              enPl: `wake up ${timeSlot.en}`,
              complement: timeSlot.es,
              forms: { 'yo': 'despierto', 'tú': 'despiertas', 'él/ella/ud.': 'despierta', 'nosotros': 'despertamos', 'vosotros': 'despertáis', 'ellos/ellas/uds.': 'despiertan' },
            },
            {
              id: 'ref_lavarse',
              enSg: `washes ${nat.possessive} hands`,
              enPl: `wash ${nat.possessive} hands`,
              complement: 'las manos',
              forms: { 'yo': 'lavo', 'tú': 'lavas', 'él/ella/ud.': 'lava', 'nosotros': 'lavamos', 'vosotros': 'laváis', 'ellos/ellas/uds.': 'lavan' },
            },
            {
              id: 'ref_sentarse',
              enSg: 'sits down in the living room',
              enPl: 'sit down in the living room',
              complement: 'en el salón',
              forms: { 'yo': 'siento', 'tú': 'sientas', 'él/ella/ud.': 'sienta', 'nosotros': 'sentamos', 'vosotros': 'sentáis', 'ellos/ellas/uds.': 'sientan' },
            },
            {
              id: 'ref_quedarse',
              enSg: 'stays at home today',
              enPl: 'stay at home today',
              complement: 'en casa hoy',
              forms: { 'yo': 'quedo', 'tú': 'quedas', 'él/ella/ud.': 'queda', 'nosotros': 'quedamos', 'vosotros': 'quedáis', 'ellos/ellas/uds.': 'quedan' },
            },
            {
              id: 'ref_acostarse',
              enSg: 'goes to bed at ten',
              enPl: 'go to bed at ten',
              complement: 'a las diez',
              forms: { 'yo': 'acuesto', 'tú': 'acuestas', 'él/ella/ud.': 'acuesta', 'nosotros': 'acostamos', 'vosotros': 'acostáis', 'ellos/ellas/uds.': 'acuestan' },
            },
          ];
          const pickedRoutineId = pickFreshId(
            routineVerbs.map((r) => r.id),
            tracker
          );
          const rv = routineVerbs.find((r) => r.id === pickedRoutineId) || pickRandom(routineVerbs);
          chosenConceptId = chosenConceptId || rv.id;
          const verbConj = rv.forms[subj.personKey];
          const fullReflexive = `${refPronoun} ${verbConj}`;
          const wrongPool = Array.from(
            new Set([
              `se ${verbConj}`,
              `me ${verbConj}`,
              `te ${verbConj}`,
              `nos ${verbConj}`,
              verbConj,
            ].filter((x) => x !== fullReflexive))
          ).slice(0, 3);

          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s16_${rv.id}_${subj.personKey}_${mode}`;
          if (mode === 'SCRAMBLE') {
            const tokens = [subj.pronoun, refPronoun, verbConj, ...rv.complement.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.is3rdSg ? rv.enSg : rv.enPl}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                refPronoun === 'se' ? 'me' : 'se',
                'nos',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[refPronoun, verbConj, ...rv.complement.split(' ')].join(' ')],
              explanation: `"${subj.pronoun}" uses reflexive pronoun "${refPronoun}" + "${verbConj}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.is3rdSg ? rv.enSg : rv.enPl}.`,
            spanishPrompt: `${capitalize(subj.pronoun)} ___ ${rv.complement}.`,
            choices: shuffleArray([fullReflexive, ...wrongPool]),
            correctAnswer: fullReflexive,
            acceptedAlternatives: [`${subj.pronoun} ${fullReflexive}`],
            explanation: `"${subj.pronoun}" uses reflexive pronoun "${refPronoun}" + "${verbConj}".`,
          };
        }

        // STEP 17: Demonstratives & Quantifiers
        case 17: {
          const noun = pickNoun(activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const isPlural = Math.random() < 0.5;
          const targetNoun = isPlural ? noun.plural : noun.singular;

          // Mix quantifiers (mucho/poco) 30% of the time when plural or countable
          if (Math.random() < 0.3 && isPlural) {
            const quant = pickRandom([
              { key: 'many', m_pl: 'muchos', f_pl: 'muchas' },
              { key: 'few', m_pl: 'pocos', f_pl: 'pocas' },
            ]);
            const correctQ = noun.gender === 'm' ? quant.m_pl : quant.f_pl;
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s17_quant_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = ['Hay', correctQ, targetNoun];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `There are ${quant.key} ${noun.englishPl}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  noun.gender === 'm' ? quant.f_pl : quant.m_pl,
                  'son',
                ]),
                correctAnswer: tokens.join(' '),
                explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} plural, so use "${correctQ}".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `There are ${quant.key} ${noun.englishPl}.`,
              spanishPrompt: `Hay ___ ${targetNoun}.`,
              choices:
                mode === 'BINARY_TOGGLE'
                  ? [quant.m_pl, quant.f_pl]
                  : shuffleArray(['muchos', 'muchas', 'pocos', 'pocas']),
              correctAnswer: correctQ,
              explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} plural, so use "${correctQ}".`,
            };
          }

          const dist = pickRandom(['near', 'mid', 'far'] as const);
          const demMap = {
            near: { m_sg: 'este', f_sg: 'esta', m_pl: 'estos', f_pl: 'estas', enSg: 'this', enPl: 'these', suffix: '' },
            mid: { m_sg: 'ese', f_sg: 'esa', m_pl: 'esos', f_pl: 'esas', enSg: 'that', enPl: 'those', suffix: '' },
            far: { m_sg: 'aquel', f_sg: 'aquella', m_pl: 'aquellos', f_pl: 'aquellas', enSg: 'that', enPl: 'those', suffix: ' (over there)' },
          }[dist];

          const correctDem =
            noun.gender === 'm'
              ? isPlural ? demMap.m_pl : demMap.m_sg
              : isPlural ? demMap.f_pl : demMap.f_sg;
          const targetEng = `${isPlural ? demMap.enPl : demMap.enSg} ${
            isPlural ? noun.englishPl : noun.englishSg
          }${demMap.suffix}`;
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s17_${dist}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, 'ser'));
            const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
            const cop = isPlural ? 'son' : 'es';
            const tokens = [correctDem, targetNoun, cop, adjForm];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(targetEng)} ${isPlural ? 'are' : 'is'} ${cleanAdjEnglish(adj.english)}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                noun.gender === 'm' ? demMap.f_sg : demMap.m_sg,
                isPlural ? 'es' : 'son',
              ]),
              correctAnswer: tokens.join(' '),
              explanation: `"${targetNoun}" takes demonstrative "${correctDem}" + "${cop} ${adjForm}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `How do you say "${targetEng}"?`,
            spanishPrompt: `___ ${targetNoun}`,
            choices: shuffleArray([demMap.m_sg, demMap.f_sg, demMap.m_pl, demMap.f_pl]),
            correctAnswer: correctDem,
            explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
              isPlural ? 'plural' : 'singular'
            }, so use "${correctDem}".`,
          };
        }

        // STEP 18: Comparatives & Superlatives
        case 18: {
          const compPool = activeNouns.filter(
            (n) => (n.category === 'food' || n.category === 'drink' || n.category === 'object') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
          );
          const n1 = pickNoun(compPool.length >= 2 ? compPool : activeNouns);
          chosenConceptId = chosenConceptId || n1.id;
          const n2Pool = compPool.filter((n) => n.category === n1.category && n.id !== n1.id);
          const n2 = pickRandom(n2Pool.length > 0 ? n2Pool : activeNouns.filter((n) => n.id !== n1.id));

          // 25% irregular mejor / peor
          if (Math.random() < 0.25) {
            const isBetter = Math.random() < 0.65;
            const ans = isBetter ? 'mejor' : 'peor';
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s18_irreg_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = [defArt(n1), n1.singular, 'es', ans, 'que', defArt(n2), n2.singular];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish comparison:',
                spanishPrompt: `The ${n1.englishSg} is ${isBetter ? 'better' : 'worse'} than the ${n2.englishSg}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['más', 'como']),
                correctAnswer: tokens.join(' '),
                explanation: `Use irregular "${ans} que" instead of "más bueno/malo".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `The ${n1.englishSg} is ${isBetter ? 'better' : 'worse'} than the ${n2.englishSg}.`,
              spanishPrompt: `${capitalize(defArt(n1))} ${n1.singular} es ___ que ${defArt(n2)} ${n2.singular}.`,
              choices: shuffleArray(['mejor', 'más bueno', 'peor', 'tan bueno']),
              correctAnswer: ans,
              explanation: `Use irregular "${ans}" instead of "${isBetter ? 'más bueno' : 'más malo'}".`,
            };
          }

          const adj = pickAdj(getMatchingAdjectives(n1, activeAdjs, 'ser'));
          const adjEnglish = cleanAdjEnglish(adj.english);
          const adjForm = getAdjectiveForm(adj, n1.gender, 'sg');
          const art1 = defArt(n1);
          const art2 = defArt(n2);
          const isEquality = Math.random() < 0.4;
          const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s18_${isEquality ? 'eq' : 'comp'}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const compWord = isEquality ? 'tan' : 'más';
            const linkWord = isEquality ? 'como' : 'que';
            const tokens = [art1, n1.singular, 'es', compWord, adjForm, linkWord, art2, n2.singular];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish comparison:',
              spanishPrompt: isEquality
                ? `The ${n1.englishSg} is as ${adjEnglish} as the ${n2.englishSg}.`
                : `The ${n1.englishSg} is ${getEnglishComparative(adjEnglish)} than the ${n2.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [isEquality ? 'que' : 'como', 'muy']),
              correctAnswer: tokens.join(' '),
              explanation: isEquality
                ? `"Tan + adjective + como" means "as ... as".`
                : `"Más + adjective + que" means "more / -er ... than".`,
            };
          }

          if (isEquality) {
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `The ${n1.englishSg} is as ${adjEnglish} as the ${n2.englishSg}.`,
              spanishPrompt: `${capitalize(art1)} ${n1.singular} es tan ${adjForm} ___ ${art2} ${n2.singular}.`,
              choices: mode === 'BINARY_TOGGLE' ? ['como', 'que'] : shuffleArray(['como', 'que', 'más', 'tan']),
              correctAnswer: 'como',
              explanation: `"Tan + adjective + como" means "as ... as".`,
            };
          }
          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${n1.englishSg} is ${getEnglishComparative(adjEnglish)} than the ${n2.englishSg}.`,
            spanishPrompt: `${capitalize(art1)} ${n1.singular} es más ${adjForm} ___ ${art2} ${n2.singular}.`,
            choices: mode === 'BINARY_TOGGLE' ? ['que', 'como'] : shuffleArray(['que', 'como', 'de', 'tan']),
            correctAnswer: 'que',
            explanation: `"Más + adjective + que" means "more / -er ... than".`,
          };
        }

        // STEP 19: Direct Object Pronouns (lo, la, los, las)
        case 19: {
          const dopNouns = activeNouns.filter(
            (n) => (n.category === 'food' || n.category === 'drink' || n.category === 'kitchen' || n.category === 'object') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
          );
          const noun = pickNoun(dopNouns.length > 0 ? dopNouns : activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const isPlural = Math.random() < 0.5;
          const art = defArt(noun, isPlural);
          const targetNoun = isPlural ? noun.plural : noun.singular;
          const dop = getDop(noun, isPlural);
          const subj = pickRandom([
            { es: 'yo', en: 'I', sg: false },
            { es: 'nosotros', en: 'we', sg: false },
            { es: 'mi hermana', en: 'my sister', sg: true },
          ]);
          const action =
            noun.category === 'kitchen'
              ? { yo: 'limpio', nos: 'limpiamos', sg3: 'limpia', en: 'clean', en3: 'cleans' }
              : pickRandom([
                  { yo: 'preparo', nos: 'preparamos', sg3: 'prepara', en: 'prepare', en3: 'prepares' },
                  { yo: 'compro', nos: 'compramos', sg3: 'compra', en: 'buy', en3: 'buys' },
                  { yo: 'llevo', nos: 'llevamos', sg3: 'lleva', en: 'bring', en3: 'brings' },
                ]);
          const verbEs = subj.es === 'yo' ? action.yo : subj.es === 'nosotros' ? action.nos : action.sg3;
          const verbEn = subj.sg ? action.en3 : action.en;
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s19_${mode}_${dop}`;

          if (mode === 'SCRAMBLE') {
            const tokens = [...subj.es.split(' '), dop, verbEs, 'ahora'];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: `About "${art} ${targetNoun}" (${isPlural ? noun.englishPl : noun.englishSg}) — build the reply:`,
              spanishPrompt: `${capitalize(subj.en)} ${verbEn} ${isPlural ? 'them' : 'it'} now.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                dop === 'lo' ? 'la' : 'lo',
                dop === 'los' ? 'las' : 'los',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[dop, verbEs, 'ahora'].join(' ')],
              explanation: `Put "${dop}" directly before "${verbEs}": "${subj.es} ${dop} ${verbEs} ahora".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg}? ${capitalize(subj.en)} ${verbEn} ${
              isPlural ? 'them' : 'it'
            } right now.`,
            spanishPrompt: `¿${capitalize(art)} ${targetNoun}? ${capitalize(subj.es)} ___ ${verbEs} ahora.`,
            choices: shuffleArray(['lo', 'la', 'los', 'las']),
            correctAnswer: dop,
            explanation: `"${art} ${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
              isPlural ? 'plural' : 'singular'
            }, so use "${dop}".`,
          };
        }

        // STEP 20: Indirect Object Pronouns (Combinatorial Giver × Verb × Object × Recipient)
        case 20: {
          const givers = [
            { es: 'Yo', en: 'I', is3rd: false, isWe: false },
            { es: 'Nosotros', en: 'We', is3rd: false, isWe: true },
            { es: 'El camarero', en: 'The waiter', is3rd: true, isWe: false },
            { es: 'Mi hermana', en: 'My sister', is3rd: true, isWe: false },
            { es: 'La profesora', en: 'The teacher', is3rd: true, isWe: false },
          ];
          const transfers = [
            { id: 'dar', yo: 'doy', nos: 'damos', sg3: 'da', en: 'give', en3: 'gives' },
            { id: 'traer', yo: 'traigo', nos: 'traemos', sg3: 'trae', en: 'bring', en3: 'brings' },
            { id: 'enviar', yo: 'envío', nos: 'enviamos', sg3: 'envía', en: 'send', en3: 'sends' },
            { id: 'preparar', yo: 'preparo', nos: 'preparamos', sg3: 'prepara', en: 'prepare', en3: 'prepares' },
            { id: 'comprar', yo: 'compro', nos: 'compramos', sg3: 'compra', en: 'buy', en3: 'buys' },
          ];
          const objs = [
            { id: 'regalo', es: 'el regalo', en: 'the gift' },
            { id: 'cuenta', es: 'la cuenta', en: 'the bill' },
            { id: 'cafe', es: 'el café', en: 'the coffee' },
            { id: 'correo', es: 'el correo', en: 'the email' },
            { id: 'libro', es: 'el libro', en: 'the book' },
            { id: 'llaves', es: 'las llaves', en: 'the keys' },
          ];
          const recipients = [
            { id: 'cliente', targetEs: 'al cliente', iop: 'le', en: 'to the customer' },
            { id: 'jefa', targetEs: 'a la jefa', iop: 'le', en: 'to the boss' },
            { id: 'hermano', targetEs: 'a mi hermano', iop: 'le', en: 'to my brother' },
            { id: 'invitados', targetEs: 'a los invitados', iop: 'les', en: 'to the guests' },
            { id: 'amigos', targetEs: 'a mis amigos', iop: 'les', en: 'to my friends' },
            { id: 'nosotros', targetEs: 'a nosotros', iop: 'nos', en: 'to us' },
            { id: 'mi', targetEs: 'a mí', iop: 'me', en: 'to me' },
          ];

          const giver = pickRandom(givers);
          const validRecipients = recipients.filter(
            (r) => !(giver.es === 'Yo' && r.iop === 'me') && !(giver.es === 'Nosotros' && r.iop === 'nos')
          );
          const rec = pickRandom(validRecipients);
          const pickedTransferId = pickFreshId(
            transfers.map((t) => t.id),
            tracker
          );
          const transfer = transfers.find((t) => t.id === pickedTransferId) || pickRandom(transfers);
          const obj = pickRandom(objs);
          chosenConceptId = chosenConceptId || `s20_${transfer.id}_${obj.id}`;
          const verbEs = giver.es === 'Yo' ? transfer.yo : giver.isWe ? transfer.nos : transfer.sg3;
          const verbEn = giver.is3rd ? transfer.en3 : transfer.en;
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s20_${rec.id}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const tokens = [...giver.es.split(' '), rec.iop, verbEs, ...obj.es.split(' ')];
            const enRecShort =
              rec.iop === 'me'
                ? 'me'
                : rec.iop === 'nos'
                ? 'us'
                : rec.en.replace(/^to /, '');
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${giver.en} ${verbEn} ${enRecShort} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                rec.iop === 'le' ? 'les' : 'le',
                'lo',
              ]),
              correctAnswer: tokens.join(' '),
              explanation: `Place indirect object pronoun "${rec.iop}" before "${verbEs}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${giver.en} ${verbEn} ${obj.en} ${rec.en}.`,
            spanishPrompt: `${giver.es} ___ ${verbEs} ${obj.es} ${rec.targetEs}.`,
            choices: shuffleArray(['le', 'les', 'nos', 'me']),
            correctAnswer: rec.iop,
            explanation: `"${rec.targetEs}" uses the indirect object pronoun "${rec.iop}".`,
          };
        }

        // STEP 21: Pronoun Attachment to Infinitives
        case 21: {
          const arErVerbs = activeVerbs.filter((v) => v.type === 'ar' || v.type === 'er' || v.infinitive === 'abrir');
          const verb = pickVerb(arErVerbs.length > 0 ? arErVerbs : ALL_VERBS.filter((v) => v.type === 'ar' || v.type === 'er'));
          chosenConceptId = chosenConceptId || verb.id;
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns).filter((o) => !o.es.startsWith('a ') && !o.es.startsWith('al ') && !o.es.startsWith('en ')));
          const safeObj = obj || verb.sampleObjects[0];
          const attached = `${verb.infinitive}${safeObj.dop}`;
          const wrong1 = `${verb.infinitive}${safeObj.dop === 'lo' ? 'la' : 'lo'}`;
          const wrong2 = `${safeObj.dop} ${verb.infinitive}`;
          const wrong3 = `${verb.present['yo']}${safeObj.dop}`;
          const engVerb = getEnglishVerbBase(verb);
          const itOrThem = safeObj.dop === 'los' || safeObj.dop === 'las' ? 'them' : 'it';
          const frame = pickRandom([
            { es: 'Voy a', en: 'I am going to' },
            { es: 'Vamos a', en: 'We are going to' },
            { es: 'Quiero', en: 'I want to' },
            { es: 'Necesito', en: 'I need to' },
            { es: '¿Puedes', en: 'Can you', q: true },
          ]);
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s21_${mode}_${safeObj.dop}`;

          if (mode === 'SCRAMBLE' && !frame.q) {
            const tokens = [...frame.es.split(' '), attached, 'enseguida'];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: `About "${safeObj.es}" (${safeObj.en}) — build the Spanish reply:`,
              spanishPrompt: `${frame.en} ${engVerb} ${itOrThem} right away.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [wrong1, verb.infinitive, safeObj.dop]),
              correctAnswer: tokens.join(' '),
              explanation: `Attach "${safeObj.dop}" to the infinitive "${verb.infinitive}": "${attached}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(safeObj.en)}? ${frame.en} ${engVerb} ${itOrThem} right away${frame.q ? '?' : '.'}${
              mode === 'CLOZE' || mode === 'SCRAMBLE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `¿${capitalize(safeObj.es)}? ${frame.es} ___ enseguida${frame.q ? '?' : '.'}`,
            choices: shuffleArray([attached, wrong1, wrong2, wrong3]),
            correctAnswer: attached,
            explanation: `Attach "${safeObj.dop}" directly to the end of "${verb.infinitive}": "${attached}".`,
          };
        }

        // STEP 22: Present Continuous (estar + gerundio)
        case 22: {
          const regVerbs = activeVerbs.filter((v) => v.type === 'ar' || v.type === 'er' || v.type === 'ir');
          const verb = pickVerb(
            regVerbs.length > 0 ? regVerbs : ALL_VERBS.filter((v) => v.type === 'ar' || v.type === 'er' || v.type === 'ir')
          );
          chosenConceptId = chosenConceptId || verb.id;
          const subj = pickRandom(SUBJECT_PRONOUNS);
          const nat = getNaturalEnglishSubject(subj);
          const estarForm = ESTAR_CONJUGATION[subj.personKey];
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const fullContinuous = `${estarForm} ${verb.gerund}`;
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s22_${subj.personKey}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const tokens = [subj.pronoun, estarForm, verb.gerund, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${verb.englishGerund} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                SER_CONJUGATION[subj.personKey],
                verb.participle,
                verb.infinitive,
                'muy',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[estarForm, verb.gerund, ...obj.es.split(' ')].join(' ')],
              strictGrammaticalAccent: estarForm.includes('á'),
              explanation: `Use estar (${estarForm}) + -ndo form (${verb.gerund}).`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `Right now, ${nat.withNote} ${nat.bePresent} ${verb.englishGerund} ${obj.en}.${
              mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `Ahora mismo ${subj.pronoun} ___ ${obj.es}.`,
            choices: shuffleArray([
              fullContinuous,
              `${SER_CONJUGATION[subj.personKey]} ${verb.gerund}`,
              `${estarForm} ${verb.participle}`,
              `${estarForm} ${verb.infinitive}`,
            ]),
            correctAnswer: fullContinuous,
            strictGrammaticalAccent: estarForm.includes('á'),
            explanation: `Present continuous uses estar (${estarForm}) + gerund (${verb.gerund}).`,
          };
        }

        // STEP 23: Immediate Future (ir a + infinitive)
        case 23: {
          const futPool = activeVerbs.filter((v) => v.id !== 'v30');
          const verb = pickVerb(futPool.length > 0 ? futPool : ALL_VERBS.filter((v) => v.id !== 'v30'));
          chosenConceptId = chosenConceptId || verb.id;
          const irVerb = ALL_VERBS.find((v) => v.id === 'v30')!;
          const subj = pickRandom(SUBJECT_PRONOUNS);
          const nat = getNaturalEnglishSubject(subj);
          const irConj = irVerb.present[subj.personKey];
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const correctFuture = `${irConj} a ${verb.infinitive}`;
          const engInf = getEnglishGoingToInf(verb);
          const futureTime = pickRandom([
            { es: 'Mañana', en: 'Tomorrow' },
            { es: 'Esta tarde', en: 'This afternoon' },
            { es: 'El sábado', en: 'On Saturday' },
            { es: 'Luego', en: 'Later' },
          ]);

          const mode = chooseMode(['FOUR_CHOICE', 'SCRAMBLE', 'CLOZE']);
          chosenFrameId = `s23_${subj.personKey}_${mode}`;
          if (mode === 'SCRAMBLE') {
            const tokens = [subj.pronoun, irConj, 'a', verb.infinitive, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} going to ${engInf} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                'va',
                'de',
                verb.present[subj.personKey],
                'en',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[irConj, 'a', verb.infinitive, ...obj.es.split(' ')].join(' ')],
              explanation: `Near future uses "${irConj}" + "a" + "${verb.infinitive}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${futureTime.en}, ${nat.withNote} ${nat.bePresent} going to ${engInf} ${obj.en}.${
              mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `${futureTime.es} ${subj.pronoun} ___ ${obj.es}.`,
            choices: shuffleArray([
              correctFuture,
              `${irConj} ${verb.infinitive}`,
              `${irConj} a ${verb.present[subj.personKey]}`,
              `va a ${verb.infinitive}`,
            ]).slice(0, 4),
            correctAnswer: correctFuture,
            explanation: `Use "${irConj} a" + infinitive "${verb.infinitive}".`,
          };
        }

        // STEPS 24–26: Preterite
        case 24:
        case 25:
        case 26: {
          const pretFilter =
            stepId === 24
              ? (v: VerbEntry) => v.type === 'ar'
              : stepId === 25
              ? (v: VerbEntry) => v.type === 'er' || v.type === 'ir'
              : (v: VerbEntry) => v.type === 'irregular' || v.id === 'v16' || v.id === 'v21';
          const filteredPret = activeVerbs.filter(pretFilter);
          const verbPool = filteredPret.length > 0 ? filteredPret : ALL_VERBS.filter(pretFilter);

          const verb = pickVerb(verbPool);
          chosenConceptId = chosenConceptId || verb.id;
          const subj = pickRandom(SUBJECT_PRONOUNS);
          const nat = getNaturalEnglishSubject(subj);
          const correctPret = verb.preterite[subj.personKey];
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const distractors = shuffleArray(
            Array.from(
              new Set([
                ...Object.values(verb.preterite),
                verb.present[subj.personKey],
                verb.imperfect[subj.personKey],
              ])
            ).filter((v) => v !== correctPret)
          ).slice(0, 3);

          const pastMarker = pickRandom([
            { es: 'Ayer', en: 'Yesterday' },
            { es: 'Anoche', en: 'Last night' },
            { es: 'El sábado pasado', en: 'Last Saturday' },
            { es: 'La semana pasada', en: 'Last week' },
          ]);

          const hasGrammaticalAccent =
            correctPret.includes('é') ||
            correctPret.includes('í') ||
            correctPret.includes('ó');
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s${stepId}_${subj.personKey}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const tokens = [...pastMarker.es.split(' '), subj.pronoun, correctPret, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${pastMarker.en}, ${nat.withNote} ${verb.englishPast} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                verb.present[subj.personKey],
                ...distractors.slice(0, 2),
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[...pastMarker.es.split(' '), correctPret, ...obj.es.split(' ')].join(' ')],
              strictGrammaticalAccent: hasGrammaticalAccent,
              explanation: `Completed past of "${verb.infinitive}" for "${subj.pronoun}" is "${correctPret}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${pastMarker.en}, ${nat.withNote} ${verb.englishPast} ${obj.en}.${
              mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `${pastMarker.es} ${subj.pronoun} ___ ${obj.es}.`,
            choices: shuffleArray([correctPret, ...distractors]),
            correctAnswer: correctPret,
            acceptedAlternatives: [`${subj.pronoun} ${correctPret}`],
            strictGrammaticalAccent: hasGrammaticalAccent,
            explanation: `Completed past of "${verb.infinitive}" for "${subj.pronoun}" is "${correctPret}"${
              hasGrammaticalAccent ? ' (accent required!)' : ''
            }.`,
          };
        }

        // STEPS 27–28: Present Perfect & Irregular Participles
        case 27:
        case 28: {
          const partFilter =
            stepId === 28
              ? (v: VerbEntry) => Boolean(v.isIrregularParticiple)
              : (v: VerbEntry) => !v.isIrregularParticiple;
          const filteredPart = activeVerbs.filter(partFilter);
          const verbPool = filteredPart.length > 0 ? filteredPart : ALL_VERBS.filter(partFilter);
          const verb = pickVerb(verbPool);
          chosenConceptId = chosenConceptId || verb.id;
          const subj = pickRandom(SUBJECT_PRONOUNS);
          const nat = getNaturalEnglishSubject(subj);
          const haberForm = HABER_PRESENT[subj.personKey];
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const fullPerfect = `${haberForm} ${verb.participle}`;
          const engParticiple = getEnglishPastParticiple(verb);
          const marker = pickRandom([
            { es: 'Hoy', en: 'Today' },
            { es: 'Esta mañana', en: 'This morning' },
            { es: 'Ya', en: 'Already' },
          ]);

          const fakeRegParticiple =
            verb.infinitive.slice(0, -2) + (verb.infinitive.endsWith('ar') ? 'ado' : 'ido');
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s${stepId}_${subj.personKey}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const tokens = [...marker.es.split(' '), subj.pronoun, haberForm, verb.participle, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${marker.en}, ${nat.withNote} ${nat.havePresent} ${engParticiple} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                stepId === 28 ? fakeRegParticiple : verb.gerund,
                haberForm === 'he' ? 'ha' : 'he',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[...marker.es.split(' '), haberForm, verb.participle, ...obj.es.split(' ')].join(' ')],
              explanation: `Present perfect uses "${haberForm}" + "${verb.participle}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${marker.en}, ${nat.withNote} ${nat.havePresent} ${engParticiple} ${obj.en}.${
              mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `${marker.es} ${subj.pronoun} ___ ${obj.es}.`,
            choices: shuffleArray(
              Array.from(
                new Set([
                  fullPerfect,
                  stepId === 28 ? `${haberForm} ${fakeRegParticiple}` : `ha ${verb.participle}`,
                  `${haberForm} ${verb.gerund}`,
                  `he ${verb.participle}`,
                  `han ${verb.participle}`,
                ])
              )
            ).slice(0, 4),
            correctAnswer: fullPerfect,
            acceptedAlternatives: [`${subj.pronoun} ${fullPerfect}`],
            explanation: `Present perfect uses "${haberForm}" + "${verb.participle}".`,
          };
        }

        // STEP 29: The Imperfect Tense (including era, iba, veía)
        case 29: {
          if (Math.random() < 0.25) {
            const serImp: Record<VerbPerson, string> = {
              'yo': 'era',
              'tú': 'eras',
              'él/ella/ud.': 'era',
              'nosotros': 'éramos',
              'vosotros': 'erais',
              'ellos/ellas/uds.': 'eran',
            };
            const subj = pickRandom(SUBJECT_PRONOUNS);
            const nat = getNaturalEnglishSubject(subj);
            const correct = serImp[subj.personKey];
            const adj = subj.number === 'pl' ? 'tranquilos' : subj.gender === 'f' ? 'tranquila' : 'tranquilo';
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s29_ser_${subj.personKey}_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = ['Antes', subj.pronoun, correct, 'muy', adj];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `Before, ${nat.withNote} used to be very calm.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  SER_CONJUGATION[subj.personKey],
                  correct === 'era' ? 'eran' : 'era',
                ]),
                correctAnswer: tokens.join(' '),
                acceptedAlternatives: [`Antes ${correct} muy ${adj}`],
                explanation: `Irregular imperfect of "ser" for "${subj.pronoun}" is "${correct}".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `Before, ${nat.withNote} used to be very calm.`,
              spanishPrompt: `Antes, ${subj.pronoun} ___ muy ${adj}.`,
              choices: shuffleArray(['era', 'eras', 'éramos', 'eran']),
              correctAnswer: correct,
              explanation: `Irregular imperfect of "ser" for "${subj.pronoun}" is "${correct}".`,
            };
          }

          const verb = pickVerb(activeVerbs.length > 0 ? activeVerbs : ALL_VERBS);
          chosenConceptId = chosenConceptId || verb.id;
          const subj = pickRandom(SUBJECT_PRONOUNS);
          const nat = getNaturalEnglishSubject(subj);
          const correctImp = verb.imperfect[subj.personKey];
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const engInf = getEnglishGoingToInf(verb);
          const marker = pickRandom([
            { es: 'Antes,', en: 'Before,' },
            { es: 'De niño,', en: 'As a child,' },
            { es: 'Todos los veranos,', en: 'Every summer,' },
          ]);
          const distractors = shuffleArray(
            Array.from(
              new Set([
                ...Object.values(verb.imperfect),
                verb.preterite[subj.personKey],
                verb.present[subj.personKey],
              ])
            ).filter((v) => v !== correctImp)
          ).slice(0, 3);
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s29_${subj.personKey}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const markerWords = marker.es.replace(',', '').split(' ');
            const tokens = [...markerWords, subj.pronoun, 'siempre', correctImp, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${marker.en} ${nat.withNote} always used to ${engInf} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                verb.preterite[subj.personKey],
                verb.present[subj.personKey],
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[...markerWords, 'siempre', correctImp, ...obj.es.split(' ')].join(' ')],
              strictGrammaticalAccent: correctImp.includes('í') || correctImp.includes('á'),
              explanation: `Repeated past habits use the Imperfect: "${correctImp}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${marker.en} ${nat.withNote} always used to ${engInf} ${obj.en}.${
              mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `${marker.es} ${subj.pronoun} siempre ___ ${obj.es}.`,
            choices: shuffleArray([correctImp, ...distractors]),
            correctAnswer: correctImp,
            acceptedAlternatives: [`${subj.pronoun} ${correctImp}`],
            strictGrammaticalAccent: correctImp.includes('í') || correctImp.includes('á'),
            explanation: `Repeated past habits use the Imperfect: "${correctImp}".`,
          };
        }

        // STEP 30: Preterite vs. Imperfect Contrast (100% Procedural)
        case 30: {
          if (Math.random() < 0.6) {
            const bgList = [
              { id: 'cocinar', imp: 'cocinaba', pret: 'cociné', esObj: 'la cena', en: 'I was cooking dinner' },
              { id: 'leer', imp: 'leía', pret: 'leí', esObj: 'un libro', en: 'I was reading a book' },
              { id: 'caminar', imp: 'caminaba', pret: 'caminé', esObj: 'por el parque', en: 'I was walking in the park' },
              { id: 'estudiar', imp: 'estudiaba', pret: 'estudié', esObj: 'español', en: 'I was studying Spanish' },
              { id: 'trabajar', imp: 'trabajaba', pret: 'trabajé', esObj: 'en la oficina', en: 'I was working at the office' },
              { id: 'limpiar', imp: 'limpiaba', pret: 'limpié', esObj: 'la cocina', en: 'I was cleaning the kitchen' },
              { id: 'esperar', imp: 'esperaba', pret: 'esperé', esObj: 'el tren', en: 'I was waiting for the train' },
            ];
            const evList = [
              { id: 'hermano', pret: 'llegó', imp: 'llegaba', rest: 'mi hermano', en: 'my brother arrived' },
              { id: 'llover', pret: 'empezó', imp: 'empezaba', rest: 'a llover', en: 'it started to rain' },
              { id: 'cliente', pret: 'entró', imp: 'entraba', rest: 'un cliente', en: 'a customer walked in' },
              { id: 'amiga', pret: 'vino', imp: 'venía', rest: 'mi amiga', en: 'my friend came over' },
              { id: 'tienda', pret: 'cerró', imp: 'cerraba', rest: 'la tienda', en: 'the shop closed' },
            ];
            const pickedBgId = pickFreshId(
              bgList.map((b) => b.id),
              tracker
            );
            const bg = bgList.find((b) => b.id === pickedBgId) || pickRandom(bgList);
            const ev = pickRandom(evList);
            chosenConceptId = chosenConceptId || `s30_${bg.id}_${ev.id}`;
            const askImperfect = Math.random() < 0.5;
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s30_mientras_${askImperfect ? 'imp' : 'pret'}_${mode}`;

            if (mode === 'SCRAMBLE') {
              const tokens = ['Mientras', 'yo', bg.imp, ...bg.esObj.split(' '), ev.pret, ...ev.rest.split(' ')];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `While ${bg.en}, ${ev.en}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [bg.pret, ev.imp]),
                correctAnswer: tokens.join(' '),
                strictGrammaticalAccent: ev.pret.includes('ó'),
                explanation: `Background action uses Imperfect ("${bg.imp}"); interrupting event uses Preterite ("${ev.pret}").`,
              };
            }

            if (askImperfect) {
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: mode,
                tableLabel,
                dishName,
                englishPrompt: `While ${bg.en}, ${ev.en}.`,
                spanishPrompt: `Mientras yo ___ ${bg.esObj}, ${ev.pret} ${ev.rest}.`,
                choices: [bg.imp, bg.pret],
                correctAnswer: bg.imp,
                explanation: `Ongoing background action after "mientras" uses the Imperfect: "${bg.imp}".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `While ${bg.en}, ${ev.en}.`,
              spanishPrompt: `Mientras yo ${bg.imp} ${bg.esObj}, ___ ${ev.rest}.`,
              choices: [ev.pret, ev.imp],
              correctAnswer: ev.pret,
              strictGrammaticalAccent: ev.pret.includes('ó'),
              explanation: `Sudden interrupting event uses the Preterite: "${ev.pret}".`,
            };
          }

          // Habit (Imperfect) vs Single Past Day (Preterite)
          const verb = pickVerb(activeVerbs);
          chosenConceptId = chosenConceptId || verb.id;
          const subj = pickRandom(SUBJECT_PRONOUNS.filter((p) => p.personKey !== 'vosotros'));
          const nat = getNaturalEnglishSubject(subj);
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const isHabit = Math.random() < 0.5;
          const impForm = verb.imperfect[subj.personKey];
          const pretForm = verb.preterite[subj.personKey];
          const ans = isHabit ? impForm : pretForm;
          const wrong = isHabit ? pretForm : impForm;
          const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s30_${isHabit ? 'habit' : 'single'}_${mode}`;

          if (mode === 'SCRAMBLE' && !isHabit) {
            const tokens = ['Ayer', subj.pronoun, pretForm, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `Yesterday ${nat.withNote} ${verb.englishPast} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [impForm, verb.present[subj.personKey]]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [['Ayer', pretForm, ...obj.es.split(' ')].join(' ')],
              explanation: `Single completed past day ("Ayer") uses the Preterite ("${pretForm}").`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
            tableLabel,
            dishName,
            englishPrompt: isHabit
              ? `When ${nat.withNote} ${subj.pronoun === 'yo' || subj.pronoun === 'él' || subj.pronoun === 'ella' ? 'was' : 'were'} a child, ${nat.withNote} always used to ${getEnglishGoingToInf(verb)} ${obj.en}.`
              : `Yesterday ${nat.withNote} ${verb.englishPast} ${obj.en}.`,
            spanishPrompt: isHabit
              ? `Cuando era niño, ${subj.pronoun} siempre ___ ${obj.es}.`
              : `Ayer ${subj.pronoun} ___ ${obj.es}.`,
            choices: [ans, wrong],
            correctAnswer: ans,
            explanation: isHabit
              ? `Repeated past habits use the Imperfect ("${ans}").`
              : `Single completed past day ("Ayer") uses the Preterite ("${ans}").`,
          };
        }

        // STEP 31: Discourse Connectors (100% Procedural)
        case 31: {
          const scenarioPool = [
            {
              id: 'llueve_metro',
              causeEs: 'llueve mucho hoy',
              causeEn: 'it is raining hard today',
              effectEs: 'tomo el metro',
              effectEn: 'I take the subway',
            },
            {
              id: 'sopa_fria',
              causeEs: 'la sopa está fría',
              causeEn: 'the soup is cold',
              effectEs: 'la caliento en la cocina',
              effectEn: 'I warm it up in the kitchen',
            },
            {
              id: 'tengo_fiebre',
              causeEs: 'tengo fiebre',
              causeEn: 'I have a fever',
              effectEs: 'descanso en casa',
              effectEn: 'I rest at home',
            },
            {
              id: 'tienda_cerrada',
              causeEs: 'la tienda está cerrada',
              causeEn: 'the shop is closed',
              effectEs: 'volvemos mañana',
              effectEn: 'we come back tomorrow',
            },
            {
              id: 'hace_frio',
              causeEs: 'hace mucho frío',
              causeEn: 'it is very cold',
              effectEs: 'llevo una chaqueta',
              effectEn: 'I wear a jacket',
            },
            {
              id: 'tren_tarde',
              causeEs: 'el tren llega tarde',
              causeEn: 'the train arrives late',
              effectEs: 'caminamos a la oficina',
              effectEn: 'we walk to the office',
            },
          ];

          const kind = Math.random();
          if (kind < 0.55) {
            const pickedScId = pickFreshId(
              scenarioPool.map((s) => s.id),
              tracker
            );
            const sc = scenarioPool.find((s) => s.id === pickedScId) || pickRandom(scenarioPool);
            chosenConceptId = chosenConceptId || `s31_${sc.id}`;
            const askWhy = Math.random() < 0.5;
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s31_${askWhy ? 'porque' : 'poreso'}_${mode}`;

            if (mode === 'SCRAMBLE' && askWhy) {
              const tokens = [...sc.effectEs.split(' '), 'porque', ...sc.causeEs.split(' ')];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `${capitalize(sc.effectEn)} because ${sc.causeEn}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['aunque', 'mientras']),
                correctAnswer: tokens.join(' '),
                explanation: `"Porque" connects effect to cause ("because").`,
              };
            }

            if (askWhy) {
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
                tableLabel,
                dishName,
                englishPrompt: `${capitalize(sc.effectEn)} because ${sc.causeEn}.`,
                spanishPrompt: `${capitalize(sc.effectEs)} ___ ${sc.causeEs}.`,
                choices: shuffleArray(['porque', 'por eso', 'sin embargo', 'además']),
                correctAnswer: 'porque',
                explanation: `"Porque" introduces the reason ("because").`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode === 'SCRAMBLE' ? 'FOUR_CHOICE' : mode,
              tableLabel,
              dishName,
              englishPrompt: `${capitalize(sc.causeEn)}, so ${sc.effectEn}.`,
              spanishPrompt: `${capitalize(sc.causeEs)}; ___ ${sc.effectEs}.`,
              choices: shuffleArray(['por eso', 'porque', 'aunque', 'mientras']),
              correctAnswer: 'por eso',
              explanation: `"Por eso" introduces the result ("therefore / so").`,
            };
          } else if (kind < 0.85) {
            // Contrast (sin embargo / aunque) using unlocked nouns
            const places = activeNouns.filter((n) => n.category === 'place');
            const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
            chosenConceptId = chosenConceptId || place.id;
            const art = capitalize(defArt(place));
            const isSmall = Math.random() < 0.5;
            const adjBad = place.gender === 'f' ? (isSmall ? 'pequeña' : 'cara') : (isSmall ? 'pequeño' : 'caro');
            const adjBadEn = isSmall ? 'small' : 'expensive';
            const adjGood = place.gender === 'f' ? 'buena' : 'bueno';
            const useAunque = Math.random() < 0.4;
            const mode = chooseMode(['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
            chosenFrameId = `s31_${useAunque ? 'aunque' : 'sinemb'}_${mode}`;
            if (useAunque) {
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: mode,
                tableLabel,
                dishName,
                englishPrompt: `We go to the ${place.englishSg} even though it is ${adjBadEn}.`,
                spanishPrompt: `Vamos ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular} ___ es ${adjBad}.`,
                choices: mode === 'BINARY_TOGGLE' ? ['aunque', 'porque'] : shuffleArray(['aunque', 'porque', 'por eso', 'además']),
                correctAnswer: 'aunque',
                explanation: `"Aunque" means "although / even though".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `The ${place.englishSg} is ${adjBadEn}; however, it is very good.`,
              spanishPrompt: `${art} ${place.singular} es ${adjBad}; ___, es muy ${adjGood}.`,
              choices: mode === 'BINARY_TOGGLE' ? ['sin embargo', 'por eso'] : shuffleArray(['sin embargo', 'porque', 'por eso', 'mientras']),
              correctAnswer: 'sin embargo',
              explanation: `"Sin embargo" means "however".`,
            };
          } else {
            // Addition (además)
            const food = pickNoun(activeNouns.filter((n) => n.category === 'food'));
            const drink = pickNoun(activeNouns.filter((n) => n.category === 'drink'));
            chosenConceptId = chosenConceptId || food.id;
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']);
            chosenFrameId = `s31_ademas_${mode}`;
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `We serve ${food.englishSg} and, besides, we prepare fresh ${drink.englishSg}.`,
              spanishPrompt: `Servimos ${food.singular} y, ___, preparamos ${drink.singular} fresco.`,
              choices: mode === 'BINARY_TOGGLE' ? ['además', 'aunque'] : shuffleArray(['además', 'aunque', 'porque', 'mientras']),
              correctAnswer: 'además',
              explanation: `"Además" means "in addition / besides".`,
            };
          }
        }

        // STEP 32: A2 Narrative Cohesion (100% Procedural 2-Sentence Mini-Stories)
        case 32: {
          const itemPool = activeNouns.filter(
            (n) => (n.category === 'food' || n.category === 'object') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
          );
          const item = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
          chosenConceptId = chosenConceptId || item.id;
          const isPl = Math.random() < 0.4;
          const art = defArt(item, isPl);
          const nounEs = isPl ? item.plural : item.singular;
          const nounEn = isPl ? item.englishPl : item.englishSg;
          const dop = getDop(item, isPl);
          const pattern = Math.random();
          const placePool = activeNouns.filter((n) => n.category === 'place');
          const place = pickRandom(placePool.length > 0 ? placePool : ALL_NOUNS.filter((n) => n.category === 'place'));

          if (pattern < 0.38) {
            const verbAction = pickRandom([
              { past: 'compré', enPast: 'bought', perfect: 'pedido', enPerf: 'ordered' },
              { past: 'busqué', enPast: 'looked for', perfect: 'visto', enPerf: 'seen' },
            ]);
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s32_dop_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = ['Todavía', 'nadie', dop, 'ha', verbAction.perfect];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: `Context: "Compré ${art} ${nounEs}." — build the second sentence:`,
                spanishPrompt: `Nobody has ${verbAction.enPerf} ${isPl ? 'them' : 'it'} yet.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  dop === 'lo' ? 'la' : 'lo',
                  'nunca',
                ]),
                correctAnswer: tokens.join(' '),
                explanation: `"${art} ${nounEs}" maps to "${dop}", placed before "ha ${verbAction.perfect}".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `"This morning I ${verbAction.enPast} ${nounEn} at the ${place.englishSg}. Nobody has ${verbAction.enPerf} ${isPl ? 'them' : 'it'} yet."`,
              spanishPrompt: `Esta mañana compré ${art} ${nounEs} en ${defArt(place)} ${place.singular}. Todavía nadie ___ ha ${verbAction.perfect}.`,
              choices: shuffleArray(['lo', 'la', 'los', 'las']),
              correctAnswer: dop,
              explanation: `"${art} ${nounEs}" is ${item.gender === 'm' ? 'masculine' : 'feminine'} ${isPl ? 'plural' : 'singular'}, so "it/them" is "${dop}".`,
            };
          } else if (pattern < 0.72) {
            const rec = pickRandom([
              { es: 'los invitados', en: 'the guests' },
              { es: 'mi hermana', en: 'my sister' },
              { es: 'los clientes', en: 'the customers' },
            ]);
            const ans = `se ${dop}`;
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s32_dbl_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = ['Cuando', 'yo', 'se', dop, 'llevé,', 'sonrieron'];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: `Context: "${capitalize(rec.es)} pidieron ${art} ${nounEs}." — build the sequel:`,
                spanishPrompt: `When I brought ${isPl ? 'them' : 'it'} to them, they smiled.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['le', 'les']),
                correctAnswer: tokens.join(' ').replace(',', ''),
                acceptedAlternatives: [tokens.join(' ')],
                explanation: `To ${rec.en} ("se") + ${nounEn} ("${dop}") goes right before "llevé".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `"${capitalize(rec.en)} asked for ${nounEn}. When I brought ${isPl ? 'them' : 'it'} to them, they thanked me."`,
              spanishPrompt: `${capitalize(rec.es)} pidieron ${art} ${nounEs}. Cuando yo ___ llevé, dijeron muchas gracias.`,
              choices: shuffleArray([ans, `le ${dop}`, `${dop} se`, `se ${dop === 'lo' ? 'la' : 'lo'}`]),
              correctAnswer: ans,
              explanation: `To ${rec.en} (se) + ${nounEn} (${dop}) = "${ans}".`,
            };
          } else {
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE']);
            chosenFrameId = `s32_pret_${mode}`;
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `"Yesterday we had plans, but since it rained hard, our friends did not come to the ${place.englishSg}."`,
              spanishPrompt: `Ayer teníamos planes, pero como llovió mucho, mis amigos no ___ ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular}.`,
              choices: shuffleArray(['vinieron', 'venían', 'vienen', 'venido']),
              correctAnswer: 'vinieron',
              explanation: `Completed non-arrival yesterday takes the Preterite: "vinieron".`,
            };
          }
        }

        // STEP 33: Possessive Adjectives (mi, tu, su, nuestro)
        case 33: {
          const noun = pickNoun(activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const isPlural = Math.random() < 0.45;
          const targetNoun = isPlural ? noun.plural : noun.singular;
          const engNoun = isPlural ? noun.englishPl : noun.englishSg;
          const possSpec = pickRandom([
            { key: 'my', m_sg: 'mi', f_sg: 'mi', m_pl: 'mis', f_pl: 'mis' },
            { key: 'your', m_sg: 'tu', f_sg: 'tu', m_pl: 'tus', f_pl: 'tus' },
            { key: 'their', m_sg: 'su', f_sg: 'su', m_pl: 'sus', f_pl: 'sus' },
            { key: 'our', m_sg: 'nuestro', f_sg: 'nuestra', m_pl: 'nuestros', f_pl: 'nuestras' },
          ]);
          const correctPoss =
            noun.gender === 'm'
              ? isPlural ? possSpec.m_pl : possSpec.m_sg
              : isPlural ? possSpec.f_pl : possSpec.f_sg;
          const distractors = shuffleArray(
            Array.from(
              new Set(
                ['mi', 'mis', 'tu', 'tus', 'su', 'sus', 'nuestro', 'nuestra', 'nuestros', 'nuestras'].filter(
                  (p) => p !== correctPoss
                )
              )
            )
          ).slice(0, 3);
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s33_${possSpec.key}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, 'ser'));
            const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
            const cop = isPlural ? 'son' : 'es';
            const tokens = [correctPoss, targetNoun, cop, adjForm];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(possSpec.key)} ${engNoun} ${isPlural ? 'are' : 'is'} ${cleanAdjEnglish(adj.english)}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                ...distractors.slice(0, 2),
                isPlural ? 'es' : 'son',
              ]),
              correctAnswer: tokens.join(' '),
              explanation: `"${possSpec.key} ${engNoun}" is "${correctPoss} ${targetNoun}" + "${cop} ${adjForm}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `How do you say "${possSpec.key} ${engNoun}"?`,
            spanishPrompt: `___ ${targetNoun}`,
            choices: shuffleArray([correctPoss, ...distractors]),
            correctAnswer: correctPoss,
            explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
              isPlural ? 'plural' : 'singular'
            }, so "${possSpec.key}" is "${correctPoss}".`,
          };
        }

        // STEP 34: Obligation (tener que / hay que)
        case 34: {
          const verb = pickVerb(activeVerbs);
          chosenConceptId = chosenConceptId || verb.id;
          const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
          const isGeneral = Math.random() < 0.35;
          if (isGeneral) {
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s34_hayque_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = ['Hay', 'que', verb.infinitive, ...obj.es.split(' ')];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish rule:',
                spanishPrompt: `One must ${getEnglishVerbBase(verb)} ${obj.en}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['tengo', 'de', verb.present['yo']]),
                correctAnswer: tokens.join(' '),
                explanation: `General rules without a subject use "Hay que + ${verb.infinitive}".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `One must / We need to ${getEnglishVerbBase(verb)} ${obj.en}.`,
              spanishPrompt: `___ ${verb.infinitive} ${obj.es}.`,
              choices: ['Hay que', 'Tengo que'],
              correctAnswer: 'Hay que',
              explanation: 'General rules without a specific subject use "Hay que + infinitive".',
            };
          }
          const subj = pickRandom(SUBJECT_PRONOUNS);
          const nat = getNaturalEnglishSubject(subj);
          const tenerVerb = ALL_VERBS.find((v) => v.id === 'v25')!;
          const tenerConj = tenerVerb.present[subj.personKey];
          const tenerForm = `${tenerConj} que`;
          const distractors = shuffleArray(
            Object.values(tenerVerb.present)
              .map((t) => `${t} que`)
              .filter((x) => x !== tenerForm)
          ).slice(0, 3);
          const timeMarker = pickRandom([
            { es: 'Hoy', en: 'Today' },
            { es: 'Esta tarde', en: 'This afternoon' },
            { es: 'Mañana', en: 'Tomorrow' },
          ]);
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s34_tenerque_${subj.personKey}_${mode}`;

          if (mode === 'SCRAMBLE') {
            const tokens = [...timeMarker.es.split(' '), subj.pronoun, tenerConj, 'que', verb.infinitive, ...obj.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${timeMarker.en}, ${nat.withNote} ${nat.is3rdSg ? 'has' : 'have'} to ${getEnglishVerbBase(verb)} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['hay', 'de', verb.present[subj.personKey]]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[...timeMarker.es.split(' '), tenerConj, 'que', verb.infinitive, ...obj.es.split(' ')].join(' ')],
              explanation: `Personal obligation uses "${tenerConj} que" + "${verb.infinitive}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${timeMarker.en}, ${nat.withNote} ${nat.is3rdSg ? 'has' : 'have'} to ${getEnglishVerbBase(verb)} ${obj.en}.`,
            spanishPrompt: `${timeMarker.es} ${subj.pronoun} ___ ${verb.infinitive} ${obj.es}.`,
            choices: shuffleArray([tenerForm, ...distractors]),
            correctAnswer: tenerForm,
            acceptedAlternatives: [`${subj.pronoun} ${tenerForm}`],
            explanation: `Personal obligation uses conjugated "tener" + "que": "${tenerForm}".`,
          };
        }

        // STEP 35: Por vs. Para (100% Procedural)
        case 35: {
          const rulePick = Math.random();
          if (rulePick < 0.28) {
            // para = recipient
            const itemPool = activeNouns.filter(
              (n) => (n.category === 'object' || n.category === 'food' || n.category === 'drink') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
            );
            const item = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
            chosenConceptId = chosenConceptId || item.id;
            const rec = pickRandom([
              { es: 'mi madre', en: 'my mother' },
              { es: 'mi hermano', en: 'my brother' },
              { es: 'mi amiga', en: 'my friend' },
              { es: 'ti', en: 'you' },
              { es: 'el profesor', en: 'the teacher' },
            ]);
            const thisWord = item.gender === 'm' ? 'Este' : 'Esta';
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s35_rec_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = [thisWord, item.singular, 'es', 'para', ...rec.es.split(' ')];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `This ${item.englishSg} is for ${rec.en}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['por', 'de']),
                correctAnswer: tokens.join(' '),
                explanation: `Recipients always take "para".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `This ${item.englishSg} is for ${rec.en}.`,
              spanishPrompt: `${thisWord} ${item.singular} es ___ ${rec.es}.`,
              choices: ['para', 'por'],
              correctAnswer: 'para',
              explanation: `Recipients always take "para".`,
            };
          } else if (rulePick < 0.56) {
            // por = price / exchange
            const itemPool = activeNouns.filter(
              (n) => (n.category === 'object' || n.category === 'food') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
            );
            const item = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
            chosenConceptId = chosenConceptId || item.id;
            const amount = pickRandom([
              { es: 'diez euros', en: 'ten euros' },
              { es: 'quince euros', en: 'fifteen euros' },
              { es: 'veinte euros', en: 'twenty euros' },
              { es: 'cincuenta euros', en: 'fifty euros' },
            ]);
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s35_price_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = ['Pagué', ...amount.es.split(' '), 'por', defArt(item), item.singular];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `I paid ${amount.en} for the ${item.englishSg}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['para', 'en']),
                correctAnswer: tokens.join(' '),
                explanation: `Money and price exchanges always use "por".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `I paid ${amount.en} for the ${item.englishSg}.`,
              spanishPrompt: `Pagué ${amount.es} ___ ${defArt(item)} ${item.singular}.`,
              choices: ['por', 'para'],
              correctAnswer: 'por',
              explanation: `Money and price exchanges always use "por".`,
            };
          } else if (rulePick < 0.8) {
            // para + infinitive = purpose / goal
            const goals = [
              { id: 'esp', main: 'Estudio español', mainEn: 'I study Spanish', inf: 'viajar mejor', infEn: 'travel better' },
              { id: 'merc', main: 'Voy al mercado', mainEn: 'I go to the market', inf: 'comprar pan fresco', infEn: 'buy fresh bread' },
              { id: 'tren', main: 'Tomamos el tren', mainEn: 'We take the train', inf: 'llegar temprano', infEn: 'arrive early' },
              { id: 'vent', main: 'Abro la ventana', mainEn: 'I open the window', inf: 'tener aire fresco', infEn: 'have fresh air' },
            ];
            const pickedGoalId = pickFreshId(
              goals.map((g) => g.id),
              tracker
            );
            const goal = goals.find((g) => g.id === pickedGoalId) || pickRandom(goals);
            chosenConceptId = chosenConceptId || `s35_goal_${goal.id}`;
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s35_goal_${goal.id}_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = [...goal.main.split(' '), 'para', ...goal.inf.split(' ')];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `${goal.mainEn} in order to ${goal.infEn}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['por', 'porque']),
                correctAnswer: tokens.join(' '),
                explanation: `Purpose ("in order to + infinitive") uses "para".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${goal.mainEn} in order to ${goal.infEn}.`,
              spanishPrompt: `${goal.main} ___ ${goal.inf}.`,
              choices: ['para', 'por'],
              correctAnswer: 'para',
              explanation: `Purpose ("in order to + infinitive") uses "para".`,
            };
          } else {
            // por = route / movement through a place
            const places = activeNouns.filter((n) => n.category === 'place');
            const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
            chosenConceptId = chosenConceptId || place.id;
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
            chosenFrameId = `s35_route_${mode}`;
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `We walk through the ${place.englishSg} in the afternoon.`,
              spanishPrompt: `Caminamos ___ ${defArt(place)} ${place.singular} por la tarde.`,
              choices: ['por', 'para'],
              correctAnswer: 'por',
              explanation: `Moving through or around a place uses "por".`,
            };
          }
        }

        // STEP 36: Polite Requests & Commands (100% Procedural)
        case 36: {
          const isFormal = Math.random() < 0.35;
          if (isFormal) {
            const formalCmds = [
              { id: 'pase', cmd: 'Pase', rest: 'usted, por favor.', en: 'Come in, please (formal).', wrong: 'Pasa' },
              { id: 'tome', cmd: 'Tome', rest: 'asiento usted aquí.', en: 'Have a seat here (formal).', wrong: 'Toma' },
              { id: 'abra', cmd: 'Abra', rest: 'usted el menú.', en: 'Open the menu (formal).', wrong: 'Abre' },
              { id: 'pruebe', cmd: 'Pruebe', rest: 'usted esta sopa.', en: 'Try this soup (formal).', wrong: 'Prueba' },
              { id: 'siga', cmd: 'Siga', rest: 'usted todo recto.', en: 'Go straight ahead (formal).', wrong: 'Sigue' },
              { id: 'escriba', cmd: 'Escriba', rest: 'usted su nombre aquí.', en: 'Write your name here (formal).', wrong: 'Escribe' },
            ];
            const pickedFcId = pickFreshId(
              formalCmds.map((f) => f.id),
              tracker
            );
            const fc = formalCmds.find((f) => f.id === pickedFcId) || pickRandom(formalCmds);
            chosenConceptId = chosenConceptId || `s36_${fc.id}`;
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s36_f_${fc.id}_${mode}`;
            if (mode === 'SCRAMBLE') {
              const cleanRest = fc.rest.replace(/[.,]/g, '').split(' ');
              const tokens = [fc.cmd, ...cleanRest];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the polite Spanish command:',
                spanishPrompt: fc.en,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [fc.wrong, 'tú']),
                correctAnswer: tokens.join(' '),
                explanation: `Formal usted commands swap -a ↔ -e ("${fc.cmd}").`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: fc.en,
              spanishPrompt: `___ ${fc.rest}`,
              choices: [fc.cmd, fc.wrong],
              correctAnswer: fc.cmd,
              explanation: `Formal usted commands swap -a ↔ -e ("${fc.cmd}").`,
            };
          }

          const informalCmds = [
            { id: 'gira_izq', cmd: 'Gira', rest: 'a la izquierda en la esquina, por favor.', en: 'Turn left at the corner, please.', wrong: ['Giro', 'Girar', 'Giras'] },
            { id: 'gira_der', cmd: 'Gira', rest: 'a la derecha después del parque.', en: 'Turn right after the park.', wrong: ['Giro', 'Girar', 'Giras'] },
            { id: 'sigue', cmd: 'Sigue', rest: 'todo recto hasta la estación.', en: 'Go straight ahead to the station.', wrong: ['Sigo', 'Seguir', 'Sigues'] },
            { id: 'cruza', cmd: 'Cruza', rest: 'la calle cerca del semáforo.', en: 'Cross the street near the traffic light.', wrong: ['Cruzo', 'Cruzar', 'Cruzas'] },
            { id: 'abre', cmd: 'Abre', rest: 'la ventana de la cocina, por favor.', en: 'Open the kitchen window, please.', wrong: ['Abro', 'Abrir', 'Abres'] },
            { id: 'cierra', cmd: 'Cierra', rest: 'la puerta antes de salir.', en: 'Close the door before leaving.', wrong: ['Cierro', 'Cerrar', 'Cierras'] },
            { id: 'compra', cmd: 'Compra', rest: 'los billetes en la estación.', en: 'Buy the tickets at the station.', wrong: ['Compro', 'Comprar', 'Compras'] },
            { id: 'toma', cmd: 'Toma', rest: 'el metro porque llueve mucho.', en: 'Take the subway because it is raining hard.', wrong: ['Tomo', 'Tomar', 'Tomas'] },
            { id: 'lee', cmd: 'Lee', rest: 'el correo de la profesora.', en: 'Read the teacher’s email.', wrong: ['Leo', 'Leer', 'Lees'] },
          ];
          const pickedIcId = pickFreshId(
            informalCmds.map((i) => i.id),
            tracker
          );
          const ic = informalCmds.find((i) => i.id === pickedIcId) || pickRandom(informalCmds);
          chosenConceptId = chosenConceptId || `s36_${ic.id}`;
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s36_i_${ic.id}_${mode}`;
          if (mode === 'SCRAMBLE') {
            const cleanRest = ic.rest.replace(/[.,]/g, '').split(' ');
            const tokens = [ic.cmd, ...cleanRest];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish instruction:',
              spanishPrompt: ic.en,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ic.wrong.slice(0, 2)),
              correctAnswer: tokens.join(' '),
              explanation: `Affirmative informal commands match 3rd-person singular present: "${ic.cmd}".`,
            };
          }
          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: ic.en,
            spanishPrompt: `___ ${ic.rest}`,
            choices: shuffleArray([ic.cmd, ...ic.wrong]),
            correctAnswer: ic.cmd,
            explanation: `Affirmative informal commands match 3rd-person singular present: "${ic.cmd}".`,
          };
        }

        // STEP 37: Saber vs. Conocer
        case 37: {
          const modeType = Math.random();
          const subj = pickRandom([
            { pr: 'yo', en: 'I', saber: 'sé', conocer: 'conozco', is3rd: false },
            { pr: 'tú', en: 'you', saber: 'sabes', conocer: 'conoces', is3rd: false },
            { pr: 'él', en: 'he', saber: 'sabe', conocer: 'conoce', is3rd: true },
            { pr: 'nosotros', en: 'we', saber: 'sabemos', conocer: 'conocemos', is3rd: false },
            { pr: 'ellos', en: 'they', saber: 'saben', conocer: 'conocen', is3rd: false },
          ]);

          if (modeType < 0.42) {
            const verb = pickVerb(activeVerbs);
            chosenConceptId = chosenConceptId || verb.id;
            const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s37_skill_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = [subj.pr, subj.saber, verb.infinitive, 'muy', 'bien'];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} how to ${getEnglishVerbBase(verb)} very well.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [subj.conocer, 'cómo']),
                correctAnswer: tokens.join(' '),
                acceptedAlternatives: [[subj.saber, verb.infinitive, 'muy', 'bien'].join(' ')],
                strictGrammaticalAccent: subj.saber === 'sé',
                explanation: `Knowing how to do a skill uses "saber" (${subj.saber}) + infinitive.`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} how to ${getEnglishVerbBase(verb)} very well.`,
              spanishPrompt: `${capitalize(subj.pr)} ___ ${verb.infinitive} muy bien.`,
              choices:
                mode === 'BINARY_TOGGLE'
                  ? [subj.saber, subj.conocer]
                  : shuffleArray([subj.saber, subj.conocer, 'sabemos', 'conocemos']).slice(0, 4),
              correctAnswer: subj.saber,
              strictGrammaticalAccent: subj.saber === 'sé',
              explanation: `Knowing how to do a skill uses "saber" (${subj.saber}).`,
            };
          } else if (modeType < 0.68) {
            const places = activeNouns.filter((n) => n.category === 'place');
            const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
            chosenConceptId = chosenConceptId || place.id;
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s37_place_${mode}`;
            if (mode === 'SCRAMBLE') {
              const tokens = [subj.pr, subj.conocer, 'bien', defArt(place), place.singular];
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} the ${place.englishSg} very well.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [subj.saber, 'a']),
                correctAnswer: tokens.join(' '),
                acceptedAlternatives: [[subj.conocer, 'bien', defArt(place), place.singular].join(' ')],
                explanation: `Being familiar with a place uses "conocer" (${subj.conocer}).`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} the ${place.englishSg} very well.`,
              spanishPrompt: `${capitalize(subj.pr)} ___ bien ${defArt(place)} ${place.singular}.`,
              choices: [subj.conocer, subj.saber],
              correctAnswer: subj.conocer,
              explanation: `Being familiar with a place uses "conocer" (${subj.conocer}).`,
            };
          } else if (modeType < 0.85) {
            const person = pickRandom([
              { es: 'a mi profesor', en: 'my teacher' },
              { es: 'a tu hermana', en: 'your sister' },
              { es: 'al médico', en: 'the doctor' },
              { es: 'a la camarera', en: 'the waitress' },
            ]);
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
            chosenFrameId = `s37_person_${mode}`;
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} ${person.en}.`,
              spanishPrompt: `${capitalize(subj.pr)} ___ ${person.es}.`,
              choices: [subj.conocer, subj.saber],
              correctAnswer: subj.conocer,
              explanation: `Knowing a person always uses "conocer + a" (${subj.conocer}).`,
            };
          } else {
            const place = pickNoun(activeNouns.filter((n) => n.category === 'place'));
            chosenConceptId = chosenConceptId || place.id;
            const fact = pickRandom([
              { es: `dónde está ${defArt(place)} ${place.singular}`, en: `where the ${place.englishSg} is` },
              { es: 'qué hora es', en: 'what time it is' },
              { es: 'el precio del billete', en: 'the ticket price' },
            ]);
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
            chosenFrameId = `s37_fact_${mode}`;
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} ${fact.en}.`,
              spanishPrompt: `${capitalize(subj.pr)} ___ ${fact.es}.`,
              choices: [subj.saber, subj.conocer],
              correctAnswer: subj.saber,
              strictGrammaticalAccent: subj.saber === 'sé',
              explanation: `Facts and information use "saber" (${subj.saber}).`,
            };
          }
        }

        // STEP 38: Indefinites & Negatives (100% Procedural)
        case 38: {
          const kind = Math.random();
          if (kind < 0.36) {
            // algo vs nada
            const act = pickRandom([
              { es: 'quiero', en: 'want' },
              { es: 'tengo', en: 'have' },
              { es: 'compro', en: 'buy' },
              { es: 'necesito', en: 'need' },
              { es: 'veo', en: 'see' },
            ]);
            const isNeg = Math.random() < 0.6;
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s38_${isNeg ? 'nada' : 'algo'}_${mode}`;
            if (isNeg) {
              if (mode === 'SCRAMBLE') {
                const tokens = ['No', act.es, 'nada', 'ahora'];
                return {
                  id: qId,
                  stepId,
                  stepTitle,
                  inputMode: 'SCRAMBLE',
                  tableLabel,
                  dishName,
                  englishPrompt: 'Build the Spanish sentence:',
                  spanishPrompt: `I do not ${act.en} anything right now.`,
                  scrambleTokens: addTrapTokens(tokens, levelNumber, ['algo', 'nadie']),
                  correctAnswer: tokens.join(' '),
                  explanation: `Double negative in Spanish: "No ${act.es} nada".`,
                };
              }
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: mode,
                tableLabel,
                dishName,
                englishPrompt: `I do not ${act.en} anything right now, thank you.`,
                spanishPrompt: `No ${act.es} ___ ahora, gracias.`,
                choices: shuffleArray(['nada', 'algo', 'nadie', 'tampoco']),
                correctAnswer: 'nada',
                explanation: `After "no", "anything / nothing" is "nada".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
              tableLabel,
              dishName,
              englishPrompt: `Do you ${act.en} something to drink?`,
              spanishPrompt: `¿Quieres tomar ___?`,
              choices: shuffleArray(['algo', 'nada', 'alguien', 'nadie']),
              correctAnswer: 'algo',
              explanation: `Affirmative "something" is "algo".`,
            };
          } else if (kind < 0.72) {
            // alguien vs nadie across ALL active places
            const places = activeNouns.filter((n) => n.category === 'place');
            const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
            chosenConceptId = chosenConceptId || place.id;
            const isNeg = Math.random() < 0.55;
            const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
            chosenFrameId = `s38_${isNeg ? 'nadie' : 'alguien'}_${mode}`;
            if (isNeg) {
              if (mode === 'SCRAMBLE') {
                const tokens = ['Hoy', 'no', 'hay', 'nadie', 'en', defArt(place), place.singular];
                return {
                  id: qId,
                  stepId,
                  stepTitle,
                  inputMode: 'SCRAMBLE',
                  tableLabel,
                  dishName,
                  englishPrompt: 'Build the Spanish sentence:',
                  spanishPrompt: `Nobody is in the ${place.englishSg} today.`,
                  scrambleTokens: addTrapTokens(tokens, levelNumber, ['alguien', 'nada']),
                  correctAnswer: tokens.join(' '),
                  explanation: `After "no", "nobody / anyone" is "nadie".`,
                };
              }
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: mode,
                tableLabel,
                dishName,
                englishPrompt: `Nobody is in the ${place.englishSg} today.`,
                spanishPrompt: `Hoy no hay ___ en ${defArt(place)} ${place.singular}.`,
                choices: shuffleArray(['nadie', 'alguien', 'nada', 'algo']),
                correctAnswer: 'nadie',
                explanation: `After "no", "nobody / anyone" is "nadie".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
              tableLabel,
              dishName,
              englishPrompt: `Is there someone in the ${place.englishSg}?`,
              spanishPrompt: `¿Hay ___ en ${defArt(place)} ${place.singular}?`,
              choices: shuffleArray(['alguien', 'nadie', 'algo', 'nada']),
              correctAnswer: 'alguien',
              explanation: `"Someone / anybody" in a question is "alguien".`,
            };
          } else {
            // también vs tampoco
            const nounPool = activeNouns.filter(
              (n) => (n.category === 'object' || n.category === 'food' || n.category === 'drink') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
            );
            const noun = pickNoun(nounPool.length > 0 ? nounPool : activeNouns);
            chosenConceptId = chosenConceptId || noun.id;
            const isNeg = Math.random() < 0.6;
            const art = indefArt(noun);
            const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
            chosenFrameId = `s38_${isNeg ? 'tampoco' : 'tambien'}_${mode}`;
            if (isNeg) {
              return {
                id: qId,
                stepId,
                stepTitle,
                inputMode: mode,
                tableLabel,
                dishName,
                englishPrompt: `I don't have ${withIndefiniteArticle(noun.englishSg)} either.`,
                spanishPrompt: `Yo ___ tengo ${art} ${noun.singular}.`,
                choices: ['tampoco', 'también'],
                correctAnswer: 'tampoco',
                explanation: `"Not either / neither" is "tampoco".`,
              };
            }
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `I also want ${withIndefiniteArticle(noun.englishSg)}.`,
              spanishPrompt: `Yo ___ quiero ${art} ${noun.singular}.`,
              choices: ['también', 'tampoco'],
              correctAnswer: 'también',
              explanation: `"Also / too" is "también".`,
            };
          }
        }

        // STEP 39: Double Object Pronouns (se lo / se la / se los / se las)
        case 39: {
          const objPool = activeNouns.filter(
            (n) => (n.category === 'object' || n.category === 'food' || n.category === 'drink') && !NON_PHYSICAL_OBJECT_IDS.has(n.id)
          );
          const noun = pickNoun(objPool.length > 0 ? objPool : activeNouns);
          chosenConceptId = chosenConceptId || noun.id;
          const isPlural = Math.random() < 0.45;
          const art = defArt(noun, isPlural);
          const targetNoun = isPlural ? noun.plural : noun.singular;
          const dop = getDop(noun, isPlural);
          const correctDouble = `se ${dop}`;
          const wrongLe = `le ${dop}`;
          const wrongOpp = `se ${dop === 'lo' ? 'la' : dop === 'la' ? 'lo' : dop === 'los' ? 'las' : 'los'}`;

          const transfer = pickRandom([
            { es: 'doy', en: 'give', timeEs: 'Ahora', timeEn: 'now' },
            { es: 'traigo', en: 'bring', timeEs: 'Hoy', timeEn: 'today' },
            { es: 'compré', en: 'bought', timeEs: 'Ayer', timeEn: 'yesterday' },
            { es: 'envié', en: 'sent', timeEs: 'Ayer', timeEn: 'yesterday' },
            { es: 'preparo', en: 'prepare', timeEs: 'Ahora', timeEn: 'now' },
          ]);
          const rec = pickRandom([
            { es: 'a mi hermano', en: 'my brother' },
            { es: 'a mi madre', en: 'my mother' },
            { es: 'a mis amigos', en: 'my friends' },
            { es: 'a la profesora', en: 'the teacher' },
            { es: 'al cliente', en: 'the customer' },
          ]);

          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          chosenFrameId = `s39_${dop}_${mode}`;
          if (mode === 'SCRAMBLE') {
            const tokens = [transfer.timeEs, 'se', dop, transfer.es, ...rec.es.split(' ')];
            return {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: `About "${art} ${targetNoun}" (${isPlural ? noun.englishPl : noun.englishSg}) — build the reply:`,
              spanishPrompt: `I ${transfer.en} ${isPlural ? 'them' : 'it'} to ${rec.en} ${transfer.timeEn}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['le', 'les', dop === 'lo' ? 'la' : 'lo']),
              correctAnswer: tokens.join(' '),
              explanation: `"Le / les" changes to "se" before "${dop}" → "${correctDouble} ${transfer.es}".`,
            };
          }

          return {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg}? I ${transfer.en} ${
              isPlural ? 'them' : 'it'
            } to ${rec.en} ${transfer.timeEn}.`,
            spanishPrompt: `¿${capitalize(art)} ${targetNoun}? ${transfer.timeEs} ___ ${transfer.es} ${rec.es}.`,
            choices: shuffleArray([correctDouble, wrongLe, wrongOpp, `${dop} se`]),
            correctAnswer: correctDouble,
            explanation: `"Le / les" always changes to "se" before "${dop}" → "${correctDouble}".`,
          };
        }

        // STEP 40: Connected Mini-Notes
        case 40:
        default: {
          const built = buildModularMessageCloze(
            maxVocabShift,
            Math.max(2, Math.ceil(maxVocabShift / 10)),
            tracker
          );
          chosenFrameId = built.frameId;
          return built.question;
        }
      }
    };

    return {
      question: attachWordMetadata(buildQuestion()),
      frameId: chosenFrameId,
      conceptId: chosenConceptId,
    };
  },
  tracker
  );
}

function stripAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function stripLeadingPronoun(str: string): string {
  return str
    .replace(
      /^(yo|tú|tu|él|el|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/i,
      ''
    )
    .trim();
}

export interface AnswerValidationResult {
  isCorrect: boolean;
  softAccentWarning?: string;
  strictAccentError?: boolean;
}

export function validateSpanishAnswer(
  rawInput: string,
  question: TicketQuestion
): AnswerValidationResult {
  const cleanInput = rawInput.trim().replace(/\s+/g, ' ').replace(/[.!?¡¿]/g, '').toLowerCase();
  const baseTargets = [question.correctAnswer, ...(question.acceptedAlternatives || [])].map((t) =>
    t.trim().replace(/\s+/g, ' ').replace(/[.!?¡¿]/g, '').toLowerCase()
  );

  // Clean 1-to-1 English validation path for ES -> EN typing drills
  if (question.answerLanguage === 'en') {
    const engSet = new Set<string>(baseTargets);
    for (const t of baseTargets) {
      for (const variant of getEnglishMeaningVariants(t)) {
        engSet.add(variant);
        const stripped = variant.replace(/^(to|a|an|the)\s+/i, '').trim();
        if (stripped) engSet.add(stripped);
      }
      const bare = t.replace(/^(to|a|an|the)\s+/i, '').trim();
      if (bare) engSet.add(bare);
    }
    const cleanInputBare = cleanInput.replace(/^(to|a|an|the)\s+/i, '').trim();
    if (engSet.has(cleanInput) || (cleanInputBare && engSet.has(cleanInputBare))) {
      return { isCorrect: true };
    }
    return { isCorrect: false };
  }

  const expandedSet = new Set<string>(baseTargets);
  if (question.stepId === 0 || question.isWordTranslation) {
    for (const t of baseTargets) {
      const bare = t.replace(/^(el|la|los|las|un|una)\s+/i, '').trim();
      if (bare) expandedSet.add(bare);
      for (const syn of getSpanishSynonyms(t)) expandedSet.add(syn);
      if (bare) {
        for (const syn of getSpanishSynonyms(bare)) expandedSet.add(syn);
      }
      for (const enVar of getEnglishMeaningVariants(t)) expandedSet.add(enVar);
      const item = findVocabItemForToken(bare || t);
      if (item && (item.wordType === 'adjective' || (question.isWordTranslation && item.wordType === 'noun'))) {
        for (const f of item.forms) {
          expandedSet.add(f.toLowerCase());
        }
      }
    }
    for (const syn of getSpanishSynonyms(cleanInput)) {
      if (expandedSet.has(syn)) {
        return { isCorrect: true };
      }
    }
  }

  const targets = Array.from(expandedSet);

  for (const target of targets) {
    if (cleanInput === target) {
      return { isCorrect: true };
    }
    if (question.stepId !== 4) {
      if (stripLeadingPronoun(cleanInput) === stripLeadingPronoun(target)) {
        return { isCorrect: true };
      }
    }
  }

  for (const target of targets) {
    const inputNoAccent = stripAccents(cleanInput);
    const targetNoAccent = stripAccents(target);
    const proDropMatch =
      question.stepId !== 4 &&
      stripAccents(stripLeadingPronoun(cleanInput)) ===
        stripAccents(stripLeadingPronoun(target));

    if (inputNoAccent === targetNoAccent || proDropMatch) {
      if (question.strictGrammaticalAccent) {
        return {
          isCorrect: false,
          strictAccentError: true,
        };
      } else {
        return {
          isCorrect: true,
          softAccentWarning: `Accepted! Watch the written accent in "${question.correctAnswer}".`,
        };
      }
    }
  }

  return { isCorrect: false };
}
