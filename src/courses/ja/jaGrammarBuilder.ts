import {
  InputMode,
  PracticeFilterMode,
  TicketQuestion,
  WordSrsRecord,
} from '../../types/game';
import { pickRandom, shuffleArray } from '../../engine/spanishHelpers';
import { applyPracticeFilterTransform } from '../../engine/practiceModeTransforms';
import { TableGenerationContext } from '../../engine/shiftSession';
import {
  dedupeChoices,
  extractCourseFeaturedWordIds,
  resolveCourseTableLabel,
  segmentJapaneseSentence,
  selectDueCourseVocab,
} from '../courseSessionHelpers';
import { JA_STEPS } from './jaCurriculum';
import { JA_GRAMMAR_TEMPLATES } from './jaGrammarTemplates';
import {
  JA_ALMANAC_CATALOG,
  JA_VOCAB_ENTRIES,
  formatJaDisplay,
} from './jaVocabData';
import { unlockedJaEntries } from './jaVocabFrames';

function makeQId(prefix: string): string {
  return `ja_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function pickMode(allowed: InputMode[], filterMode: PracticeFilterMode): InputMode {
  if (filterMode === 'WRITING_CLOZE' || filterMode === 'FILL_BLANKS') {
    return allowed.includes('CLOZE') ? 'CLOZE' : allowed[0];
  }
  if (filterMode === 'WORD_BANK') {
    return allowed.includes('SCRAMBLE') ? 'SCRAMBLE' : allowed[0];
  }
  if (filterMode === 'CHOICE_ONLY') {
    if (allowed.includes('FOUR_CHOICE')) return 'FOUR_CHOICE';
    if (allowed.includes('BINARY_TOGGLE')) return 'BINARY_TOGGLE';
  }
  return pickRandom(allowed);
}

export function buildJaMessageCloze(
  shiftNumber: number,
  tableCtx?: TableGenerationContext
): TicketQuestion {
  const nouns = unlockedJaEntries(shiftNumber).filter((e) => e.kind === 'noun');
  const n1 = pickRandom(nouns.length > 0 ? nouns : JA_VOCAB_ENTRIES);
  const n2 = pickRandom(nouns.filter((x) => x.id !== n1.id)) || n1;
  const tableLabel = resolveCourseTableLabel('テーブル', tableCtx, 4);
  const isTour2 = shiftNumber > 192;

  if (isTour2) {
    if (Math.random() < 0.5) {
      return {
        id: makeQId('msg_t2a'),
        stepId: 40,
        stepTitle: 'Japanese Café Note (N3–N2)',
        inputMode: 'MESSAGE_CLOZE',
        tableLabel,
        dishName: 'メモ',
        englishPrompt: `Complete the note: "This ${n1.english} is delicious, so I recommend ${n2.english}."`,
        spanishPrompt: `この${n1.kanji}[1]おいしい[2]、${n2.kanji}[3]勧めます。`,
        correctAnswer: `は | ので | を`,
        messageSegments: [`この${n1.kanji}`, 'おいしい', `、${n2.kanji}`, '勧めます。'],
        messageBlanks: [
          { id: 'ja_b1', explanation: 'topic (wa)', correctAnswer: 'は', choices: shuffleArray(['は', 'を', 'に', 'で']) },
          { id: 'ja_b2', explanation: 'because (softer)', correctAnswer: 'ので', choices: shuffleArray(['ので', 'のに', 'けど', 'ながら']) },
          { id: 'ja_b3', explanation: 'object (o)', correctAnswer: 'を', choices: shuffleArray(['を', 'が', 'に', 'へ']) },
        ],
        explanation: `Topic は + softer reason ので + direct object を.`,
        featuredWordIds: [n1.id, n2.id],
        conceptKey: `ja_msg_t2a|${n1.id}|${n2.id}`,
      };
    }
    return {
      id: makeQId('msg_t2b'),
      stepId: 35,
      stepTitle: 'Japanese Guest Request (N3–N2)',
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: 'リクエスト',
      englishPrompt: `Complete the note: "I would like ${n1.english} at this table, and ${n2.english} too."`,
      spanishPrompt: `この席[1]${n1.kanji}[2]お願いします。${n2.kanji}[3]ください。`,
      correctAnswer: `で | を | も`,
      messageSegments: ['この席', `${n1.kanji}`, `お願いします。${n2.kanji}`, 'ください。'],
      messageBlanks: [
        { id: 'ja_b6', explanation: 'at location (de)', correctAnswer: 'で', choices: shuffleArray(['で', 'に', 'は', 'を']) },
        { id: 'ja_b7', explanation: 'object (o)', correctAnswer: 'を', choices: shuffleArray(['を', 'が', 'の', 'へ']) },
        { id: 'ja_b8', explanation: 'also / too (mo)', correctAnswer: 'も', choices: shuffleArray(['も', 'は', 'に', 'で']) },
      ],
      explanation: `Location of action で + direct object を + inclusive も ("also").`,
      featuredWordIds: [n1.id, n2.id],
      conceptKey: `ja_msg_t2b|${n1.id}|${n2.id}`,
    };
  }

  // World 1 beginner-safe note (only は + の + です; を unlocks in World 2 / Shift 17+)
  if (shiftNumber < 17) {
    return {
      id: makeQId('msg_w1'),
      stepId: 1,
      stepTitle: 'Japanese Café Note',
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: '注文メモ',
      englishPrompt: `Complete the note: "This is my ${n1.english}. That is ${n2.english}."`,
      spanishPrompt: `これ[1]わたし[2]${n1.kanji}です。それは${n2.kanji}です。`,
      correctAnswer: `は | の`,
      messageSegments: ['これ', 'わたし', `${n1.kanji}です。それは${n2.kanji}です。`],
      messageBlanks: [
        { id: 'ja_w1a', explanation: 'topic particle (wa)', correctAnswer: 'は', choices: shuffleArray(['は', 'の', 'か']) },
        { id: 'ja_w1b', explanation: 'possessive (no)', correctAnswer: 'の', choices: shuffleArray(['の', 'は', 'か']) },
      ],
      explanation: `これは (topic は) + わたしの${n1.kanji} (possessive の).`,
      featuredWordIds: [n1.id, n2.id],
      conceptKey: `ja_msg_w1|${n1.id}|${n2.id}`,
    };
  }

  if (Math.random() < 0.5) {
    return {
      id: makeQId('msg_t1a'),
      stepId: 1,
      stepTitle: 'Japanese Order Note',
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: '注文メモ',
      englishPrompt: `Complete the guest note: "This is ${n1.english}. Please give me ${n2.english}."`,
      spanishPrompt: `これ[1]${n1.kanji}です。${n2.kanji}[2]ください。`,
      correctAnswer: `は | を`,
      messageSegments: ['これ', `${n1.kanji}です。${n2.kanji}`, 'ください。'],
      messageBlanks: [
        { id: 'ja_b4', explanation: 'topic particle (wa)', correctAnswer: 'は', choices: shuffleArray(['は', 'を', 'の']) },
        { id: 'ja_b5', explanation: 'object particle (o)', correctAnswer: 'を', choices: shuffleArray(['を', 'は', 'に']) },
      ],
      explanation: `これは${n1.kanji}です (topic は) + ${n2.kanji}をください (object を).`,
      featuredWordIds: [n1.id, n2.id],
      conceptKey: `ja_msg_t1a|${n1.id}|${n2.id}`,
    };
  }

  return {
    id: makeQId('msg_t1b'),
    stepId: 3,
    stepTitle: 'Japanese Table Note',
    inputMode: 'MESSAGE_CLOZE',
    tableLabel,
    dishName: 'テーブルメモ',
    englishPrompt: `Complete the note: "My ${n1.english} and ${n2.english}, please."`,
    spanishPrompt: `わたし[1]${n1.kanji}[2]${n2.kanji}をください。`,
    correctAnswer: `の | と`,
    messageSegments: ['わたし', `${n1.kanji}`, `${n2.kanji}をください。`],
    messageBlanks: [
      { id: 'ja_b9', explanation: 'possessive (no)', correctAnswer: 'の', choices: shuffleArray(['の', 'は', 'を']) },
      { id: 'ja_b10', explanation: 'and (to)', correctAnswer: 'と', choices: shuffleArray(['と', 'に', 'で']) },
    ],
    explanation: `わたしの${n1.kanji} (possessive の) + ${n1.kanji}と${n2.kanji} ("and" と).`,
    featuredWordIds: [n1.id, n2.id],
    conceptKey: `ja_msg_t1b|${n1.id}|${n2.id}`,
  };
}

export function buildJaStepTicketCore(
  stepId: number,
  filterMode: PracticeFilterMode,
  levelNumber: number,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const step = JA_STEPS.find((s) => s.stepNumber === stepId) || JA_STEPS[0];
  const stepTitle = `Step ${step.stepNumber}: ${step.title}`;
  const pool = unlockedJaEntries(levelNumber);
  const nouns = pool.filter((e) => e.kind === 'noun');
  const n = selectDueCourseVocab(
    nouns.length > 0 ? nouns : pool,
    wordSrsById,
    [],
    undefined,
    levelNumber
  );
  const tableLabel = resolveCourseTableLabel('テーブル', tableCtx, (stepId % 8) + 1);

  const finalize = (q: TicketQuestion): TicketQuestion => {
    if (filterMode === 'WRITING_CLOZE' && q.inputMode === 'CLOZE') return q;
    return applyPracticeFilterTransform(q, filterMode);
  };

  if (stepId === 1) {
    const mode = pickMode(['BINARY_TOGGLE', 'SCRAMBLE', 'CLOZE'], filterMode);
    if (mode === 'SCRAMBLE') {
      const tokens = ['これ', 'は', n.kanji, 'です'];
      return finalize({
        id: makeQId('s1_scr'),
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName: n.english,
        englishPrompt: `Build the Japanese sentence: "This is ${n.english}."`,
        spanishPrompt: `This is ${n.english}.`,
        scrambleTokens: shuffleArray([...tokens, 'を']),
        correctAnswer: tokens.join(''),
        acceptedAlternatives: [tokens.join(' '), `korewa${n.romaji}desu`],
        explanation: `これは${n.kanji}です (kore wa ${n.romaji} desu).`,
        featuredWordIds: [n.id],
        conceptKey: `ja_s1|${n.id}|scr`,
      });
    }
    return finalize({
      id: makeQId('s1'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `Choose the topic particle: "This is ${n.english}."`,
      spanishPrompt: `これ ___ ${formatJaDisplay(n)}です。`,
      choices: mode === 'BINARY_TOGGLE' ? ['は', 'を'] : undefined,
      correctAnswer: 'は',
      acceptedAlternatives: ['wa', 'ha'],
      explanation: `は (pronounced "wa") marks the topic of the sentence.`,
      featuredWordIds: [n.id],
      conceptKey: `ja_s1|${n.id}|${mode}`,
    });
  }

  if (stepId === 2) {
    const opts = [
      { en: 'this (near me)', ja: 'これ', rom: 'kore' },
      { en: 'that (near you)', ja: 'それ', rom: 'sore' },
      { en: 'that over there', ja: 'あれ', rom: 'are' },
    ];
    const p = pickRandom(opts);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId('s2'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: p.en,
      englishPrompt: `How do you say "${p.en}" in Japanese?`,
      spanishPrompt: `___は${formatJaDisplay(n)}です。`,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(['これ', 'それ', 'あれ', 'どれ']) : undefined,
      correctAnswer: p.ja,
      acceptedAlternatives: [p.rom],
      explanation: `これ (kore: this), それ (sore: that near you), あれ (are: that over there).`,
      featuredWordIds: [n.id],
      conceptKey: `ja_s2|${p.ja}`,
    });
  }

  if (stepId === 3) {
    const mode = pickMode(['BINARY_TOGGLE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId('s3'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `Link the two nouns: "my ${n.english}".`,
      spanishPrompt: `わたし ___ ${formatJaDisplay(n)}`,
      choices: mode === 'BINARY_TOGGLE' ? ['の', 'を'] : undefined,
      correctAnswer: 'の',
      acceptedAlternatives: ['no'],
      explanation: `Use の (no) to connect two nouns: わたしの${n.kanji} (watashi no ${n.romaji}).`,
      featuredWordIds: [n.id],
      conceptKey: `ja_s3|${n.id}`,
    });
  }

  if (stepId === 5) {
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId('s5'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `Mark the direct object: "Please give me ${n.english}."`,
      spanishPrompt: `${formatJaDisplay(n)} ___ ください。`,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(['を', 'は', 'に', 'で']) : undefined,
      correctAnswer: 'を',
      acceptedAlternatives: ['o', 'wo'],
      explanation: `を (o) marks the direct object of an action or request.`,
      featuredWordIds: [n.id],
      conceptKey: `ja_s5|${n.id}`,
    });
  }

  if (stepId === 6) {
    const isLiving = n.domain === 'family' || n.id === 'ja_n_inu' || n.id === 'ja_n_neko';
    const ans = isLiving ? 'います' : 'あります';
    const rom = isLiving ? 'imasu' : 'arimasu';
    const mode = pickMode(['BINARY_TOGGLE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId('s6'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `There is a ${n.english}. (Choose あります for things or います for living beings)`,
      spanishPrompt: `${formatJaDisplay(n)}が ___。`,
      choices: mode === 'BINARY_TOGGLE' ? ['あります', 'います'] : undefined,
      correctAnswer: ans,
      acceptedAlternatives: [rom],
      explanation: `Use あります (arimasu) for non-living things and います (imasu) for people/animals.`,
      featuredWordIds: [n.id],
      conceptKey: `ja_s6|${n.id}`,
    });
  }

  if (stepId === 7) {
    const prompts = [
      { en: 'I wake up AT 8 o’clock.', ja: '八時 ___ 起きます。', ans: 'に', rom: 'ni' },
      { en: 'I eat AT the café (action location).', ja: 'カフェ ___ 食べます。', ans: 'で', rom: 'de' },
      { en: 'I work AT the shop.', ja: '店 ___ 働きます。', ans: 'で', rom: 'de' },
    ];
    const p = pickRandom(prompts);
    const full = p.ja.replace(' ___ ', p.ans);
    const mode = pickMode(['BINARY_TOGGLE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId('s7'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: 'に / で',
      englishPrompt: p.en,
      spanishPrompt: p.ja,
      choices: mode === 'BINARY_TOGGLE' ? ['に', 'で'] : undefined,
      correctAnswer: p.ans,
      acceptedAlternatives: [p.rom],
      explanation: `に (ni) marks specific time/destination; で (de) marks where an action takes place.`,
      featuredWordIds: extractCourseFeaturedWordIds(full, JA_ALMANAC_CATALOG, levelNumber),
      conceptKey: `ja_s7|${p.ans}|${p.ja.slice(0, 2)}`,
    });
  }

  // Curated grammar-accurate templates covering all remaining steps (4, 8–48)
  const templateList = JA_GRAMMAR_TEMPLATES[stepId];
  if (templateList && templateList.length > 0) {
    const idx = Math.floor(Math.random() * templateList.length);
    const item = templateList[idx];
    const fullSentence = item.prompt.replace('___', item.answer);
    const cleanFull = fullSentence.replace(/[。？！?!]+$/g, '');
    const chunks = segmentJapaneseSentence(cleanFull);
    const featured = extractCourseFeaturedWordIds(fullSentence, JA_ALMANAC_CATALOG, levelNumber);
    const allowed: InputMode[] =
      chunks.length >= 3 ? ['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE'] : ['FOUR_CHOICE', 'CLOZE'];
    const mode = pickMode(allowed, filterMode);

    if (mode === 'SCRAMBLE' && chunks.length >= 3) {
      return finalize({
        id: makeQId(`s${stepId}_tscr`),
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName: step.shortTag,
        englishPrompt: `Assemble the Japanese sentence (${step.shortTag}):`,
        spanishPrompt: item.en,
        scrambleTokens: shuffleArray([...chunks]),
        correctAnswer: cleanFull,
        acceptedAlternatives: [fullSentence, chunks.join(' ')],
        explanation: `${item.explanation} Full sentence: ${fullSentence}`,
        featuredWordIds: featured,
        conceptKey: `ja_s${stepId}|t${idx}|scr`,
      });
    }

    return finalize({
      id: makeQId(`s${stepId}_t${idx}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: step.shortTag,
      englishPrompt: `${item.en} (${step.shortTag})`,
      spanishPrompt: item.prompt,
      choices:
        mode === 'FOUR_CHOICE'
          ? dedupeChoices(item.answer, item.distractors)
          : undefined,
      correctAnswer: item.answer,
      acceptedAlternatives: item.accepted,
      explanation: `${item.explanation} Full sentence: ${fullSentence}`,
      featuredWordIds: featured,
      conceptKey: `ja_s${stepId}|t${idx}|${mode}`,
    });
  }

  // Defensive fallback
  const ex = step.examples[0] || { es: 'これはコーヒーです。', en: 'This is coffee.' };
  const cleanEs = ex.es.replace(/[。？！?!]+$/g, '');
  const chunks = segmentJapaneseSentence(cleanEs);
  return finalize({
    id: makeQId(`s${stepId}_fb`),
    stepId,
    stepTitle,
    inputMode: 'SCRAMBLE',
    tableLabel,
    dishName: step.shortTag,
    englishPrompt: `Assemble the Japanese sentence (${step.shortTag}):`,
    spanishPrompt: ex.en,
    scrambleTokens: shuffleArray([...chunks]),
    correctAnswer: cleanEs,
    acceptedAlternatives: [ex.es, chunks.join(' ')],
    explanation: `${step.grammarRule} Example: ${ex.es}`,
    featuredWordIds: extractCourseFeaturedWordIds(ex.es, JA_ALMANAC_CATALOG, levelNumber),
    conceptKey: `ja_s${stepId}|fb`,
  });
}
