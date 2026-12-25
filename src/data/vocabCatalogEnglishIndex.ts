import { VocabItem } from '../types/game';
import {
  ALL_NOUNS,
  ALL_VERBS,
  cleanVocabToken,
  getAlmanacCatalog,
} from './vocabCatalogData';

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

let cachedEnglishIndex: {
  singleMap: Map<string, VocabItem>;
  phrases: Array<{ phrase: string; item: VocabItem }>;
} | null = null;

function getEnglishVocabIndex(): {
  singleMap: Map<string, VocabItem>;
  phrases: Array<{ phrase: string; item: VocabItem }>;
} {
  if (cachedEnglishIndex) return cachedEnglishIndex;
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
    const token = cleanVocabToken(cleaned);
    if (!token || token.length <= 1 || ENGLISH_HINT_STOPWORDS.has(token)) return;
    if (!singleMap.has(token)) {
      singleMap.set(token, item);
    }
  };

  // Prefer earlier-shift items and concrete lexical entries before general phrases
  const sorted = getAlmanacCatalog().slice().sort((a, b) => {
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
          v_interesar: ['interest', 'interests', 'interested', 'interesting'],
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

  cachedEnglishIndex = { singleMap, phrases };
  return cachedEnglishIndex;
}

export function findVocabItemForEnglishToken(token: string): VocabItem | undefined {
  const cleaned = cleanVocabToken(token);
  if (!cleaned || ENGLISH_HINT_STOPWORDS.has(cleaned)) return undefined;
  return getEnglishVocabIndex().singleMap.get(cleaned);
}

export function getEnglishMultiwordPhrases(): Array<{ phrase: string; item: VocabItem }> {
  return getEnglishVocabIndex().phrases;
}

export function getEnglishMeaningVariants(english: string): string[] {
  const cleaned = english.trim().toLowerCase();
  const variants = new Set<string>([cleaned]);
  const noBrackets = cleaned
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .trim();
  if (noBrackets) variants.add(noBrackets);

  const parts = noBrackets.split(/\s*\/\s*/).map((p) => p.trim()).filter(Boolean);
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
