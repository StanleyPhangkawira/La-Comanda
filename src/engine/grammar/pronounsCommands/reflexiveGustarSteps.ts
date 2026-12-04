import { getCurriculumTierForLevel } from '../../../data/curriculum/worldScale';
import { REFLEXIVE_PRONOUNS, SUBJECT_PRONOUNS } from '../../../data/lexicon';
import { ALL_VERBS } from '../../../data/vocabCatalog';
import { NounEntry } from '../../../types/game';
import {
  addTrapTokens,
  capitalize,
  defArt,
  getDop,
  getDynamicComplementsForVerb,
  getEnglishVerbBase,
  getNaturalEnglishSubject,
  isBodyPartNoun,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
} from '../../spanishHelpers';
import { getNegativeTuCommand } from '../../spanishCommands';
import { pickFreshId } from '../../shiftSession';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';
export function buildReflexiveGustarStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    case 14:
    case 15: {
      const receiver = pickRandom([
        { phrase: 'A mí me', en: 'I', is3rdSg: false, iop: 'me' },
        { phrase: 'A ti te', en: 'You', is3rdSg: false, iop: 'te' },
        { phrase: 'A mi hermana le', en: 'My sister', is3rdSg: true, iop: 'le' },
        { phrase: 'Al cliente le', en: 'The customer', is3rdSg: true, iop: 'le' },
        { phrase: 'A nosotros nos', en: 'We', is3rdSg: false, iop: 'nos' },
        { phrase: 'A mis amigos les', en: 'My friends', is3rdSg: false, iop: 'les' },
      ]);

      // Step 15: doler with body parts (metadata-driven via isBodyPartNoun!)
      if (stepId === 15 && Math.random() < 0.45) {
        const bodyParts = activeNouns.filter((n) => isBodyPartNoun(n));
        const fallbackParts = [
          { singular: 'cabeza', plural: 'cabezas', gender: 'f', englishSg: 'head', englishPl: 'heads', id: 'nx_cabeza', category: 'object' } as NounEntry,
          { singular: 'pie', plural: 'pies', gender: 'm', englishSg: 'foot', englishPl: 'feet', id: 'nx_pie', category: 'object' } as NounEntry,
        ];
        const part = pickNoun(bodyParts.length > 0 ? bodyParts : fallbackParts);
        const isPl = Boolean(part.invariablePlural) || part.id === 'nx_pie' || part.id === 'nx_mano' || part.id === 'nx_ojo' || part.id === 'nx_oreja';
        const ans = isPl ? 'duelen' : 'duele';
        const art = defArt(part, isPl);
        const targetNoun = isPl ? part.plural : part.singular;
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = [...receiver.phrase.split(' '), ans, art, targetNoun];
          return {
            conceptId: part.id,
            frameId: `s15_doler_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${receiver.en === 'I' ? 'My' : receiver.en === 'We' ? 'Our' : `${receiver.en}'s`} ${
                isPl ? part.englishPl : part.englishSg
              } ${isPl ? 'hurt' : 'hurts'}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [isPl ? 'duele' : 'duelen', 'doler']),
              correctAnswer: tokens.join(' '),
              explanation: `"${art} ${targetNoun}" is ${isPl ? 'plural' : 'singular'}, so "doler" becomes "${ans}".`,
            },
          };
        }

        return {
          conceptId: part.id,
          frameId: `s15_doler_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${receiver.en === 'I' ? 'My' : receiver.en === 'We' ? 'Our' : `${receiver.en}'s`} ${
              isPl ? part.englishPl : part.englishSg
            } ${isPl ? 'hurt' : 'hurts'}.`,
            spanishPrompt: `${receiver.phrase} ___ ${art} ${targetNoun}.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? ['duele', 'duelen']
                : shuffleArray(['duele', 'duelen', 'doler', 'duelo']),
            correctAnswer: ans,
            explanation: `"${art} ${targetNoun}" is ${isPl ? 'plural' : 'singular'}, so "doler" becomes "${ans}".`,
          },
        };
      }

      // Infinitive activity with gustar/encantar
      if (Math.random() < 0.25) {
        const infVerb = pickVerb(personalActiveVerbs.length > 0 ? personalActiveVerbs : personalAllVerbs);
        const baseVerb = stepId === 14 ? 'gustar' : 'encantar';
        const sgForm = baseVerb === 'gustar' ? 'gusta' : 'encanta';
        const plForm = baseVerb === 'gustar' ? 'gustan' : 'encantan';
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = [...receiver.phrase.split(' '), sgForm, infVerb.infinitive];
          return {
            conceptId: infVerb.id,
            frameId: `s${stepId}_inf_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${receiver.en} ${
                baseVerb === 'gustar'
                  ? receiver.is3rdSg ? 'likes' : 'like'
                  : receiver.is3rdSg ? 'loves' : 'love'
              } to ${getEnglishVerbBase(infVerb)}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [plForm, baseVerb]),
              correctAnswer: tokens.join(' '),
              explanation: `Before an infinitive ("${infVerb.infinitive}"), always use singular "${sgForm}".`,
            },
          };
        }

        return {
          conceptId: infVerb.id,
          frameId: `s${stepId}_inf_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${receiver.en} ${
              baseVerb === 'gustar'
                ? receiver.is3rdSg ? 'likes' : 'like'
                : receiver.is3rdSg ? 'loves' : 'love'
            } to ${getEnglishVerbBase(infVerb)}.`,
            spanishPrompt: `${receiver.phrase} ___ ${infVerb.infinitive}.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? [sgForm, plForm]
                : shuffleArray([sgForm, plForm, baseVerb, baseVerb === 'gustar' ? 'gusto' : 'encanto']),
            correctAnswer: sgForm,
            explanation: `Before an action (infinitive like "${infVerb.infinitive}"), always use singular "${sgForm}".`,
          },
        };
      }

      const unlikableStructural = new Set(['basura', 'pared', 'techo', 'suelo']);
      const gustarNouns = activeNouns.filter(
        (n) =>
          (n.category === 'food' || n.category === 'drink' || n.category === 'object') &&
          isPhysicalNoun(n) &&
          !n.invariablePlural &&
          !unlikableStructural.has(n.singular.toLowerCase())
      );
      const noun = pickNoun(gustarNouns.length > 0 ? gustarNouns : activeNouns);
      const isPlural = Math.random() < 0.5;
      const art = defArt(noun, isPlural);
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const baseVerb = stepId === 14 ? 'gustar' : pickRandom(['encantar', 'interesar']);
      const sgForm = baseVerb === 'gustar' ? 'gusta' : baseVerb === 'encantar' ? 'encanta' : 'interesa';
      const plForm = baseVerb === 'gustar' ? 'gustan' : baseVerb === 'encantar' ? 'encantan' : 'interesan';
      const correctForm = isPlural ? plForm : sgForm;
      const otherSg = baseVerb === 'gustar' ? 'gusto' : baseVerb === 'encantar' ? 'encanto' : 'intereso';

      const englishVerb =
        baseVerb === 'gustar'
          ? receiver.is3rdSg ? 'likes' : 'like'
          : baseVerb === 'encantar'
          ? receiver.is3rdSg ? 'loves' : 'love'
          : receiver.is3rdSg ? 'is interested in' : 'are interested in';

      const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [...receiver.phrase.split(' '), correctForm, art, targetNoun];
        return {
          conceptId: noun.id,
          frameId: `s${stepId}_${baseVerb}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${receiver.en} ${englishVerb} the ${isPlural ? noun.englishPl : noun.englishSg}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              isPlural ? sgForm : plForm,
              baseVerb,
            ]),
            correctAnswer: tokens.join(' '),
            explanation: `"${art} ${targetNoun}" is ${isPlural ? 'plural' : 'singular'}, so use "${correctForm}".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s${stepId}_${baseVerb}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${receiver.en} ${englishVerb} the ${
            isPlural ? noun.englishPl : noun.englishSg
          }.`,
          spanishPrompt: `${receiver.phrase} ___ ${art} ${targetNoun}.`,
          choices:
            mode === 'BINARY_TOGGLE'
              ? [sgForm, plForm]
              : shuffleArray([sgForm, plForm, baseVerb, otherSg]),
          correctAnswer: correctForm,
          explanation: `Because "${art} ${targetNoun}" is ${
            isPlural ? 'plural' : 'singular'
          }, use "${correctForm}".`,
        },
      };
    }

    // STEP 16: Reflexive Verbs & Daily Routine
    case 16: {
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const refPronoun = REFLEXIVE_PRONOUNS[subj.personKey];
      const timeSlot = pickRandom([
        { es: 'temprano', en: 'early' },
        { es: 'a las siete', en: 'at seven' },
        { es: 'a las ocho', en: 'at eight' },
        { es: 'antes de salir', en: 'before going out' },
      ]);
      const routineVerbs = [
        {
          id: 'v_levantarse',
          enSg: `gets up ${timeSlot.en}`,
          enPl: `get up ${timeSlot.en}`,
          complement: timeSlot.es,
          forms: { 'yo': 'levanto', 'tú': 'levantas', 'él/ella/ud.': 'levanta', 'nosotros': 'levantamos', 'vosotros': 'levantáis', 'ellos/ellas/uds.': 'levantan' },
        },
        {
          id: 'vx_despertarse',
          enSg: `wakes up ${timeSlot.en}`,
          enPl: `wake up ${timeSlot.en}`,
          complement: timeSlot.es,
          forms: { 'yo': 'despierto', 'tú': 'despiertas', 'él/ella/ud.': 'despierta', 'nosotros': 'despertamos', 'vosotros': 'despertáis', 'ellos/ellas/uds.': 'despiertan' },
        },
        {
          id: 'v_lavarse',
          enSg: `washes ${nat.possessive} hands`,
          enPl: `wash ${nat.possessive} hands`,
          complement: 'las manos',
          forms: { 'yo': 'lavo', 'tú': 'lavas', 'él/ella/ud.': 'lava', 'nosotros': 'lavamos', 'vosotros': 'laváis', 'ellos/ellas/uds.': 'lavan' },
        },
        {
          id: 'v_sentarse',
          enSg: 'sits down in the living room',
          enPl: 'sit down in the living room',
          complement: 'en el salón',
          forms: { 'yo': 'siento', 'tú': 'sientas', 'él/ella/ud.': 'sienta', 'nosotros': 'sentamos', 'vosotros': 'sentáis', 'ellos/ellas/uds.': 'sientan' },
        },
        {
          id: 'vx_quedarse',
          enSg: 'stays at home today',
          enPl: 'stay at home today',
          complement: 'en casa hoy',
          forms: { 'yo': 'quedo', 'tú': 'quedas', 'él/ella/ud.': 'queda', 'nosotros': 'quedamos', 'vosotros': 'quedáis', 'ellos/ellas/uds.': 'quedan' },
        },
        {
          id: 'vx_acostarse',
          enSg: 'goes to bed at ten',
          enPl: 'go to bed at ten',
          complement: 'a las diez',
          forms: { 'yo': 'acuesto', 'tú': 'acuestas', 'él/ella/ud.': 'acuesta', 'nosotros': 'acostamos', 'vosotros': 'acostáis', 'ellos/ellas/uds.': 'acuestan' },
        },
        ...(getCurriculumTierForLevel(levelNumber) >= 5
          ? [
              {
                id: 'vx_ducharse',
                enSg: `takes a shower ${timeSlot.en}`,
                enPl: `take a shower ${timeSlot.en}`,
                complement: timeSlot.es,
                forms: { 'yo': 'ducho', 'tú': 'duchas', 'él/ella/ud.': 'ducha', 'nosotros': 'duchamos', 'vosotros': 'ducháis', 'ellos/ellas/uds.': 'duchan' },
              },
              {
                id: 'vx_vestirse',
                enSg: 'gets dressed quickly',
                enPl: 'get dressed quickly',
                complement: 'rápido',
                forms: { 'yo': 'visto', 'tú': 'vistes', 'él/ella/ud.': 'viste', 'nosotros': 'vestimos', 'vosotros': 'vestís', 'ellos/ellas/uds.': 'visten' },
              },
            ]
          : []),
      ];
      const pickedRoutineId = pickFreshId(
        routineVerbs.map((r) => r.id),
        tracker
      );
      const rv = routineVerbs.find((r) => r.id === pickedRoutineId) || pickRandom(routineVerbs);
      const verbConj = rv.forms[subj.personKey];
      const fullReflexive = `${refPronoun} ${verbConj}`;
      const wrongPool = Array.from(
        new Set([
          `se ${verbConj}`,
          `me ${verbConj}`,
          `te ${verbConj}`,
          `nos ${verbConj}`,
          verbConj,
        ].filter((x) => x !== fullReflexive))
      ).slice(0, 3);

      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = [subj.pronoun, refPronoun, verbConj, ...rv.complement.split(' ')];
        return {
          conceptId: rv.id,
          frameId: `s16_${rv.id}_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.is3rdSg ? rv.enSg : rv.enPl}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              refPronoun === 'se' ? 'me' : 'se',
              'nos',
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[refPronoun, verbConj, ...rv.complement.split(' ')].join(' ')],
            explanation: `"${subj.pronoun}" uses reflexive pronoun "${refPronoun}" + "${verbConj}".`,
          },
        };
      }

      return {
        conceptId: rv.id,
        frameId: `s16_${rv.id}_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.is3rdSg ? rv.enSg : rv.enPl}.`,
          spanishPrompt: `${capitalize(subj.pronoun)} ___ ${rv.complement}.`,
          choices: shuffleArray([fullReflexive, ...wrongPool]),
          correctAnswer: fullReflexive,
          acceptedAlternatives: [`${subj.pronoun} ${fullReflexive}`],
          explanation: `"${subj.pronoun}" uses reflexive pronoun "${refPronoun}" + "${verbConj}".`,
        },
      };
    }

    // STEP 19: Direct Object Pronouns (lo, la, los, las)
    default:
      return null;
  }
}
