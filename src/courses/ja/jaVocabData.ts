import { VocabDomain, VocabItem } from '../../types/game';
import { getWorldForLevel } from '../../data/curriculum/worldScale';
import { computeRealLifeWordShifts, ResortableWord } from '../../engine/curriculum/wordFrequencyResort';
import { JA_PRIORITY_BY_HEADWORD, JA_PRIORITY_BY_ID } from '../../engine/curriculum/jaCorePriority';
import { JA_LEVELS } from './jaCurriculum';
import {
  JaVocabEntry,
  JaWordKind,
  expandJaVocabTuples,
} from './vocab/helpers';
import { JA_CORE_EVERYDAY_TUPLES } from './vocab/jaCoreEverydayAdditions';
import { JA_VOCAB_W01_04 } from './vocab/w01_04';
import { JA_VOCAB_W05_08 } from './vocab/w05_08';
import { JA_VOCAB_W09_12 } from './vocab/w09_12';

export type { JaWordKind, JaVocabEntry };

const RAW_JA_ENTRIES: JaVocabEntry[] = [
  ...expandJaVocabTuples(JA_CORE_EVERYDAY_TUPLES),
  ...expandJaVocabTuples(JA_VOCAB_W01_04),
  ...expandJaVocabTuples(JA_VOCAB_W05_08),
  ...expandJaVocabTuples(JA_VOCAB_W09_12),
];

const JA_RESORT_INPUT: ResortableWord[] = RAW_JA_ENTRIES.map((e) => ({
  id: e.id,
  headword: e.kanji,
  english: e.english,
  wordType:
    e.kind === 'noun'
      ? 'noun'
      : e.kind === 'i_adj' || e.kind === 'na_adj'
      ? 'adjective'
      : e.kind === 'phrase'
      ? 'phrase'
      : 'verb',
  domain: e.domain,
  originalShift: e.unlockShift,
  originalWorld: e.world,
}));

const JA_RESORT_MAP = computeRealLifeWordShifts(JA_RESORT_INPUT, {
  levels: JA_LEVELS,
  byId: JA_PRIORITY_BY_ID,
  byHeadword: JA_PRIORITY_BY_HEADWORD,
  getShiftTargetCount: (_levelNumber, tour, world) => {
    if (tour === 1 && world === 1) return 10;
    if (tour === 1 && world <= 3) return 12;
    if (tour === 1) return 12;
    return 14;
  },
  getShiftMaxCount: (_levelNumber, tour, world) => {
    if (tour === 1 && world === 1) return 10;
    if (tour === 1 && world <= 3) return 12;
    return 16;
  },
  minPerVocabShift: 8,
});

export const JA_VOCAB_ENTRIES: JaVocabEntry[] = RAW_JA_ENTRIES.map((e) => {
  const mapped = JA_RESORT_MAP.get(e.id);
  if (!mapped) return { ...e, world: getWorldForLevel(e.unlockShift) };
  return { ...e, unlockShift: mapped.unlockShift, world: mapped.world };
});

export function formatJaDisplay(entry: JaVocabEntry): string {
  return entry.kanji === entry.kana ? entry.kanji : `${entry.kanji} (${entry.kana})`;
}

const U_VERB_MASU_STEM: Record<string, string> = {
  う: 'い',
  く: 'き',
  ぐ: 'ぎ',
  す: 'し',
  つ: 'ち',
  ぬ: 'に',
  ぶ: 'び',
  む: 'み',
  る: 'り',
};

const SPECIAL_POLITE_U_VERBS: Record<string, string> = {
  いらっしゃる: 'いらっしゃいます',
  くださる: 'くださいます',
  おっしゃる: 'おっしゃいます',
  なさる: 'なさいます',
  ござる: 'ございます',
};

function toPoliteMasu(kanji: string, kind: JaWordKind): string {
  if (kind === 'irr_verb') {
    if (kanji.endsWith('する')) return `${kanji.slice(0, -2)}します`;
    if (kanji.endsWith('来る')) return `${kanji.slice(0, -2)}来ます`;
    if (kanji.endsWith('くる')) return `${kanji.slice(0, -2)}きます`;
    return `${kanji}ます`;
  }
  if (kind === 'ru_verb') {
    return kanji.endsWith('る') ? `${kanji.slice(0, -1)}ます` : `${kanji}ます`;
  }
  if (kind === 'u_verb') {
    if (SPECIAL_POLITE_U_VERBS[kanji]) return SPECIAL_POLITE_U_VERBS[kanji];
    const last = kanji.slice(-1);
    const stemChar = U_VERB_MASU_STEM[last];
    if (stemChar) return `${kanji.slice(0, -1)}${stemChar}ます`;
  }
  return kanji;
}

