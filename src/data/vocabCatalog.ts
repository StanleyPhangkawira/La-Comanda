import {
  NOUN_LEXICON,
  ADJECTIVE_LEXICON,
  VERB_LEXICON,
  SER_CONJUGATION,
  ESTAR_CONJUGATION,
} from './lexicon';
import {
  EXPANSION_NOUNS,
  EXPANSION_ADJECTIVES,
  EXPANSION_VERBS,
  PHRASE_LEXICON,
} from './vocabExpansion';
import {
  defArt,
  getConditionalConjugation,
  getFutureConjugation,
} from '../engine/spanishHelpers';
import {
  NounEntry,
  AdjectiveEntry,
  VerbEntry,
  VerbPerson,
  VocabItem,
  VocabDomain,
} from '../types/game';

export const ALL_NOUNS: NounEntry[] = [...NOUN_LEXICON, ...EXPANSION_NOUNS];
export const ALL_ADJECTIVES: AdjectiveEntry[] = [...ADJECTIVE_LEXICON, ...EXPANSION_ADJECTIVES];
export const ALL_VERBS: VerbEntry[] = [...VERB_LEXICON, ...EXPANSION_VERBS];
export const ALL_PHRASES = PHRASE_LEXICON;

export const DOMAIN_LABELS: Record<VocabDomain, string> = {
  greetings: 'Greetings & Daily Talk',
  food_drink: 'Café & Food',
  numbers_time: 'Numbers, Time & Calendar',
  family: 'Family & People',
  home: 'Home & Neighborhood',
  shopping: 'Shopping, Money & Clothes',
  travel: 'Travel & Directions',
  weather: 'Weather & Seasons',
  health: 'Health & Feelings',
  work_school: 'Work & School',
  hobbies: 'Hobbies & Free Time',
  connectors: 'Connectors',
  grammar_words: 'Pronouns & Core Verbs',
};

function cleanToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^[¡¿"'([{-]+|[.,!?;:"')\]}]+$/g, '');
}

