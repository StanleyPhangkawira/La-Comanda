import { getCurriculumTierForLevel } from '../../../data/curriculum/worldScale';
import { ALL_ADJECTIVES } from '../../../data/vocabCatalog';
import { NounEntry } from '../../../types/game';
import {
  addTrapTokens,
  capitalize,
  cleanAdjEnglish,
  defArt,
  getAdjectiveForm,
  getEnglishComparative,
  getEnglishSuperlative,
  getMatchingAdjectives,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
} from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';
export function buildDeterminersStep(ctx: StepBuildContext): StepBuildOutput | null {
  const {
    qId,
    stepId,
    stepTitle,
    tableLabel,
    dishName,
    levelNumber,
    activeNouns,
    activeAdjs,
    activeVerbs,
    pickNoun,
    pickVerb,
    pickAdj,
    chooseMode,
    tracker,
  } = ctx;



  switch (stepId) {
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

      const superChance = getCurriculumTierForLevel(levelNumber) >= 6 ? 0.55 : 0.25;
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
    default:
      return null;
  }
}
