import {
  AdjectiveEntry,
  NounEntry,
  NounSemanticTag,
  PhraseEntry,
  VerbEntry,
  VerbPerson,
  VocabDomain,
} from '../../types/game';

export interface VocabWorldPack {
  nouns: NounEntry[];
  adjectives: AdjectiveEntry[];
  verbs: VerbEntry[];
  phrases: PhraseEntry[];
}

export type NounTuple = [
  id: string,
  singular: string,
  plural: string,
  gender: 'm' | 'f',
  englishSg: string,
  englishPl: string,
  category: NounEntry['category'],
  tags: NounSemanticTag[],
  domain: VocabDomain,
  world: number,
  unlockShift: number,
  singularArticle?: 'el' | 'la',
];

export type AdjTuple = [
  id: string,
  m_sg: string,
  f_sg: string,
  m_pl: string,
  f_pl: string,
  english: string,
  copula: 'ser' | 'estar' | 'both',
  cats: Array<NounEntry['category']>,
  domain: VocabDomain,
  world: number,
  unlockShift: number,
];

export interface RegVerbOpts {
  reflexive?: boolean;
  preteriteRule?: VerbEntry['preteriteRule'];
  irregularParticiple?: string;
}

export type RegVerbTuple = [
  id: string,
  infinitive: string,
  englishInf: string,
  englishGerund: string,
  englishPast: string,
  domain: VocabDomain,
  world: number,
  unlockShift: number,
  objEs?: string,
  objEn?: string,
  dop?: 'lo' | 'la' | 'los' | 'las',
  opts?: RegVerbOpts,
];

export type PhraseTuple = [
  id: string,
  spanish: string,
  english: string,
  wordType: PhraseEntry['wordType'],
  domain: VocabDomain,
  world: number,
  unlockShift: number,
  posLabel: string,
  exampleEs: string,
  exampleEn: string,
];

function defaultTagsForCategory(category: NounEntry['category']): NounSemanticTag[] {
  if (category === 'food') return ['physical', 'edible'];
  if (category === 'drink') return ['physical', 'drinkable'];
  if (category === 'place') return ['place'];
  if (category === 'kitchen') return ['physical'];
  if (category === 'person') return [];
  return ['abstract'];
}

/**
 * Builds typed NounEntry items from compact tuples.
 * Ensures abstract nouns always carry category 'object' + ['abstract'] so
 * vocabFrameBuilders never places them in edible/drinkable/physical frames.
 */
export function buildNouns(rows: NounTuple[]): NounEntry[] {
  return rows.map((row) => {
    const [
      id,
      singular,
      plural,
      gender,
      englishSg,
      englishPl,
      rawCategory,
      rawTags,
      domain,
      world,
      unlockShift,
      singularArticle,
    ] = row;

    const resolvedTags = rawTags.length > 0 ? [...rawTags] : defaultTagsForCategory(rawCategory);
    const isAbstract = resolvedTags.includes('abstract');
    const category: NounEntry['category'] = isAbstract ? 'object' : rawCategory;

    const entry: NounEntry = {
      id,
      singular,
      plural,
      gender,
      englishSg,
      englishPl,
      category,
      domain,
      world,
      unlockShift,
    };

    if (resolvedTags.length > 0) {
      entry.semanticTags = resolvedTags;
    }
    if (singularArticle) {
      entry.singularArticle = singularArticle;
    }
    if (singular === plural) {
      entry.invariablePlural = true;
    }

    return entry;
  });
}

/** Builds typed AdjectiveEntry items from compact tuples. */
export function buildAdjs(rows: AdjTuple[]): AdjectiveEntry[] {
  return rows.map((row) => {
    const [id, m_sg, f_sg, m_pl, f_pl, english, copula, cats, domain, world, unlockShift] = row;
    const entry: AdjectiveEntry = {
      id,
      m_sg,
      f_sg,
      m_pl,
      f_pl,
      english,
      copula,
      applicableCategories: cats,
      domain,
      world,
      unlockShift,
    };
    if (m_sg === f_sg) {
      entry.invariableGender = true;
    }
    return entry;
  });
}

function isUirStem(stem: string, ending: string): boolean {
  return ending === 'ir' && stem.endsWith('u') && !stem.endsWith('gu') && !stem.endsWith('qu');
}

function isVowelErIrStem(stem: string, ending: string): boolean {
  return (ending === 'er' || ending === 'ir') && /[aeo]$/.test(stem);
}

