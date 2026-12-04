import { getActiveCourseId } from '../courses/activeCourse';
import { buildNonSpanishWordDetails } from '../courses/courseAlmanacDetails';
import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_PHRASES,
  ALL_VERBS,
  DOMAIN_LABELS,
  getSpanishSynonyms,
} from './vocabCatalog';
import {
  AlmanacSentenceExample,
  AlmanacVerbRow,
  AlmanacVerbTable,
  DIALECT_NOTES,
  SPECIAL_VERB_SPECS,
} from './almanacVerbData';
import { REFLEXIVE_PRONOUNS } from './lexicon';
import {
  defArt,
  getConditionalConjugation,
  getFutureConjugation,
  indefArt,
  isMassNoun,
} from '../engine/spanishHelpers';
import {
  AdjectiveEntry,
  NounEntry,
  PhraseEntry,
  VerbEntry,
  VerbPerson,
  VocabItem,
} from '../types/game';

export type { AlmanacSentenceExample, AlmanacVerbRow, AlmanacVerbTable };

export interface AlmanacFormEntry {
  label: string;
  value: string;
  note?: string;
}

export interface AlmanacWordDetails {
  forms: AlmanacFormEntry[];
  verbTable?: AlmanacVerbTable;
  sentences: AlmanacSentenceExample[];
  synonyms: string[];
  usageTip: string;
  dialectNote?: string;
}

const NOUN_BY_ID = new Map<string, NounEntry>(ALL_NOUNS.map((n) => [n.id, n]));
const ADJ_BY_ID = new Map<string, AdjectiveEntry>(ALL_ADJECTIVES.map((a) => [a.id, a]));
const VERB_BY_ID = new Map<string, VerbEntry>(ALL_VERBS.map((v) => [v.id, v]));
const PHRASE_BY_ID = new Map<string, PhraseEntry>(ALL_PHRASES.map((p) => [p.id, p]));

const PERSON_LABELS: Array<{ key: VerbPerson; short: string }> = [
  { key: 'yo', short: 'yo (I)' },
  { key: 'tú', short: 'tú (you)' },
  { key: 'él/ella/ud.', short: 'él / ella / ud.' },
  { key: 'nosotros', short: 'nosotros (we)' },
  { key: 'vosotros', short: 'vosotros (Spain)' },
  { key: 'ellos/ellas/uds.', short: 'ellos / uds.' },
];

const cap = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function dedupeSentences(list: AlmanacSentenceExample[]): AlmanacSentenceExample[] {
  const seen = new Set<string>();
  const out: AlmanacSentenceExample[] = [];
  for (const s of list) {
    const key = s.es.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= 3) break;
  }
  return out;
}

function getVerbPatternLabel(v: VerbEntry): string {
  const base = v.isReflexive ? 'Reflexive · ' : '';
  switch (v.type) {
    case 'ar':
      return `${base}-ar Regular`;
    case 'er':
      return `${base}-er Regular`;
    case 'ir':
      return `${base}-ir Regular`;
    case 'stem_e_ie':
      return `${base}e → ie Boot Verb`;
    case 'stem_o_ue':
      return `${base}o → ue Boot Verb`;
    case 'stem_e_i':
      return `${base}e → i Boot Verb`;
    case 'stem_u_ue':
      return `${base}u → ue Boot Verb`;
    case 'irregular':
      return `${base}Irregular Verb`;
    default:
      return `${base}Verb`;
  }
}