function primaryEnglishGloss(english: string): string {
  return english.split('/')[0].trim();
}

function buildJaExample(entry: JaVocabEntry): { ja: string; en: string } {
  if (entry.exampleJa && entry.exampleEn) {
    return { ja: entry.exampleJa, en: entry.exampleEn };
  }

  const gloss = primaryEnglishGloss(entry.english);
  const word = entry.kanji;

  if (entry.kind === 'i_adj') {
    return {
      ja: `とても${word}ですね。`,
      en: `It is very ${gloss}, isn't it?`,
    };
  }

  if (entry.kind === 'na_adj') {
    return {
      ja: `とても${word}ですね。`,
      en: `It is very ${gloss}, isn't it?`,
    };
  }

  if (
    entry.kind === 'u_verb' ||
    entry.kind === 'ru_verb' ||
    entry.kind === 'irr_verb'
  ) {
    const polite = toPoliteMasu(word, entry.kind);
    return {
      ja: `よく${polite}。`,
      en: `I often ${gloss}.`,
    };
  }

  if (entry.kind === 'phrase') {
    return {
      ja: `${word}。`,
      en: `${entry.english} (${entry.romaji}).`,
    };
  }

  // Noun examples tailored by VocabDomain
  const domainTemplates: Record<VocabDomain, { ja: string; en: string }> = {
    food_drink: {
      ja: `この${word}がおすすめです。`,
      en: `This ${gloss} is recommended.`,
    },
    family: {
      ja: `${word}の話をしました。`,
      en: `We talked about ${gloss}.`,
    },
    home: {
      ja: `${word}をきれいにします。`,
      en: `I keep the ${gloss} tidy.`,
    },
    numbers_time: {
      ja: `${word}を確認しましょう。`,
      en: `Let's check the ${gloss}.`,
    },
    shopping: {
      ja: `${word}を見ています。`,
      en: `I am looking at the ${gloss}.`,
    },
    travel: {
      ja: `${word}について調べました。`,
      en: `I looked up information about ${gloss}.`,
    },
    weather: {
      ja: `今日は${word}が気になります。`,
      en: `Today I am mindful of the ${gloss}.`,
    },
    health: {
      ja: `${word}を大切にしましょう。`,
      en: `Let's take good care of ${gloss}.`,
    },
    work_school: {
      ja: `${word}について話し合いました。`,
      en: `We discussed ${gloss}.`,
    },
    hobbies: {
      ja: `${word}に興味があります。`,
      en: `I am interested in ${gloss}.`,
    },
    greetings: {
      ja: `${word}を伝えました。`,
      en: `I conveyed ${gloss}.`,
    },
    connectors: {
      ja: `${word}を使って説明します。`,
      en: `I explain using ${gloss}.`,
    },
    grammar_words: {
      ja: `${word}を正しく使います。`,
      en: `I use ${gloss} accurately.`,
    },
  };

  return domainTemplates[entry.domain];
}

export const JA_ALMANAC_CATALOG: VocabItem[] = JA_VOCAB_ENTRIES.map((e): VocabItem => {
  const wordType =
    e.kind === 'noun'
      ? 'noun'
      : e.kind === 'i_adj' || e.kind === 'na_adj'
      ? 'adjective'
      : e.kind === 'phrase'
      ? 'phrase'
      : 'verb';
  const posLabel =
    e.kind === 'i_adj'
      ? 'い-adjective'
      : e.kind === 'na_adj'
      ? 'な-adjective'
      : e.kind === 'u_verb'
      ? 'u-verb (五段)'
      : e.kind === 'ru_verb'
      ? 'ru-verb (一段)'
      : e.kind === 'irr_verb'
      ? 'irregular verb'
      : e.kind;
  const example = buildJaExample(e);
  return {
    id: e.id,
    headword: e.kanji,
    english: `${e.english} [${e.romaji}]`,
    wordType,
    domain: e.domain,
    world: e.world,
    unlockShift: e.unlockShift,
    partOfSpeechLabel: `${posLabel} · ${e.kana}`,
    exampleEs: example.ja,
    exampleEn: example.en,
    forms: Array.from(
      new Set([
        e.kanji.toLowerCase(),
        e.kana.toLowerCase(),
        e.romaji.toLowerCase(),
      ])
    ),
  };
});

export const JA_VOCAB_BY_ID: Record<string, VocabItem> = Object.fromEntries(
  JA_ALMANAC_CATALOG.map((w) => [w.id, w])
);
