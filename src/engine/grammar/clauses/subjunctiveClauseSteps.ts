import { SUBJECT_PRONOUNS } from '../../../data/lexicon';
import { ALL_NOUNS, ALL_VERBS } from '../../../data/vocabCatalog';
import { pickFreshId } from '../../shiftSession';
import {
  addTrapTokens,
  capitalize,
  defArt,
  getDop,
  getDynamicComplementsForVerb,
  getEnglishVerbBase,
  getNaturalEnglishSubject,
  indefArt,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
} from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';
export function buildSubjunctiveClauseStep(ctx: StepBuildContext): StepBuildOutput | null {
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

  const personalVerbs = activeVerbs.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);

  switch (stepId) {
    case 37: {
      const modeType = Math.random();
      const subj = pickRandom([
        { pr: 'yo', en: 'I', saber: 'sé', conocer: 'conozco', is3rd: false },
        { pr: 'tú', en: 'you (informal)', saber: 'sabes', conocer: 'conoces', is3rd: false },
        { pr: 'él', en: 'he', saber: 'sabe', conocer: 'conoce', is3rd: true },
        { pr: 'nosotros', en: 'we', saber: 'sabemos', conocer: 'conocemos', is3rd: false },
        { pr: 'ellos', en: 'they', saber: 'saben', conocer: 'conocen', is3rd: false },
      ]);

      if (modeType < 0.42) {
        const verb = pickVerb(personalVerbs.length > 0 ? personalVerbs : activeVerbs);
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [subj.pr, subj.saber, verb.infinitive, 'muy', 'bien'];
          return {
            conceptId: verb.id,
            frameId: `s37_skill_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} how to ${getEnglishVerbBase(verb)} very well.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [subj.conocer, 'cómo']),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[subj.saber, verb.infinitive, 'muy', 'bien'].join(' ')],
              strictGrammaticalAccent: subj.saber === 'sé',
              explanation: `Knowing how to do a skill uses "saber" (${subj.saber}) + infinitive.`,
            },
          };
        }
        return {
          conceptId: verb.id,
          frameId: `s37_skill_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} how to ${getEnglishVerbBase(verb)} very well.`,
            spanishPrompt: `${capitalize(subj.pr)} ___ ${verb.infinitive} muy bien.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? [subj.saber, subj.conocer]
                : uniqueFourChoices(subj.saber, [subj.conocer, 'sabemos', 'conocemos', 'sé', 'conozco', 'sabe', 'conoce']),
            correctAnswer: subj.saber,
            strictGrammaticalAccent: subj.saber === 'sé',
            explanation: `Knowing how to do a skill uses "saber" (${subj.saber}).`,
          },
        };
      } else if (modeType < 0.68) {
        const places = activeNouns.filter((n) => n.category === 'place');
        const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [subj.pr, subj.conocer, 'bien', defArt(place), place.singular];
          return {
            conceptId: place.id,
            frameId: `s37_place_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} the ${place.englishSg} very well.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [subj.saber, 'a']),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[subj.conocer, 'bien', defArt(place), place.singular].join(' ')],
              explanation: `Being familiar with a place uses "conocer" (${subj.conocer}).`,
            },
          };
        }
        return {
          conceptId: place.id,
          frameId: `s37_place_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} the ${place.englishSg} very well.`,
            spanishPrompt: `${capitalize(subj.pr)} ___ bien ${defArt(place)} ${place.singular}.`,
            choices: [subj.conocer, subj.saber],
            correctAnswer: subj.conocer,
            explanation: `Being familiar with a place uses "conocer" (${subj.conocer}).`,
          },
        };
      } else if (modeType < 0.85) {
        const person = pickRandom([
          { es: 'a mi profesor', en: 'my teacher' },
          { es: 'a tu hermana', en: 'your sister' },
          { es: 'al médico', en: 'the doctor' },
          { es: 'a la camarera', en: 'the waitress' },
        ]);
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
        return {
          conceptId: `s37_person_${subj.pr}`,
          frameId: `s37_person_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} ${person.en}.`,
            spanishPrompt: `${capitalize(subj.pr)} ___ ${person.es}.`,
            choices: [subj.conocer, subj.saber],
            correctAnswer: subj.conocer,
            explanation: `Knowing a person always uses "conocer + a" (${subj.conocer}).`,
          },
        };
      } else {
        const places = activeNouns.filter((n) => n.category === 'place');
        const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
        const fact = pickRandom([
          { es: `dónde está ${defArt(place)} ${place.singular}`, en: `where the ${place.englishSg} is` },
          { es: 'qué hora es', en: 'what time it is' },
          { es: 'el precio del billete', en: 'the ticket price' },
        ]);
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
        return {
          conceptId: place.id,
          frameId: `s37_fact_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(subj.en)} ${subj.is3rd ? 'knows' : 'know'} ${fact.en}.`,
            spanishPrompt: `${capitalize(subj.pr)} ___ ${fact.es}.`,
            choices: [subj.saber, subj.conocer],
            correctAnswer: subj.saber,
            strictGrammaticalAccent: subj.saber === 'sé',
            explanation: `Facts and information use "saber" (${subj.saber}).`,
          },
        };
      }
    }

    // STEP 38: Indefinites & Negatives
    case 38: {
      const kind = Math.random();
      if (kind < 0.36) {
        const act = pickRandom([
          { es: 'quiero', en: 'want' },
          { es: 'tengo', en: 'have' },
          { es: 'compro', en: 'buy' },
          { es: 'necesito', en: 'need' },
          { es: 'veo', en: 'see' },
        ]);
        const isNeg = Math.random() < 0.6;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (isNeg) {
          if (mode === 'SCRAMBLE') {
            const tokens = ['No', act.es, 'nada', 'ahora'];
            return {
              conceptId: 's38_nada',
              frameId: `s38_nada_${mode}`,
              question: {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `I do not ${act.en} anything right now.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['algo', 'nadie']),
                correctAnswer: tokens.join(' '),
                explanation: `Double negative in Spanish: "No ${act.es} nada".`,
              },
            };
          }
          return {
            conceptId: 's38_nada',
            frameId: `s38_nada_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `I do not ${act.en} anything right now, thank you.`,
              spanishPrompt: `No ${act.es} ___ ahora, gracias.`,
              choices: shuffleArray(['nada', 'algo', 'nadie', 'tampoco']),
              correctAnswer: 'nada',
              explanation: `After "no", "anything / nothing" is "nada".`,
            },
          };
        }
        return {
          conceptId: 's38_algo',
          frameId: `s38_algo_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
            tableLabel,
            dishName,
            englishPrompt: `Do you want something to drink?`,
            spanishPrompt: `¿Quieres tomar ___?`,
            choices: shuffleArray(['algo', 'nada', 'alguien', 'nadie']),
            correctAnswer: 'algo',
            explanation: `Affirmative "something" is "algo".`,
          },
        };
      } else if (kind < 0.72) {
        const places = activeNouns.filter((n) => n.category === 'place');
        const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
        const isNeg = Math.random() < 0.55;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (isNeg) {
          if (mode === 'SCRAMBLE') {
            const tokens = ['Hoy', 'no', 'hay', 'nadie', 'en', defArt(place), place.singular];
            return {
              conceptId: place.id,
              frameId: `s38_nadie_${mode}`,
              question: {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `Nobody is in the ${place.englishSg} today.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, ['alguien', 'nada']),
                correctAnswer: tokens.join(' '),
                explanation: `After "no", "nobody / anyone" is "nadie".`,
              },
            };
          }
          return {
            conceptId: place.id,
            frameId: `s38_nadie_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `Nobody is in the ${place.englishSg} today.`,
              spanishPrompt: `Hoy no hay ___ en ${defArt(place)} ${place.singular}.`,
              choices: shuffleArray(['nadie', 'alguien', 'nada', 'algo']),
              correctAnswer: 'nadie',
              explanation: `After "no", "nobody / anyone" is "nadie".`,
            },
          };
        }
        return {
          conceptId: place.id,
          frameId: `s38_alguien_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
            tableLabel,
            dishName,
            englishPrompt: `Is there someone in the ${place.englishSg}?`,
            spanishPrompt: `¿Hay ___ en ${defArt(place)} ${place.singular}?`,
            choices: shuffleArray(['alguien', 'nadie', 'algo', 'nada']),
            correctAnswer: 'alguien',
            explanation: `"Someone / anybody" in a question is "alguien".`,
          },
        };
      } else {
        const nounPool = activeNouns.filter(
          (n) => (n.category === 'object' || n.category === 'food' || n.category === 'drink') && isPhysicalNoun(n) && !n.invariablePlural
        );
        const noun = pickNoun(nounPool.length > 0 ? nounPool : activeNouns);
        const isNeg = Math.random() < 0.6;
        const art = indefArt(noun);
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
        if (isNeg) {
          return {
            conceptId: noun.id,
            frameId: `s38_tampoco_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `I don't have ${withIndefiniteArticle(noun.englishSg)} either.`,
              spanishPrompt: `Yo ___ tengo ${art} ${noun.singular}.`,
              choices: ['tampoco', 'también'],
              correctAnswer: 'tampoco',
              explanation: `"Not either / neither" is "tampoco".`,
            },
          };
        }
        return {
          conceptId: noun.id,
          frameId: `s38_tambien_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `I also want ${withIndefiniteArticle(noun.englishSg)}.`,
            spanishPrompt: `Yo ___ quiero ${art} ${noun.singular}.`,
            choices: ['también', 'tampoco'],
            correctAnswer: 'también',
            explanation: `"Also / too" is "también".`,
          },
        };
      }
    }

    // STEP 52: Verbal Periphrases & Relative Pronouns
    default:
      return null;
  }
}
