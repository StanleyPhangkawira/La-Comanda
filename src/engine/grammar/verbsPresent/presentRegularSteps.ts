import {
  ESTAR_CONJUGATION,
  REFLEXIVE_PRONOUNS,
  SER_CONJUGATION,
  SUBJECT_PRONOUNS,
} from '../../../data/lexicon';
import { ALL_ADJECTIVES, ALL_NOUNS, ALL_VERBS } from '../../../data/vocabCatalog';
import { NounEntry, VerbEntry } from '../../../types/game';
import { numberToSpanishWords } from '../../numbersTimeEngine';
import {
  addTrapTokens,
  capitalize,
  cleanAdjEnglish,
  conjugateEnglishPresent,
  defArt,
  getAdjectiveForm,
  getDynamicComplementsForVerb,
  getMatchingAdjectives,
  getNaturalEnglishSubject,
  indefArt,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
} from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';
export function buildPresentRegularStep(ctx: StepBuildContext): StepBuildOutput | null {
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

  const personalActiveVerbs = activeVerbs.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);
  const personalAllVerbs = ALL_VERBS.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);

  switch (stepId) {
    case 7: {
      const branch = Math.random();
      if (branch < 0.45) {
        const nounPool = activeNouns.filter(
          (n) =>
            (n.category === 'food' || n.category === 'drink' || n.category === 'kitchen' || n.category === 'place' || n.category === 'object') &&
            isPhysicalNoun(n) &&
            !n.invariablePlural
        );
        const noun = pickNoun(nounPool.length > 0 ? nounPool : activeNouns);
        const isPlural = Math.random() < 0.4;
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES, 'estar'));
        const adjEnglish = cleanAdjEnglish(adj.english);
        const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
        const art = defArt(noun, isPlural);
        const targetNoun = isPlural ? noun.plural : noun.singular;
        const correctEstar = isPlural ? 'están' : 'está';
        const wrongSer = isPlural ? 'son' : 'es';
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = [art, targetNoun, correctEstar, adjForm];
          return {
            conceptId: noun.id,
            frameId: `s7_state_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
                isPlural ? 'are' : 'is'
              } ${adjEnglish} right now.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                wrongSer,
                isPlural ? 'está' : 'están',
                'muy',
              ]),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: true,
              explanation: `Current state (${adjEnglish}) uses "estar" (${correctEstar}) + "${adjForm}".`,
            },
          };
        }

        return {
          conceptId: noun.id,
          frameId: `s7_state_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
              isPlural ? 'are' : 'is'
            } ${adjEnglish} right now.`,
            spanishPrompt: `${capitalize(art)} ${targetNoun} ___ ${adjForm}.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? [correctEstar, wrongSer]
                : shuffleArray(['está', 'están', 'es', 'son']),
            correctAnswer: correctEstar,
            strictGrammaticalAccent: true,
            explanation: `Current state or condition (${adjEnglish}) uses "estar" (${correctEstar}), not "ser".`,
          },
        };
      } else {
        const subj = pickRandom(SUBJECT_PRONOUNS);
        const nat = getNaturalEnglishSubject(subj);
        const conjEstar = ESTAR_CONJUGATION[subj.personKey];
        const distractors = shuffleArray(
          Object.values(ESTAR_CONJUGATION).filter((v) => v !== conjEstar)
        ).slice(0, 3);

        const places = activeNouns.filter((n) => n.category === 'place' && n.singular !== 'mundo' && n.singular !== 'lugar');
        const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
        const placeArt = defArt(place);
        const useMood = Math.random() < 0.4;

        if (useMood) {
          const moodPool = activeAdjs.filter(
            (a) => a.copula === 'estar' && a.applicableCategories.includes('person')
          );
          const moodAdj =
            moodPool.length > 0 ? pickAdj(moodPool) : ALL_ADJECTIVES.find((a) => a.id === 'a34')!;
          const moodForm = getAdjectiveForm(moodAdj, subj.gender, subj.number);
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

          if (mode === 'SCRAMBLE') {
            const tokens = ['Hoy', subj.pronoun, conjEstar, moodForm];
            return {
              conceptId: moodAdj.id,
              frameId: `s7_mood_${mode}`,
              question: {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `Today ${nat.withNote} ${nat.bePresent} ${cleanAdjEnglish(moodAdj.english)}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  SER_CONJUGATION[subj.personKey],
                  ...distractors.slice(0, 2),
                ]),
                correctAnswer: tokens.join(' '),
                acceptedAlternatives: [`Hoy ${conjEstar} ${moodForm}`],
                strictGrammaticalAccent: conjEstar.includes('á'),
                explanation: `Moods and feelings use "estar" → "${conjEstar}" + "${moodForm}".`,
              },
            };
          }

          return {
            conceptId: moodAdj.id,
            frameId: `s7_mood_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `Today ${nat.withNote} ${nat.bePresent} ${cleanAdjEnglish(moodAdj.english)}.`,
              spanishPrompt: `Hoy ${subj.pronoun} ___ ${moodForm}.`,
              choices: shuffleArray([conjEstar, ...distractors]),
              correctAnswer: conjEstar,
              strictGrammaticalAccent: conjEstar.includes('á'),
              explanation: `Moods and feelings use "estar" → "${conjEstar}" for "${subj.pronoun}".`,
            },
          };
        }

        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [subj.pronoun, conjEstar, 'en', placeArt, place.singular];
          return {
            conceptId: place.id,
            frameId: `s7_loc_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} in the ${place.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                SER_CONJUGATION[subj.personKey],
                ...distractors.slice(0, 1),
                'de',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [`${conjEstar} en ${placeArt} ${place.singular}`],
              strictGrammaticalAccent: conjEstar.includes('á'),
              explanation: `Locations always use "estar" → "${conjEstar}" + "en ${placeArt} ${place.singular}".`,
            },
          };
        }

        return {
          conceptId: place.id,
          frameId: `s7_loc_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} in the ${place.englishSg} right now.`,
            spanishPrompt: `${capitalize(subj.pronoun)} ___ en ${placeArt} ${place.singular} ahora.`,
            choices: shuffleArray([conjEstar, ...distractors]),
            correctAnswer: conjEstar,
            strictGrammaticalAccent: conjEstar.includes('á'),
            explanation: `Locations always use "estar" → "${conjEstar}" for "${subj.pronoun}".`,
          },
        };
      }
    }

    // STEP 8: Existence with Hay vs Estar
    case 8: {
      const places = activeNouns.filter((n) => n.category === 'place' && n.singular !== 'mundo');
      const place = pickRandom(
        places.length > 0
          ? places
          : [{ singular: 'mesa', plural: 'mesas', gender: 'f', englishSg: 'table', englishPl: 'tables', id: 'n33', category: 'kitchen' } as NounEntry]
      );
      const itemNouns = activeNouns.filter((n) => n.id !== place.id && isPhysicalNoun(n) && !n.invariablePlural && n.singular !== 'ropa');
      const noun = pickNoun(itemNouns.length > 0 ? itemNouns : activeNouns);
      const isPlural = Math.random() < 0.55;
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const placePrep = `en ${defArt(place)} ${place.singular}`;
      const placeEn = `in the ${place.englishSg}`;

      if (Math.random() < 0.35) {
        const ans = isPlural ? 'están' : 'está';
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [defArt(noun, isPlural), targetNoun, ans, 'en', defArt(place), place.singular];
          return {
            conceptId: noun.id,
            frameId: `s8_estar_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${isPlural ? 'are' : 'is'} ${placeEn}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['hay', isPlural ? 'está' : 'están']),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: true,
              explanation: `Specific known items use "estar" (${ans}), not "hay".`,
            },
          };
        }
        return {
          conceptId: noun.id,
          frameId: `s8_estar_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${isPlural ? 'are' : 'is'} ${placeEn}.`,
            spanishPrompt: `${capitalize(defArt(noun, isPlural))} ${targetNoun} ___ ${placePrep}.`,
            choices: mode === 'BINARY_TOGGLE' ? [ans, 'hay'] : shuffleArray(['está', 'están', 'hay', 'son']),
            correctAnswer: ans,
            strictGrammaticalAccent: true,
            explanation: `Specific known items ("the ${isPlural ? noun.englishPl : noun.englishSg}") use "estar" (${ans}), not "hay".`,
          },
        };
      }

      const quantSpec = isPlural
        ? pickRandom([
            { es: 'dos', en: 'two' },
            { es: 'tres', en: 'three' },
            { es: 'cuatro', en: 'four' },
            { es: 'muchos', en: 'many' },
            { es: 'unos', en: 'some' },
          ])
        : { es: indefArt(noun, false), en: '' };

      const fixedQuant =
        quantSpec.es === 'muchos' && noun.gender === 'f'
          ? 'muchas'
          : quantSpec.es === 'unos' && noun.gender === 'f'
          ? 'unas'
          : quantSpec.es;

      const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = ['Hay', fixedQuant, targetNoun, 'en', defArt(place), place.singular];
        return {
          conceptId: noun.id,
          frameId: `s8_hay_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `There ${isPlural ? 'are' : 'is'} ${
              isPlural ? `${quantSpec.en} ${noun.englishPl}` : withIndefiniteArticle(noun.englishSg)
            } ${placeEn}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [isPlural ? 'están' : 'está', 'es']),
            correctAnswer: tokens.join(' '),
            explanation: `"Hay" means both "there is" and "there are".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s8_hay_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `There ${isPlural ? 'are' : 'is'} ${
            isPlural ? `${quantSpec.en} ${noun.englishPl}` : withIndefiniteArticle(noun.englishSg)
          } ${placeEn}.`,
          spanishPrompt: `___ ${fixedQuant} ${targetNoun} ${placePrep}.`,
          choices: mode === 'BINARY_TOGGLE' ? ['Hay', isPlural ? 'Están' : 'Está'] : shuffleArray(['Hay', 'Está', 'Están', 'Son']),
          correctAnswer: 'Hay',
          explanation: `"Hay" means both "there is" and "there are".`,
        },
      };
    }

    // STEPS 9–13: Present Tense Verbs
    default:
      return null;
  }
}
