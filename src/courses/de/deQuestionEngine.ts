import {
  CustomerWeightTier,
  InputMode,
  LevelConfig,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  VocabItem,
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
  selectDueCourseVocab,
} from '../courseSessionHelpers';
import { DE_STEPS } from './deCurriculum';
import {
  DE_ALMANAC_CATALOG,
  DE_NOUNS,
  DE_VERBS,
  DeNounEntry,
  DeVerbEntry,
  deAccArt,
  deDatArt,
  deDefArt,
  deIndefArt,
} from './deVocabData';

export { getGermanVisualGuideForShift } from './deVisualGuide';

function makeQId(prefix: string): string {
  return `de_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function unlockedNouns(maxShift: number): DeNounEntry[] {
  const pool = DE_NOUNS.filter((n) => n.unlockShift <= maxShift);
  return pool.length >= 4 ? pool : DE_NOUNS.slice(0, 8);
}

function unlockedVerbs(maxShift: number): DeVerbEntry[] {
  const pool = DE_VERBS.filter((v) => v.unlockShift <= maxShift);
  return pool.length >= 3 ? pool : DE_VERBS.slice(0, 6);
}

function unlockedVocab(maxShift: number): VocabItem[] {
  const pool = DE_ALMANAC_CATALOG.filter((w) => w.unlockShift <= maxShift);
  return pool.length >= 6 ? pool : DE_ALMANAC_CATALOG.slice(0, 12);
}

function pickMode(allowed: InputMode[], filterMode: PracticeFilterMode): InputMode {
  if (filterMode === 'WRITING_CLOZE' && allowed.includes('CLOZE')) return 'CLOZE';
  if (filterMode === 'CHOICE_ONLY') {
    if (allowed.includes('FOUR_CHOICE')) return 'FOUR_CHOICE';
    if (allowed.includes('BINARY_TOGGLE')) return 'BINARY_TOGGLE';
  }
  return pickRandom(allowed);
}

export function buildDeVocabTicket(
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
    ? DE_ALMANAC_CATALOG.filter((w) => w.unlockShift === focusShift)
    : [];
  const allUnlocked = unlockedVocab(maxShift);
  const selectionPool = focusPool.length > 0 ? focusPool : allUnlocked;
  const target = selectDueCourseVocab(selectionPool, wordSrsById, discoveredWordIds, tracker);

  const distractorPool = allUnlocked
    .filter((w) => w.id !== target.id && w.headword !== target.headword)
    .map((w) => w.headword);
  const nounEntry = target.wordType === 'noun' ? DE_NOUNS.find((n) => n.id === target.id) : undefined;
  const art = nounEntry ? deDefArt(nounEntry.gender) : '';
  const tableLabel = resolveCourseTableLabel('TISCH', tableCtx, 1);
  const stepTitle = titleOverride || (isSingleWord ? 'German Word Check' : 'German Vocabulary');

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
      englishPrompt: isSingleWord
        ? `Translate into German: "${target.english}"`
        : `Choose the German word for "${target.english}".`,
      spanishPrompt: isSingleWord ? `"${target.english}"` : `___, bitte.`,
      choices: dedupeChoices(target.headword, shuffleArray(distractorPool).slice(0, 6)),
      correctAnswer: target.headword,
      acceptedAlternatives: art ? [`${art} ${target.headword}`] : [],
      explanation: art
        ? `"${art} ${target.headword}" means "the ${target.english}".`
        : `"${target.headword}" means "${target.english}".`,
      featuredWordIds: [target.id],
      conceptKey: `de_vocab|${target.id}`,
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
    englishPrompt: `Type the German word for "${target.english}".`,
    spanishPrompt: isSingleWord ? `___` : `___, bitte.`,
    correctAnswer: target.headword,
    acceptedAlternatives: art ? [`${art} ${target.headword}`] : [],
    explanation: art
      ? `"${art} ${target.headword}" means "the ${target.english}".`
      : `"${target.headword}" means "${target.english}".`,
    featuredWordIds: [target.id],
    conceptKey: `de_vocab|${target.id}`,
  };
}

export function buildDeMessageCloze(
  shiftNumber: number,
  tableCtx?: TableGenerationContext
): TicketQuestion {
  const nouns = unlockedNouns(shiftNumber);
  const n1 = pickRandom(nouns);
  const n2 = pickRandom(nouns.filter((n) => n.id !== n1.id)) || n1;
  const art1 = deDefArt(n1.gender);
  const acc2 = deAccArt(n2.gender, false);
  const dat1 = deDatArt(n1.gender);
  const tableLabel = resolveCourseTableLabel('TISCH', tableCtx, 4);
  const isTour2 = shiftNumber > 192;

  if (isTour2) {
    const variant = Math.random() < 0.5 ? 0 : 1;
    if (variant === 0) {
      return {
        id: makeQId('msg_t2a'),
        stepId: 37,
        stepTitle: 'German Bistro Note (B1–B2)',
        inputMode: 'MESSAGE_CLOZE',
        tableLabel,
        dishName: 'Gastnotiz',
        englishPrompt: `Fill in the polite German note: "Hello! I would like ${n2.english}, because the ${n1.english} is great."`,
        spanishPrompt: `Hallo! Ich [1] gern [2] ${n2.singular}, weil [3] ${n1.singular} toll ist.`,
        correctAnswer: `hätte | ${acc2} | ${art1}`,
        messageSegments: ['Hallo! Ich ', ' gern ', ` ${n2.singular}, weil `, ` ${n1.singular} toll ist.`],
        messageBlanks: [
          { id: 'de_b1', explanation: 'would like (Konj. II)', correctAnswer: 'hätte', choices: shuffleArray(['hätte', 'habe', 'bin', 'wäre']) },
          { id: 'de_b2', explanation: `a/an (Akk. ${n2.singular})`, correctAnswer: acc2, choices: shuffleArray(['ein', 'eine', 'einen', 'einem']) },
          { id: 'de_b3', explanation: `the (${n1.singular})`, correctAnswer: art1, choices: shuffleArray(['der', 'die', 'das', 'den']) },
        ],
        explanation: `"Ich hätte gern ${acc2} ${n2.singular}" (Konjunktiv II + Akkusativ) and "${art1} ${n1.singular}" (Nominativ).`,
        featuredWordIds: [n1.id, n2.id],
        conceptKey: `de_msg_t2a|${n1.id}|${n2.id}`,
      };
    }
    return {
      id: makeQId('msg_t2b'),
      stepId: 35,
      stepTitle: 'German Guest Request (B1–B2)',
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: 'Tischwunsch',
      englishPrompt: `Complete the note: "Could you bring ${n2.english} with the ${n1.english}, please?"`,
      spanishPrompt: `[1] Sie bitte [2] ${n2.singular} mit [3] ${n1.singular} bringen?`,
      correctAnswer: `Könnten | ${acc2} | ${dat1}`,
      messageSegments: ['', ' Sie bitte ', ` ${n2.singular} mit `, ` ${n1.singular} bringen?`],
      messageBlanks: [
        { id: 'de_b6', explanation: 'Could (Konj. II)', correctAnswer: 'Könnten', choices: shuffleArray(['Könnten', 'Können', 'Haben', 'Waren']) },
        { id: 'de_b7', explanation: `a/an (Akk. ${n2.singular})`, correctAnswer: acc2, choices: shuffleArray(['ein', 'eine', 'einen', 'einem']) },
        { id: 'de_b8', explanation: `the (Dat. ${n1.singular})`, correctAnswer: dat1, choices: shuffleArray(['dem', 'der', 'den', 'das']) },
      ],
      explanation: `Polite "Könnten Sie..." + Akkusativ "${acc2} ${n2.singular}" + "mit" + Dativ "${dat1} ${n1.singular}".`,
      featuredWordIds: [n1.id, n2.id],
      conceptKey: `de_msg_t2b|${n1.id}|${n2.id}`,
    };
  }

  const variant = Math.random() < 0.5 ? 0 : 1;
  if (variant === 0) {
    return {
      id: makeQId('msg_t1a'),
      stepId: 1,
      stepTitle: 'German Café Note',
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: 'Bestellnotiz',
      englishPrompt: `Complete the guest note: "Good morning! The ${n1.english} is here, and a ${n2.english}, please."`,
      spanishPrompt: `Guten Morgen! [1] ${n1.singular} ist hier, und [2] ${n2.singular}, bitte.`,
      correctAnswer: `${art1} | ${deIndefArt(n2.gender)}`,
      messageSegments: ['Guten Morgen! ', ` ${n1.singular} ist hier, und `, ` ${n2.singular}, bitte.`],
      messageBlanks: [
        { id: 'de_b4', explanation: `the (${n1.english})`, correctAnswer: art1, choices: shuffleArray(['der', 'die', 'das']) },
        { id: 'de_b5', explanation: `a/an (${n2.english})`, correctAnswer: deIndefArt(n2.gender), choices: shuffleArray(['ein', 'eine', 'einen']) },
      ],
      explanation: `"${art1} ${n1.singular}" and "${deIndefArt(n2.gender)} ${n2.singular}".`,
      featuredWordIds: [n1.id, n2.id],
      conceptKey: `de_msg_t1a|${n1.id}|${n2.id}`,
    };
  }

  return {
    id: makeQId('msg_t1b'),
    stepId: 10,
    stepTitle: 'German Table Order',
    inputMode: 'MESSAGE_CLOZE',
    tableLabel,
    dishName: 'Bestellung',
    englishPrompt: `Complete the order: "Hello! I'll take a ${n2.english} and the ${n1.english}, please."`,
    spanishPrompt: `Hallo! Ich nehme [1] ${n2.singular} und [2] ${n1.singular}, bitte.`,
    correctAnswer: `${acc2} | ${deAccArt(n1.gender, true)}`,
    messageSegments: ['Hallo! Ich nehme ', ` ${n2.singular} und `, ` ${n1.singular}, bitte.`],
    messageBlanks: [
      { id: 'de_b9', explanation: `a/an (Akk. ${n2.english})`, correctAnswer: acc2, choices: shuffleArray(['ein', 'eine', 'einen']) },
      { id: 'de_b10', explanation: `the (Akk. ${n1.english})`, correctAnswer: deAccArt(n1.gender, true), choices: shuffleArray(['den', 'die', 'das', 'der']) },
    ],
    explanation: `"Ich nehme" takes the Accusative case: "${acc2} ${n2.singular}" and "${deAccArt(n1.gender, true)} ${n1.singular}".`,
    featuredWordIds: [n1.id, n2.id],
    conceptKey: `de_msg_t1b|${n1.id}|${n2.id}`,
  };
}

function buildDeStepTicketCore(
  stepId: number,
  filterMode: PracticeFilterMode,
  levelNumber: number,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const step = DE_STEPS.find((s) => s.stepNumber === stepId) || DE_STEPS[0];
  const stepTitle = `Step ${step.stepNumber}: ${step.title}`;
  const nouns = unlockedNouns(levelNumber);
  const verbs = unlockedVerbs(levelNumber);
  const n = selectDueCourseVocab(nouns, wordSrsById);
  const v = selectDueCourseVocab(verbs, wordSrsById);
  const tableLabel = resolveCourseTableLabel('TISCH', tableCtx, (stepId % 8) + 1);

  if (stepId === 1) {
    const ans = deDefArt(n.gender);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return {
      id: makeQId('s1'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `Choose the German definite article for "the ${n.english}".`,
      spanishPrompt: `___ ${n.singular}`,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(['der', 'die', 'das', 'den']) : undefined,
      correctAnswer: ans,
      acceptedAlternatives: [`${ans} ${n.singular}`],
      explanation: `"${n.singular}" (${n.english}) takes "${ans}".`,
      featuredWordIds: [n.id],
      conceptKey: `de_s1|${n.id}`,
    };
  }

  if (stepId === 2) {
    const ans = deIndefArt(n.gender);
    const mode = pickMode(['BINARY_TOGGLE', 'CLOZE'], filterMode);
    return {
      id: makeQId('s2'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `How do you say "a / an ${n.english}" in German?`,
      spanishPrompt: `___ ${n.singular}`,
      choices: mode === 'BINARY_TOGGLE' ? ['ein', 'eine'] : undefined,
      correctAnswer: ans,
      acceptedAlternatives: [`${ans} ${n.singular}`],
      explanation: `Feminine nouns take "eine"; masculine and neuter nouns take "ein" (${ans} ${n.singular}).`,
      featuredWordIds: [n.id],
      conceptKey: `de_s2|${n.id}`,
    };
  }

  if (stepId === 3) {
    const prompts = [
      { en: 'I am here.', es: 'Ich ___ hier.', ans: 'bin', alts: ['bin', 'bist', 'ist', 'sind'] },
      { en: 'We have coffee.', es: 'Wir ___ Kaffee.', ans: 'haben', alts: ['habe', 'hast', 'hat', 'haben'] },
      { en: 'The coffee is hot.', es: 'Der Kaffee ___ heiß.', ans: 'ist', alts: ['bin', 'bist', 'ist', 'sind'] },
      { en: 'Do you (du) have time?', es: '___ du Zeit?', ans: 'Hast', alts: ['Habe', 'Hast', 'Hat', 'Haben'] },
    ];
    const p = pickRandom(prompts);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return {
      id: makeQId('s3'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: 'sein / haben',
      englishPrompt: p.en,
      spanishPrompt: p.es,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(p.alts) : undefined,
      correctAnswer: p.ans,
      explanation: `Correct present-tense conjugation: "${p.ans}".`,
      featuredWordIds: [],
      conceptKey: `de_s3|${p.ans}`,
    };
  }

  if (stepId === 4 || stepId === 12) {
    const persons: Array<{ key: keyof DeVerbEntry['present']; pron: string; enPron: string }> = [
      { key: 'ich', pron: 'Ich', enPron: 'I' },
      { key: 'du', pron: 'Du', enPron: 'You' },
      { key: 'er', pron: 'Er', enPron: 'He' },
      { key: 'wir', pron: 'Wir', enPron: 'We' },
    ];
    const per = pickRandom(persons);
    const ans = v.present[per.key].split(' ')[0];
    const allForms = Object.values(v.present).map((x) => x.split(' ')[0]);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return {
      id: makeQId(`s${stepId}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: v.infinitive,
      englishPrompt: `${per.enPron} ${v.english} (${v.infinitive}).`,
      spanishPrompt: `${per.pron} ___${v.separablePrefix ? ` ... ${v.separablePrefix}` : ''}.`,
      choices:
        mode === 'FOUR_CHOICE'
          ? dedupeChoices(ans, allForms, ['bin', 'hast', 'macht', 'gehen'])
          : undefined,
      correctAnswer: ans,
      explanation: `${per.pron} + ${v.infinitive} → "${per.pron} ${v.present[per.key]}".`,
      featuredWordIds: [v.id],
      conceptKey: `de_s${stepId}|${v.id}|${per.key}`,
    };
  }

  if (stepId === 10) {
    const mascPool = nouns.filter((x) => x.gender === 'm');
    const targetN = mascPool.length > 0 ? pickRandom(mascPool) : n;
    const ans = deAccArt(targetN.gender, true);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return {
      id: makeQId('s10'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: targetN.english,
      englishPrompt: `I'll take the ${targetN.english}. (Accusative)`,
      spanishPrompt: `Ich nehme ___ ${targetN.singular}.`,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(['der', 'den', 'die', 'das']) : undefined,
      correctAnswer: ans,
      explanation: `In the Accusative case, masculine "der" changes to "den" (Ich nehme ${ans} ${targetN.singular}).`,
      featuredWordIds: [targetN.id],
      conceptKey: `de_s10|${targetN.id}`,
    };
  }

  if (stepId === 13 || stepId === 14) {
    const ans = deDatArt(n.gender);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return {
      id: makeQId(`s${stepId}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `With the ${n.english}. (mit + Dative)`,
      spanishPrompt: `mit ___ ${n.singular}`,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(['dem', 'der', 'den', 'das']) : undefined,
      correctAnswer: ans,
      explanation: `"mit" always takes Dative: masculine/neuter → "dem", feminine → "der" (mit ${ans} ${n.singular}).`,
      featuredWordIds: [n.id],
      conceptKey: `de_s${stepId}|${n.id}`,
    };
  }

  if (stepId === 16 || stepId === 17) {
    const aux = v.perfektAux === 'sein' ? 'bin' : 'habe';
    const mode = pickMode(['FOUR_CHOICE', 'SCRAMBLE', 'CLOZE'], filterMode);
    if (mode === 'SCRAMBLE') {
      const tokens = ['Ich', aux, 'gestern', v.participle];
      return {
        id: makeQId(`s${stepId}_scr`),
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName: v.infinitive,
        englishPrompt: `Build the German Perfekt sentence: "I ${v.english} (past) yesterday."`,
        spanishPrompt: `Yesterday I (${v.english}).`,
        scrambleTokens: shuffleArray([...tokens, aux === 'habe' ? 'bin' : 'habe']),
        correctAnswer: tokens.join(' '),
        explanation: `Perfekt puts "${aux}" in position 2 and "${v.participle}" at the very end.`,
        featuredWordIds: [v.id],
        conceptKey: `de_s${stepId}|${v.id}`,
      };
    }
    return {
      id: makeQId(`s${stepId}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: v.infinitive,
      englishPrompt: `Complete the Perfekt past participle of "${v.infinitive}" (to ${v.english}).`,
      spanishPrompt: `Ich ${aux} gestern ___.`,
      choices:
        mode === 'FOUR_CHOICE'
          ? dedupeChoices(
              v.participle,
              [v.infinitive, v.prateritum, `ge${v.infinitive}`, v.present.er],
              ['gemacht', 'gegangen', 'gesehen', 'genommen']
            )
          : undefined,
      correctAnswer: v.participle,
      explanation: `${v.infinitive} forms Perfekt with "${aux} ${v.participle}".`,
      featuredWordIds: [v.id],
      conceptKey: `de_s${stepId}|${v.id}`,
    };
  }

  if (stepId === 22 || stepId === 23 || stepId === 35) {
    const conj = stepId === 22 ? 'weil' : stepId === 23 ? 'wenn' : 'obwohl';
    const gloss = stepId === 22 ? 'because' : stepId === 23 ? 'if / when' : 'although';
    const tokens = [conj, 'der', 'Kaffee', 'heiß', 'ist'];
    const mode = pickMode(['SCRAMBLE', 'FOUR_CHOICE', 'CLOZE'], filterMode);
    if (mode === 'SCRAMBLE') {
      return {
        id: makeQId(`s${stepId}_scr`),
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName: conj,
        englishPrompt: `Build the subordinate clause: "${gloss} the coffee is hot"`,
        spanishPrompt: `"...${gloss} the coffee is hot"`,
        scrambleTokens: shuffleArray([...tokens, 'sind']),
        correctAnswer: tokens.join(' '),
        explanation: `"${conj}" sends the conjugated verb ("ist") to the very end of the clause.`,
        featuredWordIds: [],
        conceptKey: `de_s${stepId}|${conj}|scr`,
      };
    }
    return {
      id: makeQId(`s${stepId}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: conj,
      englishPrompt: `Complete the subordinate clause: "...${gloss} the coffee is hot."`,
      spanishPrompt: `... ___ der Kaffee heiß ist.`,
      choices: mode === 'FOUR_CHOICE' ? dedupeChoices(conj, ['weil', 'wenn', 'obwohl', 'dass']) : undefined,
      correctAnswer: conj,
      explanation: `"${conj}" means "${gloss}" and sends the conjugated verb to the end.`,
      featuredWordIds: [],
      conceptKey: `de_s${stepId}|${conj}|${mode}`,
    };
  }

  // General A2–B2 Step Builder: pick randomly across ALL step.examples & respect PracticeFilterMode
  const examples = step.examples.length > 0
    ? step.examples
    : [{ es: 'Ich hätte gern einen Kaffee.', en: 'I would like a coffee.' }];
  const exIdx = Math.floor(Math.random() * examples.length);
  const ex = examples[exIdx];
  const words = ex.es.replace(/[.!?]$/, '').split(/\s+/).filter(Boolean);
  const targetIdx = Math.min(words.length - 1, Math.max(0, 1));
  const blankAns = words[targetIdx] || words[0] || 'Kaffee';
  const promptWithBlank = words.map((w, i) => (i === targetIdx ? '___' : w)).join(' ');

  const allowedModes: InputMode[] =
    words.length >= 3 ? ['SCRAMBLE', 'FOUR_CHOICE', 'CLOZE'] : ['FOUR_CHOICE', 'CLOZE'];
  const mode = pickMode(allowedModes, filterMode);

  if (mode === 'SCRAMBLE' && words.length >= 3) {
    return {
      id: makeQId(`s${stepId}_gen`),
      stepId,
      stepTitle,
      inputMode: 'SCRAMBLE',
      tableLabel,
      dishName: step.shortTag,
      englishPrompt: `Build the German sentence (${step.shortTag}):`,
      spanishPrompt: ex.en,
      scrambleTokens: shuffleArray([...words]),
      correctAnswer: words.join(' '),
      explanation: `${step.grammarRule} Example: "${ex.es}"`,
      featuredWordIds: [],
      conceptKey: `de_s${stepId}|ex${exIdx}|scr`,
    };
  }

  const distractorWords = nouns.map((x) => x.singular).concat(['nicht', 'aber', 'weil', 'immer']);
  return {
    id: makeQId(`s${stepId}_${mode === 'FOUR_CHOICE' ? '4c' : 'clz'}`),
    stepId,
    stepTitle,
    inputMode: mode,
    tableLabel,
    dishName: step.shortTag,
    englishPrompt: `${ex.en} (${step.shortTag})`,
    spanishPrompt: promptWithBlank,
    choices:
      mode === 'FOUR_CHOICE'
        ? dedupeChoices(blankAns, shuffleArray(distractorWords).slice(0, 6))
        : undefined,
    correctAnswer: blankAns,
    explanation: `${step.grammarRule} Full sentence: "${ex.es}"`,
    featuredWordIds: [],
    conceptKey: `de_s${stepId}|ex${exIdx}|${mode}`,
  };
}

export function generateGermanQuestionForStep(
  stepId: number,
  filterMode: PracticeFilterMode = 'MIXED',
  levelNumber = 1,
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `de_step_${stepId}`,
    () => {
      const question = buildDeStepTicketCore(stepId, filterMode, levelNumber, tableCtx, wordSrsById);
      return {
        question,
        frameId: `de_s${stepId}_${question.inputMode}`,
        conceptId: question.featuredWordIds?.[0] || question.conceptKey,
      };
    },
    tracker
  );
}

export function buildDeTopicTicket(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  return pickNonRepeatingQuestion(
    `de_topic_${topic.topicNumber}`,
    () => {
      const worldPool = DE_ALMANAC_CATALOG.filter((w) => w.world === topic.sector);
      const pool = worldPool.length >= 4 ? worldPool : DE_ALMANAC_CATALOG.slice(0, 24);
      const target = selectDueCourseVocab(pool, wordSrsById, discoveredWordIds, tracker);
      const distractors = pool.filter((w) => w.id !== target.id).map((w) => w.headword);
      const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
      const tableLabel = resolveCourseTableLabel('TISCH', tableCtx, 1);
      const question: TicketQuestion = {
        id: makeQId(`top${topic.topicNumber}`),
        stepId: 0,
        stepTitle: `${topic.title} (DE)`,
        inputMode: mode,
        tableLabel,
        dishName: target.english,
        isWordTranslation: true,
        englishPrompt:
          mode === 'FOUR_CHOICE'
            ? `Choose the German for "${target.english}" (${topic.shortTag}).`
            : `Type the German for "${target.english}" (${topic.shortTag}).`,
        spanishPrompt: mode === 'FOUR_CHOICE' ? `"${target.english}"` : `___`,
        choices: mode === 'FOUR_CHOICE' ? dedupeChoices(target.headword, shuffleArray(distractors).slice(0, 6)) : undefined,
        correctAnswer: target.headword,
        acceptedAlternatives: target.forms,
        explanation: `${target.headword} = ${target.english}. ${target.exampleEs}`,
        featuredWordIds: [target.id],
        conceptKey: `de_topic_${topic.topicNumber}|${target.id}`,
      };
      return { question, frameId: `de_topic_${topic.topicNumber}`, conceptId: target.id };
    },
    tracker
  );
}

export function generateGermanQuestionForLevel(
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
      `de_w1_${level.levelNumber}`,
      () => {
        const question = buildDeVocabTicket(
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
      `de_msg_${level.levelNumber}`,
      () => {
        const question = buildDeMessageCloze(level.levelNumber, tableCtx);
        return { question, conceptId: question.conceptKey };
      },
      tracker
    );
  }

  if (level.type === 'Review') {
    if (wrongQuestions.length > 0 && Math.random() < 0.35) {
      const recycled = pickRecycledWrongQuestion(wrongQuestions, tracker, 'de_retry');
      if (recycled) return recycled;
    }
    if (level.legacySteps.length > 0 && Math.random() < 0.4) {
      return generateGermanQuestionForStep(
        pickRandom(level.legacySteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return pickNonRepeatingQuestion(
      `de_rev_${level.levelNumber}`,
      () => {
        const question = buildDeVocabTicket(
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
    return generateGermanQuestionForStep(chosenStep, filterMode, level.levelNumber, tracker, tableCtx, wordSrsById);
  }

  if (level.type === 'Boss' || level.type === 'Rush') {
    if (wrongQuestions.length > 0 && Math.random() < 0.25) {
      const recycled = pickRecycledWrongQuestion(wrongQuestions, tracker, 'de_boss_retry');
      if (recycled) return recycled;
    }
    const worldSteps = level.legacySteps.length > 0
      ? level.legacySteps
      : DE_STEPS.filter((s) => s.sector === level.sector).map((s) => s.stepNumber);
    if (worldSteps.length > 0 && Math.random() < 0.65) {
      return generateGermanQuestionForStep(
        pickRandom(worldSteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return pickNonRepeatingQuestion(
      `de_boss_${level.levelNumber}`,
      () => {
        const question = buildDeVocabTicket(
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
      return generateGermanQuestionForStep(
        pickRandom(level.legacySteps),
        filterMode,
        level.levelNumber,
        tracker,
        tableCtx,
        wordSrsById
      );
    }
    return pickNonRepeatingQuestion(
      `de_voc_${level.levelNumber}`,
      () => {
        const question = buildDeVocabTicket(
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
    const focusWords = DE_ALMANAC_CATALOG.filter((w) => w.unlockShift === level.vocabFocusShift);
    if (focusWords.some((w) => !discoveredWordIds.includes(w.id))) {
      return pickNonRepeatingQuestion(
        `de_unseen_${level.levelNumber}`,
        () => {
          const question = buildDeVocabTicket(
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
  return generateGermanQuestionForStep(effectiveStep, filterMode, level.levelNumber, tracker, tableCtx, wordSrsById);
}
