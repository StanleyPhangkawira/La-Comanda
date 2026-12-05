import {
  CustomerWeightTier,
  InputMode,
  LevelConfig,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  WordSrsRecord,
} from '../../types/game';
import { pickRandom, shuffleArray } from '../../engine/spanishHelpers';
import {
  ShiftSessionTracker,
  shouldServeMessageNote,
  TableGenerationContext,
} from '../../engine/shiftSession';
import { pickNonRepeatingQuestion } from '../../engine/questionGeneratorHelpers';
import {
  dedupeChoices,
  pickRecycledWrongQuestion,
  resolveCourseTableLabel,
  segmentJapaneseSentence,
  selectDueCourseVocab,
} from '../courseSessionHelpers';
import { getShowJaRomaji } from '../activeCourse';
import { JA_STEPS } from './jaCurriculum';
import {
  JA_ALMANAC_CATALOG,
  JA_VOCAB_ENTRIES,
  JaVocabEntry,
  formatJaDisplay,
} from './jaVocabData';

export { getJapaneseVisualGuideForShift } from './jaVisualGuide';

function makeQId(prefix: string): string {
  return `ja_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function unlockedEntries(maxShift: number): JaVocabEntry[] {
  const pool = JA_VOCAB_ENTRIES.filter((e) => e.unlockShift <= maxShift);
  return pool.length >= 6 ? pool : JA_VOCAB_ENTRIES.slice(0, 12);
}

function pickMode(allowed: InputMode[], filterMode: PracticeFilterMode): InputMode {
  if (filterMode === 'WRITING_CLOZE' && allowed.includes('CLOZE')) return 'CLOZE';
  if (filterMode === 'CHOICE_ONLY') {
    if (allowed.includes('FOUR_CHOICE')) return 'FOUR_CHOICE';
    if (allowed.includes('BINARY_TOGGLE')) return 'BINARY_TOGGLE';
  }
  return pickRandom(allowed);
}

export function buildJaVocabTicket(
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode,
  isSingleWord = false,
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>,
  titleOverride?: string
): TicketQuestion {
  const focusPool = focusShift
    ? JA_VOCAB_ENTRIES.filter((e) => e.unlockShift === focusShift)
    : [];
  const allUnlocked = unlockedEntries(maxShift);
  const selectionPool = focusPool.length > 0 ? focusPool : allUnlocked;
  const target = selectDueCourseVocab(selectionPool, wordSrsById, discoveredWordIds, tracker);
  const distractorPool = allUnlocked
    .filter((e) => e.id !== target.id && e.kanji !== target.kanji)
    .map((e) => formatJaDisplay(e));

  const displayTarget = formatJaDisplay(target);
  const tableLabel = resolveCourseTableLabel('テーブル', tableCtx, 1);
  const stepTitle = titleOverride || (isSingleWord ? 'Japanese Word Check' : 'Japanese Vocabulary');
  const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);

  if (mode === 'FOUR_CHOICE' && distractorPool.length >= 3) {
    return {
      id: makeQId('v4c'),
      stepId: 0,
      stepTitle,
      inputMode: 'FOUR_CHOICE',
      tableLabel,
      dishName: target.english,
      isWordTranslation: isSingleWord,
      englishPrompt: getShowJaRomaji()
        ? `Choose the Japanese for "${target.english}" (${target.romaji}).`
        : `Choose the Japanese for "${target.english}".`,
      spanishPrompt: isSingleWord ? `"${target.english}"` : `___、お願いします。`,
      choices: dedupeChoices(displayTarget, shuffleArray(distractorPool).slice(0, 6)),
      correctAnswer: displayTarget,
      acceptedAlternatives: [target.kanji, target.kana, target.romaji],
      explanation: `${displayTarget} [${target.romaji}] means "${target.english}".`,
      featuredWordIds: [target.id],
      conceptKey: `ja_vocab|${target.id}`,
    };
  }

  return {
    id: makeQId('vcloze'),
    stepId: 0,
    stepTitle,
    inputMode: 'CLOZE',
    tableLabel,
    dishName: target.english,
    isWordTranslation: isSingleWord,
    englishPrompt: `Type "${target.english}" in Japanese (romaji, kana, or kanji accepted).`,
    spanishPrompt: isSingleWord ? `___` : `___をください。`,
    correctAnswer: target.kanji,
    acceptedAlternatives: [target.kana, target.romaji, displayTarget],
    explanation: `${displayTarget} [${target.romaji}] means "${target.english}".`,
    featuredWordIds: [target.id],
    conceptKey: `ja_vocab|${target.id}`,
  };
}

export function buildJaMessageCloze(
  shiftNumber: number,
  tableCtx?: TableGenerationContext
): TicketQuestion {
  const nouns = unlockedEntries(shiftNumber).filter((e) => e.kind === 'noun');
  const n1 = pickRandom(nouns.length > 0 ? nouns : JA_VOCAB_ENTRIES);
  const n2 = pickRandom(nouns.filter((x) => x.id !== n1.id)) || n1;
  const tableLabel = resolveCourseTableLabel('テーブル', tableCtx, 4);
  const isTour2 = shiftNumber > 192;

  if (isTour2) {
    const variant = Math.random() < 0.5 ? 0 : 1;
    if (variant === 0) {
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

  const variant = Math.random() < 0.5 ? 0 : 1;
  if (variant === 0) {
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

function buildJaStepTicketCore(
  stepId: number,
  filterMode: PracticeFilterMode,
  levelNumber: number,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const step = JA_STEPS.find((s) => s.stepNumber === stepId) || JA_STEPS[0];
  const stepTitle = `Step ${step.stepNumber}: ${step.title}`;
  const pool = unlockedEntries(levelNumber);
  const nouns = pool.filter((e) => e.kind === 'noun');
  const n = selectDueCourseVocab(nouns.length > 0 ? nouns : pool, wordSrsById);
  const tableLabel = resolveCourseTableLabel('テーブル', tableCtx, (stepId % 8) + 1);

  if (stepId === 1) {
    const mode = pickMode(['BINARY_TOGGLE', 'SCRAMBLE', 'CLOZE'], filterMode);
    if (mode === 'SCRAMBLE') {
      const tokens = ['これ', 'は', n.kanji, 'です'];
      return {
        id: makeQId('s1_scr'),
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName: n.english,
        englishPrompt: getShowJaRomaji()
          ? `Build: "This is ${n.english}." (kore wa ${n.romaji} desu)`
          : `Build: "This is ${n.english}."`,
        spanishPrompt: `This is ${n.english}.`,
        scrambleTokens: shuffleArray([...tokens, 'を']),
        correctAnswer: tokens.join(''),
        acceptedAlternatives: [tokens.join(' '), `korewa${n.romaji}desu`],
        explanation: `これは${n.kanji}です (kore wa ${n.romaji} desu).`,
        featuredWordIds: [n.id],
        conceptKey: `ja_s1|${n.id}|scr`,
      };
    }
    return {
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
    };
  }

  if (stepId === 2) {
    const opts = [
      { en: 'this (near me)', ja: 'これ', rom: 'kore' },
      { en: 'that (near you)', ja: 'それ', rom: 'sore' },
      { en: 'that over there', ja: 'あれ', rom: 'are' },
    ];
    const p = pickRandom(opts);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return {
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
      explanation: `これ (this), それ (that near you), あれ (that over there).`,
      featuredWordIds: [n.id],
      conceptKey: `ja_s2|${p.ja}`,
    };
  }

  if (stepId === 3) {
    const mode = pickMode(['BINARY_TOGGLE', 'CLOZE'], filterMode);
    return {
      id: makeQId('s3'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: getShowJaRomaji()
        ? `Link the two nouns: "my ${n.english}" (watashi ___ ${n.romaji}).`
        : `Link the two nouns: "my ${n.english}".`,
      spanishPrompt: `わたし ___ ${formatJaDisplay(n)}`,
      choices: mode === 'BINARY_TOGGLE' ? ['の', 'を'] : undefined,
      correctAnswer: 'の',
      acceptedAlternatives: ['no'],
      explanation: `Use の (no) to connect two nouns: わたしの${n.kanji}.`,
      featuredWordIds: [n.id],
      conceptKey: `ja_s3|${n.id}`,
    };
  }

  if (stepId === 5) {
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return {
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
    };
  }

  if (stepId === 6) {
    const isLiving = n.domain === 'family' || n.id === 'ja_n_inu' || n.id === 'ja_n_neko';
    const ans = isLiving ? 'います' : 'あります';
    const rom = isLiving ? 'imasu' : 'arimasu';
    const mode = pickMode(['BINARY_TOGGLE', 'CLOZE'], filterMode);
    return {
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
      explanation: `Use あります for non-living things and います for people/animals.`,
      featuredWordIds: [n.id],
      conceptKey: `ja_s6|${n.id}`,
    };
  }

  if (stepId === 7) {
    const prompts = [
      { en: 'I wake up AT 8 o’clock.', ja: '八時 ___ 起きます。', ans: 'に', rom: 'ni' },
      { en: 'I eat AT the café (action location).', ja: 'カフェ ___ 食べます。', ans: 'で', rom: 'de' },
    ];
    const p = pickRandom(prompts);
    const mode = pickMode(['BINARY_TOGGLE', 'CLOZE'], filterMode);
    return {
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
      explanation: `に marks specific time/destination; で marks where an action takes place.`,
      featuredWordIds: [],
      conceptKey: `ja_s7|${p.ans}`,
    };
  }

  // General N5–N2 Step Builder: pick randomly across ALL step.examples & segment on particle/clause boundaries
  const examples =
    step.examples.length > 0
      ? step.examples
      : [{ es: 'これはコーヒーです。', en: 'This is coffee.' }];
  const exIdx = Math.floor(Math.random() * examples.length);
  const ex = examples[exIdx];
  const cleanEs = ex.es.replace(/[。？！?!]+$/g, '');
  const chunks = segmentJapaneseSentence(cleanEs);
  const targetIdx = Math.min(chunks.length - 1, Math.max(0, 1));
  const targetChunk = chunks[targetIdx] || cleanEs;
  const blankPrompt =
    chunks.length >= 2
      ? chunks.map((c, idx) => (idx === targetIdx ? '___' : c)).join('')
      : '___';

  const allowedModes: InputMode[] =
    chunks.length >= 3 ? ['SCRAMBLE', 'FOUR_CHOICE', 'CLOZE'] : ['FOUR_CHOICE', 'CLOZE'];
  const mode = pickMode(allowedModes, filterMode);

  if (mode === 'SCRAMBLE' && chunks.length >= 3) {
    return {
      id: makeQId(`s${stepId}_scr`),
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
      featuredWordIds: [],
      conceptKey: `ja_s${stepId}|ex${exIdx}|scr`,
    };
  }

  const distractorChunks = pool
    .map((e) => e.kanji)
    .concat(['です', 'ます', 'ません', 'ました', 'ください']);
  return {
    id: makeQId(`s${stepId}_${mode === 'FOUR_CHOICE' ? '4c' : 'clz'}`),
    stepId,
    stepTitle,
    inputMode: mode,
    tableLabel,
    dishName: step.shortTag,
    englishPrompt: `${ex.en} (${step.shortTag})`,
    spanishPrompt: blankPrompt,
    choices:
      mode === 'FOUR_CHOICE'
        ? dedupeChoices(targetChunk, shuffleArray(distractorChunks).slice(0, 6))
        : undefined,
    correctAnswer: targetChunk,
    acceptedAlternatives: [cleanEs],
    explanation: `${step.grammarRule} Full sentence: ${ex.es}`,
    featuredWordIds: [],
    conceptKey: `ja_s${stepId}|ex${exIdx}|${mode}`,
  };
}

export function generateJapaneseQuestionForStep(
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  levelNumber = 1,
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `ja_step_${stepId}`,
    () => {
      const question = buildJaStepTicketCore(stepId, filterMode, levelNumber, tableCtx, wordSrsById);
      return {
        question,
        frameId: `ja_s${stepId}_${question.inputMode}`,
        conceptId: question.featuredWordIds?.[0] || question.conceptKey,
      };
    },
    tracker
  );
}

export function buildJaTopicTicket(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `ja_topic_${topic.topicNumber}`,
    () => {
      const worldPool = JA_VOCAB_ENTRIES.filter((e) => e.world === topic.sector);
      const pool = worldPool.length >= 4 ? worldPool : JA_VOCAB_ENTRIES.slice(0, 24);
      const target = selectDueCourseVocab(pool, wordSrsById, discoveredWordIds, tracker);
      const displayTarget = formatJaDisplay(target);
      const distractors = pool.filter((e) => e.id !== target.id).map((e) => formatJaDisplay(e));
      const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
      const tableLabel = resolveCourseTableLabel('テーブル', tableCtx, 1);
      const question: TicketQuestion = {
        id: makeQId(`top${topic.topicNumber}`),
        stepId: 0,
        stepTitle: `${topic.title} (JA)`,
        inputMode: mode,
        tableLabel,
        dishName: target.english,
        isWordTranslation: true,
        englishPrompt:
          mode === 'FOUR_CHOICE'
            ? `Choose the Japanese for "${target.english}" (${topic.shortTag}).`
            : `Type the Japanese for "${target.english}" (${topic.shortTag}).`,
        spanishPrompt: mode === 'FOUR_CHOICE' ? `"${target.english}"` : `___`,
        choices: mode === 'FOUR_CHOICE' ? dedupeChoices(displayTarget, shuffleArray(distractors).slice(0, 6)) : undefined,
        correctAnswer: mode === 'FOUR_CHOICE' ? displayTarget : target.kanji,
        acceptedAlternatives: [target.kanji, target.kana, target.romaji, displayTarget],
        explanation: `${displayTarget} [${target.romaji}] = ${target.english}.`,
        featuredWordIds: [target.id],
        conceptKey: `ja_topic_${topic.topicNumber}|${target.id}`,
      };
      return { question, frameId: `ja_topic_${topic.topicNumber}`, conceptId: target.id };
    },
    tracker
  );
}

export function generateJapaneseQuestionForLevel(
  level: LevelConfig,
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  requestedWeight?: CustomerWeightTier,
  wrongQuestions: TicketQuestion[] = [],
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  if (requestedWeight === 1) {
    return pickNonRepeatingQuestion(
      `ja_w1_${level.levelNumber}`,
      () => {
        const question = buildJaVocabTicket(
          level.levelNumber,
          level.vocabFocusShift,
          filterMode,
          true,
          discoveredWordIds,
          tracker,
          tableCtx,
          wordSrsById
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }

  if (
    requestedWeight === 5 ||
    (requestedWeight === undefined && shouldServeMessageNote(level, tracker, tableCtx))
  ) {
    return pickNonRepeatingQuestion(
      `ja_msg_${level.levelNumber}`,
      () => {
        const question = buildJaMessageCloze(level.levelNumber, tableCtx);
        return { question, conceptId: question.conceptKey };
      },
      tracker
    );
  }

  if (level.type === 'Review') {
    if (wrongQuestions.length > 0 && Math.random() < 0.35) {
      const recycled = pickRecycledWrongQuestion(wrongQuestions, tracker, 'ja_retry');
      if (recycled) return recycled;
    }
    if (level.legacySteps.length > 0 && Math.random() < 0.4) {
      return generateJapaneseQuestionForStep(
        pickRandom(level.legacySteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return pickNonRepeatingQuestion(
      `ja_rev_${level.levelNumber}`,
      () => {
        const question = buildJaVocabTicket(
          level.levelNumber,
          null,
          filterMode,
          false,
          discoveredWordIds,
          tracker,
          tableCtx,
          wordSrsById,
          level.title.replace(/^Shift \d+\s*·\s*/i, '')
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }

  if (level.type === 'Message') {
    const chosenStep =
      level.primaryStep || (level.legacySteps.length > 0 ? pickRandom(level.legacySteps) : stepId || 1);
    return generateJapaneseQuestionForStep(chosenStep, filterMode, level.levelNumber, tracker, tableCtx, wordSrsById);
  }

  if (level.type === 'Boss' || level.type === 'Rush') {
    if (wrongQuestions.length > 0 && Math.random() < 0.25) {
      const recycled = pickRecycledWrongQuestion(wrongQuestions, tracker, 'ja_boss_retry');
      if (recycled) return recycled;
    }
    const worldSteps =
      level.legacySteps.length > 0
        ? level.legacySteps
        : JA_STEPS.filter((s) => s.sector === level.sector).map((s) => s.stepNumber);
    if (worldSteps.length > 0 && Math.random() < 0.65) {
      return generateJapaneseQuestionForStep(
        pickRandom(worldSteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return pickNonRepeatingQuestion(
      `ja_boss_${level.levelNumber}`,
      () => {
        const question = buildJaVocabTicket(
          level.levelNumber,
          null,
          filterMode,
          false,
          discoveredWordIds,
          tracker,
          tableCtx,
          wordSrsById,
          level.title.replace(/^Shift \d+\s*·\s*/i, '')
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }

  if (level.type === 'Vocab') {
    if (level.legacySteps.length > 0 && Math.random() < 0.32) {
      return generateJapaneseQuestionForStep(
        pickRandom(level.legacySteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return pickNonRepeatingQuestion(
      `ja_voc_${level.levelNumber}`,
      () => {
        const question = buildJaVocabTicket(
          level.levelNumber,
          level.vocabFocusShift ?? level.levelNumber,
          filterMode,
          false,
          discoveredWordIds,
          tracker,
          tableCtx,
          wordSrsById,
          level.title.replace(/^Shift \d+\s*·\s*/i, '')
        );
        return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
      },
      tracker
    );
  }

  if (level.vocabFocusShift && Math.random() < 0.25) {
    const focusWords = JA_ALMANAC_CATALOG.filter((w) => w.unlockShift === level.vocabFocusShift);
    if (focusWords.some((w) => !discoveredWordIds.includes(w.id))) {
      return pickNonRepeatingQuestion(
        `ja_unseen_${level.levelNumber}`,
        () => {
          const question = buildJaVocabTicket(
            level.levelNumber,
            level.vocabFocusShift,
            filterMode,
            false,
            discoveredWordIds,
            tracker,
            tableCtx,
            wordSrsById
          );
          return { question, conceptId: question.featuredWordIds?.[0] || question.conceptKey };
        },
        tracker
      );
    }
  }

  const effectiveStep =
    level.primaryStep || (level.legacySteps.length > 0 ? pickRandom(level.legacySteps) : stepId || 1);
  return generateJapaneseQuestionForStep(effectiveStep, filterMode, level.levelNumber, tracker, tableCtx, wordSrsById);
}
