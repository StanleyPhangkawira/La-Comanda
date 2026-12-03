import { SUBJECT_PRONOUNS } from '../data/lexicon';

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

const ENGLISH_COMPARATIVE_IRREGULARS: Record<string, string> = {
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

const ENGLISH_SUPERLATIVE_IRREGULARS: Record<string, string> = {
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

export function getEnglishComparative(adjEnglish: string): string {
  const clean = cleanAdjEnglish(adjEnglish);
  return ENGLISH_COMPARATIVE_IRREGULARS[clean] || `more ${clean}`;
}

export function getEnglishSuperlative(adjEnglish: string): string {
  const clean = cleanAdjEnglish(adjEnglish);
  return ENGLISH_SUPERLATIVE_IRREGULARS[clean] || `most ${clean}`;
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
