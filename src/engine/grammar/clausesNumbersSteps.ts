import { SUBJECT_PRONOUNS } from '../../data/lexicon';
import { ALL_NOUNS, ALL_VERBS } from '../../data/vocabCatalog';
import { CAMPAIGN_LEVELS, WORLDS } from '../../data/curriculum';
import { NounEntry } from '../../types/game';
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
import { pickFreshId } from '../shiftSession';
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

export function buildClausesNumbersStep(ctx: StepBuildContext): StepBuildOutput | null {
  const {
    qId,
    stepId,
    stepTitle,
    tableLabel,
    dishName,
    levelNumber,
    maxVocabShift,
    activeNouns,
    activeVerbs,
    pickNoun,
    pickVerb,
    chooseMode,
    tracker,
    discoveredWordIds,
    wrongQuestions,
  } = ctx;

  const personalVerbs = activeVerbs.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);

  switch (stepId) {
    // STEP 31: Discourse Connectors (porque, por eso, sin embargo, aunque, además)
    case 31: {
      const scenarioPool = [
        {
          id: 'llueve_metro',
          causeEs: 'llueve mucho hoy',
          causeEn: 'it is raining hard today',
          effectEs: 'tomo el metro',
          effectEn: 'I take the subway',
        },
        {
          id: 'sopa_fria',
          causeEs: 'la sopa está fría',
          causeEn: 'the soup is cold',
          effectEs: 'la caliento en la cocina',
          effectEn: 'I warm it up in the kitchen',
        },
        {
          id: 'tengo_fiebre',
          causeEs: 'tengo fiebre',
          causeEn: 'I have a fever',
          effectEs: 'descanso en casa',
          effectEn: 'I rest at home',
        },
        {
          id: 'tienda_cerrada',
          causeEs: 'la tienda está cerrada',
          causeEn: 'the shop is closed',
          effectEs: 'volvemos mañana',
          effectEn: 'we come back tomorrow',
        },
        {
          id: 'hace_frio',
          causeEs: 'hace mucho frío',
          causeEn: 'it is very cold',
          effectEs: 'llevo una chaqueta',
          effectEn: 'I wear a jacket',
        },
        {
          id: 'tren_tarde',
          causeEs: 'el tren llega tarde',
          causeEn: 'the train arrives late',
          effectEs: 'caminamos a la oficina',
          effectEn: 'we walk to the office',
        },
      ];

      const kind = Math.random();
      if (kind < 0.55) {
        const pickedScId = pickFreshId(
          scenarioPool.map((s) => s.id),
          tracker
        );
        const sc = scenarioPool.find((s) => s.id === pickedScId) || pickRandom(scenarioPool);
        const askWhy = Math.random() < 0.5;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE' && askWhy) {
          const tokens = [...sc.effectEs.split(' '), 'porque', ...sc.causeEs.split(' ')];
          return {
            conceptId: `s31_${sc.id}`,
            frameId: `s31_porque_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(sc.effectEn)} because ${sc.causeEn}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['aunque', 'mientras']),
              correctAnswer: tokens.join(' '),
              explanation: `"Porque" connects effect to cause ("because").`,
            },
          };
        }

        if (askWhy) {
          return {
            conceptId: `s31_${sc.id}`,
            frameId: `s31_porque_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
              tableLabel,
              dishName,
              englishPrompt: `${capitalize(sc.effectEn)} because ${sc.causeEn}.`,
              spanishPrompt: `${capitalize(sc.effectEs)} ___ ${sc.causeEs}.`,
              choices: shuffleArray(['porque', 'por eso', 'sin embargo', 'además']),
              correctAnswer: 'porque',
              explanation: `"Porque" introduces the reason ("because").`,
            },
          };
        }
        return {
          conceptId: `s31_${sc.id}`,
          frameId: `s31_poreso_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode === 'SCRAMBLE' ? 'FOUR_CHOICE' : mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(sc.causeEn)}, so ${sc.effectEn}.`,
            spanishPrompt: `${capitalize(sc.causeEs)}; ___ ${sc.effectEs}.`,
            choices: shuffleArray(['por eso', 'porque', 'aunque', 'mientras']),
            correctAnswer: 'por eso',
            explanation: `"Por eso" introduces the result ("therefore / so").`,
          },
        };
      } else if (kind < 0.85) {
        const places = activeNouns.filter((n) => n.category === 'place');
        const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
        const art = capitalize(defArt(place));
        const isSmall = Math.random() < 0.5;
        const adjBad = place.gender === 'f' ? (isSmall ? 'pequeña' : 'cara') : (isSmall ? 'pequeño' : 'caro');
        const adjBadEn = isSmall ? 'small' : 'expensive';
        const adjGood = place.gender === 'f' ? 'buena' : 'bueno';
        const useAunque = Math.random() < 0.4;
        const mode = chooseMode(['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
        if (useAunque) {
          return {
            conceptId: place.id,
            frameId: `s31_aunque_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `We go to the ${place.englishSg} even though it is ${adjBadEn}.`,
              spanishPrompt: `Vamos ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular} ___ es ${adjBad}.`,
              choices:
                mode === 'BINARY_TOGGLE'
                  ? ['aunque', 'porque']
                  : shuffleArray(['aunque', 'porque', 'por eso', 'además']),
              correctAnswer: 'aunque',
              explanation: `"Aunque" means "although / even though".`,
            },
          };
        }
        return {
          conceptId: place.id,
          frameId: `s31_sinemb_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${place.englishSg} is ${adjBadEn}; however, it is very good.`,
            spanishPrompt: `${art} ${place.singular} es ${adjBad}; ___, es muy ${adjGood}.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? ['sin embargo', 'por eso']
                : shuffleArray(['sin embargo', 'porque', 'por eso', 'mientras']),
            correctAnswer: 'sin embargo',
            explanation: `"Sin embargo" means "however".`,
          },
        };
      } else {
        const food = pickNoun(activeNouns.filter((n) => n.category === 'food'));
        const drink = pickNoun(activeNouns.filter((n) => n.category === 'drink'));
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']);
        return {
          conceptId: food.id,
          frameId: `s31_ademas_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `We serve ${food.englishSg} and, besides, we prepare fresh ${drink.englishSg}.`,
            spanishPrompt: `Servimos ${food.singular} y, ___, preparamos ${drink.singular} fresco.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? ['además', 'aunque']
                : shuffleArray(['además', 'aunque', 'porque', 'mientras']),
            correctAnswer: 'además',
            explanation: `"Además" means "in addition / besides".`,
          },
        };
      }
    }

    // STEP 32: A2 Narrative Cohesion
    case 32: {
      const itemPool = activeNouns.filter(
        (n) => (n.category === 'food' || n.category === 'object') && isPhysicalNoun(n) && !n.invariablePlural
      );
      const item = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
      const isPl = Math.random() < 0.4;
      const art = defArt(item, isPl);
      const nounEs = isPl ? item.plural : item.singular;
      const nounEn = isPl ? item.englishPl : item.englishSg;
      const dop = getDop(item, isPl);
      const pattern = Math.random();
      const placePool = activeNouns.filter((n) => n.category === 'place');
      const place = pickRandom(placePool.length > 0 ? placePool : ALL_NOUNS.filter((n) => n.category === 'place'));

      if (pattern < 0.38) {
        const verbAction = pickRandom([
          { past: 'compré', enPast: 'bought', perfect: 'pedido', enPerf: 'ordered' },
          { past: 'busqué', enPast: 'looked for', perfect: 'visto', enPerf: 'seen' },
        ]);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = ['Todavía', 'nadie', dop, 'ha', verbAction.perfect];
          return {
            conceptId: item.id,
            frameId: `s32_dop_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: `Context: "Compré ${art} ${nounEs}." — build the second sentence:`,
              spanishPrompt: `Nobody has ${verbAction.enPerf} ${isPl ? 'them' : 'it'} yet.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [dop === 'lo' ? 'la' : 'lo', 'nunca']),
              correctAnswer: tokens.join(' '),
              explanation: `"${art} ${nounEs}" maps to "${dop}", placed before "ha ${verbAction.perfect}".`,
            },
          };
        }
        return {
          conceptId: item.id,
          frameId: `s32_dop_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `"This morning I ${verbAction.enPast} ${nounEn} at the ${place.englishSg}. Nobody has ${verbAction.enPerf} ${isPl ? 'them' : 'it'} yet."`,
            spanishPrompt: `Esta mañana compré ${art} ${nounEs} en ${defArt(place)} ${place.singular}. Todavía nadie ___ ha ${verbAction.perfect}.`,
            choices: shuffleArray(['lo', 'la', 'los', 'las']),
            correctAnswer: dop,
            explanation: `"${art} ${nounEs}" is ${item.gender === 'm' ? 'masculine' : 'feminine'} ${isPl ? 'plural' : 'singular'}, so "it/them" is "${dop}".`,
          },
        };
      } else if (pattern < 0.72) {
        const rec = pickRandom([
          { es: 'los invitados', en: 'the guests' },
          { es: 'mi hermana', en: 'my sister' },
          { es: 'los clientes', en: 'the customers' },
        ]);
        const ans = `se ${dop}`;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = ['Cuando', 'yo', 'se', dop, 'llevé,', 'sonrieron'];
          return {
            conceptId: item.id,
            frameId: `s32_dbl_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: `Context: "${capitalize(rec.es)} pidieron ${art} ${nounEs}." — build the sequel:`,
              spanishPrompt: `When I brought ${isPl ? 'them' : 'it'} to them, they smiled.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['le', 'les']),
              correctAnswer: tokens.join(' ').replace(',', ''),
              acceptedAlternatives: [tokens.join(' ')],
              explanation: `To ${rec.en} ("se") + ${nounEn} ("${dop}") goes right before "llevé".`,
            },
          };
        }
        return {
          conceptId: item.id,
          frameId: `s32_dbl_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `"${capitalize(rec.en)} asked for ${nounEn}. When I brought ${isPl ? 'them' : 'it'} to them, they thanked me."`,
            spanishPrompt: `${capitalize(rec.es)} pidieron ${art} ${nounEs}. Cuando yo ___ llevé, dijeron muchas gracias.`,
            choices: shuffleArray([ans, `le ${dop}`, `${dop} se`, `se ${dop === 'lo' ? 'la' : 'lo'}`]),
            correctAnswer: ans,
            explanation: `To ${rec.en} (se) + ${nounEn} (${dop}) = "${ans}".`,
          },
        };
      } else {
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE']);
        return {
          conceptId: place.id,
          frameId: `s32_pret_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `"Yesterday we had plans, but since it rained hard, our friends did not come to the ${place.englishSg}."`,
            spanishPrompt: `Ayer teníamos planes, pero como llovió mucho, mis amigos no ___ ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular}.`,
            choices: shuffleArray(['vinieron', 'venían', 'vienen', 'venido']),
            correctAnswer: 'vinieron',
            explanation: `Completed non-arrival yesterday takes the Preterite: "vinieron".`,
          },
        };
      }
    }

    // STEP 34: Obligation (tener que / hay que)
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
        const nounPool = activeNouns.filter((n) => !n.invariablePlural);
        const noun = pickNoun(nounPool.length > 0 ? nounPool : activeNouns);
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

    // STEP 52: Verbal Periphrases & Relative Pronouns
    case 52: {
      const branch = Math.random();
      if (branch < 0.62) {
        // Verbal periphrases: acabar de / volver a / empezar a / dejar de + infinitive
        const verb = pickVerb(personalVerbs.length > 0 ? personalVerbs : activeVerbs);
        const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
        const subj = pickRandom(
          SUBJECT_PRONOUNS.filter((s) => ['yo', 'tú', 'él', 'nosotros', 'ellos'].includes(s.pronoun))
        );
        const nat = getNaturalEnglishSubject(subj);
        const periphPool = [
          {
            id: 'acabar_de',
            prep: 'de',
            wrongPreps: ['a', 'que', 'en'],
            conj: {
              yo: 'acabo',
              tú: 'acabas',
              'él/ella/ud.': 'acaba',
              nosotros: 'acabamos',
              'ellos/ellas/uds.': 'acaban',
            } as Record<string, string>,
            enFrame: (vBase: string, oEn: string) =>
              `${capitalize(nat.withNote)} ${nat.havePresent} just ${verb.englishPast} ${oEn}.`,
            rule: `"Acabar de + infinitive" means "to have just done something".`,
          },
          {
            id: 'volver_a',
            prep: 'a',
            wrongPreps: ['de', 'que', 'con'],
            conj: {
              yo: 'vuelvo',
              tú: 'vuelves',
              'él/ella/ud.': 'vuelve',
              nosotros: 'volvemos',
              'ellos/ellas/uds.': 'vuelven',
            } as Record<string, string>,
            enFrame: (vBase: string, oEn: string) =>
              `${capitalize(nat.withNote)} ${vBase} ${oEn} again.`,
            rule: `"Volver a + infinitive" expresses doing an action again.`,
          },
          {
            id: 'empezar_a',
            prep: 'a',
            wrongPreps: ['de', 'en', 'por'],
            conj: {
              yo: 'empiezo',
              tú: 'empiezas',
              'él/ella/ud.': 'empieza',
              nosotros: 'empezamos',
              'ellos/ellas/uds.': 'empiezan',
            } as Record<string, string>,
            enFrame: (vBase: string, oEn: string) =>
              `${capitalize(nat.withNote)} ${nat.is3rdSg ? 'starts' : 'start'} to ${vBase} ${oEn}.`,
            rule: `"Empezar a + infinitive" takes the connector "a" ("to start doing").`,
          },
          {
            id: 'dejar_de',
            prep: 'de',
            wrongPreps: ['a', 'por', 'con'],
            conj: {
              yo: 'dejo',
              tú: 'dejas',
              'él/ella/ud.': 'deja',
              nosotros: 'dejamos',
              'ellos/ellas/uds.': 'dejan',
            } as Record<string, string>,
            enFrame: (vBase: string, oEn: string) =>
              `Don't stop doing it — ${nat.withNote} ${nat.is3rdSg ? 'stops' : 'stop'} ${vBase}ing ${oEn}.`.replace(
                `${vBase}ing`,
                verb.gerund ? `(${getEnglishVerbBase(verb)})` : `${vBase}ing`
              ),
            rule: `"Dejar de + infinitive" means "to stop doing something" (uses "de").`,
          },
        ];

        const spec = pickRandom(periphPool);
        const conjForm = spec.conj[subj.personKey] || spec.conj['yo'];
        const fullAns = `${conjForm} ${spec.prep}`;
        const vBase = getEnglishVerbBase(verb);
        const enPrompt =
          spec.id === 'dejar_de'
            ? `${capitalize(nat.withNote)} ${nat.is3rdSg ? 'stops' : 'stop'} trying to ${vBase} ${obj.en}.`
            : spec.enFrame(vBase, obj.en);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = [subj.pronoun, conjForm, spec.prep, verb.infinitive, ...obj.es.split(' ')];
          return {
            conceptId: `s52_${spec.id}`,
            frameId: `s52_${spec.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: enPrompt,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [spec.wrongPreps[0], verb.present[subj.personKey]]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[conjForm, spec.prep, verb.infinitive, ...obj.es.split(' ')].join(' ')],
              explanation: spec.rule,
            },
          };
        }

        return {
          conceptId: `s52_${spec.id}`,
          frameId: `s52_${spec.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: enPrompt,
            spanishPrompt: `${capitalize(subj.pronoun)} ___ ${verb.infinitive} ${obj.es}.`,
            choices: uniqueFourChoices(
              fullAns,
              spec.wrongPreps.map((wp) => `${conjForm} ${wp}`)
            ),
            correctAnswer: fullAns,
            acceptedAlternatives: [`${subj.pronoun} ${fullAns}`],
            explanation: spec.rule,
          },
        };
      }

      // Relative pronouns: que / donde / quien / quienes
      const branchRel = Math.random();
      if (branchRel < 0.4) {
        const places = activeNouns.filter((n) => n.category === 'place');
        const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = ['Este', 'es', defArt(place), place.singular, 'donde', 'trabajo', 'hoy'];
          if (place.gender === 'f') tokens[0] = 'Esta';
          return {
            conceptId: place.id,
            frameId: `s52_rel_donde_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `This is the ${place.englishSg} where I work today.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['dónde', 'quien']),
              correctAnswer: tokens.join(' '),
              explanation: `Inside a relative clause ("the place where..."), "donde" has NO accent mark.`,
            },
          };
        }
        return {
          conceptId: place.id,
          frameId: `s52_rel_donde_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `This is the ${place.englishSg} where I work today.`,
            spanishPrompt: `${place.gender === 'f' ? 'Esta' : 'Este'} es ${defArt(place)} ${place.singular} ___ trabajo hoy.`,
            choices: shuffleArray(['donde', 'dónde', 'quien', 'que']),
            correctAnswer: 'donde',
            explanation: `Relative "where" has NO accent mark: "donde" (unlike question "¿dónde?").`,
          },
        };
      } else if (branchRel < 0.72) {
        const items = activeNouns.filter(
          (n) => (n.category === 'object' || n.category === 'food') && isPhysicalNoun(n) && !n.invariablePlural
        );
        const item = pickNoun(items.length > 0 ? items : activeNouns);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE']);
        return {
          conceptId: item.id,
          frameId: `s52_rel_que_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${item.englishSg} that I bought yesterday is on the table.`,
            spanishPrompt: `${capitalize(defArt(item))} ${item.singular} ___ compré ayer está sobre la mesa.`,
            choices: shuffleArray(['que', 'qué', 'quien', 'donde']),
            correctAnswer: 'que',
            explanation: `Relative "that / which" is always "que" (no accent mark).`,
          },
        };
      } else {
        const isPl = Math.random() < 0.45;
        const ans = isPl ? 'quienes' : 'quien';
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']);
        return {
          conceptId: `s52_rel_${ans}`,
          frameId: `s52_rel_${ans}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: isPl
              ? 'They are the friends with whom I travel.'
              : 'She is the friend with whom I study Spanish.',
            spanishPrompt: isPl
              ? 'Son los amigos con ___ viajo.'
              : 'Es la amiga con ___ estudio español.',
            choices:
              mode === 'BINARY_TOGGLE'
                ? ['quien', 'quienes']
                : shuffleArray(['quien', 'quienes', 'que', 'donde']),
            correctAnswer: ans,
            explanation: `After prepositions ("con"), referring to ${isPl ? 'plural people' : 'one person'} uses "${ans}" (no accent).`,
          },
        };
      }
    }

    default:
      return null;
  }
}