function buildNounDetails(item: VocabItem, noun: NounEntry): AlmanacWordDetails {
  const sgDef = `${defArt(noun)} ${noun.singular}`;
  const sgIndef = `${indefArt(noun)} ${noun.singular}`;
  const plDef = `${defArt(noun, true)} ${noun.plural}`;
  const plIndef = `${indefArt(noun, true)} ${noun.plural}`;
  const isElAguaCase = noun.gender === 'f' && defArt(noun) === 'el';
  const mass = isMassNoun(noun);

  const forms: AlmanacFormEntry[] = mass
    ? [
        {
          label: 'Singular (Definite)',
          value: sgDef,
          note: isElAguaCase ? 'Uses "el" before stressed "a-", still feminine!' : 'Uncountable / mass noun',
        },
        { label: 'Plural (Kinds / Servings)', value: plDef },
      ]
    : [
        {
          label: 'The (One)',
          value: sgDef,
          note: isElAguaCase ? 'Uses "el" for smooth sound, still feminine!' : undefined,
        },
        { label: '"A / An" (One)', value: sgIndef },
        { label: 'The (More than 1)', value: plDef },
        { label: '"Some" (More than 1)', value: plIndef },
      ];

  const sentences: AlmanacSentenceExample[] = [];
  if (noun.exampleEs && noun.exampleEn) {
    sentences.push({ es: noun.exampleEs, en: noun.exampleEn });
  }

  const tags = new Set(noun.semanticTags || []);
  const cleanEng = noun.englishSg.split('/')[0].trim();
  const cleanEngPl = noun.englishPl.split('/')[0].trim();
  const frescoWord = noun.gender === 'f' ? 'fresca' : 'fresco';
  const abiertoWord = noun.gender === 'f' ? 'abierta' : 'abierto';

  if (tags.has('edible') || tags.has('drinkable')) {
    if (mass) {
      sentences.push(
        { es: `¿Quieres un poco de ${noun.singular}?`, en: `Do you want a little ${cleanEng}?` },
        { es: `Hoy tenemos ${noun.singular} muy ${frescoWord}.`, en: `Today we have very fresh ${cleanEng}.` }
      );
    } else {
      sentences.push(
        { es: `¿Quieren ${sgIndef} o ${plIndef}?`, en: `Do you all want a ${cleanEng} or some ${cleanEngPl}?` },
        { es: `Hoy tenemos ${noun.singular} muy ${frescoWord}.`, en: `Today we have very fresh ${cleanEng}.` }
      );
    }
  } else if (tags.has('place')) {
    sentences.push(
      { es: `Hay ${sgIndef} cerca de la plaza.`, en: `There is a ${cleanEng} near the square.` },
      { es: `${cap(sgDef)} está ${abiertoWord} hoy.`, en: `The ${cleanEng} is open today.` }
    );
  } else if (noun.domain === 'family') {
    sentences.push(
      { es: `${cap(sgDef)} está aquí en el café.`, en: `The ${cleanEng} is here at the café.` },
      { es: `${cap(plDef)} llegan a las nueve.`, en: `The ${cleanEngPl} arrive at nine.` }
    );
  } else if (tags.has('weather') || tags.has('abstract') || tags.has('time_unit') || tags.has('calendar')) {
    sentences.push(
      { es: `Hablamos de ${sgDef} en el café.`, en: `We talk about the ${cleanEng} at the café.` },
      { es: `Hoy necesito ${sgDef}.`, en: `Today I need the ${cleanEng}.` }
    );
  } else if (mass || noun.invariablePlural) {
    sentences.push(
      { es: `Aquí está ${sgDef}.`, en: `Here is the ${cleanEng}.` },
      { es: `Necesitamos más ${noun.singular}.`, en: `We need more ${cleanEng}.` }
    );
  } else {
    sentences.push(
      { es: `Aquí está ${sgDef}.`, en: `Here is the ${cleanEng}.` },
      { es: `Necesitamos ${plIndef} más.`, en: `We need some more ${cleanEngPl}.` }
    );
  }

  let usageTip: string;
  if (isElAguaCase) {
    usageTip = `"${cap(noun.singular)}" is feminine, so describing words still match feminine (${noun.singular} fría), even though singular takes "el" to avoid "la a-"!`;
  } else if (noun.singular.toLowerCase() === noun.plural.toLowerCase()) {
    usageTip =
      noun.singular === 'gente'
        ? `"Gente" is always feminine singular ("la gente es amable"), even when it means "people"!`
        : `"${cap(noun.singular)}" keeps the exact same spelling in singular and plural—swap ${defArt(noun)} → ${defArt(noun, true)}!`;
  } else if (/[aeiouáéíóú]$/i.test(noun.singular)) {
    usageTip = `"${noun.singular}" ends in a vowel, so its plural adds -s (${noun.plural}). Pair it with ${defArt(noun)} (one) or ${defArt(noun, true)} (more than one).`;
  } else if (/z$/i.test(noun.singular)) {
    usageTip = `Words ending in -z flip z → c before adding -es (${noun.singular} → ${noun.plural})!`;
  } else {
    usageTip = `"${noun.singular}" ends in a consonant, so add -es for plural (${noun.plural}). It is ${noun.gender === 'm' ? 'masculine (el / un)' : 'feminine (la / una)'}.`;
  }

  return {
    forms,
    sentences: dedupeSentences(sentences),
    synonyms: getSpanishSynonyms(noun.singular),
    usageTip,
    dialectNote: DIALECT_NOTES[item.id],
  };
}