function conjugateRegularVerb(
  rawInfinitive: string,
  opts?: RegVerbOpts
): {
  infinitive: string;
  isReflexive: boolean;
  type: VerbEntry['type'];
  gerund: string;
  participle: string;
  isIrregularParticiple?: boolean;
  preteriteRule?: VerbEntry['preteriteRule'];
  present: Record<VerbPerson, string>;
  preterite: Record<VerbPerson, string>;
  imperfect: Record<VerbPerson, string>;
} {
  const trimmed = rawInfinitive.trim();
  const endsWithSe = trimmed.endsWith('se') && trimmed.length > 4;
  const isReflexive = Boolean(opts?.reflexive || endsWithSe);
  const infinitive = endsWithSe ? trimmed.slice(0, -2) : trimmed;

  const ending = infinitive.slice(-2) as 'ar' | 'er' | 'ir';
  const stem = infinitive.slice(0, -2);

  let preteriteRule = opts?.preteriteRule;
  let present: Record<VerbPerson, string>;
  let preterite: Record<VerbPerson, string>;
  let imperfect: Record<VerbPerson, string>;
  let gerund: string;
  let participle: string;

  if (ending === 'ar') {
    present = {
      'yo': `${stem}o`,
      'tú': `${stem}as`,
      'él/ella/ud.': `${stem}a`,
      'nosotros': `${stem}amos`,
      'vosotros': `${stem}áis`,
      'ellos/ellas/uds.': `${stem}an`,
    };

    let pretYo = `${stem}é`;
    if (stem.endsWith('c')) {
      pretYo = `${stem.slice(0, -1)}qué`;
      preteriteRule = preteriteRule ?? 'car';
    } else if (stem.endsWith('gu')) {
      pretYo = `${stem.slice(0, -2)}güé`;
      preteriteRule = preteriteRule ?? 'gar';
    } else if (stem.endsWith('g')) {
      pretYo = `${stem}ué`;
      preteriteRule = preteriteRule ?? 'gar';
    } else if (stem.endsWith('z')) {
      pretYo = `${stem.slice(0, -1)}cé`;
      preteriteRule = preteriteRule ?? 'zar';
    }

    preterite = {
      'yo': pretYo,
      'tú': `${stem}aste`,
      'él/ella/ud.': `${stem}ó`,
      'nosotros': `${stem}amos`,
      'vosotros': `${stem}asteis`,
      'ellos/ellas/uds.': `${stem}aron`,
    };
    imperfect = {
      'yo': `${stem}aba`,
      'tú': `${stem}abas`,
      'él/ella/ud.': `${stem}aba`,
      'nosotros': `${stem}ábamos`,
      'vosotros': `${stem}abais`,
      'ellos/ellas/uds.': `${stem}aban`,
    };
    gerund = `${stem}ando`;
    participle = `${stem}ado`;
  } else {
    const uir = isUirStem(stem, ending);
    const vowelStem = isVowelErIrStem(stem, ending);
    const palatalStem = stem.endsWith('ñ') || stem.endsWith('ll');

    let presYo = `${stem}o`;
    if (uir) {
      presYo = `${stem}yo`;
    } else if (stem.endsWith('g')) {
      presYo = `${stem.slice(0, -1)}jo`;
    } else if (ending === 'ir' && stem.endsWith('gu')) {
      presYo = `${stem.slice(0, -2)}go`;
    } else if (stem.endsWith('c')) {
      const beforeC = stem.slice(-2, -1);
      if (/[aeo]/.test(beforeC) && infinitive !== 'mecer' && infinitive !== 'cocer') {
        presYo = `${stem.slice(0, -1)}zco`;
      } else {
        presYo = `${stem.slice(0, -1)}zo`;
      }
    }

    present = uir
      ? {
          'yo': `${stem}yo`,
          'tú': `${stem}yes`,
          'él/ella/ud.': `${stem}ye`,
          'nosotros': `${stem}imos`,
          'vosotros': `${stem}ís`,
          'ellos/ellas/uds.': `${stem}yen`,
        }
      : {
          'yo': presYo,
          'tú': `${stem}es`,
          'él/ella/ud.': `${stem}e`,
          'nosotros': ending === 'er' ? `${stem}emos` : `${stem}imos`,
          'vosotros': ending === 'er' ? `${stem}éis` : `${stem}ís`,
          'ellos/ellas/uds.': `${stem}en`,
        };

    if (uir) {
      preteriteRule = preteriteRule ?? 'i_to_y';
      preterite = {
        'yo': `${stem}í`,
        'tú': `${stem}iste`,
        'él/ella/ud.': `${stem}yó`,
        'nosotros': `${stem}imos`,
        'vosotros': `${stem}isteis`,
        'ellos/ellas/uds.': `${stem}yeron`,
      };
      gerund = `${stem}yendo`;
      participle = `${stem}ido`;
    } else if (vowelStem) {
      preteriteRule = preteriteRule ?? 'i_to_y';
      preterite = {
        'yo': `${stem}í`,
        'tú': `${stem}íste`,
        'él/ella/ud.': `${stem}yó`,
        'nosotros': `${stem}ímos`,
        'vosotros': `${stem}ísteis`,
        'ellos/ellas/uds.': `${stem}yeron`,
      };
      gerund = `${stem}yendo`;
      participle = `${stem}ído`;
    } else if (palatalStem) {
      preterite = {
        'yo': `${stem}í`,
        'tú': `${stem}iste`,
        'él/ella/ud.': `${stem}ó`,
        'nosotros': `${stem}imos`,
        'vosotros': `${stem}isteis`,
        'ellos/ellas/uds.': `${stem}eron`,
      };
      gerund = `${stem}endo`;
      participle = `${stem}ido`;
    } else {
      preterite = {
        'yo': `${stem}í`,
        'tú': `${stem}iste`,
        'él/ella/ud.': `${stem}ió`,
        'nosotros': `${stem}imos`,
        'vosotros': `${stem}isteis`,
        'ellos/ellas/uds.': `${stem}ieron`,
      };
      gerund = `${stem}iendo`;
      participle = `${stem}ido`;
    }

    imperfect = {
      'yo': `${stem}ía`,
      'tú': `${stem}ías`,
      'él/ella/ud.': `${stem}ía`,
      'nosotros': `${stem}íamos`,
      'vosotros': `${stem}íais`,
      'ellos/ellas/uds.': `${stem}ían`,
    };
  }

  const finalParticiple = opts?.irregularParticiple || participle;
  return {
    infinitive,
    isReflexive,
    type: isReflexive ? 'reflexive' : ending,
    gerund,
    participle: finalParticiple,
    isIrregularParticiple: opts?.irregularParticiple ? true : undefined,
    preteriteRule,
    present,
    preterite,
    imperfect,
  };
}

