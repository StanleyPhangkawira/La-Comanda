import { SUBJECT_PRONOUNS } from '../data/lexicon';
import {
  AdjectiveEntry,
  NounEntry,
  NounSemanticTag,
  VerbEntry,
  VerbPerson,
} from '../types/game';

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function withIndefiniteArticle(phrase: string): string {
  const trimmed = phrase.trim();
  const startsWithVowel = /^[aeiou]/i.test(trimmed);
  return `${startsWithVowel ? 'an' : 'a'} ${trimmed}`;
}

export function cleanAdjEnglish(eng: string): string {
  return eng.replace(/\s*\([^)]*\)/g, '').split('/')[0].trim();
}

export function getEnglishComparative(adjEnglish: string): string {
  const clean = cleanAdjEnglish(adjEnglish);
  const irregularMap: Record<string, string> = {
    good: 'better',
    bad: 'worse',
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
    easy: 'easier',
    heavy: 'heavier',
    happy: 'happier',
    wide: 'wider',
    narrow: 'narrower',
  };
  return irregularMap[clean] || `more ${clean}`;
}

export function getEnglishSuperlative(adjEnglish: string): string {
  const clean = cleanAdjEnglish(adjEnglish);
  const irregularMap: Record<string, string> = {
    good: 'best',
    bad: 'worst',
    hot: 'hottest',
    cold: 'coldest',
    fresh: 'freshest',
    spicy: 'spiciest',
    sweet: 'sweetest',
    salty: 'saltiest',
    tasty: 'tastiest',
    clean: 'cleanest',
    dirty: 'dirtiest',
    large: 'largest',
    small: 'smallest',
    new: 'newest',
    old: 'oldest',
    cheap: 'cheapest',
    kind: 'kindest',
    fast: 'fastest',
    easy: 'easiest',
    heavy: 'heaviest',
    happy: 'happiest',
    wide: 'widest',
    narrow: 'narrowest',
  };
  return irregularMap[clean] || `most ${clean}`;
}

export function defArt(noun: NounEntry, plural = false): string {
  if (plural) return noun.gender === 'm' ? 'los' : 'las';
  if (noun.singularArticle) return noun.singularArticle;
  return noun.gender === 'm' ? 'el' : 'la';
}

export function indefArt(noun: NounEntry, plural = false): string {
  if (plural) return noun.gender === 'm' ? 'unos' : 'unas';
  if (noun.singularArticle === 'el') return 'un';
  if (noun.singularArticle === 'la') return 'una';
  return noun.gender === 'm' ? 'un' : 'una';
}

export function getDop(noun: NounEntry, plural = false): 'lo' | 'la' | 'los' | 'las' {
  if (plural) return noun.gender === 'm' ? 'los' : 'las';
  return noun.gender === 'm' ? 'lo' : 'la';
}

export function hasNounTag(noun: NounEntry, tag: NounSemanticTag): boolean {
  return Boolean(noun.semanticTags?.includes(tag));
}

const NON_PHYSICAL_DEFAULT_TAGS = new Set<NounSemanticTag>([
  'time_unit',
  'calendar',
  'currency',
  'weather',
  'abstract',
  'body_part',
]);

export function isPhysicalNoun(noun: NounEntry): boolean {
  if (noun.semanticTags && noun.semanticTags.length > 0) {
    if (noun.semanticTags.includes('physical') || noun.semanticTags.includes('edible') || noun.semanticTags.includes('drinkable') || noun.semanticTags.includes('clothing') || noun.semanticTags.includes('furniture') || noun.semanticTags.includes('tech') || noun.semanticTags.includes('transport')) {
      return true;
    }
    if (noun.semanticTags.some((t) => NON_PHYSICAL_DEFAULT_TAGS.has(t))) {
      return false;
    }
  }
  return (
    noun.category === 'food' ||
    noun.category === 'drink' ||
    noun.category === 'kitchen' ||
    noun.category === 'object'
  );
}

