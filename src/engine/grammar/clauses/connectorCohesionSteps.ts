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
export function buildConnectorCohesionStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    default:
      return null;
  }
}