function buildCatalog(): VocabItem[] {
  const items: VocabItem[] = [];

  for (const n of ALL_NOUNS) {
    const art = defArt(n);
    const plArt = defArt(n, true);
    const capArt = art.charAt(0).toUpperCase() + art.slice(1);
    const forms = Array.from(new Set([n.singular.toLowerCase(), n.plural.toLowerCase()]));
    items.push({
      id: n.id,
      headword: n.singular,
      english: n.englishSg,
      wordType: 'noun',
      domain: n.domain || 'food_drink',
      world: n.world || 1,
      unlockShift: n.unlockShift || 2,
      gender: n.gender,
      partOfSpeechLabel: `noun · ${art} (${n.gender === 'm' ? 'masc.' : 'fem.'})`,
      exampleEs: n.exampleEs || `${capArt} ${n.singular} / ${plArt} ${n.plural}`,
      exampleEn: n.exampleEn || `the ${n.englishSg} / the ${n.englishPl}`,
      forms,
    });
  }

  for (const a of ALL_ADJECTIVES) {
    const forms = Array.from(
      new Set([a.m_sg, a.f_sg, a.m_pl, a.f_pl].map((f) => f.toLowerCase()))
    );
    items.push({
      id: a.id,
      headword: a.m_sg,
      english: a.english,
      wordType: 'adjective',
      domain: a.domain || 'food_drink',
      world: a.world || 1,
      unlockShift: a.unlockShift || 6,
      partOfSpeechLabel: 'adjective',
      exampleEs: a.exampleEs || `${a.m_sg} / ${a.f_sg}`,
      exampleEn: a.exampleEn || a.english,
      forms,
    });
  }

  const verbPersons: VerbPerson[] = [
    'yo',
    'tú',
    'él/ella/ud.',
    'nosotros',
    'vosotros',
    'ellos/ellas/uds.',
  ];

  for (const v of ALL_VERBS) {
    const headword = v.isReflexive ? `${v.infinitive}se` : v.infinitive;
    const futureForms = verbPersons.map((p) => getFutureConjugation(v, p));
    const conditionalForms = verbPersons.map((p) => getConditionalConjugation(v, p));
    const forms = Array.from(
      new Set(
        [
          headword,
          v.infinitive,
          v.gerund,
          v.participle,
          ...Object.values(v.present),
          ...Object.values(v.preterite),
          ...Object.values(v.imperfect),
          ...futureForms,
          ...conditionalForms,
        ].map((f) => f.toLowerCase())
      )
    );
    const englishGloss =
      v.infinitive === 'poder' ? 'can / to be able to' : `to ${v.englishInf}`;
    items.push({
      id: v.id,
      headword,
      english: englishGloss,
      wordType: 'verb',
      domain: v.domain || 'grammar_words',
      world: v.world || 3,
      unlockShift: v.unlockShift || 23,
      partOfSpeechLabel: v.isReflexive ? 'reflexive verb' : 'verb',
      exampleEs:
        v.exampleEs ||
        (v.sampleObjects[0]
          ? `${v.isReflexive ? 'me ' : ''}${v.present['yo']} ${v.sampleObjects[0].es}`
          : `${v.isReflexive ? 'me ' : ''}${v.present['yo']}`),
      exampleEn:
        v.exampleEn ||
        (v.sampleObjects[0] ? `I ${v.englishInf.split('/')[0].trim()} ${v.sampleObjects[0].en}` : `I ${v.englishInf}`),
      forms,
    });
  }

  // Add core irregular copulas & reflexive/gustar verbs so they show in Almanac
  items.push(
    {
      id: 'v_ser',
      headword: 'ser',
      english: 'to be (identity / trait)',
      wordType: 'verb',
      domain: 'grammar_words',
      world: 2,
      unlockShift: 13,
      partOfSpeechLabel: 'verb',
      exampleEs: 'Soy estudiante.',
      exampleEn: 'I am a student.',
      forms: ['ser', 'siendo', 'sido', ...Object.values(SER_CONJUGATION), 'era', 'eras', 'éramos', 'eran'],
    },
    {
      id: 'v_estar',
      headword: 'estar',
      english: 'to be (location / mood / state)',
      wordType: 'verb',
      domain: 'grammar_words',
      world: 2,
      unlockShift: 16,
      partOfSpeechLabel: 'verb',
      exampleEs: 'Estoy en casa.',
      exampleEn: 'I am at home.',
      forms: ['estar', 'estando', 'estado', ...Object.values(ESTAR_CONJUGATION), 'estaba', 'estabas', 'estábamos', 'estaban', 'estuve', 'estuvo', 'estuvieron'],
    },
    {
      id: 'v_hay',
      headword: 'hay',
      english: 'there is / there are',
      wordType: 'verb',
      domain: 'grammar_words',
      world: 1,
      unlockShift: 5,
      partOfSpeechLabel: 'verb',
      exampleEs: 'Hay un parque cerca.',
      exampleEn: 'There is a park nearby.',
      forms: ['hay', 'había', 'hubo'],
    },
    {
      id: 'v_gustar',
      headword: 'gustar',
      english: 'to like / be pleasing',
      wordType: 'verb',
      domain: 'grammar_words',
      world: 6,
      unlockShift: 51,
      partOfSpeechLabel: 'verb',
      exampleEs: 'Me gusta el café.',
      exampleEn: 'I like coffee.',
      forms: ['gustar', 'gusta', 'gustan', 'gustaba', 'gustó'],
    },
    {
      id: 'v_encantar',
      headword: 'encantar',
      english: 'to love (things)',
      wordType: 'verb',
      domain: 'grammar_words',
      world: 6,
      unlockShift: 51,
      partOfSpeechLabel: 'verb',
      exampleEs: 'Nos encantan los postres.',
      exampleEn: 'We love desserts.',
      forms: ['encantar', 'encanta', 'encantan'],
    },
    {
      id: 'v_doler',
      headword: 'doler',
      english: 'to hurt / ache',
      wordType: 'verb',
      domain: 'health',
      world: 6,
      unlockShift: 53,
      partOfSpeechLabel: 'verb',
      exampleEs: 'Me duele la cabeza.',
      exampleEn: 'My head hurts.',
      forms: ['doler', 'duele', 'duelen'],
    },
    {
      id: 'v_levantarse',
      headword: 'levantarse',
      english: 'to get up',
      wordType: 'verb',
      domain: 'hobbies',
      world: 6,
      unlockShift: 55,
      partOfSpeechLabel: 'reflexive verb',
      exampleEs: 'Me levanto temprano.',
      exampleEn: 'I get up early.',
      forms: ['levantarse', 'levanto', 'levantas', 'levanta', 'levantamos', 'levantáis', 'levantan'],
    },
    {
      id: 'v_lavarse',
      headword: 'lavarse',
      english: 'to wash oneself',
      wordType: 'verb',
      domain: 'health',
      world: 6,
      unlockShift: 55,
      partOfSpeechLabel: 'reflexive verb',
      exampleEs: 'Me lavo las manos.',
      exampleEn: 'I wash my hands.',
      forms: ['lavarse', 'lavo', 'lavas', 'lava', 'lavamos', 'laváis', 'lavan'],
    },
    {
      id: 'v_sentarse',
      headword: 'sentarse',
      english: 'to sit down',
      wordType: 'verb',
      domain: 'home',
      world: 6,
      unlockShift: 55,
      partOfSpeechLabel: 'reflexive verb',
      exampleEs: 'Nos sentamos en el salón.',
      exampleEn: 'We sit down in the living room.',
      forms: ['sentarse', 'siento', 'sientas', 'sienta', 'sentamos', 'sentáis', 'sientan'],
    }
  );

  for (const p of PHRASE_LEXICON) {
    const baseWords = p.spanish.toLowerCase().split(' ');
    const forms = Array.from(
      new Set([
        p.spanish.toLowerCase(),
        ...(baseWords.length === 1 ? baseWords : []),
        ...(p.extraForms || []).map((f) => f.toLowerCase()),
      ])
    );
    items.push({
      id: p.id,
      headword: p.spanish,
      english: p.english,
      wordType: p.wordType,
      domain: p.domain,
      world: p.world,
      unlockShift: p.unlockShift,
      partOfSpeechLabel: p.partOfSpeechLabel,
      exampleEs: p.exampleEs,
      exampleEn: p.exampleEn,
      forms,
    });
  }

  return items;
}

