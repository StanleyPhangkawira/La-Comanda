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
export function buildComparisonConditionStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    case 34: {
      const verb = pickVerb(personalVerbs.length > 0 ? personalVerbs : activeVerbs);
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const isGeneral = Math.random() < 0.35;
      if (isGeneral) {
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = ['Hay', 'que', verb.infinitive, ...obj.es.split(' ')];
          return {
            conceptId: verb.id,
            frameId: `s34_hayque_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish rule:',
              spanishPrompt: `One must ${getEnglishVerbBase(verb)} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['tengo', 'de', verb.present['yo']]),
              correctAnswer: tokens.join(' '),
              explanation: `General rules without a subject use "Hay que + ${verb.infinitive}".`,
            },
          };
        }
        return {
          conceptId: verb.id,
          frameId: `s34_hayque_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `One must / We need to ${getEnglishVerbBase(verb)} ${obj.en}.`,
            spanishPrompt: `___ ${verb.infinitive} ${obj.es}.`,
            choices: ['Hay que', 'Tengo que'],
            correctAnswer: 'Hay que',
            explanation: 'General rules without a specific subject use "Hay que + infinitive".',
          },
        };
      }
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const tenerVerb = ALL_VERBS.find((v) => v.id === 'v25')!;
      const tenerConj = tenerVerb.present[subj.personKey];
      const tenerForm = `${tenerConj} que`;
      const distractors = shuffleArray(
        Object.values(tenerVerb.present)
          .map((t) => `${t} que`)
          .filter((x) => x !== tenerForm)
      ).slice(0, 3);
      const timeMarker = pickRandom([
        { es: 'Hoy', en: 'Today' },
        { es: 'Esta tarde', en: 'This afternoon' },
        { es: 'Mañana', en: 'Tomorrow' },
      ]);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [...timeMarker.es.split(' '), subj.pronoun, tenerConj, 'que', verb.infinitive, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s34_tenerque_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${timeMarker.en}, ${nat.withNote} ${nat.is3rdSg ? 'has' : 'have'} to ${getEnglishVerbBase(verb)} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, ['hay', 'de', verb.present[subj.personKey]]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[...timeMarker.es.split(' '), tenerConj, 'que', verb.infinitive, ...obj.es.split(' ')].join(' ')],
            explanation: `Personal obligation uses "${tenerConj} que" + "${verb.infinitive}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s34_tenerque_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${timeMarker.en}, ${nat.withNote} ${nat.is3rdSg ? 'has' : 'have'} to ${getEnglishVerbBase(verb)} ${obj.en}.`,
          spanishPrompt: `${timeMarker.es} ${subj.pronoun} ___ ${verb.infinitive} ${obj.es}.`,
          choices: shuffleArray([tenerForm, ...distractors]),
          correctAnswer: tenerForm,
          acceptedAlternatives: [`${subj.pronoun} ${tenerForm}`],
          explanation: `Personal obligation uses conjugated "tener" + "que": "${tenerForm}".`,
        },
      };
    }

    // STEP 35: Por vs. Para
    case 35: {
      const rulePick = Math.random();
      if (rulePick < 0.28) {
        const itemPool = activeNouns.filter(
          (n) => (n.category === 'object' || n.category === 'food' || n.category === 'drink') && isPhysicalNoun(n) && !n.invariablePlural
        );
        const item = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
        const rec = pickRandom([
          { es: 'mi madre', en: 'my mother' },
          { es: 'mi hermano', en: 'my brother' },
          { es: 'mi amiga', en: 'my friend' },
          { es: 'ti', en: 'you' },
          { es: 'el profesor', en: 'the teacher' },
        ]);
        const thisWord = item.gender === 'm' ? 'Este' : 'Esta';
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [thisWord, item.singular, 'es', 'para', ...rec.es.split(' ')];
          return {
            conceptId: item.id,
            frameId: `s35_rec_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `This ${item.englishSg} is for ${rec.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['por', 'de']),
              correctAnswer: tokens.join(' '),
              explanation: `Recipients always take "para".`,
            },
          };
        }
        return {
          conceptId: item.id,
          frameId: `s35_rec_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `This ${item.englishSg} is for ${rec.en}.`,
            spanishPrompt: `${thisWord} ${item.singular} es ___ ${rec.es}.`,
            choices: ['para', 'por'],
            correctAnswer: 'para',
            explanation: `Recipients always take "para".`,
          },
        };
      } else if (rulePick < 0.56) {
        const itemPool = activeNouns.filter(
          (n) => (n.category === 'object' || n.category === 'food') && isPhysicalNoun(n) && !n.invariablePlural
        );
        const item = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
        const amount = pickRandom([
          { es: 'diez euros', en: 'ten euros' },
          { es: 'quince euros', en: 'fifteen euros' },
          { es: 'veinte euros', en: 'twenty euros' },
          { es: 'cincuenta euros', en: 'fifty euros' },
        ]);
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = ['Pagué', ...amount.es.split(' '), 'por', defArt(item), item.singular];
          return {
            conceptId: item.id,
            frameId: `s35_price_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `I paid ${amount.en} for the ${item.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['para', 'en']),
              correctAnswer: tokens.join(' '),
              explanation: `Money and price exchanges always use "por".`,
            },
          };
        }
        return {
          conceptId: item.id,
          frameId: `s35_price_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `I paid ${amount.en} for the ${item.englishSg}.`,
            spanishPrompt: `Pagué ${amount.es} ___ ${defArt(item)} ${item.singular}.`,
            choices: ['por', 'para'],
            correctAnswer: 'por',
            explanation: `Money and price exchanges always use "por".`,
          },
        };
      } else if (rulePick < 0.8) {
        const goals = [
          { id: 'esp', main: 'Estudio español', mainEn: 'I study Spanish', inf: 'viajar mejor', infEn: 'travel better' },
          { id: 'merc', main: 'Voy al mercado', mainEn: 'I go to the market', inf: 'comprar pan fresco', infEn: 'buy fresh bread' },
          { id: 'tren', main: 'Tomamos el tren', mainEn: 'We take the train', inf: 'llegar temprano', infEn: 'arrive early' },
          { id: 'vent', main: 'Abro la ventana', mainEn: 'I open the window', inf: 'tener aire fresco', infEn: 'have fresh air' },
        ];
        const pickedGoalId = pickFreshId(
          goals.map((g) => g.id),
          tracker
        );
        const goal = goals.find((g) => g.id === pickedGoalId) || pickRandom(goals);
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [...goal.main.split(' '), 'para', ...goal.inf.split(' ')];
          return {
            conceptId: `s35_goal_${goal.id}`,
            frameId: `s35_goal_${goal.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${goal.mainEn} in order to ${goal.infEn}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['por', 'porque']),
              correctAnswer: tokens.join(' '),
              explanation: `Purpose ("in order to + infinitive") uses "para".`,
            },
          };
        }
        return {
          conceptId: `s35_goal_${goal.id}`,
          frameId: `s35_goal_${goal.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${goal.mainEn} in order to ${goal.infEn}.`,
            spanishPrompt: `${goal.main} ___ ${goal.inf}.`,
            choices: ['para', 'por'],
            correctAnswer: 'para',
            explanation: `Purpose ("in order to + infinitive") uses "para".`,
          },
        };
      } else {
        const places = activeNouns.filter((n) => n.category === 'place');
        const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
        return {
          conceptId: place.id,
          frameId: `s35_route_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `We walk through the ${place.englishSg} in the afternoon.`,
            spanishPrompt: `Caminamos ___ ${defArt(place)} ${place.singular} por la tarde.`,
            choices: ['por', 'para'],
            correctAnswer: 'por',
            explanation: `Moving through or around a place uses "por".`,
          },
        };
      }
    }

    // STEP 37: Saber vs. Conocer
    default:
      return null;
  }
}
