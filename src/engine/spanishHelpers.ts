import { getCurriculumTierForLevel } from '../data/curriculum/worldScale';
import {
  AdjectiveEntry,
  NounEntry,
  NounSemanticTag,
  VerbEntry,
} from '../types/game';
import {
  NaturalEnglishSubject,
  capitalize,
  cleanAdjEnglish,
  getEnglishComparative,
  getEnglishSuperlative,
  getNaturalEnglishSubject,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
} from './spanishTextNormalization';
import {
  buildDynamicComplementsForVerb,
  conjugateEnglishPresent,
  getConditionalConjugation,
  getEnglishGoingToInf,
  getEnglishPastParticiple,
  getEnglishVerbBase,
  getFutureConjugation,
  getFutureStem,
} from './spanishVerbComplements';

export type { NaturalEnglishSubject };
export {
  capitalize,
  cleanAdjEnglish,
  conjugateEnglishPresent,
  getConditionalConjugation,
  getEnglishComparative,
  getEnglishGoingToInf,
  getEnglishPastParticiple,
  getEnglishSuperlative,
  getEnglishVerbBase,
  getFutureConjugation,
  getFutureStem,
  getNaturalEnglishSubject,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
};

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
    if (
      noun.semanticTags.includes('physical') ||
      noun.semanticTags.includes('edible') ||
      noun.semanticTags.includes('drinkable') ||
      noun.semanticTags.includes('clothing') ||
      noun.semanticTags.includes('furniture') ||
      noun.semanticTags.includes('tech') ||
      noun.semanticTags.includes('transport')
    ) {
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

export function getDynamicComplementsForVerb(
  verb: VerbEntry,
  activeNouns: NounEntry[]
): Array<{ es: string; en: string; dop: 'lo' | 'la' | 'los' | 'las' }> {
  return buildDynamicComplementsForVerb(verb, activeNouns, {
    defArt,
    getDop,
    hasNounTag,
    isPhysicalNoun,
    isMassNoun,
  });
}

/**
 * Scramble distractor trap-word count scaled by World (1..12):
 * W1 = 0, W2–W3 = 1, W4–W6 = 2, W7+ = 3.
 */
export function getTrapWordCountForLevel(levelNumber: number): number {
  const world = getCurriculumTierForLevel(levelNumber);
  if (world <= 1) return 0;
  if (world <= 3) return 1;
  if (world <= 6) return 2;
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