export const ALMANAC_CATALOG: VocabItem[] = buildCatalog();

export const VOCAB_BY_ID: Record<string, VocabItem> = Object.fromEntries(
  ALMANAC_CATALOG.map((item) => [item.id, item])
);

const FORM_TO_VOCAB_MAP: Map<string, VocabItem> = (() => {
  const map = new Map<string, VocabItem>();
  // Prefer earlier-shift items when forms overlap
  const sorted = [...ALMANAC_CATALOG].sort((a, b) => a.unlockShift - b.unlockShift);
  for (const item of sorted) {
    for (const form of item.forms) {
      const cleaned = cleanToken(form);
      if (cleaned && !map.has(cleaned)) {
        map.set(cleaned, item);
      }
    }
  }
  // Extra surface variants (apocopation, plural weekdays, feminine role nouns)
  const extraSpanishForms: Array<[string, string]> = [
    ['buen', 'a_bueno'],
    ['mal', 'a_malo'],
    ['gran', 'a20'],
    ['sábados', 'p_sabado'],
    ['domingos', 'p_domingo'],
    ['médica', 'nx_medico'],
    ['médicas', 'nx_medico'],
    ['profesora', 'nx_profesor'],
    ['profesoras', 'nx_profesor'],
    ['abogada', 'nx_abogado'],
    ['abogadas', 'nx_abogado'],
    ['ingeniera', 'nx_ingeniero'],
    ['ingenieras', 'nx_ingeniero'],
    ['camarera', 'n48'],
    ['camareras', 'n48'],
  ];
  for (const [surface, id] of extraSpanishForms) {
    const target = VOCAB_BY_ID[id];
    if (target && !map.has(surface)) {
      map.set(surface, target);
    }
  }
  return map;
})();