function buildAdjectiveDetails(_item: VocabItem, adj: AdjectiveEntry): AlmanacWordDetails {
  const sameGender = adj.m_sg === adj.f_sg;
  const forms: AlmanacFormEntry[] = [
    { label: 'Masc. (One)', value: adj.m_sg },
    {
      label: 'Fem. (One)',
      value: adj.f_sg,
      note: sameGender ? 'Same for masc. & fem.!' : undefined,
    },
    { label: 'Masc. (2+)', value: adj.m_pl },
    { label: 'Fem. (2+)', value: adj.f_pl },
  ];

  const sentences: AlmanacSentenceExample[] = [];
  if (adj.exampleEs && adj.exampleEn) {
    sentences.push({ es: adj.exampleEs, en: adj.exampleEn });
  }
  const cleanEng = adj.english.split('/')[0].replace(/\([^)]*\)/g, '').trim();
  const verbWord = adj.copula === 'estar' ? 'está' : 'es';
  const verbWordPl = adj.copula === 'estar' ? 'están' : 'son';
  if (adj.applicableCategories.includes('person') && !adj.applicableCategories.includes('food')) {
    sentences.push(
      { es: `Mi amigo ${verbWord} muy ${adj.m_sg}.`, en: `My friend is very ${cleanEng}.` },
      { es: `Ellas ${verbWordPl} ${adj.f_pl}.`, en: `They are ${cleanEng}.` }
    );
  } else {
    sentences.push(
      { es: `El plato ${verbWord} muy ${adj.m_sg}.`, en: `The dish is very ${cleanEng}.` },
      { es: `Las bebidas ${verbWordPl} ${adj.f_pl}.`, en: `The drinks are ${cleanEng}.` }
    );
  }

  let usageTip: string;
  if (adj.m_sg === 'bueno' || adj.m_sg === 'malo' || adj.m_sg === 'grande') {
    const shortForm = adj.m_sg === 'grande' ? 'gran' : adj.m_sg.slice(0, -1);
    usageTip = `Usually put describing words AFTER the item ("un café ${adj.m_sg}"). When "${adj.m_sg}" comes BEFORE a singular masculine item, it shortens to "${shortForm}"!`;
  } else if (sameGender) {
    usageTip = `"${cap(adj.m_sg)}" stays the same (invariable) for masculine and feminine—just add -s or -es for plural (${adj.m_pl})!`;
  } else if (!adj.m_sg.endsWith('o')) {
    usageTip = `"${cap(adj.m_sg)}" adds -a for feminine (${adj.f_sg}) and -es / -as for plural (${adj.m_pl} / ${adj.f_pl}). ${
      adj.copula === 'estar' ? 'Use with "estar" for right-now states.' : 'Use with "ser" for traits & nationalities.'
    }`;
  } else {
    usageTip = `"${cap(adj.m_sg)}" changes all 4 ways (-o / -a / -os / -as) to match the item. ${
      adj.copula === 'estar'
        ? 'Use with "estar" for temporary states right now.'
        : adj.copula === 'ser'
        ? 'Use with "ser" for lasting qualities.'
        : 'Works with both "ser" (usual trait) and "estar" (how it feels right now)!'
    }`;
  }

  return {
    forms,
    sentences: dedupeSentences(sentences),
    synonyms: getSpanishSynonyms(adj.m_sg),
    usageTip,
    dialectNote: DIALECT_NOTES[adj.id],
  };
}

