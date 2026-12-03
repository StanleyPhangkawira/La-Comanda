import { LEVELS_PER_WORLD } from '../data/curriculum/worldScale';
import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  areVocabItemsEquivalent,
  getUnlockedAdjectivesUpToShift,
  getUnlockedNounsUpToShift,
  VOCAB_BY_ID,
} from '../data/vocabCatalog';
import {
  AdjectiveEntry,
  MessageBlankSpec,
  NounEntry,
  TicketQuestion,
  VerbPerson,
} from '../types/game';
import { ShiftSessionTracker } from './shiftSession';
import {
  getMatchingAdjectives,
  hasNounTag,
  pickRandom,
  shuffleArray,
} from './spanishHelpers';
import { selectSpiralItem } from './spiralSelector';

export interface NarrativeContext {
  worldNumber: number;
  maxShift: number;
  speaker: {
    es: string;
    en: string;
    personKey: VerbPerson;
    isPlural: boolean;
    gender: 'm' | 'f';
    possessiveSgEs: string;
    possessiveEn: string;
  };
  place: NounEntry;
  activeNoun: NounEntry;
  secondaryNoun: NounEntry;
  targetAdjective: AdjectiveEntry;
  timeMarker: {
    es: string;
    en: string;
    tenseFrame: 'present' | 'preterite' | 'future' | 'imperfect';
  };
}

export interface ProceduralNarrativeResult {
  frameId: string;
  title: string;
  englishPrompt: string;
  messageSegments: string[];
  messageBlanks: MessageBlankSpec[];
}

export function makeUniqueChoices(
  correct: string,
  candidates: string[],
  fallbacks: string[]
): string[] {
  const seen = new Set<string>([correct.toLowerCase()]);
  const result = [correct];
  for (const cand of [...candidates, ...fallbacks]) {
    if (result.length >= 4) break;
    const clean = cand.trim();
    if (!clean) continue;
    if (!seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
    }
  }
  return shuffleArray(result);
}

function isPhysicalNarrativeNoun(n: NounEntry, excludeId: string): boolean {
  return (
    n.id !== excludeId &&
    !n.invariablePlural &&
    n.singular !== 'ropa' &&
    (n.category === 'food' ||
      n.category === 'drink' ||
      n.category === 'object' ||
      n.category === 'kitchen') &&
    !hasNounTag(n, 'abstract')
  );
}

export function buildNarrativeContext(
  worldNumber: number,
  tracker?: ShiftSessionTracker,
  discoveredWordIds: string[] = [],
  wrongQuestions: TicketQuestion[] = []
): NarrativeContext {
  const maxShift = Math.max(LEVELS_PER_WORLD, worldNumber * LEVELS_PER_WORLD);
  const unlockedNouns = getUnlockedNounsUpToShift(maxShift);
  const unlockedAdjs = getUnlockedAdjectivesUpToShift(maxShift);

  const places = unlockedNouns.filter((n) => n.category === 'place' || hasNounTag(n, 'place'));
  const place = selectSpiralItem(
    places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'),
    {
      currentShift: maxShift,
      tracker,
      discoveredWordIds,
      wrongQuestions,
    }
  );

  const physicalPool = unlockedNouns.filter((n) => isPhysicalNarrativeNoun(n, place.id));
  const activeNoun = selectSpiralItem(physicalPool.length > 0 ? physicalPool : unlockedNouns, {
    currentShift: maxShift,
    tracker,
    discoveredWordIds,
    wrongQuestions,
  });

  const secondaryPool = physicalPool.filter((n) => {
    if (n.id === activeNoun.id) return false;
    const a = VOCAB_BY_ID[activeNoun.id];
    const b = VOCAB_BY_ID[n.id];
    return !(a && b && areVocabItemsEquivalent(a, b));
  });
  const secondaryNoun =
    secondaryPool.length > 0 ? pickRandom(secondaryPool) : unlockedNouns[0];

  const matchingAdjs = getMatchingAdjectives(activeNoun, unlockedAdjs, ALL_ADJECTIVES);
  const targetAdjective = selectSpiralItem(matchingAdjs, {
    currentShift: maxShift,
    tracker,
    discoveredWordIds,
    wrongQuestions,
  });

  const speaker = pickRandom([
    { es: 'yo', en: 'I', personKey: 'yo' as VerbPerson, isPlural: false, gender: 'm' as const, possessiveSgEs: 'mi', possessiveEn: 'my' },
    { es: 'nosotros', en: 'we', personKey: 'nosotros' as VerbPerson, isPlural: true, gender: 'm' as const, possessiveSgEs: 'nuestro', possessiveEn: 'our' },
    { es: 'mi hermana', en: 'my sister', personKey: 'él/ella/ud.' as VerbPerson, isPlural: false, gender: 'f' as const, possessiveSgEs: 'su', possessiveEn: 'her' },
    { es: 'mi amigo', en: 'my friend', personKey: 'él/ella/ud.' as VerbPerson, isPlural: false, gender: 'm' as const, possessiveSgEs: 'su', possessiveEn: 'his' },
  ]);

  const timeMarker =
    worldNumber >= 11
      ? pickRandom([
          { es: 'Mañana', en: 'Tomorrow', tenseFrame: 'future' as const },
          { es: 'El próximo mes', en: 'Next month', tenseFrame: 'future' as const },
        ])
      : worldNumber >= 8
      ? pickRandom([
          { es: 'Ayer', en: 'Yesterday', tenseFrame: 'preterite' as const },
          { es: 'La semana pasada', en: 'Last week', tenseFrame: 'preterite' as const },
        ])
      : pickRandom([
          { es: 'Hoy', en: 'Today', tenseFrame: 'present' as const },
          { es: 'Esta tarde', en: 'This afternoon', tenseFrame: 'present' as const },
        ]);

  return {
    worldNumber,
    maxShift,
    speaker,
    place,
    activeNoun,
    secondaryNoun,
    targetAdjective,
    timeMarker,
  };
}