const MULTIWORD_PHRASES = ALMANAC_CATALOG.filter((item) => item.headword.includes(' ')).sort(
  (a, b) => b.headword.length - a.headword.length
);

export function findVocabItemForToken(token: string): VocabItem | undefined {
  const cleaned = cleanToken(token);
  if (!cleaned) return undefined;
  return FORM_TO_VOCAB_MAP.get(cleaned);
}

export function extractVocabItemsFromText(text: string): VocabItem[] {
  if (!text) return [];
  const found = new Map<string, VocabItem>();
  const lower = text.toLowerCase();

  for (const phrase of MULTIWORD_PHRASES) {
    if (lower.includes(phrase.headword.toLowerCase())) {
      found.set(phrase.id, phrase);
    }
  }

  const rawTokens = text.split(/\s+/);
  for (const raw of rawTokens) {
    const match = findVocabItemForToken(raw);
    if (match) {
      found.set(match.id, match);
    }
  }
  return Array.from(found.values());
}

const ENGLISH_HINT_STOPWORDS = new Set<string>([
  'a', 'an', 'the', 'to', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'do', 'does', 'did', 'have', 'has', 'had', 'can', 'could', 'will', 'would',
  'shall', 'should', 'might', 'must',
  'in', 'on', 'at', 'by', 'for', 'of', 'with', 'from', 'about', 'as', 'into', 'onto',
  'or', 'and', 'but', 'if', 'so', 'than', 'then',
  'it', 'its', 'i', 'you', 'he', 'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
  'my', 'your', 'our', 'his', 'their', 'this', 'that', 'these', 'those',
  'what', 'which', 'who', 'whom', 'whose', 'where', 'when', 'why', 'how',
  'not', 'no', 'yes', 'right', 'there', 'too',
  'english', 'note', 'sentence', 'phrase', 'word', 'noun', 'verb',
  'adjective', 'expression', 'type', 'build', 'complete', 'reply',
  'mean', 'include', 'subject', 'pronoun', 'translation', 'polite', 'command',
  'instruction', 'negative', 'fill', 'say', 'checklist', 'postcard',
  'sign', 'welcome',
]);

const ENGLISH_EXTRA_VERB_FORMS: Record<string, string[]> = {
  ver: ['seen'],
  escribir: ['written'],
  comer: ['eaten'],
  beber: ['drunk'],
  hablar: ['spoken'],
  romper: ['broken'],
  tomar: ['taken', 'drunk'],
  dar: ['given'],
  hacer: ['done'],
  ir: ['gone'],
  venir: ['come'],
  dormir: ['slept'],
  traer: ['brought'],
  enviar: ['sent'],
  perder: ['lost'],
  ganar: ['won'],
  saber: ['known'],
  conocer: ['known', 'met'],
  elegir: ['chosen'],
  olvidar: ['forgotten'],
  despertar: ['woken'],
  salir: ['left'],
  pagar: ['paid'],
  poner: ['put'],
  correr: ['run'],
  decir: ['told', 'said'],
  pensar: ['thought'],
  entender: ['understood'],
  comprender: ['understood'],
  llevar: ['worn'],
  encontrar: ['found'],
  sentir: ['felt'],
};

function stripEnglishBrackets(raw: string): string {
  return raw
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .trim();
}