const PRETERITE_MEANING_SHIFTS: Record<string, string> = {
  querer: 'Preterite meaning shift: "quise" means "I tried" and "no quise" means "I refused" (vs. imperfect "quería" = I wanted).',
  poder: 'Preterite meaning shift: "pude" means "I managed to / succeeded" and "no pude" means "I failed to" (vs. imperfect "podía" = I was able).',
  saber: 'Preterite meaning shift: "supe" means "I found out / learned" (vs. imperfect "sabía" = I knew).',
  conocer: 'Preterite meaning shift: "conocí" means "I met (for the first time)" (vs. imperfect "conocía" = I knew / was familiar with).',
};

function buildVerbDetails(item: VocabItem, v: VerbEntry): AlmanacWordDetails {
  const headword = v.isReflexive ? `${v.infinitive}se` : v.infinitive;
  const rows: AlmanacVerbRow[] = v.impersonal3sgOnly
    ? [
        {
          person: 'Impersonal (3rd sg.)',
          present: v.present['él/ella/ud.'],
          preterite: v.preterite['él/ella/ud.'],
          imperfect: v.imperfect['él/ella/ud.'],
          future: getFutureConjugation(v, 'él/ella/ud.'),
          conditional: getConditionalConjugation(v, 'él/ella/ud.'),
        },
      ]
    : PERSON_LABELS.map(({ key, short }) => {
        const refl = v.isReflexive ? `${REFLEXIVE_PRONOUNS[key]} ` : '';
        return {
          person: short,
          present: `${refl}${v.present[key]}`,
          preterite: `${refl}${v.preterite[key]}`,
          imperfect: `${refl}${v.imperfect[key]}`,
          future: `${refl}${getFutureConjugation(v, key)}`,
          conditional: `${refl}${getConditionalConjugation(v, key)}`,
        };
      });

  const forms: AlmanacFormEntry[] = [
    { label: 'Base Form', value: headword },
    { label: '-ing Form', value: v.gerund },
    {
      label: 'Have Done Form',
      value: v.participle,
      note: v.isIrregularParticiple ? 'Irregular participle!' : undefined,
    },
  ];

  const sentences: AlmanacSentenceExample[] = [];
  if (item.exampleEs && item.exampleEn) {
    sentences.push({ es: item.exampleEs, en: item.exampleEn });
  }
  const obj0 = v.sampleObjects[0];
  const obj1 = v.sampleObjects[1];
  const engBase = v.englishInf.split('/')[0].trim();

  if (v.impersonal3sgOnly) {
    sentences.push(
      { es: `Ayer ${v.preterite['él/ella/ud.']} mucho.`, en: `Yesterday it ${v.englishPast} a lot.` },
      { es: `Mañana ${getFutureConjugation(v, 'él/ella/ud.')} por la tarde.`, en: `Tomorrow it will ${engBase} in the afternoon.` }
    );
  } else {
    const reflYo = v.isReflexive ? 'me ' : '';
    const reflNos = v.isReflexive ? 'nos ' : '';
    if (obj0) {
      sentences.push({
        es: `Ayer ${reflYo}${v.preterite['yo']} ${obj0.es}.`,
        en: `Yesterday I ${v.englishPast} ${obj0.en}.`,
      });
    } else {
      sentences.push({
        es: `Ayer ${reflYo}${v.preterite['yo']} temprano.`,
        en: `Yesterday I ${v.englishPast} early.`,
      });
    }

    if (obj1) {
      sentences.push({
        es: `Mañana ${reflNos}${getFutureConjugation(v, 'nosotros')} ${obj1.es}.`,
        en: `Tomorrow we will ${engBase} ${obj1.en}.`,
      });
    } else {
      sentences.push({
        es: `Todos los días ${reflNos}${v.present['nosotros']} juntos.`,
        en: `Every day we ${engBase} together.`,
      });
    }
  }

  const tipParts: string[] = [];
  if (v.impersonal3sgOnly) {
    tipParts.push('Weather verb: only uses 3rd-person singular (no "yo" or "tú" forms).');
  } else if (v.isReflexive) {
    tipParts.push(
      `Reflexive action: place self-pronouns (me, te, se, nos, os, se) before the verb—or attach them after "${v.infinitive}..." (${v.infinitive}me / ${v.infinitive}nos).`
    );
  }

  if (v.type.startsWith('stem_')) {
    tipParts.push(
      `Boot verb (${v.type.replace('stem_', '').replace(/_/g, ' → ')}): stem shifts inside the boot (yo, tú, él, ellos), while nosotros (${v.present['nosotros']}) stays unshifted!`
    );
  } else if (v.type === 'irregular') {
    tipParts.push('Irregular verb: memorize key speaker stems and past forms (e.g. yo, preterite).');
  }

  if (v.preteriteRule === 'car_gar_zar') {
    tipParts.push('Preterite spelling guard in yo: -c/-g/-z changes to -qué/-gué/-cé to preserve sound.');
  } else if (v.preteriteRule === 'i_to_y') {
    tipParts.push('3rd-person preterite shifts i → y between vowels.');
  } else if (v.preteriteRule === 'sandal_e_i' || v.preteriteRule === 'sandal_o_u') {
    tipParts.push('3rd-person preterite ("sandal") shifts the stem vowel in él/ella and ellos.');
  }

  if (v.isIrregularParticiple) {
    tipParts.push(`Irregular participle: "he ${v.participle}" (not -ado/-ido).`);
  }
  if (v.futureStem) {
    tipParts.push(`Future/conditional uses short stem "${v.futureStem}-" (${getFutureConjugation(v, 'yo')}).`);
  }
  if (PRETERITE_MEANING_SHIFTS[v.infinitive]) {
    tipParts.push(PRETERITE_MEANING_SHIFTS[v.infinitive]);
  }
  if (v.infinitive === 'saber') {
    tipParts.push('Use "saber" for facts, information, or knowing HOW (+ infinitive). Accent on "yo sé"!');
  } else if (v.infinitive === 'conocer') {
    tipParts.push('Use "conocer" for familiarity with people or places—add personal "a" before a specific person.');
  }

  if (tipParts.length === 0) {
    tipParts.push(`Clean ${getVerbPatternLabel(v).toLowerCase()}—drop the ending and match who is doing the action!`);
  }

  return {
    forms,
    verbTable: {
      patternLabel: getVerbPatternLabel(v),
      gerund: v.gerund,
      participle: v.participle,
      rows,
    },
    sentences: dedupeSentences(sentences),
    synonyms: getSpanishSynonyms(headword),
    usageTip: tipParts.join(' '),
    dialectNote: DIALECT_NOTES[item.id],
  };
}