export function isBodyPartNoun(noun: NounEntry): boolean {
  return hasNounTag(noun, 'body_part');
}

const MASS_NOUN_SINGULARS = new Set<string>([
  'agua', 'leche', 'azúcar', 'pan', 'café', 'té', 'vino', 'cerveza', 'zumo', 'limonada',
  'queso', 'carne', 'arroz', 'pescado', 'pollo', 'fruta', 'verdura', 'sopa', 'ensalada',
  'dinero', 'basura', 'nieve', 'lluvia', 'viento', 'calor', 'frío', 'aire', 'sol',
  'gente', 'ropa', 'madera', 'algodón', 'lana', 'cuero', 'oro', 'plata',
  'hambre', 'sed', 'miedo', 'suerte', 'sueño', 'prisa', 'razón', 'fiebre',
  'salud', 'música', 'fútbol', 'tiempo', 'ayuda', 'verdad', 'vida',
]);

export function isMassNoun(noun: NounEntry): boolean {
  return MASS_NOUN_SINGULARS.has(noun.singular.toLowerCase());
}

export function isCountableConcreteNoun(noun: NounEntry): boolean {
  return isPhysicalNoun(noun) && !noun.invariablePlural && !isMassNoun(noun) && !isBodyPartNoun(noun);
}

export function getAdjectiveForm(
  adj: AdjectiveEntry,
  gender: 'm' | 'f',
  number: 'sg' | 'pl'
): string {
  if (gender === 'm' && number === 'sg') return adj.m_sg;
  if (gender === 'f' && number === 'sg') return adj.f_sg;
  if (gender === 'm' && number === 'pl') return adj.m_pl;
  return adj.f_pl;
}

export function getMatchingAdjectives(
  noun: NounEntry,
  adjPool: AdjectiveEntry[],
  allAdjs: AdjectiveEntry[],
  copulaFilter?: 'ser' | 'estar'
): AdjectiveEntry[] {
  const matches = adjPool.filter((a) => {
    const catMatch = a.applicableCategories.includes(noun.category);
    const copMatch = !copulaFilter || a.copula === copulaFilter || a.copula === 'both';
    return catMatch && copMatch;
  });
  if (matches.length > 0) return matches;
  const fallback = allAdjs.filter((a) => {
    const catMatch = a.applicableCategories.includes(noun.category);
    const copMatch = !copulaFilter || a.copula === copulaFilter || a.copula === 'both';
    return catMatch && copMatch;
  });
  return fallback.length > 0 ? fallback : adjPool;
}

export interface NaturalEnglishSubject {
  text: string;
  note: string;
  withNote: string;
  bePresent: string;
  bePast: string;
  havePresent: string;
  possessive: string;
  is3rdSg: boolean;
}

export function getNaturalEnglishSubject(
  subj: (typeof SUBJECT_PRONOUNS)[number]
): NaturalEnglishSubject {
  switch (subj.pronoun) {
    case 'yo':
      return {
        text: 'I',
        note: '',
        withNote: 'I',
        bePresent: 'am',
        bePast: 'was',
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
        bePast: 'were',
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
        bePast: 'was',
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
        bePast: 'was',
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
        bePast: 'were',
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
        bePast: 'were',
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
        bePast: 'were',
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
        bePast: 'were',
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
        bePast: 'were',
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
        bePast: 'were',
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
        bePast: 'were',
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
        bePast: 'were',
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
        bePast: 'was',
        havePresent: 'have',
        possessive: 'my',
        is3rdSg: false,
      };
  }
}

