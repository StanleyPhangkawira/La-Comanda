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
export function buildPorParaStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    case 51: {
      const branch = Math.random();
      if (branch < 0.38) {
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