function buildPhraseDetails(item: VocabItem, phrase?: PhraseEntry): AlmanacWordDetails {
  const forms: AlmanacFormEntry[] = [{ label: 'Main Form', value: item.headword }];
  if (phrase?.extraForms && phrase.extraForms.length > 0) {
    forms.push({
      label: 'Related Forms',
      value: phrase.extraForms.join(' · '),
    });
  }
  forms.push({
    label: 'Word Role',
    value: item.partOfSpeechLabel,
    note: DOMAIN_LABELS[item.domain],
  });

  const sentences: AlmanacSentenceExample[] = [];
  if (item.exampleEs && item.exampleEn) {
    sentences.push({ es: item.exampleEs, en: item.exampleEn });
  }

  const cleanEng = item.english.replace(/\([^)]*\)/g, '').split('/')[0].trim();

  if (item.partOfSpeechLabel === 'day') {
    sentences.push(
      { es: `El ${item.headword} abrimos a las ocho.`, en: `On ${cleanEng} we open at eight.` },
      { es: `Todos los ${item.headword} hay sopa fresca.`, en: `Every ${cleanEng} there is fresh soup.` }
    );
  } else if (item.partOfSpeechLabel === 'month') {
    sentences.push(
      { es: `En ${item.headword} vienen muchos turistas.`, en: `In ${cleanEng} many tourists come.` },
      { es: `Mi cumpleaños es en ${item.headword}.`, en: `My birthday is in ${cleanEng}.` }
    );
  } else if (item.partOfSpeechLabel === 'number') {
    sentences.push(
      { es: `La cuenta son ${item.headword} euros.`, en: `The bill is ${cleanEng} euros.` },
      { es: `Tenemos ${item.headword} minutos libres.`, en: `We have ${cleanEng} free minutes.` }
    );
  } else if (item.partOfSpeechLabel === 'interrogative') {
    sentences.push(
      { es: `¿${cap(item.headword)} prefieres hoy?`, en: `(${cap(cleanEng)}) Which/what do you prefer today?` },
      { es: `No sé ${item.headword} decirte.`, en: `I don’t know (${cleanEng}) what to tell you.` }
    );
  } else if (item.partOfSpeechLabel === 'greeting' || item.partOfSpeechLabel === 'polite phrase') {
    sentences.push(
      { es: `¡${cap(item.headword)}! Bienvenidos al café.`, en: `${cap(cleanEng)}! Welcome to the café.` },
      { es: `Siempre decimos "${item.headword}" al entrar.`, en: `We always say "${cleanEng}" when coming in.` }
    );
  } else if (sentences.length === 0) {
    sentences.push({
      es: `En el café usamos "${item.headword}" cada día.`,
      en: `At the café we use "${cleanEng}" every day.`,
    });
  }

  let usageTip = `Used in ${DOMAIN_LABELS[item.domain]} (${item.partOfSpeechLabel}).`;
  if (item.partOfSpeechLabel === 'day') {
    usageTip = `Spanish days of the week are lowercase and masculine! Say "el ${item.headword}" for "on ${cleanEng}" and "los ${item.headword}" for "on ${cleanEng}s".`;
  } else if (item.partOfSpeechLabel === 'month') {
    usageTip = `Spanish months stay lowercase (never capitalized unless starting a sentence) and pair with "en" ("en ${item.headword}").`;
  } else if (item.partOfSpeechLabel === 'interrogative') {
    usageTip = `Question words ALWAYS keep their accent mark (tilde) in both direct questions (¿...?) and indirect questions ("No sé ${item.headword}...").`;
  } else if (item.id === 'p_por' || item.id === 'p_para') {
    usageTip =
      item.id === 'p_para'
        ? '"Para" points forward: who receives something ("para ti"), destination ("para Madrid"), or a deadline ("para mañana").'
        : '"Por" looks at exchange, price ("diez euros por el café"), reason ("gracias por venir"), or moving through a place.';
  } else if (item.id === 'p_muy') {
    usageTip = '"Muy" stays invariable and goes right before adjectives or adverbs ("muy rico", "muy bien"). For amounts of nouns, use "mucho/a/os/as"!';
  } else if (item.id === 'p_conmigo' || item.id === 'p_contigo') {
    usageTip = 'Special combo word! Never say "con mí" or "con tú"—always fuse them into "conmigo" (with me) and "contigo" (with you).';
  }

  return {
    forms,
    sentences: dedupeSentences(sentences),
    synonyms: getSpanishSynonyms(item.headword),
    usageTip,
    dialectNote: DIALECT_NOTES[item.id],
  };
}