function splitCleanEnglishParts(raw: string): string[] {
  const cleaned = stripEnglishBrackets(raw).toLowerCase();
  if (!cleaned) return [];
  return cleaned
    .split(/\s*\/\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function toEnglish3rdSg(base: string): string {
  const parts = base.trim().split(/\s+/);
  const head = parts[0];
  if (!head) return '';
  let inflected = head;
  if (head === 'be') inflected = 'is';
  else if (head === 'have') inflected = 'has';
  else if (head === 'do') inflected = 'does';
  else if (head === 'go') inflected = 'goes';
  else if (/[^aeiou]y$/i.test(head)) inflected = `${head.slice(0, -1)}ies`;
  else if (/(?:s|sh|ch|x|z|o)$/i.test(head)) inflected = `${head}es`;
  else inflected = `${head}s`;
  return parts.length > 1 ? `${inflected} ${parts.slice(1).join(' ')}` : inflected;
}

const { ENGLISH_FORM_TO_VOCAB_MAP, ENGLISH_MULTIWORD_PHRASES } = (() => {
  const singleMap = new Map<string, VocabItem>();
  const phraseMap = new Map<string, VocabItem>();
  const nounById = new Map(ALL_NOUNS.map((n) => [n.id, n]));
  const verbById = new Map(ALL_VERBS.map((v) => [v.id, v]));

  const registerEnglishForm = (rawForm: string, item: VocabItem) => {
    const cleaned = rawForm.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!cleaned || cleaned.length <= 1) return;
    if (cleaned.includes(' ')) {
      if (!phraseMap.has(cleaned)) {
        phraseMap.set(cleaned, item);
      }
      return;
    }
    const token = cleanToken(cleaned);
    if (!token || token.length <= 1 || ENGLISH_HINT_STOPWORDS.has(token)) return;
    if (!singleMap.has(token)) {
      singleMap.set(token, item);
    }
  };

  // Prefer earlier-shift items and concrete lexical entries before general phrases
  const sorted = [...ALMANAC_CATALOG].sort((a, b) => {
    if (a.unlockShift !== b.unlockShift) return a.unlockShift - b.unlockShift;
    const rank = (w: VocabItem['wordType']) => (w === 'phrase' ? 1 : 0);
    return rank(a.wordType) - rank(b.wordType);
  });

  for (const item of sorted) {
    if (item.id === 'v_ser' || item.id === 'v_estar') {
      continue;
    }

    if (item.wordType === 'noun') {
      const noun = nounById.get(item.id);
      if (noun) {
        for (const form of [
          ...splitCleanEnglishParts(noun.englishSg),
          ...splitCleanEnglishParts(noun.englishPl),
        ]) {
          registerEnglishForm(form, item);
          if (form.startsWith('male ')) {
            registerEnglishForm(form.slice(5), item);
          }
        }
      } else {
        for (const form of splitCleanEnglishParts(item.english)) {
          registerEnglishForm(form, item);
        }
      }
      if (item.id === 'n25') {
        registerEnglishForm('café', item);
        registerEnglishForm('cafés', item);
      }
      continue;
    }

    if (item.wordType === 'verb') {
      const verb = verbById.get(item.id);
      if (verb) {
        for (const inf of splitCleanEnglishParts(verb.englishInf)) {
          const cleanInf = inf.startsWith('to ') ? inf.slice(3).trim() : inf;
          registerEnglishForm(cleanInf, item);
          const third = toEnglish3rdSg(cleanInf);
          if (third) registerEnglishForm(third, item);
        }
        for (const past of splitCleanEnglishParts(verb.englishPast)) {
          registerEnglishForm(past, item);
        }
        for (const ger of splitCleanEnglishParts(verb.englishGerund)) {
          registerEnglishForm(ger, item);
        }
        const extraParticiples = ENGLISH_EXTRA_VERB_FORMS[verb.infinitive];
        if (extraParticiples) {
          for (const f of extraParticiples) registerEnglishForm(f, item);
        }
      } else {
        const extraVerbForms: Record<string, string[]> = {
          v_hay: ['there is', 'there are', 'there was', 'there were'],
          v_gustar: ['like', 'likes', 'liked'],
          v_encantar: ['love', 'loves', 'loved'],
          v_doler: ['hurt', 'hurts', 'ache', 'aches', 'ached'],
          v_levantarse: ['get up', 'gets up', 'got up'],
          v_lavarse: ['wash oneself', 'wash', 'washes', 'washed', 'washing'],
          v_sentarse: ['sit down', 'sits down', 'sat down'],
        };
        const extras = extraVerbForms[item.id];
        if (extras) {
          for (const form of extras) registerEnglishForm(form, item);
        } else {
          for (const part of splitCleanEnglishParts(item.english)) {
            const base = part.startsWith('to ') ? part.slice(3).trim() : part;
            registerEnglishForm(base, item);
            const third = toEnglish3rdSg(base);
            if (third) registerEnglishForm(third, item);
          }
        }
      }
      continue;
    }

    if (item.wordType === 'adjective') {
      for (const form of splitCleanEnglishParts(item.english)) {
        registerEnglishForm(form, item);
      }
      continue;
    }

    // Phrases
    for (const form of splitCleanEnglishParts(item.english)) {
      const cleanForm = form.startsWith('to ') ? form.slice(3).trim() : form;
      registerEnglishForm(cleanForm, item);
      if (/^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.test(cleanForm)) {
        registerEnglishForm(`${cleanForm}s`, item);
      }
    }
    if (item.id === 'p_gracias') {
      registerEnglishForm('thank', item);
      registerEnglishForm('thanks', item);
      registerEnglishForm('thanked', item);
    }
  }

  const phrases = Array.from(phraseMap.entries())
    .map(([phrase, item]) => ({ phrase, item }))
    .sort((a, b) => b.phrase.length - a.phrase.length);

  return {
    ENGLISH_FORM_TO_VOCAB_MAP: singleMap,
    ENGLISH_MULTIWORD_PHRASES: phrases,
  };
})();

export function findVocabItemForEnglishToken(token: string): VocabItem | undefined {
  const cleaned = cleanToken(token);
  if (!cleaned || ENGLISH_HINT_STOPWORDS.has(cleaned)) return undefined;
  return ENGLISH_FORM_TO_VOCAB_MAP.get(cleaned);
}

export function getEnglishMultiwordPhrases(): Array<{ phrase: string; item: VocabItem }> {
  return ENGLISH_MULTIWORD_PHRASES;
}

export function getVocabItemsForShift(shiftNumber: number): VocabItem[] {
  return ALMANAC_CATALOG.filter((item) => item.unlockShift === shiftNumber);
}

export function getUnlockedNounsUpToShift(shiftNumber: number): NounEntry[] {
  const list = ALL_NOUNS.filter((n) => (n.unlockShift || 1) <= shiftNumber);
  return list.length > 0 ? list : ALL_NOUNS.slice(0, 10);
}

export function getUnlockedAdjectivesUpToShift(shiftNumber: number): AdjectiveEntry[] {
  const list = ALL_ADJECTIVES.filter((a) => (a.unlockShift || 1) <= shiftNumber);
  return list.length > 0 ? list : ALL_ADJECTIVES.slice(0, 8);
}

export function getUnlockedVerbsUpToShift(shiftNumber: number): VerbEntry[] {
  const list = ALL_VERBS.filter((v) => (v.unlockShift || 1) <= shiftNumber);
  return list.length > 0 ? list : ALL_VERBS.slice(0, 6);
}

export const SPANISH_SYNONYM_GROUPS: string[][] = [
  ['tomar', 'beber', 'coger', 'agarrar'],
  ['tomo', 'bebo', 'cojo', 'agarro'],
  ['tomas', 'bebes', 'coges', 'agarras'],
  ['toma', 'bebe', 'coge', 'agarra'],
  ['tomamos', 'bebemos', 'cogemos', 'agarramos'],
  ['tomáis', 'bebéis', 'cogéis', 'agarráis'],
  ['toman', 'beben', 'cogen', 'agarran'],
  ['tomé', 'bebí', 'cogí'],
  ['tomaste', 'bebiste', 'cogiste'],
  ['tomó', 'bebió', 'cogió'],
  ['tomaron', 'bebieron', 'cogieron'],
  ['tomando', 'bebiendo', 'cogiendo'],
  ['tomado', 'bebido', 'cogido'],
  ['llevar', 'traer'],
  ['contento', 'feliz', 'alegre'],
  ['contenta', 'feliz', 'alegre'],
  ['contentos', 'felices', 'alegres'],
  ['contentas', 'felices', 'alegres'],
  ['rico', 'delicioso', 'sabroso'],
  ['rica', 'deliciosa', 'sabrosa'],
  ['ricos', 'deliciosos', 'sabrosos'],
  ['ricas', 'deliciosas', 'sabrosas'],
  ['pequeño', 'chico'],
  ['pequeña', 'chica'],
  ['pequeños', 'chicos'],
  ['pequeñas', 'chicas'],
  ['rápido', 'veloz'],
  ['rápida', 'veloz'],
  ['bonito', 'lindo', 'hermoso'],
  ['bonita', 'linda', 'hermosa'],
  ['simpático', 'amable', 'majo'],
  ['simpática', 'amable', 'maja'],
  ['caminar', 'andar'],
  ['volver', 'regresar'],
  ['empezar', 'comenzar'],
  ['empiezo', 'comienzo'],
  ['empiezas', 'comienzas'],
  ['empieza', 'comienza'],
  ['empezamos', 'comenzamos'],
  ['empiezan', 'comienzan'],
  ['empecé', 'comencé'],
  ['terminar', 'acabar'],
  ['termino', 'acabo'],
  ['termina', 'acaba'],
  ['terminé', 'acabé'],
  ['responder', 'contestar'],
  ['respondo', 'contesto'],
  ['responde', 'contesta'],
  ['costar', 'valer'],
  ['cuesta', 'vale'],
  ['cuestan', 'valen'],
  ['entender', 'comprender'],
  ['escuchar', 'oír'],
  ['mirar', 'ver'],
  ['escuela', 'colegio'],
  ['piso', 'apartamento', 'departamento'],
  ['pisos', 'apartamentos', 'departamentos'],
  ['ordenador', 'computadora', 'computador'],
  ['ordenadores', 'computadoras', 'computadores'],
  ['coche', 'auto', 'carro'],
  ['coches', 'autos', 'carros'],
  ['autobús', 'bus', 'colectivo', 'guagua'],
  ['billete', 'boleto', 'pasaje'],
  ['billetes', 'boletos', 'pasajes'],
  ['zumo', 'jugo'],
  ['zumos', 'jugos'],
  ['patata', 'papa'],
  ['patatas', 'papas'],
  ['bocadillo', 'sándwich', 'torta'],
  ['médico', 'doctor'],
  ['médica', 'doctora'],
  ['profesor', 'maestro'],
  ['profesora', 'maestra'],
  ['marido', 'esposo'],
  ['mujer', 'esposa'],
  ['gafa', 'lente', 'anteojo'],
  ['gafas', 'lentes', 'anteojos'],
  ['bolígrafo', 'pluma', 'lapicero', 'esfero'],
  ['bolígrafos', 'plumas', 'lapiceros', 'esferos'],
  ['falda', 'pollera'],
  ['faldas', 'polleras'],
  ['jersey', 'suéter', 'chompa'],
  ['jerséis', 'suéteres'],
  ['chaqueta', 'campera', 'chamarra'],
  ['nevera', 'refrigerador', 'heladera'],
  ['dinero', 'plata'],
  ['bicicleta', 'bici'],
  ['foto', 'fotografía'],
  ['marrón', 'castaño'],
  ['todavía', 'aún'],
  ['saber', 'conocer'],
  ['listo', 'preparado'],
  ['lista', 'preparada'],
];

const SYNONYM_LOOKUP: Map<string, Set<string>> = (() => {
  const map = new Map<string, Set<string>>();
  for (const group of SPANISH_SYNONYM_GROUPS) {
    const lowerGroup = group.map((w) => w.trim().toLowerCase());
    for (const word of lowerGroup) {
      let existing = map.get(word);
      if (!existing) {
        existing = new Set<string>();
        map.set(word, existing);
      }
      for (const peer of lowerGroup) {
        existing.add(peer);
      }
    }
  }
  return map;
})();

export function getSpanishSynonyms(word: string): string[] {
  const key = word.trim().toLowerCase();
  const peers = SYNONYM_LOOKUP.get(key);
  return peers ? Array.from(peers).filter((w) => w !== key) : [];
}

export function getEnglishMeaningVariants(english: string): string[] {
  const cleaned = english.trim().toLowerCase();
  const variants = new Set<string>([cleaned]);
  const noParens = cleaned.replace(/\s*\([^)]*\)/g, '').trim();
  if (noParens) variants.add(noParens);

  const parts = noParens.split(/\s*\/\s*/).map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    variants.add(part);
    if (part.startsWith('to ')) {
      variants.add(part.slice(3).trim());
    } else if (!part.includes(' ') && part.length > 1) {
      variants.add(`to ${part}`);
    }
  }
  return Array.from(variants);
}

