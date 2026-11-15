import { ALL_ADJECTIVES } from '../../data/vocabCatalog';
import { NounEntry } from '../../types/game';
import {
  addTrapTokens,
  capitalize,
  cleanAdjEnglish,
  defArt,
  getAdjectiveForm,
  getEnglishComparative,
  getEnglishSuperlative,
  getMatchingAdjectives,
  indefArt,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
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

export function buildArticlesNounsStep(ctx: StepBuildContext): StepBuildOutput | null {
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
      const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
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
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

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

    // STEP 17: Demonstratives & Quantifiers
    case 17: {
      const countablePool = activeNouns.filter((n) => !n.invariablePlural);
      const noun = pickNoun(countablePool.length > 0 ? countablePool : activeNouns);
      const isPlural = noun.invariablePlural ? true : Math.random() < 0.5;
      const targetNoun = isPlural ? noun.plural : noun.singular;

      if (Math.random() < 0.3 && isPlural) {
        const quant = pickRandom([
          { key: 'many', m_pl: 'muchos', f_pl: 'muchas' },
          { key: 'few', m_pl: 'pocos', f_pl: 'pocas' },
        ]);
        const correctQ = noun.gender === 'm' ? quant.m_pl : quant.f_pl;
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = ['Hay', correctQ, targetNoun];
          return {
            conceptId: noun.id,
            frameId: `s17_quant_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `There are ${quant.key} ${noun.englishPl}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                noun.gender === 'm' ? quant.f_pl : quant.m_pl,
                'son',
              ]),
              correctAnswer: tokens.join(' '),
              explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} plural, so use "${correctQ}".`,
            },
          };
        }
        return {
          conceptId: noun.id,
          frameId: `s17_quant_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `There are ${quant.key} ${noun.englishPl}.`,
            spanishPrompt: `Hay ___ ${targetNoun}.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? [quant.m_pl, quant.f_pl]
                : shuffleArray(['muchos', 'muchas', 'pocos', 'pocas']),
            correctAnswer: correctQ,
            explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} plural, so use "${correctQ}".`,
          },
        };
      }

      const dist = pickRandom(['near', 'mid', 'far'] as const);
      const demMap = {
        near: { m_sg: 'este', f_sg: 'esta', m_pl: 'estos', f_pl: 'estas', enSg: 'this', enPl: 'these', suffix: '' },
        mid: { m_sg: 'ese', f_sg: 'esa', m_pl: 'esos', f_pl: 'esas', enSg: 'that', enPl: 'those', suffix: '' },
        far: { m_sg: 'aquel', f_sg: 'aquella', m_pl: 'aquellos', f_pl: 'aquellas', enSg: 'that', enPl: 'those', suffix: ' (over there)' },
      }[dist];

      const correctDem =
        noun.gender === 'm'
          ? isPlural ? demMap.m_pl : demMap.m_sg
          : isPlural ? demMap.f_pl : demMap.f_sg;
      const targetEng = `${isPlural ? demMap.enPl : demMap.enSg} ${
        isPlural ? noun.englishPl : noun.englishSg
      }${demMap.suffix}`;
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES, 'ser'));
        const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
        const cop = isPlural ? 'son' : 'es';
        const tokens = [correctDem, targetNoun, cop, adjForm];
        return {
          conceptId: noun.id,
          frameId: `s17_${dist}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${capitalize(targetEng)} ${isPlural ? 'are' : 'is'} ${cleanAdjEnglish(adj.english)}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              noun.gender === 'm' ? demMap.f_sg : demMap.m_sg,
              isPlural ? 'es' : 'son',
            ]),
            correctAnswer: tokens.join(' '),
            explanation: `"${targetNoun}" takes demonstrative "${correctDem}" + "${cop} ${adjForm}".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s17_${dist}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `How do you say "${targetEng}"?`,
          spanishPrompt: `___ ${targetNoun}`,
          choices: shuffleArray([demMap.m_sg, demMap.f_sg, demMap.m_pl, demMap.f_pl]),
          correctAnswer: correctDem,
          explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
            isPlural ? 'plural' : 'singular'
          }, so use "${correctDem}".`,
        },
      };
    }

    // STEP 18: Comparatives & Superlatives (relative el más... / el mejor / -ísimo)
    case 18: {
      const compPool = activeNouns.filter(
        (n) =>
          (n.category === 'food' || n.category === 'drink' || n.category === 'object') &&
          isPhysicalNoun(n) &&
          !n.invariablePlural
      );
      const n1 = pickNoun(compPool.length >= 2 ? compPool : activeNouns);
      const n2Pool = compPool.filter((n) => n.category === n1.category && n.id !== n1.id);
      const n2 = pickRandom(n2Pool.length > 0 ? n2Pool : activeNouns.filter((n) => n.id !== n1.id));

      // Superlatives branch (~25% or 55% in Step 18 deepening at Shift 96+)
      const superChance = levelNumber >= 96 ? 0.55 : 0.25;
      if (Math.random() < superChance) {
        const compAdjs = getMatchingAdjectives(n1, activeAdjs, ALL_ADJECTIVES, 'ser').filter(
          (a) => a.supportsComparative !== false
        );
        const adj = pickAdj(compAdjs.length > 0 ? compAdjs : ALL_ADJECTIVES.filter((a) => a.supportsComparative !== false));
        const adjEnglish = cleanAdjEnglish(adj.english);
        const adjForm = getAdjectiveForm(adj, n1.gender, 'sg');
        const art = defArt(n1, false);
        const useBestWorst = Math.random() < 0.35;

        if (useBestWorst) {
          const isBest = Math.random() < 0.65;
          const ans = isBest ? 'mejor' : 'peor';
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          if (mode === 'SCRAMBLE') {
            const tokens = ['Este', n1.singular, 'es', art, ans, 'de', 'todos'];
            if (n1.gender === 'f') tokens[0] = 'Esta';
            return {
              conceptId: n1.id,
              frameId: `s18_sup_irreg_${mode}`,
              question: {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish superlative:',
                spanishPrompt: `This ${n1.englishSg} is the ${isBest ? 'best' : 'worst'} of all.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['más', 'bueno', 'malo']),
                correctAnswer: tokens.join(' '),
                explanation: `Superlative uses "${art} ${ans}" ("the ${isBest ? 'best' : 'worst'}").`,
              },
            };
          }
          return {
            conceptId: n1.id,
            frameId: `s18_sup_irreg_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `This ${n1.englishSg} is the ${isBest ? 'best' : 'worst'} in the café.`,
              spanishPrompt: `${n1.gender === 'f' ? 'Esta' : 'Este'} ${n1.singular} es ${art} ___ del café.`,
              choices: uniqueFourChoices(ans, ['más bueno', 'peor', 'mejor', 'buenísimo']),
              correctAnswer: ans,
              explanation: `Use "${art} ${ans}" for "the ${isBest ? 'best' : 'worst'}" — never "el más bueno/malo".`,
            },
          };
        }

        const supPhrase = `más ${adjForm}`;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [art, n1.singular, 'más', adjForm, 'de', 'la', 'ciudad'];
          return {
            conceptId: adj.id,
            frameId: `s18_sup_reg_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish superlative:',
              spanishPrompt: `The ${getEnglishSuperlative(adjEnglish)} ${n1.englishSg} in the city`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['muy', 'que', 'como']),
              correctAnswer: tokens.join(' '),
              explanation: `Superlatives use article + noun + "más" + adjective + "de": "${art} ${n1.singular} más ${adjForm}".`,
            },
          };
        }
        return {
          conceptId: adj.id,
          frameId: `s18_sup_reg_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `It is the ${getEnglishSuperlative(adjEnglish)} ${n1.englishSg} on the menu.`,
            spanishPrompt: `Es ${art} ${n1.singular} ___ del menú.`,
            choices: uniqueFourChoices(supPhrase, [
              `muy ${adjForm}`,
              `tan ${adjForm}`,
              `como ${adjForm}`,
              `mejor ${adjForm}`,
            ]),
            correctAnswer: supPhrase,
            acceptedAlternatives: [`${art} ${supPhrase}`],
            explanation: `Superlative takes "${art} ${n1.singular} más ${adjForm} de...".`,
          },
        };
      }

      // 25% irregular mejor / peor comparative
      if (Math.random() < 0.25) {
        const isBetter = Math.random() < 0.65;
        const ans = isBetter ? 'mejor' : 'peor';
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [defArt(n1), n1.singular, 'es', ans, 'que', defArt(n2), n2.singular];
          return {
            conceptId: n1.id,
            frameId: `s18_irreg_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish comparison:',
              spanishPrompt: `The ${n1.englishSg} is ${isBetter ? 'better' : 'worse'} than the ${n2.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['más', 'como']),
              correctAnswer: tokens.join(' '),
              explanation: `Use irregular "${ans} que" instead of "más bueno/malo".`,
            },
          };
        }
        return {
          conceptId: n1.id,
          frameId: `s18_irreg_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${n1.englishSg} is ${isBetter ? 'better' : 'worse'} than the ${n2.englishSg}.`,
            spanishPrompt: `${capitalize(defArt(n1))} ${n1.singular} es ___ que ${defArt(n2)} ${n2.singular}.`,
            choices: shuffleArray(['mejor', 'más bueno', 'peor', 'tan bueno']),
            correctAnswer: ans,
            explanation: `Use irregular "${ans}" instead of "${isBetter ? 'más bueno' : 'más malo'}".`,
          },
        };
      }

      const compAdjs = getMatchingAdjectives(n1, activeAdjs, ALL_ADJECTIVES, 'ser').filter(
        (a) => a.supportsComparative !== false
      );
      const adj = pickAdj(compAdjs.length > 0 ? compAdjs : ALL_ADJECTIVES);
      const adjEnglish = cleanAdjEnglish(adj.english);
      const adjForm = getAdjectiveForm(adj, n1.gender, 'sg');
      const art1 = defArt(n1);
      const art2 = defArt(n2);
      const isEquality = Math.random() < 0.4;
      const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const compWord = isEquality ? 'tan' : 'más';
        const linkWord = isEquality ? 'como' : 'que';
        const tokens = [art1, n1.singular, 'es', compWord, adjForm, linkWord, art2, n2.singular];
        return {
          conceptId: adj.id,
          frameId: `s18_${isEquality ? 'eq' : 'comp'}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish comparison:',
            spanishPrompt: isEquality
              ? `The ${n1.englishSg} is as ${adjEnglish} as the ${n2.englishSg}.`
              : `The ${n1.englishSg} is ${getEnglishComparative(adjEnglish)} than the ${n2.englishSg}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [isEquality ? 'que' : 'como', 'muy']),
            correctAnswer: tokens.join(' '),
            explanation: isEquality
              ? `"Tan + adjective + como" means "as ... as".`
              : `"Más + adjective + que" means "more / -er ... than".`,
          },
        };
      }

      if (isEquality) {
        return {
          conceptId: adj.id,
          frameId: `s18_eq_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${n1.englishSg} is as ${adjEnglish} as the ${n2.englishSg}.`,
            spanishPrompt: `${capitalize(art1)} ${n1.singular} es tan ${adjForm} ___ ${art2} ${n2.singular}.`,
            choices: mode === 'BINARY_TOGGLE' ? ['como', 'que'] : shuffleArray(['como', 'que', 'más', 'tan']),
            correctAnswer: 'como',
            explanation: `"Tan + adjective + como" means "as ... as".`,
          },
        };
      }
      return {
        conceptId: adj.id,
        frameId: `s18_comp_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `The ${n1.englishSg} is ${getEnglishComparative(adjEnglish)} than the ${n2.englishSg}.`,
          spanishPrompt: `${capitalize(art1)} ${n1.singular} es más ${adjForm} ___ ${art2} ${n2.singular}.`,
          choices: mode === 'BINARY_TOGGLE' ? ['que', 'como'] : shuffleArray(['que', 'como', 'de', 'tan']),
          correctAnswer: 'que',
          explanation: `"Más + adjective + que" means "more / -er ... than".`,
        },
      };
    }

    // STEP 33: Possessive Adjectives (mi, tu, su, nuestro)
    case 33: {
      const noun = pickNoun(activeNouns);
      const isPlural = noun.invariablePlural ? true : Math.random() < 0.45;
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const engNoun = isPlural ? noun.englishPl : noun.englishSg;
      const possSpec = pickRandom([
        { key: 'my', m_sg: 'mi', f_sg: 'mi', m_pl: 'mis', f_pl: 'mis' },
        { key: 'your', m_sg: 'tu', f_sg: 'tu', m_pl: 'tus', f_pl: 'tus' },
        { key: 'their', m_sg: 'su', f_sg: 'su', m_pl: 'sus', f_pl: 'sus' },
        { key: 'our', m_sg: 'nuestro', f_sg: 'nuestra', m_pl: 'nuestros', f_pl: 'nuestras' },
      ]);
      const correctPoss =
        noun.gender === 'm'
          ? isPlural ? possSpec.m_pl : possSpec.m_sg
          : isPlural ? possSpec.f_pl : possSpec.f_sg;
      const distractors = shuffleArray(
        Array.from(
          new Set(
            ['mi', 'mis', 'tu', 'tus', 'su', 'sus', 'nuestro', 'nuestra', 'nuestros', 'nuestras'].filter(
              (p) => p !== correctPoss
            )
          )
        )
      ).slice(0, 3);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES, 'ser'));
        const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
        const cop = isPlural ? 'son' : 'es';
        const tokens = [correctPoss, targetNoun, cop, adjForm];
        return {
          conceptId: noun.id,
          frameId: `s33_${possSpec.key}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${capitalize(possSpec.key)} ${engNoun} ${isPlural ? 'are' : 'is'} ${cleanAdjEnglish(adj.english)}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              ...distractors.slice(0, 2),
              isPlural ? 'es' : 'son',
            ]),
            correctAnswer: tokens.join(' '),
            explanation: `"${possSpec.key} ${engNoun}" is "${correctPoss} ${targetNoun}" + "${cop} ${adjForm}".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s33_${possSpec.key}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `How do you say "${possSpec.key} ${engNoun}"?`,
          spanishPrompt: `___ ${targetNoun}`,
          choices: shuffleArray([correctPoss, ...distractors]),
          correctAnswer: correctPoss,
          explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
            isPlural ? 'plural' : 'singular'
          }, so "${possSpec.key}" is "${correctPoss}".`,
        },
      };
    }

    // STEP 45: Spatial & Time Prepositions (debajo de, delante de, detrás de, al lado de, entre, desde, hasta, durante)
    case 45: {
      if (Math.random() < 0.35) {
        // Time prepositions: desde / hasta / durante / antes de / después de
        const timeFrames = [
          {
            id: 'desde',
            esPrefix: 'Trabajo',
            esMid: 'las nueve todos los días.',
            en: 'I work from / starting at nine every day.',
            ans: 'desde',
            wrong: ['hasta', 'durante', 'entre'],
            exp: '"Desde" marks the starting point in time ("from / since").',
          },
          {
            id: 'hasta',
            esPrefix: 'La tienda está abierta',
            esMid: 'las ocho.',
            en: 'The shop is open until eight.',
            ans: 'hasta',
            wrong: ['desde', 'durante', 'delante de'],
            exp: '"Hasta" marks the endpoint ("until").',
          },
          {
            id: 'durante',
            esPrefix: 'Viajamos mucho',
            esMid: 'el verano.',
            en: 'We travel a lot during the summer.',
            ans: 'durante',
            wrong: ['desde', 'hasta', 'entre'],
            exp: '"Durante" means "during" a period of time.',
          },
          {
            id: 'antes_de',
            esPrefix: 'Me lavo las manos',
            esMid: 'comer.',
            en: 'I wash my hands before eating.',
            ans: 'antes de',
            wrong: ['después de', 'durante', 'hasta'],
            exp: '"Antes de + infinitive" means "before doing something".',
          },
          {
            id: 'despues_de',
            esPrefix: 'Descanso un poco',
            esMid: 'trabajar.',
            en: 'I rest a little after working.',
            ans: 'después de',
            wrong: ['antes de', 'desde', 'entre'],
            exp: '"Después de + infinitive" means "after doing something".',
          },
        ];
        const tf = pickRandom(timeFrames);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [...tf.esPrefix.split(' '), ...tf.ans.split(' '), ...tf.esMid.replace('.', '').split(' ')];
          return {
            conceptId: `s45_${tf.id}`,
            frameId: `s45_${tf.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: tf.en,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [tf.wrong[0], 'para']),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: tf.ans.includes('é'),
              explanation: tf.exp,
            },
          };
        }
        return {
          conceptId: `s45_${tf.id}`,
          frameId: `s45_${tf.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: tf.en,
            spanishPrompt: `${tf.esPrefix} ___ ${tf.esMid}`,
            choices: uniqueFourChoices(tf.ans, tf.wrong),
            correctAnswer: tf.ans,
            strictGrammaticalAccent: tf.ans.includes('é'),
            explanation: tf.exp,
          },
        };
      }

      // Spatial prepositions
      const itemPool = activeNouns.filter(
        (n) => (n.category === 'object' || n.category === 'kitchen') && isPhysicalNoun(n) && !n.invariablePlural
      );
      const subjectItem = pickNoun(
        itemPool.length > 0
          ? itemPool
          : [{ id: 'n59', singular: 'llave', plural: 'llaves', gender: 'f', englishSg: 'key', englishPl: 'keys', category: 'object' } as NounEntry]
      );
      const anchorPool = activeNouns.filter(
        (n) => (n.category === 'place' || n.category === 'kitchen') && n.id !== subjectItem.id
      );
      const anchor = pickRandom(
        anchorPool.length > 0
          ? anchorPool
          : [{ id: 'n33', singular: 'mesa', plural: 'mesas', gender: 'f', englishSg: 'table', englishPl: 'tables', category: 'kitchen' } as NounEntry]
      );

      if (Math.random() < 0.25 && anchorPool.length >= 2) {
        const anchor2 = pickRandom(anchorPool.filter((a) => a.id !== anchor.id)) || anchor;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        const tokens = [defArt(subjectItem), subjectItem.singular, 'está', 'entre', defArt(anchor), anchor.singular, 'y', defArt(anchor2), anchor2.singular];
        if (mode === 'SCRAMBLE') {
          return {
            conceptId: 'p_entre',
            frameId: `s45_entre_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `The ${subjectItem.englishSg} is between the ${anchor.englishSg} and the ${anchor2.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['debajo', 'de', 'es']),
              correctAnswer: tokens.join(' '),
              explanation: `"Entre" means "between" (and does NOT take "de").`,
            },
          };
        }
        return {
          conceptId: 'p_entre',
          frameId: `s45_entre_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${subjectItem.englishSg} is between the ${anchor.englishSg} and the ${anchor2.englishSg}.`,
            spanishPrompt: `${capitalize(defArt(subjectItem))} ${subjectItem.singular} está ___ ${defArt(anchor)} ${anchor.singular} y ${defArt(anchor2)} ${anchor2.singular}.`,
            choices: uniqueFourChoices('entre', ['debajo de', 'al lado de', 'detrás de', 'encima de']),
            correctAnswer: 'entre',
            explanation: `"Entre" means "between" (without "de").`,
          },
        };
      }

      const preps = [
        { id: 'sobre', base: 'sobre', en: 'on top of', noDe: true },
        { id: 'debajo', base: 'debajo de', en: 'under', noDe: false },
        { id: 'delante', base: 'delante de', en: 'in front of', noDe: false },
        { id: 'detras', base: 'detrás de', en: 'behind', noDe: false },
        { id: 'al_lado', base: 'al lado de', en: 'next to', noDe: false },
        { id: 'enfrente', base: 'enfrente de', en: 'across from', noDe: false },
      ];
      const prep = pickRandom(preps);
      // Contract de + el -> del
      const fullPrepPhrase = prep.noDe
        ? `${prep.base} ${defArt(anchor)} ${anchor.singular}`
        : anchor.gender === 'm' && !anchor.singularArticle
        ? `${prep.base.slice(0, -3)} del ${anchor.singular}`
        : `${prep.base} ${defArt(anchor)} ${anchor.singular}`;

      const needsDel = !prep.noDe && anchor.gender === 'm' && !anchor.singularArticle;
      const expectedAnswer = needsDel ? `${prep.base.slice(0, -2)}del` : `${prep.base} ${defArt(anchor)}`;
      const promptAfter = anchor.singular;

      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = [defArt(subjectItem), subjectItem.singular, 'está', ...fullPrepPhrase.split(' ')];
        return {
          conceptId: `p_${prep.id}`,
          frameId: `s45_${prep.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `The ${subjectItem.englishSg} is ${prep.en} the ${anchor.englishSg}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, ['entre', 'es', needsDel ? 'el' : 'del']),
            correctAnswer: tokens.join(' '),
            strictGrammaticalAccent: prep.base.includes('á'),
            explanation: `"${capitalize(prep.en)}" uses "${prep.base}"${needsDel ? ' (+ el → del)' : ''}.`,
          },
        };
      }

      const distractors = preps
        .filter((p) => p.id !== prep.id)
        .map((p) => {
          if (p.noDe) return `${p.base} ${defArt(anchor)}`;
          return needsDel ? `${p.base.slice(0, -2)}del` : `${p.base} ${defArt(anchor)}`;
        });

      return {
        conceptId: `p_${prep.id}`,
        frameId: `s45_${prep.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `The ${subjectItem.englishSg} is ${prep.en} the ${anchor.englishSg}.`,
          spanishPrompt: `${capitalize(defArt(subjectItem))} ${subjectItem.singular} está ___ ${promptAfter}.`,
          choices: uniqueFourChoices(expectedAnswer, distractors),
          correctAnswer: expectedAnswer,
          strictGrammaticalAccent: expectedAnswer.includes('á'),
          explanation: `"${capitalize(prep.en)}" is "${prep.base}"${needsDel ? ' (+ el → del)' : ''}.`,
        },
      };
    }

    // STEP 51: Muy vs. Mucho, Stressed Possessives (mío/tuyo/suyo) & Conmigo/Contigo
    case 51: {
      const branch = Math.random();
      if (branch < 0.38) {
        // muy vs mucho/a/os/as
        const useNoun = Math.random() < 0.55;
        if (useNoun) {
          const quantNouns = activeNouns.filter((n) => isPhysicalNoun(n) && !n.invariablePlural);
          const noun = pickNoun(quantNouns.length > 0 ? quantNouns : activeNouns);
          const isPl = Math.random() < 0.6;
          const targetNoun = isPl ? noun.plural : noun.singular;
          const ans =
            noun.gender === 'm'
              ? isPl ? 'muchos' : 'mucho'
              : isPl ? 'muchas' : 'mucha';
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
          if (mode === 'SCRAMBLE') {
            const tokens = ['Hoy', 'hay', ans, targetNoun, 'aquí'];
            return {
              conceptId: noun.id,
              frameId: `s51_mucho_${mode}`,
              question: {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `Today there ${isPl ? 'are' : 'is'} ${isPl ? 'many' : 'a lot of'} ${
                  isPl ? noun.englishPl : noun.englishSg
                } here.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['muy', ans === 'muchos' ? 'muchas' : 'mucho']),
                correctAnswer: tokens.join(' '),
                explanation: `Before nouns, use "mucho/a/os/as" (agreeing in gender & number), never "muy".`,
              },
            };
          }
          return {
            conceptId: noun.id,
            frameId: `s51_mucho_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `Today there ${isPl ? 'are' : 'is'} ${isPl ? 'many' : 'a lot of'} ${
                isPl ? noun.englishPl : noun.englishSg
              } here.`,
              spanishPrompt: `Hoy hay ___ ${targetNoun} aquí.`,
              choices: uniqueFourChoices(ans, ['muy', 'mucho', 'mucha', 'muchos', 'muchas']),
              correctAnswer: ans,
              explanation: `Before nouns ("${targetNoun}"), use "${ans}" — "muy" only modifies adjectives/adverbs.`,
            },
          };
        }

        // muy + adjective
        const noun = pickNoun(activeNouns.filter((n) => isPhysicalNoun(n) && !n.invariablePlural));
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES, 'ser'));
        const adjForm = getAdjectiveForm(adj, noun.gender, 'sg');
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [defArt(noun), noun.singular, 'es', 'muy', adjForm];
          return {
            conceptId: 'p_muy',
            frameId: `s51_muy_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `The ${noun.englishSg} is very ${cleanAdjEnglish(adj.english)}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['mucho', 'mucha']),
              correctAnswer: tokens.join(' '),
              explanation: `Before an adjective ("${adjForm}"), always use invariable "muy".`,
            },
          };
        }
        return {
          conceptId: 'p_muy',
          frameId: `s51_muy_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${noun.englishSg} is very ${cleanAdjEnglish(adj.english)}.`,
            spanishPrompt: `${capitalize(defArt(noun))} ${noun.singular} es ___ ${adjForm}.`,
            choices: ['muy', 'mucho'],
            correctAnswer: 'muy',
            explanation: `Before an adjective ("${adjForm}"), always use invariable "muy", never "mucho".`,
          },
        };
      }

      if (branch < 0.72) {
        // Stressed possessives: mío, tuyo, suyo (matching gender/number!)
        const itemPool = activeNouns.filter((n) => isPhysicalNoun(n) && !n.invariablePlural);
        const noun = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
        const isPl = Math.random() < 0.4;
        const dem =
          noun.gender === 'm'
            ? isPl ? 'Estos' : 'Este'
            : isPl ? 'Estas' : 'Esta';
        const targetNoun = isPl ? noun.plural : noun.singular;
        const cop = isPl ? 'son' : 'es';
        const spec = pickRandom([
          { id: 'p_mio', en: 'mine', m_sg: 'mío', f_sg: 'mía', m_pl: 'míos', f_pl: 'mías' },
          { id: 'p_tuyo', en: 'yours (informal)', m_sg: 'tuyo', f_sg: 'tuya', m_pl: 'tuyos', f_pl: 'tuyas' },
          { id: 'p_suyo', en: 'his / hers / theirs', m_sg: 'suyo', f_sg: 'suya', m_pl: 'suyos', f_pl: 'suyas' },
        ]);
        const ans =
          noun.gender === 'm'
            ? isPl ? spec.m_pl : spec.m_sg
            : isPl ? spec.f_pl : spec.f_sg;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [dem.toLowerCase(), targetNoun, cop, ans];
          return {
            conceptId: spec.id,
            frameId: `s51_poss_${spec.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${isPl ? 'These' : 'This'} ${isPl ? noun.englishPl : noun.englishSg} ${
                isPl ? 'are' : 'is'
              } ${spec.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                ans === spec.m_sg ? spec.f_sg : spec.m_sg,
                'mi',
                'tu',
              ]),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: ans.includes('í'),
              explanation: `After "ser", stressed possessives match the object in gender & number: "${ans}".`,
            },
          };
        }
        return {
          conceptId: spec.id,
          frameId: `s51_poss_${spec.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${isPl ? 'These' : 'This'} ${isPl ? noun.englishPl : noun.englishSg} ${
              isPl ? 'are' : 'is'
            } ${spec.en}.`,
            spanishPrompt: `${dem} ${targetNoun} ${cop} ___.`,
            choices: shuffleArray([spec.m_sg, spec.f_sg, spec.m_pl, spec.f_pl]),
            correctAnswer: ans,
            strictGrammaticalAccent: ans.includes('í'),
            explanation: `Stressed possessives agree with "${targetNoun}" (${noun.gender === 'm' ? 'masc.' : 'fem.'} ${
              isPl ? 'pl.' : 'sg.'
            }) → "${ans}".`,
          },
        };
      }

      // conmigo / contigo
      const place = pickNoun(activeNouns.filter((n) => n.category === 'place'));
      const isWithMe = Math.random() < 0.55;
      const ans = isWithMe ? 'conmigo' : 'contigo';
      const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const prepTokens = place.gender === 'm' ? ['al'] : ['a', 'la'];
        const tokens = isWithMe
          ? ['¿Quieres', 'venir', 'conmigo', ...prepTokens, `${place.singular}?`]
          : ['Voy', 'contigo', ...prepTokens, place.singular];
        return {
          conceptId: isWithMe ? 'p_conmigo' : 'p_contigo',
          frameId: `s51_${ans}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: isWithMe
              ? `Do you want to come with me to the ${place.englishSg}?`
              : `I am going with you (informal) to the ${place.englishSg}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [isWithMe ? 'contigo' : 'conmigo', 'con']),
            correctAnswer: tokens.join(' ').replace('?', ''),
            acceptedAlternatives: [tokens.join(' ')],
            explanation: `Use "${ans}" — never "con mí" or "con ti".`,
          },
        };
      }
      return {
        conceptId: isWithMe ? 'p_conmigo' : 'p_contigo',
        frameId: `s51_${ans}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: isWithMe
            ? `Do you want to come with me to the ${place.englishSg}?`
            : `I am going with you (informal) to the ${place.englishSg}.`,
          spanishPrompt: isWithMe
            ? `¿Quieres venir ___ ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular}?`
            : `Voy ___ ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular}.`,
          choices:
            mode === 'BINARY_TOGGLE'
              ? [ans, isWithMe ? 'con mí' : 'con ti']
              : uniqueFourChoices(ans, [isWithMe ? 'con mí' : 'con ti', isWithMe ? 'contigo' : 'conmigo', 'con yo']),
          correctAnswer: ans,
          explanation: `"With ${isWithMe ? 'me' : 'you'}" always contracts into "${ans}" (never "con mí / con ti").`,
        },
      };
    }

    default:
      return null;
  }
}