export function getAlmanacWordDetails(item: VocabItem): AlmanacWordDetails {
  const activeCourse = getActiveCourseId();
  if (activeCourse === 'de' || activeCourse === 'ja') {
    return buildNonSpanishWordDetails(item, activeCourse);
  }
  const specialVerb = SPECIAL_VERB_SPECS[item.id];
  if (specialVerb) {
    return {
      forms: [
        { label: 'Base Form', value: item.headword },
        { label: '-ing Form', value: specialVerb.table.gerund },
        { label: 'Have Done Form', value: specialVerb.table.participle },
      ],
      verbTable: specialVerb.table,
      sentences: specialVerb.sentences,
      synonyms: getSpanishSynonyms(item.headword),
      usageTip: specialVerb.usageTip,
      dialectNote: DIALECT_NOTES[item.id],
    };
  }

  const noun = NOUN_BY_ID.get(item.id);
  if (noun) return buildNounDetails(item, noun);

  const adj = ADJ_BY_ID.get(item.id);
  if (adj) return buildAdjectiveDetails(item, adj);

  const verb = VERB_BY_ID.get(item.id);
  if (verb) return buildVerbDetails(item, verb);

  const phrase = PHRASE_BY_ID.get(item.id);
  return buildPhraseDetails(item, phrase);
}