export function areVocabItemsEquivalent(a: VocabItem, b: VocabItem): boolean {
  if (a.id === b.id) return true;
  const aEs = a.headword.replace(/^(el|la|los|las|un|una)\s+/i, '').trim().toLowerCase();
  const bEs = b.headword.replace(/^(el|la|los|las|un|una)\s+/i, '').trim().toLowerCase();
  if (aEs === bEs) return true;
  if (getSpanishSynonyms(aEs).includes(bEs)) return true;

  const aEn = getEnglishMeaningVariants(a.english).map((s) => s.replace(/^to\s+/, ''));
  const bEn = new Set(getEnglishMeaningVariants(b.english).map((s) => s.replace(/^to\s+/, '')));
  return aEn.some((token) => token.length > 0 && bEn.has(token));
}

export function expandSuppressedVocabIds(seedIds: Iterable<string>): string[] {
  const expanded = new Set<string>(seedIds);
  if (expanded.size === 0) return [];
  const seeds = Array.from(expanded)
    .map((id) => VOCAB_BY_ID[id])
    .filter((item): item is VocabItem => Boolean(item));

  for (const seed of seeds) {
    for (const candidate of ALMANAC_CATALOG) {
      if (!expanded.has(candidate.id) && areVocabItemsEquivalent(seed, candidate)) {
        expanded.add(candidate.id);
      }
    }
  }
  return Array.from(expanded);
}

export function getTolerantSpanishAnswersForItem(item: VocabItem): string[] {
  const answers = new Set<string>();
  const cleanHead = item.headword.replace(/^(el|la|los|las|un|una)\s+/i, '').trim();
  answers.add(item.headword);
  answers.add(cleanHead);

  if (item.wordType === 'adjective' || item.wordType === 'noun') {
    for (const f of item.forms) {
      answers.add(f);
    }
  } else {
    // Also add extraForms on phrases/verbs if any (like nuestro/nuestra, mucho/mucha, etc.)
    for (const f of item.forms) {
      if (item.wordType !== 'verb' || f === item.headword.toLowerCase()) {
        answers.add(f);
      }
    }
  }

  for (const ans of Array.from(answers)) {
    for (const syn of getSpanishSynonyms(ans)) {
      answers.add(syn);
      const synItem = findVocabItemForToken(syn);
      if (synItem && (synItem.wordType === 'adjective' || synItem.wordType === 'noun')) {
        for (const sf of synItem.forms) answers.add(sf);
      }
    }
  }

  return Array.from(answers);
}

