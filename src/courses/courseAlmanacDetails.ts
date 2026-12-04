import { DOMAIN_LABELS } from '../data/vocabCatalog';
import { AlmanacSentenceExample, AlmanacVerbTable } from '../data/almanacVerbData';
import type { AlmanacFormEntry, AlmanacWordDetails } from '../data/almanacDetails';
import { VocabItem } from '../types/game';
import { DE_VERBS, DeVerbEntry } from './de/deVocabData';

const DE_VERB_BY_ID = new Map<string, DeVerbEntry>(DE_VERBS.map((v) => [v.id, v]));

function buildGermanVerbTable(v: DeVerbEntry): AlmanacVerbTable {
  const aux = v.perfektAux === 'sein' ? 'ist' : 'hat';
  return {
    patternLabel: v.separablePrefix
      ? `Separable verb (${v.separablePrefix}-)`
      : `Perfekt with ${v.perfektAux}`,
    gerund: v.infinitive,
    participle: `${aux} ${v.participle}`,
    rows: [
      { person: 'ich (I)', present: v.present.ich, preterite: v.prateritum },
      { person: 'du (you)', present: v.present.du },
      { person: 'er / sie / es', present: v.present.er, preterite: v.prateritum },
      { person: 'wir (we)', present: v.present.wir },
      { person: 'ihr (you pl.)', present: v.present.ihr },
      { person: 'sie / Sie', present: v.present.sie },
    ],
  };
}

export function buildNonSpanishWordDetails(
  item: VocabItem,
  courseId: 'de' | 'ja'
): AlmanacWordDetails {
  const forms: AlmanacFormEntry[] = [
    {
      label: 'Part of Speech',
      value: item.partOfSpeechLabel,
      note: DOMAIN_LABELS[item.domain],
    },
  ];

  const uniqueForms = Array.from(
    new Set((item.forms || []).map((f) => f.trim()).filter(Boolean))
  ).filter((f) => f.toLowerCase() !== item.headword.trim().toLowerCase());

  let usageTip = `Used in ${DOMAIN_LABELS[item.domain]} (${item.partOfSpeechLabel}).`;
  let verbTable: AlmanacVerbTable | undefined;

  if (courseId === 'de') {
    const artMatch = item.headword.match(/^(der|die|das)\s+/i);
    if (artMatch) {
      const art = artMatch[1].toLowerCase();
      const genderLabel =
        art === 'der'
          ? 'der (Masculine)'
          : art === 'die'
          ? 'die (Feminine / Plural)'
          : 'das (Neuter)';
      forms.push({ label: 'Article / Gender', value: genderLabel });
      usageTip = `German nouns are always capitalized. Memorize "${art}" together with "${item.headword.replace(/^(der|die|das)\s+/i, '')}" to master cases (Nominative, Accusative, Dative).`;
    } else if (item.wordType === 'verb') {
      const deVerb = DE_VERB_BY_ID.get(item.id);
      if (deVerb) {
        verbTable = buildGermanVerbTable(deVerb);
        forms.push({ label: 'Präteritum', value: deVerb.prateritum });
        forms.push({
          label: 'Perfekt',
          value: `${deVerb.perfektAux} + ${deVerb.participle}`,
        });
      }
      usageTip = `German verbs conjugate to match the subject (ich -e, du -st, er/sie/es -t, wir/sie -en) and sit in position 2 (V2) in main clauses.`;
    } else if (item.wordType === 'adjective') {
      usageTip = `Predicative German adjectives stay unchanged after "sein" ("Der Kaffee ist ${item.headword}"), and take gender/case endings before nouns.`;
    }
    for (const f of uniqueForms.slice(0, 4)) {
      forms.push({ label: 'Form / Variant', value: f });
    }
  } else {
    const kanaRe = /[\u3040-\u30ff]/;
    const kanjiRe = /[\u3400-\u9fff]/;
    for (const f of uniqueForms.slice(0, 4)) {
      let label = 'Variant';
      if (/^[a-zA-Z0-9\s'’\-!?.,]+$/.test(f)) {
        label = 'Romaji Reading';
      } else if (kanaRe.test(f) && !kanjiRe.test(f)) {
        label = 'Kana Reading';
      }
      forms.push({ label, value: f });
    }
    if (item.wordType === 'verb') {
      usageTip = `Japanese verbs go at the end of the sentence. Use polite ～ます / ～ません forms with guests in the café!`;
    } else if (item.wordType === 'adjective') {
      usageTip = `Japanese adjectives come directly before the noun they describe (い-adjectives keep い; な-adjectives link with な before a noun).`;
    } else if (item.wordType === 'noun') {
      usageTip = `Japanese nouns do not change for plural or gender — pair "${item.headword}" with particles like は, が, を, に, or で. Romaji, kana, and kanji are all accepted!`;
    } else {
      usageTip = `Used in ${DOMAIN_LABELS[item.domain]} (${item.partOfSpeechLabel}). Romaji, hiragana, katakana, and kanji are all accepted.`;
    }
  }

  const sentences: AlmanacSentenceExample[] = [];
  if (item.exampleEs && item.exampleEn) {
    sentences.push({ es: item.exampleEs, en: item.exampleEn });
  }

  return {
    forms,
    verbTable,
    sentences,
    synonyms: [],
    usageTip,
  };
}