export function getEnglishVerbBase(verb: VerbEntry): string {
  const map: Record<string, string> = {
    tomar: 'drink',
    llevar: 'carry',
    pensar: 'think',
    poder: 'can',
    probar: 'try',
    hacer: 'make',
    poner: 'set',
    salir: 'leave',
    decir: 'say',
    ver: 'see',
    empezar: 'start',
    comenzar: 'begin',
    terminar: 'finish',
    acabar: 'finish',
    buscar: 'look for',
    esperar: 'wait for',
    pedir: 'order',
    elegir: 'choose',
    seguir: 'follow',
    costar: 'cost',
    valer: 'cost',
    necesitar: 'need',
    deber: 'should',
    sentir: 'feel',
    traer: 'bring',
    enviar: 'send',
    invitar: 'invite',
    entrar: 'enter',
    girar: 'turn',
    cruzar: 'cross',
    sonar: 'ring',
    mirar: 'look at',
    romper: 'break',
    interesar: 'interest',
    parecer: 'seem',
    conducir: 'drive',
    subir: 'go up',
    bajar: 'go down',
    desayunar: 'have breakfast',
    cenar: 'have dinner',
    saber: 'know',
    conocer: 'know',
  };
  return map[verb.infinitive] || verb.englishInf.replace(/\s*\([^)]*\)/g, '').split('/')[0].trim();
}

export function conjugateEnglishPresent(verb: VerbEntry, is3rdSg: boolean): string {
  const base = getEnglishVerbBase(verb);
  if (base === 'can') return 'can';
  if (!is3rdSg) return base;
  if (base === 'have') return 'has';
  if (base === 'be') return 'is';
  if (base === 'do') return 'does';
  if (base === 'go') return 'goes';
  const parts = base.split(' ');
  const first = parts[0];
  let inflected = first;
  if (/(ch|sh|s|x|z|o)$/i.test(first)) {
    inflected = `${first}es`;
  } else if (/[^aeiou]y$/i.test(first)) {
    inflected = `${first.slice(0, -1)}ies`;
  } else {
    inflected = `${first}s`;
  }
  return parts.length > 1 ? [inflected, ...parts.slice(1)].join(' ') : inflected;
}

export function getEnglishGoingToInf(verb: VerbEntry): string {
  const base = getEnglishVerbBase(verb);
  return base === 'can' ? 'be able to' : base;
}

export function getEnglishPastParticiple(verb: VerbEntry): string {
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
    elegir: 'chosen',
    dar: 'given',
    encontrar: 'found',
    olvidar: 'forgotten',
    perder: 'lost',
    ganar: 'won',
    seguir: 'followed',
    dormir: 'slept',
    romper: 'broken',
    traer: 'brought',
    enviar: 'sent',
    sentir: 'felt',
    conducir: 'driven',
    saber: 'known',
    conocer: 'known',
  };
  return irregular[verb.infinitive] || verb.englishPast;
}

const IRREGULAR_FUTURE_STEMS: Record<string, string> = {
  tener: 'tendr',
  poder: 'podr',
  poner: 'pondr',
  salir: 'saldr',
  venir: 'vendr',
  hacer: 'har',
  decir: 'dir',
  saber: 'sabr',
  querer: 'querr',
  haber: 'habr',
  caber: 'cabr',
  valer: 'valdr',
};

export function getFutureStem(verbOrInfinitive: VerbEntry | string): string {
  if (typeof verbOrInfinitive === 'string') {
    const clean = verbOrInfinitive.trim().toLowerCase();
    return IRREGULAR_FUTURE_STEMS[clean] || clean;
  }
  if (verbOrInfinitive.futureStem) return verbOrInfinitive.futureStem;
  return (
    IRREGULAR_FUTURE_STEMS[verbOrInfinitive.infinitive] || verbOrInfinitive.infinitive
  );
}

const FUTURE_ENDINGS: Record<VerbPerson, string> = {
  'yo': 'é',
  'tú': 'ás',
  'él/ella/ud.': 'á',
  'nosotros': 'emos',
  'vosotros': 'éis',
  'ellos/ellas/uds.': 'án',
};

const CONDITIONAL_ENDINGS: Record<VerbPerson, string> = {
  'yo': 'ía',
  'tú': 'ías',
  'él/ella/ud.': 'ía',
  'nosotros': 'íamos',
  'vosotros': 'íais',
  'ellos/ellas/uds.': 'ían',
};

