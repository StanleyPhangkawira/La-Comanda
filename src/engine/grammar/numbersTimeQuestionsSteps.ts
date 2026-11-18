import { CAMPAIGN_LEVELS, WORLDS } from '../../data/curriculum';
import { ALL_NOUNS } from '../../data/vocabCatalog';
import { buildModularMessageCloze } from '../messageScenarios';
import {
  buildNumberAcceptedAlternatives,
  formatSpanishClockTime,
  numberToEnglishWords,
  numberToSpanishWords,
  SPANISH_DAYS,
  SPANISH_MONTHS,
  SPANISH_ORDINALS,
} from '../numbersTimeEngine';
import {
  addTrapTokens,
  capitalize,
  defArt,
  isCountableConcreteNoun,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
} from '../spanishHelpers';
import { StepBuildContext, StepBuildOutput } from './types';

function uniqueFourChoices(correct: string, candidates: string[]): string[] {
  const seen = new Set<string>([correct]);
  const list = [correct];
  for (const cand of candidates) {
    if (!cand || seen.has(cand)) continue;
    seen.add(cand);
    list.push(cand);
    if (list.length === 4) break;
  }
  return shuffleArray(list);
}

export function buildNumbersTimeQuestionsStep(ctx: StepBuildContext): StepBuildOutput | null {
  const {
    qId,
    stepId,
    stepTitle,
    tableLabel,
    dishName,
    levelNumber,
    maxVocabShift,
    activeNouns,
    pickNoun,
    chooseMode,
    tracker,
    discoveredWordIds,
    wrongQuestions,
  } = ctx;

  switch (stepId) {
    // STEP 40: Connected Mini-Notes
    case 40: {
      const built = buildModularMessageCloze(
        maxVocabShift,
        Math.max(2, Math.min(WORLDS.length, Math.ceil(maxVocabShift / 10))),
        tracker,
        maxVocabShift >= CAMPAIGN_LEVELS.length,
        discoveredWordIds,
        wrongQuestions
      );
      return {
        frameId: built.frameId,
        question: built.question,
      };
    }

    // STEP 41: Complete Numbers (0-9,999) & Ordinals (1º-10º)
    case 41: {
      const branch = Math.random();
      if (branch < 0.34) {
        // Ordinals 1st..10th (including primer / tercer apocopation before masc sg nouns)
        const ord = pickRandom(SPANISH_ORDINALS);
        const countablePool = activeNouns.filter((n) => isPhysicalNoun(n) && !n.invariablePlural && !n.singularArticle);
        const noun = pickNoun(countablePool.length > 0 ? countablePool : activeNouns);
        const isMasc = noun.gender === 'm';
        const correctOrd = isMasc ? ord.beforeMascSg : ord.fSg;
        const art = defArt(noun);
        const wrongOppGender = isMasc ? ord.fSg : ord.beforeMascSg;
        const unApocopatedTrap = isMasc && (ord.num === 1 || ord.num === 3) ? ord.mSg : null;
        const otherOrds = SPANISH_ORDINALS.filter((o) => o.num !== ord.num).map((o) =>
          isMasc ? o.beforeMascSg : o.fSg
        );
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = ['Es', art, correctOrd, noun.singular];
          return {
            conceptId: `s41_ord_${ord.num}`,
            frameId: `s41_ord_${ord.num}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish phrase:',
              spanishPrompt: `It is the ${ord.en} ${noun.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                wrongOppGender,
                ...(unApocopatedTrap ? [unApocopatedTrap] : []),
              ]),
              correctAnswer: tokens.join(' '),
              explanation: `Before ${isMasc ? 'masculine' : 'feminine'} singular "${noun.singular}", "${ord.en}" is "${correctOrd}".`,
            },
          };
        }

        return {
          conceptId: `s41_ord_${ord.num}`,
          frameId: `s41_ord_${ord.num}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `How do you say "the ${ord.en} ${noun.englishSg}"?`,
            spanishPrompt: `${capitalize(art)} ___ ${noun.singular}`,
            choices: uniqueFourChoices(correctOrd, [
              wrongOppGender,
              ...(unApocopatedTrap ? [unApocopatedTrap] : []),
              ...shuffleArray(otherOrds),
            ]),
            correctAnswer: correctOrd,
            strictGrammaticalAccent: correctOrd.includes('é'),
            explanation: `${
              unApocopatedTrap
                ? `"Primero/tercero" drop "-o" before a masculine singular noun → "${correctOrd}".`
                : `Ordinals match noun gender: "${art} ${correctOrd} ${noun.singular}".`
            }`,
          },
        };
      }

      if (branch < 0.72) {
        // Hundreds & compound numbers 21..999 with noun gender agreement (veintiún/veintiuna, doscientos/doscientas)
        const concreteFallback = ALL_NOUNS.filter((n) => isCountableConcreteNoun(n));
        const nounPool = activeNouns.filter((n) => isCountableConcreteNoun(n));
        const noun = pickNoun(nounPool.length > 0 ? nounPool : concreteFallback);
        const sampleNums = [21, 24, 30, 35, 40, 42, 50, 58, 64, 73, 81, 95, 100, 125, 200, 250, 315, 500, 740, 900];
        const num = pickRandom(sampleNums);
        const spanishNum = numberToSpanishWords(num, noun.gender);
        const altAlts = buildNumberAcceptedAlternatives(num, noun.gender);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE']);

        const nearbyNums = [num - 10, num + 10, num + 1, num === 100 ? 101 : num === 500 ? 600 : num + 100]
          .filter((n) => n >= 20 && n <= 999 && n !== num)
          .map((n) => numberToSpanishWords(n, noun.gender));
        const wrongGender = numberToSpanishWords(num, noun.gender === 'm' ? 'f' : 'm');
        if (wrongGender !== spanishNum) {
          nearbyNums.unshift(wrongGender);
        }

        return {
          conceptId: `s41_num_${num}`,
          frameId: `s41_card_${num}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `How do you write "${num} ${noun.englishPl}" (${numberToEnglishWords(num)})?`,
            spanishPrompt: `Necesitamos ___ ${noun.plural}.`,
            choices: uniqueFourChoices(spanishNum, nearbyNums),
            correctAnswer: spanishNum,
            acceptedAlternatives: mode === 'CLOZE' ? altAlts : undefined,
            explanation: `${num} before ${noun.gender === 'm' ? 'masculine' : 'feminine'} "${noun.plural}" is "${spanishNum}".`,
          },
        };
      }

      // Large numbers 1,000 .. 9,999 ("mil", never "un mil")
      const thousandsPool = [1000, 1200, 1500, 2000, 2450, 3000, 4500, 5000, 6200, 7000, 8500, 9000];
      const num = pickRandom(thousandsPool);
      const ans = numberToSpanishWords(num);
      const distractors: string[] = [];
      if (num < 2000) distractors.push(`un ${ans}`);
      for (const altN of [num + 1000, Math.max(1000, num - 1000), num + 500, num === 2000 ? 200 : 2000]) {
        const w = numberToSpanishWords(altN);
        if (w !== ans) distractors.push(w);
      }
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE']);
      return {
        conceptId: `s41_th_${num}`,
        frameId: `s41_th_${num}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `How do you say "${num.toLocaleString()} euros" (${numberToEnglishWords(num)})?`,
          spanishPrompt: `El alquiler cuesta ___ euros.`,
          choices: uniqueFourChoices(ans, distractors),
          correctAnswer: ans,
          acceptedAlternatives: mode === 'CLOZE' ? buildNumberAcceptedAlternatives(num) : undefined,
          explanation: `"1,000" is simply "mil" (never "un mil"), so ${num.toLocaleString()} is "${ans}".`,
        },
      };
    }

    // STEP 42: Clock Time & Calendar Dates
    case 42: {
      const branch = Math.random();
      if (branch < 0.52) {
        // Clock time: :00, :15, :30, :45 (including Es la una / menos cuarto)
        const hour12 = pickRandom([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        const minute = pickRandom([0, 15, 30, 45]);
        const spec = formatSpanishClockTime(hour12, minute);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = spec.esFull.split(' ');
          const wrongCop = tokens[0] === 'Es' ? 'Son' : 'Es';
          return {
            conceptId: `s42_time_${spec.digital}`,
            frameId: `s42_time_${spec.digital}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish time:',
              spanishPrompt: `${spec.enFull}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [wrongCop, 'un']),
              correctAnswer: spec.esFull,
              explanation: `1 o'clock uses "Es la una..."; all other hours use "Son las..." → "${spec.esFull}".`,
            },
          };
        }

        const otherTimes = [
          formatSpanishClockTime(hour12, (minute + 15) % 60).esFull,
          formatSpanishClockTime((hour12 % 12) + 1, minute).esFull,
          spec.esFull.startsWith('Es ')
            ? spec.esFull.replace(/^Es la /, 'Son las ')
            : spec.esFull.replace(/^Son las /, 'Es las '),
          formatSpanishClockTime(hour12, minute === 45 ? 15 : 45).esFull,
        ];

        return {
          conceptId: `s42_time_${spec.digital}`,
          frameId: `s42_time_${spec.digital}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `How do you say "${spec.enFull}"?`,
            spanishPrompt: `¿Qué hora es? — ___.`,
            choices: uniqueFourChoices(spec.esFull, otherTimes),
            correctAnswer: spec.esFull,
            acceptedAlternatives: [spec.esPredicate, ...spec.esAcceptedAlts],
            explanation: `${spec.digital} in Spanish is "${spec.esFull}".`,
          },
        };
      }

      if (branch < 0.78) {
        // Months & exact calendar date formula: el [number] de [month]
        const month = pickRandom([...SPANISH_MONTHS]);
        const dayNum = pickRandom([5, 10, 12, 15, 20, 24, 28]);
        const dayWords = numberToSpanishWords(dayNum);
        const otherMonths = shuffleArray(SPANISH_MONTHS.filter((m) => m.es !== month.es)).map((m) => m.es);
        const askMonth = Math.random() < 0.6;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (askMonth) {
          if (mode === 'SCRAMBLE') {
            const tokens = ['Hoy', 'es', 'el', dayWords, 'de', month.es];
            return {
              conceptId: `s42_month_${month.es}`,
              frameId: `s42_date_${month.es}_${mode}`,
              question: {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish date:',
                spanishPrompt: `Today is ${month.en} ${dayNum}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['en', otherMonths[0]]),
                correctAnswer: tokens.join(' '),
                explanation: `Spanish dates follow "el [number] de [month]" (months are lowercase!).`,
              },
            };
          }
          return {
            conceptId: `s42_month_${month.es}`,
            frameId: `s42_month_${month.es}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `Complete the date: "Today is ${month.en} ${dayNum}."`,
              spanishPrompt: `Hoy es el ${dayNum} de ___.`,
              choices: uniqueFourChoices(month.es, otherMonths),
              correctAnswer: month.es,
              explanation: `"${month.en}" in Spanish is "${month.es}" (written lowercase).`,
            },
          };
        }

        // Date connector "de" vs "en"
        return {
          conceptId: `s42_date_de`,
          frameId: `s42_date_de_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode === 'SCRAMBLE' ? 'BINARY_TOGGLE' : mode,
            tableLabel,
            dishName,
            englishPrompt: `My birthday is ${month.en} ${dayNum}.`,
            spanishPrompt: `Mi cumpleaños es el ${dayNum} ___ ${month.es}.`,
            choices: mode === 'FOUR_CHOICE' ? shuffleArray(['de', 'en', 'a', 'por']) : ['de', 'en'],
            correctAnswer: 'de',
            explanation: `Dates connect the day number and month with "de": "el ${dayNum} de ${month.es}".`,
          },
        };
      }

      // Days of the week ("el [day]" for "on [Day]", never "en el [day]")
      const day = pickRandom([...SPANISH_DAYS]);
      const otherDays = shuffleArray(SPANISH_DAYS.filter((d) => d.es !== day.es)).map((d) => d.es);
      const useOnArticle = Math.random() < 0.45;
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE']);

      if (useOnArticle) {
        return {
          conceptId: `s42_day_${day.es}`,
          frameId: `s42_on_day_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode === 'SCRAMBLE' ? 'BINARY_TOGGLE' : mode,
            tableLabel,
            dishName,
            englishPrompt: `We open the restaurant on ${day.en}.`,
            spanishPrompt: `Abrimos el restaurante ___ ${day.es}.`,
            choices: mode === 'FOUR_CHOICE' ? shuffleArray(['el', 'en el', 'en', 'la']) : ['el', 'en'],
            correctAnswer: 'el',
            explanation: `Use "el + day" (masculine, never "en") to mean "on ${day.en}": "el ${day.es}".`,
          },
        };
      }

      return {
        conceptId: `s42_day_${day.es}`,
        frameId: `s42_day_${day.es}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `How do you say "${day.en}"?`,
          spanishPrompt: `Tengo clase el ___.`,
          choices: uniqueFourChoices(day.es, otherDays),
          correctAnswer: day.es,
          strictGrammaticalAccent: day.es.includes('é') || day.es.includes('á'),
          explanation: `"${day.en}" is "${day.es}".`,
        },
      };
    }

    // STEP 43: Complete Interrogatives & Tilde Contrast
    case 43: {
      const branch = Math.random();
      if (branch < 0.32) {
        // Accent mark contrast: por qué vs porque / qué vs que / dónde vs donde / cuándo vs cuando
        const contrastSpecs = [
          {
            id: 'porque_vs',
            en: 'Why do you work on Saturdays?',
            esBlank: '¿___ trabajas los sábados?',
            ans: 'Por qué',
            wrong: 'Porque',
            exp: 'Questions use two words with an accent ("Por qué"); answers use one word ("porque").',
          },
          {
            id: 'porque_ans',
            en: 'I work because I need money.',
            esBlank: 'Trabajo ___ necesito dinero.',
            ans: 'porque',
            wrong: 'por qué',
            exp: 'Statements explaining a reason use one word with no accent: "porque".',
          },
          {
            id: 'donde_q',
            en: 'Where is the train station?',
            esBlank: '¿___ está la estación de tren?',
            ans: 'Dónde',
            wrong: 'Donde',
            exp: 'Direct questions require the written accent: "¿Dónde...?".',
          },
          {
            id: 'cuando_q',
            en: 'When does the flight arrive?',
            esBlank: '¿___ llega el vuelo?',
            ans: 'Cuándo',
            wrong: 'Cuando',
            exp: 'Question word "when" takes a written accent: "¿Cuándo...?".',
          },
          {
            id: 'como_q',
            en: 'How is the soup today?',
            esBlank: '¿___ está la sopa hoy?',
            ans: 'Cómo',
            wrong: 'Como',
            exp: 'Question word "how" takes a written accent: "¿Cómo...?".',
          },
        ];
        const cs = pickRandom(contrastSpecs);
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
        return {
          conceptId: `s43_${cs.id}`,
          frameId: `s43_${cs.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: cs.en,
            spanishPrompt: cs.esBlank,
            choices: [cs.ans, cs.wrong],
            correctAnswer: cs.ans,
            strictGrammaticalAccent: true,
            explanation: cs.exp,
          },
        };
      }

      // Full set of 10+ interrogatives in natural contexts
      const items = [
        {
          id: 'quien',
          en: 'Who is cooking tonight?',
          es: '¿___ cocina esta noche?',
          ans: 'Quién',
          wrong: ['Qué', 'Cuál', 'Quiénes'],
          tokens: ['¿Quién', 'cocina', 'esta', 'noche?'],
          exp: 'Singular "who?" about a person is "Quién".',
        },
        {
          id: 'quienes',
          en: 'Who (plural) are coming to dinner?',
          es: '¿___ vienen a cenar?',
          ans: 'Quiénes',
          wrong: ['Quién', 'Cuáles', 'Qué'],
          tokens: ['¿Quiénes', 'vienen', 'a', 'cenar?'],
          exp: 'With plural verbs ("vienen"), "who?" becomes plural "Quiénes".',
        },
        {
          id: 'adonde',
          en: 'Where to are you going after class?',
          es: '¿___ vas después de clase?',
          ans: 'Adónde',
          wrong: ['Dónde', 'De dónde', 'Cuándo'],
          tokens: ['¿Adónde', 'vas', 'después', 'de', 'clase?'],
          exp: 'Motion toward a destination uses "¿Adónde...?" (where to?).',
        },
        {
          id: 'de_donde',
          en: 'Where are your parents from?',
          es: '¿___ son tus padres?',
          ans: 'De dónde',
          wrong: ['Dónde', 'Adónde', 'Cuándo'],
          tokens: ['¿De', 'dónde', 'son', 'tus', 'padres?'],
          exp: 'Origin ("where from?") uses "¿De dónde...?".',
        },
        {
          id: 'cual',
          en: 'Which one is your suitcase?',
          es: '¿___ es tu maleta?',
          ans: 'Cuál',
          wrong: ['Qué', 'Quién', 'Cómo'],
          tokens: ['¿Cuál', 'es', 'tu', 'maleta?'],
          exp: 'Before "es/son" when selecting from choices ("which one?"), use "Cuál".',
        },
        {
          id: 'cuantos',
          en: 'How many apples do you want?',
          es: '¿___ manzanas quieres?',
          ans: 'Cuántas',
          wrong: ['Cuántos', 'Cuánto', 'Cuáles'],
          tokens: ['¿Cuántas', 'manzanas', 'quieres?'],
          exp: '"Manzanas" is feminine plural, so "how many" is "Cuántas".',
        },
        {
          id: 'cuanto',
          en: 'How much does this coat cost?',
          es: '¿___ cuesta este abrigo?',
          ans: 'Cuánto',
          wrong: ['Cuántos', 'Cuál', 'Cómo'],
          tokens: ['¿Cuánto', 'cuesta', 'este', 'abrigo?'],
          exp: 'Asking price ("how much?") uses masculine singular "Cuánto".',
        },
      ];
      const item = pickRandom(items);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        return {
          conceptId: `s43_${item.id}`,
          frameId: `s43_${item.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish question:',
            spanishPrompt: item.en,
            scrambleTokens: addTrapTokens(item.tokens, levelNumber, [item.wrong[0]]),
            correctAnswer: item.tokens.join(' ').replace(/[¿?]/g, ''),
            acceptedAlternatives: [item.tokens.join(' ')],
            strictGrammaticalAccent: true,
            explanation: item.exp,
          },
        };
      }
      return {
        conceptId: `s43_${item.id}`,
        frameId: `s43_${item.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: item.en,
          spanishPrompt: item.es,
          choices: uniqueFourChoices(item.ans, item.wrong),
          correctAnswer: item.ans,
          strictGrammaticalAccent: true,
          explanation: item.exp,
        },
      };
    }

    default:
      return null;
  }
}
