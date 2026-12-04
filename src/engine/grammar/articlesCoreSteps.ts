import { ALL_ADJECTIVES } from '../../data/vocabCatalog';
import {
  addTrapTokens,
  cleanAdjEnglish,
  defArt,
  getAdjectiveForm,
  getMatchingAdjectives,
  indefArt,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
} from '../spanishHelpers';
import { isStepUnlocked } from '../vocab/frameUnlockHelpers';
import { StepBuildContext, StepBuildOutput } from './types';

export function buildArticlesCoreStep(ctx: StepBuildContext): StepBuildOutput | null {
  const {
    qId,
    stepId,
    stepTitle,
    tableLabel,
    dishName,
    levelNumber,
    activeNouns,
    activeAdjs,
    pickNoun,
    pickAdj,
    chooseMode,
  } = ctx;

  switch (stepId) {
    // STEP 1: Gender & Definite Articles (el, la)
    case 1: {
      const regularNouns = activeNouns.filter((n) => !n.singularArticle && !n.invariablePlural);
      const noun = pickNoun(regularNouns.length > 0 ? regularNouns : activeNouns);
      const correctArt = defArt(noun, false);
      const canUseScramble = isStepUnlocked(3, levelNumber) && isStepUnlocked(6, levelNumber);
      const mode = chooseMode(
        canUseScramble
          ? ['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']
          : ['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']
      );
      const explanation = `"${noun.singular}" (${noun.englishSg}) is ${
        noun.gender === 'm' ? 'masculine' : 'feminine'
      } singular, so it takes "${correctArt}".`;

      if (mode === 'SCRAMBLE') {
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES, 'ser'));
        const adjForm = getAdjectiveForm(adj, noun.gender, 'sg');
        const wrongArt = correctArt === 'el' ? 'la' : 'el';
        const tokens = [correctArt, noun.singular, 'es', adjForm];
        return {
          conceptId: noun.id,
          frameId: `s1_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `The ${noun.englishSg} is ${cleanAdjEnglish(adj.english)}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [wrongArt, 'los', 'las', 'son']),
            correctAnswer: tokens.join(' '),
            explanation: `"${noun.singular}" takes "${correctArt}" + "es" + "${adjForm}".`,
          },
        };
      }
      if (mode === 'BINARY_TOGGLE') {
        return {
          conceptId: noun.id,
          frameId: `s1_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'BINARY_TOGGLE',
            tableLabel,
            dishName,
            englishPrompt: `How do you say "the ${noun.englishSg}"?`,
            spanishPrompt: `___ ${noun.singular}`,
            choices: ['el', 'la'],
            correctAnswer: correctArt,
            explanation,
          },
        };
      }
      if (mode === 'CLOZE') {
        return {
          conceptId: noun.id,
          frameId: `s1_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'CLOZE',
            tableLabel,
            dishName,
            englishPrompt: `Type the Spanish article for "the ${noun.englishSg}".`,
            spanishPrompt: `___ ${noun.singular}`,
            correctAnswer: correctArt,
            acceptedAlternatives: [`${correctArt} ${noun.singular}`],
            explanation,
          },
        };
      }
      return {
        conceptId: noun.id,
        frameId: `s1_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: 'FOUR_CHOICE',
          tableLabel,
          dishName,
          englishPrompt: `How do you say "the ${noun.englishSg}"?`,
          spanishPrompt: `___ ${noun.singular}`,
          choices: shuffleArray(['el', 'la', 'los', 'las']),
          correctAnswer: correctArt,
          explanation,
        },
      };
    }

    // STEP 2: Indefinite Articles & Plurals
    case 2: {
      const countablePool = activeNouns.filter((n) => !n.invariablePlural);
      const noun = pickNoun(countablePool.length > 0 ? countablePool : activeNouns);
      const isPlural = Math.random() < 0.6;
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const targetEng = isPlural
        ? `some ${noun.englishPl}`
        : withIndefiniteArticle(noun.englishSg);
      const correctArt = indefArt(noun, isPlural);
      const canUseAdjScramble = isStepUnlocked(3, levelNumber);
      const mode = chooseMode(
        canUseAdjScramble ? ['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE'] : ['FOUR_CHOICE', 'CLOZE']
      );

      if (mode === 'CLOZE') {
        if (isPlural) {
          return {
            conceptId: noun.id,
            frameId: `s2_${mode}_pl`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'CLOZE',
              tableLabel,
              dishName,
              englishPrompt: `Complete the plural noun for "some ${noun.englishPl}" (${noun.singular}).`,
              spanishPrompt: `${correctArt} ___`,
              correctAnswer: noun.plural,
              acceptedAlternatives: [`${correctArt} ${noun.plural}`],
              explanation: `Vowels add -s; consonants add -es (${noun.singular} → ${noun.plural}).`,
            },
          };
        }
        return {
          conceptId: noun.id,
          frameId: `s2_${mode}_sg`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'CLOZE',
            tableLabel,
            dishName,
            englishPrompt: `Type the indefinite article for "${targetEng}".`,
            spanishPrompt: `___ ${targetNoun}`,
            correctAnswer: correctArt,
            acceptedAlternatives: [`${correctArt} ${targetNoun}`],
            explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} singular, so it uses "${correctArt}".`,
          },
        };
      }
      if (mode === 'SCRAMBLE') {
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES));
        const adjEnglish = cleanAdjEnglish(adj.english);
        const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
        const wrongArt =
          noun.gender === 'm' ? (isPlural ? 'unas' : 'una') : isPlural ? 'unos' : 'un';
        const wrongAdj = getAdjectiveForm(
          adj,
          noun.gender === 'm' ? 'f' : 'm',
          isPlural ? 'pl' : 'sg'
        );
        const phraseEng = isPlural
          ? `some ${adjEnglish} ${noun.englishPl}`
          : withIndefiniteArticle(`${adjEnglish} ${noun.englishSg}`);
        const tokens = [correctArt, targetNoun, adjForm];

        return {
          conceptId: noun.id,
          frameId: `s2_${mode}_${isPlural ? 'pl' : 'sg'}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish phrase:',
            spanishPrompt: `"${phraseEng}"`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [wrongArt, wrongAdj, 'los', 'las']),
            correctAnswer: tokens.join(' '),
            explanation: `Put the article (${correctArt}) + noun (${targetNoun}) + adjective (${adjForm}).`,
          },
        };
      }
      return {
        conceptId: noun.id,
        frameId: `s2_${mode}_${isPlural ? 'pl' : 'sg'}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: 'FOUR_CHOICE',
          tableLabel,
          dishName,
          englishPrompt: `How do you say "${targetEng}"?`,
          spanishPrompt: `___ ${targetNoun}`,
          choices: shuffleArray(['un', 'una', 'unos', 'unas']),
          correctAnswer: correctArt,
          explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
            isPlural ? 'plural' : 'singular'
          }, so it uses "${correctArt}".`,
        },
      };
    }

    // STEP 3: Adjective Agreement & Position
    case 3: {
      const noun = pickNoun(activeNouns);
      const isPlural = noun.invariablePlural ? true : Math.random() < 0.5;
      const numberKey = isPlural ? 'pl' : 'sg';
      const matchingPool = getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES);
      const candidates = matchingPool.filter(
        (a) => !a.invariableGender && (a.m_sg !== a.f_sg || isPlural)
      );
      const adj = pickAdj(candidates.length > 0 ? candidates : matchingPool);
      const adjEnglish = cleanAdjEnglish(adj.english);
      const correctAdj = getAdjectiveForm(adj, noun.gender, numberKey);
      const art = defArt(noun, isPlural);
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const targetEng = `the ${adjEnglish} ${isPlural ? noun.englishPl : noun.englishSg}`;

      const allForms = Array.from(new Set([adj.m_sg, adj.f_sg, adj.m_pl, adj.f_pl]));
      const mode = chooseMode(
        allForms.length === 4
          ? ['FOUR_CHOICE', 'SCRAMBLE', 'CLOZE']
          : ['BINARY_TOGGLE', 'SCRAMBLE', 'CLOZE']
      );

      if (mode === 'SCRAMBLE') {
        const wrongForms = allForms.filter((f) => f !== correctAdj);
        const wrongArt = noun.gender === 'm' ? (isPlural ? 'las' : 'la') : isPlural ? 'los' : 'el';
        const tokens = [art, targetNoun, correctAdj];
        return {
          conceptId: adj.id,
          frameId: `s3_${mode}_${isPlural ? 'pl' : 'sg'}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish phrase:',
            spanishPrompt: `"${targetEng}"`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [...wrongForms, wrongArt, 'muy']),
            correctAnswer: tokens.join(' '),
            explanation: `Adjectives go after the noun and match gender and number: "${art} ${targetNoun} ${correctAdj}".`,
          },
        };
      }
      if (mode === 'CLOZE') {
        return {
          conceptId: adj.id,
          frameId: `s3_${mode}_${isPlural ? 'pl' : 'sg'}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'CLOZE',
            tableLabel,
            dishName,
            englishPrompt: `How do you say "${targetEng}"? (${adj.m_sg})`,
            spanishPrompt: `${art} ${targetNoun} ___`,
            correctAnswer: correctAdj,
            explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
              isPlural ? 'plural' : 'singular'
            }, so "${adj.m_sg}" becomes "${correctAdj}".`,
          },
        };
      }
      return {
        conceptId: adj.id,
        frameId: `s3_${mode}_${isPlural ? 'pl' : 'sg'}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: allForms.length === 4 ? 'FOUR_CHOICE' : 'BINARY_TOGGLE',
          tableLabel,
          dishName,
          englishPrompt: `How do you say "${targetEng}"?`,
          spanishPrompt: `${art} ${targetNoun} ___`,
          choices: shuffleArray(allForms),
          correctAnswer: correctAdj,
          explanation: `"${targetNoun}" (${noun.gender === 'm' ? 'masc.' : 'fem.'} ${
            isPlural ? 'plural' : 'singular'
          }) needs "${correctAdj}".`,
        },
      };
    }

    // STEP 5: Prepositions & Mandatory Contractions (al, del, con, sin)
    case 5: {
      const branch = Math.random();
      if (branch < 0.3) {
        const pair = pickRandom([
          { id: 'cafe_azucar', baseEs: 'Un café', baseEn: 'A coffee', addEs: 'azúcar', addEn: 'sugar', isWith: Math.random() < 0.5 },
          { id: 'te_leche', baseEs: 'Un té', baseEn: 'A tea', addEs: 'leche', addEn: 'milk', isWith: Math.random() < 0.5 },
          { id: 'pan_queso', baseEs: 'Pan', baseEn: 'Bread', addEs: 'queso', addEn: 'cheese', isWith: true },
          { id: 'agua_limon', baseEs: 'Agua', baseEn: 'Water', addEs: 'limón', addEn: 'lemon', isWith: Math.random() < 0.5 },
          { id: 'ensalada_salsa', baseEs: 'Una ensalada', baseEn: 'A salad', addEs: 'salsa', addEn: 'sauce', isWith: Math.random() < 0.5 },
        ]);
        const ans = pair.isWith ? 'con' : 'sin';
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [...pair.baseEs.split(' '), ans, pair.addEs];
          return {
            frameId: `s5_${pair.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish order:',
              spanishPrompt: `${pair.baseEn} ${pair.isWith ? 'with' : 'without'} ${pair.addEn}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [pair.isWith ? 'sin' : 'con', 'al', 'del']),
              correctAnswer: tokens.join(' '),
              explanation: `"Con" means "with" and "sin" means "without".`,
            },
          };
        }
        return {
          frameId: `s5_${pair.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${pair.baseEn} ${pair.isWith ? 'with' : 'without'} ${pair.addEn}, please.`,
            spanishPrompt: `${pair.baseEs} ___ ${pair.addEs}, por favor.`,
            choices: mode === 'BINARY_TOGGLE' ? ['con', 'sin'] : shuffleArray(['con', 'sin', 'al', 'del']),
            correctAnswer: ans,
            explanation: `"Con" means "with" and "sin" means "without".`,
          },
        };
      }

      const placeNouns = activeNouns.filter(
        (n) => (n.category === 'place' || n.category === 'person' || n.category === 'kitchen') && !n.singularArticle && !n.invariablePlural
      );
      const noun = pickNoun(placeNouns.length > 0 ? placeNouns : activeNouns);
      const isTo = Math.random() < 0.55;
      const correct = noun.gender === 'm' ? (isTo ? 'al' : 'del') : isTo ? 'a la' : 'de la';
      const wrongUncontracted =
        noun.gender === 'm' ? (isTo ? 'a el' : 'de el') : isTo ? 'al' : 'del';

      const verbFrame = isTo
        ? pickRandom([
            { es: 'Voy', en: 'I go' },
            { es: 'Caminamos', en: 'We walk' },
            { es: 'Llevo el bolso', en: 'I carry the bag' },
            { es: 'Entramos', en: 'We enter' },
          ])
        : pickRandom([
            { es: 'La puerta', en: 'The door' },
            { es: 'La llave', en: 'The key' },
            { es: 'Salimos', en: 'We leave' },
            { es: 'El menú', en: 'The menu' },
          ]);

      const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const artTokens = correct.split(' ');
        const phraseTokens = isTo
          ? ['Vamos', ...artTokens, noun.singular]
          : ['La', 'puerta', ...artTokens, noun.singular];
        const phraseEn = isTo
          ? `We go to the ${noun.englishSg}`
          : `The door of the ${noun.englishSg}`;
        return {
          conceptId: noun.id,
          frameId: `s5_contr_${isTo ? 'to' : 'from'}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish phrase:',
            spanishPrompt: `"${phraseEn}"`,
            scrambleTokens: addTrapTokens(phraseTokens, levelNumber, [
              noun.gender === 'm' ? 'el' : 'al',
              isTo ? 'del' : 'al',
              'los',
            ]),
            correctAnswer: phraseTokens.join(' '),
            explanation:
              noun.gender === 'm'
                ? `"${isTo ? 'a' : 'de'} + el ${noun.singular}" contracts into "${correct}".`
                : `Feminine singular uses "${correct}".`,
          },
        };
      }

      const sentenceEs = `${verbFrame.es} ___ ${noun.singular}.`;
      const sentenceEn = isTo
        ? `${verbFrame.en} to the ${noun.englishSg}.`
        : `${verbFrame.en} of/from the ${noun.englishSg}.`;

      if (mode === 'BINARY_TOGGLE') {
        return {
          conceptId: noun.id,
          frameId: `s5_contr_${isTo ? 'to' : 'from'}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'BINARY_TOGGLE',
            tableLabel,
            dishName,
            englishPrompt: sentenceEn,
            spanishPrompt: sentenceEs,
            choices: shuffleArray([correct, wrongUncontracted]),
            correctAnswer: correct,
            explanation:
              noun.gender === 'm'
                ? `"${isTo ? 'a' : 'de'} + el ${noun.singular}" always combines into "${correct}".`
                : `"${noun.singular}" is feminine, so use "${correct}".`,
          },
        };
      }
      if (mode === 'CLOZE') {
        return {
          conceptId: noun.id,
          frameId: `s5_contr_${isTo ? 'to' : 'from'}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'CLOZE',
            tableLabel,
            dishName,
            englishPrompt: sentenceEn,
            spanishPrompt: sentenceEs,
            correctAnswer: correct,
            explanation:
              noun.gender === 'm'
                ? `Masculine singular combines into "${correct}".`
                : `Feminine singular uses "${correct}".`,
          },
        };
      }
      return {
        conceptId: noun.id,
        frameId: `s5_contr_${isTo ? 'to' : 'from'}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: 'FOUR_CHOICE',
          tableLabel,
          dishName,
          englishPrompt: sentenceEn,
          spanishPrompt: sentenceEs,
          choices: shuffleArray(['al', 'del', 'a la', 'de la']),
          correctAnswer: correct,
          explanation: `"${isTo ? 'to' : 'from/of'} the ${noun.englishSg}" is "${correct} ${noun.singular}".`,
        },
      };
    }

    default:
      return null;
  }
}