export function getFutureConjugation(
  verbOrInfinitive: VerbEntry | string,
  personKey: VerbPerson
): string {
  return `${getFutureStem(verbOrInfinitive)}${FUTURE_ENDINGS[personKey]}`;
}

export function getConditionalConjugation(
  verbOrInfinitive: VerbEntry | string,
  personKey: VerbPerson
): string {
  return `${getFutureStem(verbOrInfinitive)}${CONDITIONAL_ENDINGS[personKey]}`;
}

export function getDynamicComplementsForVerb(
  verb: VerbEntry,
  activeNouns: NounEntry[]
): Array<{ es: string; en: string; dop: 'lo' | 'la' | 'los' | 'las' }> {
  const results = [...verb.sampleObjects];
  const nonBuyableStructural = new Set(['basura', 'suelo', 'pared', 'techo', 'ropa']);
  const physicalObjects = shuffleArray(
    activeNouns.filter(
      (n) =>
        (n.category === 'food' ||
          n.category === 'drink' ||
          n.category === 'object' ||
          n.category === 'kitchen') &&
        isPhysicalNoun(n) &&
        !nonBuyableStructural.has(n.singular.toLowerCase())
    )
  );
  const foods = shuffleArray(activeNouns.filter((n) => n.category === 'food' || hasNounTag(n, 'edible')));
  const drinks = shuffleArray(activeNouns.filter((n) => n.category === 'drink' || hasNounTag(n, 'drinkable')));
  const places = shuffleArray(activeNouns.filter((n) => n.category === 'place' || hasNounTag(n, 'place')));
  const clothing = shuffleArray(activeNouns.filter((n) => hasNounTag(n, 'clothing')));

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
    case 'servir':
      for (const n of foods) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'preparar':
      for (const n of [...foods, ...drinks].slice(0, 12)) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'pedir': {
      const orderables = shuffleArray([
        ...foods,
        ...drinks,
        ...activeNouns.filter((n) => n.singular === 'cuenta' || n.singular === 'menú'),
      ]).slice(0, 14);
      for (const n of orderables) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    }
    case 'comprar':
    case 'vender':
    case 'querer':
    case 'preferir':
    case 'buscar':
    case 'encontrar':
    case 'elegir':
    case 'tener':
      for (const n of physicalObjects.slice(0, 16)) {
        const usePl = n.category === 'object' && !n.invariablePlural && !isMassNoun(n) && Math.random() < 0.35;
        results.push({
          es: `${defArt(n, usePl)} ${usePl ? n.plural : n.singular}`,
          en: `the ${usePl ? n.englishPl : n.englishSg}`,
          dop: getDop(n, usePl),
        });
      }
      break;
    case 'llevar':
    case 'usar':
    case 'traer':
      for (const n of [...clothing, ...physicalObjects].slice(0, 14)) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'limpiar':
      for (const n of activeNouns.filter(
        (x) =>
          x.category === 'kitchen' ||
          hasNounTag(x, 'furniture') ||
          x.id === 'nx_casa' ||
          x.id === 'nx_salon' ||
          x.id === 'nx_bano'
      )) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'abrir':
    case 'cerrar':
      for (const n of activeNouns.filter(
        (x) =>
          x.id === 'n61' ||
          x.id === 'n62' ||
          x.id === 'n63' ||
          x.id === 'nx_tienda' ||
          x.id === 'n58' ||
          x.id === 'nx_maleta' ||
          x.id === 'nx_oficina'
      )) {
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

  const seen = new Set<string>();
  return results.filter((r) => {
    if (seen.has(r.es)) return false;
    seen.add(r.es);
    return true;
  });
}

export function getTrapWordCountForLevel(levelNumber: number): number {
  if (levelNumber <= 12) return 0;
  if (levelNumber <= 35) return 1;
  if (levelNumber <= 65) return 2;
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

export function addTrapTokens(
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
