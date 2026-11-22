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
export function buildRelativeClauseStep(ctx: StepBuildContext): StepBuildOutput | null {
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