/**
 * Builds typed VerbEntry items for regular (and orthographic -car/-gar/-zar/-ger/-gir/-cer/-uir) verbs.
 */
export function buildRegVerbs(rows: RegVerbTuple[]): VerbEntry[] {
  return rows.map((row) => {
    const [
      id,
      rawInfinitive,
      englishInf,
      englishGerund,
      englishPast,
      domain,
      world,
      unlockShift,
      objEs,
      objEn,
      dop,
      opts,
    ] = row;

    const conj = conjugateRegularVerb(rawInfinitive, opts);
    const entry: VerbEntry = {
      id,
      infinitive: conj.infinitive,
      englishInf,
      englishGerund,
      englishPast,
      type: conj.type,
      gerund: conj.gerund,
      participle: conj.participle,
      present: conj.present,
      preterite: conj.preterite,
      imperfect: conj.imperfect,
      sampleObjects: objEs && objEn ? [{ es: objEs, en: objEn, dop: dop ?? 'lo' }] : [],
      domain,
      world,
      unlockShift,
    };

    if (conj.isReflexive) entry.isReflexive = true;
    if (conj.isIrregularParticiple) entry.isIrregularParticiple = true;
    if (conj.preteriteRule) entry.preteriteRule = conj.preteriteRule;

    return entry;
  });
}

/** Builds typed PhraseEntry items from compact tuples. */
export function buildPhrases(rows: PhraseTuple[]): PhraseEntry[] {
  return rows.map((row) => {
    const [id, spanish, english, wordType, domain, world, unlockShift, posLabel, exampleEs, exampleEn] = row;
    return {
      id,
      spanish,
      english,
      wordType,
      domain,
      world,
      unlockShift,
      partOfSpeechLabel: posLabel,
      exampleEs,
      exampleEn,
    };
  });
}

/** Combines multiple sharded VocabWorldPack objects into one pack. */
export function mergeVocabPacks(...packs: VocabWorldPack[]): VocabWorldPack {
  return {
    nouns: packs.flatMap((p) => p.nouns),
    adjectives: packs.flatMap((p) => p.adjectives),
    verbs: packs.flatMap((p) => p.verbs),
    phrases: packs.flatMap((p) => p.phrases),
  };
}
