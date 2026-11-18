import { REFLEXIVE_PRONOUNS, SUBJECT_PRONOUNS } from '../../data/lexicon';
import { ALL_VERBS } from '../../data/vocabCatalog';
import { NounEntry } from '../../types/game';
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
} from '../spanishHelpers';
import { getNegativeTuCommand } from '../spanishCommands';
import { pickFreshId } from '../shiftSession';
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

export function buildPronounsCommandsStep(ctx: StepBuildContext): StepBuildOutput | null {
  const {
    qId,
    stepId,
    stepTitle,
    tableLabel,
    dishName,
    levelNumber,
    activeNouns,
    activeVerbs,
    pickNoun,
    pickVerb,
    chooseMode,
    tracker,
  } = ctx;

  const personalActiveVerbs = activeVerbs.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);
  const personalAllVerbs = ALL_VERBS.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);

  switch (stepId) {
    // STEP 14: Gustar & STEP 15: Verbs Like Gustar (encantar, interesar, doler)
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
        ...(levelNumber >= 55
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
    case 19: {
      const dopNouns = activeNouns.filter(
        (n) => (n.category === 'food' || n.category === 'drink' || n.category === 'kitchen' || n.category === 'object') && isPhysicalNoun(n) && !n.invariablePlural
      );
      const noun = pickNoun(dopNouns.length > 0 ? dopNouns : activeNouns);
      const isPlural = noun.invariablePlural ? true : Math.random() < 0.5;
      const art = defArt(noun, isPlural);
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const dop = getDop(noun, isPlural);
      const subj = pickRandom([
        { es: 'yo', en: 'I', sg: false },
        { es: 'nosotros', en: 'we', sg: false },
        { es: 'mi hermana', en: 'my sister', sg: true },
      ]);
      const action =
        noun.category === 'kitchen'
          ? { yo: 'limpio', nos: 'limpiamos', sg3: 'limpia', en: 'clean', en3: 'cleans' }
          : pickRandom([
              { yo: 'preparo', nos: 'preparamos', sg3: 'prepara', en: 'prepare', en3: 'prepares' },
              { yo: 'compro', nos: 'compramos', sg3: 'compra', en: 'buy', en3: 'buys' },
              { yo: 'llevo', nos: 'llevamos', sg3: 'lleva', en: 'bring', en3: 'brings' },
            ]);
      const verbEs = subj.es === 'yo' ? action.yo : subj.es === 'nosotros' ? action.nos : action.sg3;
      const verbEn = subj.sg ? action.en3 : action.en;
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [...subj.es.split(' '), dop, verbEs, 'ahora'];
        return {
          conceptId: noun.id,
          frameId: `s19_${mode}_${dop}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: `About "${art} ${targetNoun}" (${isPlural ? noun.englishPl : noun.englishSg}) — build the reply:`,
            spanishPrompt: `${capitalize(subj.en)} ${verbEn} ${isPlural ? 'them' : 'it'} now.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              dop === 'lo' ? 'la' : 'lo',
              dop === 'los' ? 'las' : 'los',
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[dop, verbEs, 'ahora'].join(' ')],
            explanation: `Put "${dop}" directly before "${verbEs}": "${subj.es} ${dop} ${verbEs} ahora".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s19_${mode}_${dop}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg}? ${capitalize(subj.en)} ${verbEn} ${
            isPlural ? 'them' : 'it'
          } right now.`,
          spanishPrompt: `¿${capitalize(art)} ${targetNoun}? ${capitalize(subj.es)} ___ ${verbEs} ahora.`,
          choices: shuffleArray(['lo', 'la', 'los', 'las']),
          correctAnswer: dop,
          explanation: `"${art} ${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
            isPlural ? 'plural' : 'singular'
          }, so use "${dop}".`,
        },
      };
    }

    // STEP 20: Indirect Object Pronouns (Combinatorial Giver × Verb × Object × Recipient)
    case 20: {
      const givers = [
        { es: 'Yo', en: 'I', is3rd: false, isWe: false },
        { es: 'Nosotros', en: 'We', is3rd: false, isWe: true },
        { es: 'El camarero', en: 'The waiter', is3rd: true, isWe: false },
        { es: 'Mi hermana', en: 'My sister', is3rd: true, isWe: false },
        { es: 'La profesora', en: 'The teacher', is3rd: true, isWe: false },
      ];
      const transfers = [
        { id: 'dar', yo: 'doy', nos: 'damos', sg3: 'da', en: 'give', en3: 'gives' },
        { id: 'traer', yo: 'traigo', nos: 'traemos', sg3: 'trae', en: 'bring', en3: 'brings' },
        { id: 'enviar', yo: 'envío', nos: 'enviamos', sg3: 'envía', en: 'send', en3: 'sends' },
        { id: 'preparar', yo: 'preparo', nos: 'preparamos', sg3: 'prepara', en: 'prepare', en3: 'prepares' },
        { id: 'comprar', yo: 'compro', nos: 'compramos', sg3: 'compra', en: 'buy', en3: 'buys' },
      ];
      const objs = [
        { id: 'regalo', es: 'el regalo', en: 'the gift' },
        { id: 'cuenta', es: 'la cuenta', en: 'the bill' },
        { id: 'cafe', es: 'el café', en: 'the coffee' },
        { id: 'correo', es: 'el correo', en: 'the email' },
        { id: 'libro', es: 'el libro', en: 'the book' },
        { id: 'llaves', es: 'las llaves', en: 'the keys' },
      ];
      const recipients = [
        { id: 'cliente', targetEs: 'al cliente', iop: 'le', en: 'to the customer' },
        { id: 'jefa', targetEs: 'a la jefa', iop: 'le', en: 'to the boss' },
        { id: 'hermano', targetEs: 'a mi hermano', iop: 'le', en: 'to my brother' },
        { id: 'invitados', targetEs: 'a los invitados', iop: 'les', en: 'to the guests' },
        { id: 'amigos', targetEs: 'a mis amigos', iop: 'les', en: 'to my friends' },
        { id: 'nosotros', targetEs: 'a nosotros', iop: 'nos', en: 'to us' },
        { id: 'mi', targetEs: 'a mí', iop: 'me', en: 'to me' },
      ];

      const giver = pickRandom(givers);
      const validRecipients = recipients.filter(
        (r) => !(giver.es === 'Yo' && r.iop === 'me') && !(giver.es === 'Nosotros' && r.iop === 'nos')
      );
      const rec = pickRandom(validRecipients);
      const pickedTransferId = pickFreshId(
        transfers.map((t) => t.id),
        tracker
      );
      const transfer = transfers.find((t) => t.id === pickedTransferId) || pickRandom(transfers);
      const obj = pickRandom(objs);
      const verbEs = giver.es === 'Yo' ? transfer.yo : giver.isWe ? transfer.nos : transfer.sg3;
      const verbEn = giver.is3rd ? transfer.en3 : transfer.en;
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [...giver.es.split(' '), rec.iop, verbEs, ...obj.es.split(' ')];
        const enRecShort =
          rec.iop === 'me'
            ? 'me'
            : rec.iop === 'nos'
            ? 'us'
            : rec.en.replace(/^to /, '');
        return {
          conceptId: `s20_${transfer.id}_${obj.id}`,
          frameId: `s20_${rec.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${giver.en} ${verbEn} ${enRecShort} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              rec.iop === 'le' ? 'les' : 'le',
              'lo',
            ]),
            correctAnswer: tokens.join(' '),
            explanation: `Place indirect object pronoun "${rec.iop}" before "${verbEs}".`,
          },
        };
      }

      return {
        conceptId: `s20_${transfer.id}_${obj.id}`,
        frameId: `s20_${rec.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${giver.en} ${verbEn} ${obj.en} ${rec.en}.`,
          spanishPrompt: `${giver.es} ___ ${verbEs} ${obj.es} ${rec.targetEs}.`,
          choices: shuffleArray(['le', 'les', 'nos', 'me']),
          correctAnswer: rec.iop,
          explanation: `"${rec.targetEs}" uses the indirect object pronoun "${rec.iop}".`,
        },
      };
    }

    // STEP 21: Pronoun Attachment to Infinitives
    case 21: {
      const arErVerbs = personalActiveVerbs.filter((v) => v.type === 'ar' || v.type === 'er' || v.infinitive === 'abrir');
      const verb = pickVerb(arErVerbs.length > 0 ? arErVerbs : personalAllVerbs.filter((v) => v.type === 'ar' || v.type === 'er'));
      const obj = pickRandom(
        getDynamicComplementsForVerb(verb, activeNouns).filter(
          (o) =>
            !o.es.startsWith('a ') &&
            !o.es.startsWith('al ') &&
            !o.es.startsWith('en ') &&
            !o.es.startsWith('de ') &&
            !o.es.startsWith('con ') &&
            !o.es.startsWith('por ')
        )
      );
      const safeObj = obj || { es: 'el menú', en: 'the menu', dop: 'lo' as const };
      const attached = `${verb.infinitive}${safeObj.dop}`;
      const wrong1 = `${verb.infinitive}${safeObj.dop === 'lo' ? 'la' : 'lo'}`;
      const wrong2 = `${safeObj.dop} ${verb.infinitive}`;
      const wrong3 = `${verb.present['yo']}${safeObj.dop}`;
      const engVerb = getEnglishVerbBase(verb);
      const itOrThem = safeObj.dop === 'los' || safeObj.dop === 'las' ? 'them' : 'it';
      const frame = pickRandom([
        { es: 'Voy a', en: 'I am going to' },
        { es: 'Vamos a', en: 'We are going to' },
        { es: 'Quiero', en: 'I want to' },
        { es: 'Necesito', en: 'I need to' },
        { es: '¿Puedes', en: 'Can you', q: true },
      ]);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE' && !frame.q) {
        const tokens = [...frame.es.split(' '), attached, 'enseguida'];
        return {
          conceptId: verb.id,
          frameId: `s21_${mode}_${safeObj.dop}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: `About "${safeObj.es}" (${safeObj.en}) — build the Spanish reply:`,
            spanishPrompt: `${frame.en} ${engVerb} ${itOrThem} right away.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [wrong1, verb.infinitive, safeObj.dop]),
            correctAnswer: tokens.join(' '),
            explanation: `Attach "${safeObj.dop}" to the infinitive "${verb.infinitive}": "${attached}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s21_${mode}_${safeObj.dop}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
          tableLabel,
          dishName,
          englishPrompt: `${capitalize(safeObj.en)}? ${frame.en} ${engVerb} ${itOrThem} right away${frame.q ? '?' : '.'}${
            mode === 'CLOZE' || mode === 'SCRAMBLE' ? ` (${verb.infinitive})` : ''
          }`,
          spanishPrompt: `¿${capitalize(safeObj.es)}? ${frame.es} ___ enseguida${frame.q ? '?' : '.'}`,
          choices: uniqueFourChoices(attached, [wrong1, wrong2, wrong3]),
          correctAnswer: attached,
          explanation: `Attach "${safeObj.dop}" directly to the end of "${verb.infinitive}": "${attached}".`,
        },
      };
    }

    // STEP 36: Polite Requests & Affirmative Commands
    case 36: {
      const isFormal = Math.random() < 0.35;
      if (isFormal) {
        const formalCmds = [
          { id: 'pase', cmd: 'Pase', rest: 'usted, por favor.', en: 'Come in, please (formal).', wrong: 'Pasa' },
          { id: 'tome', cmd: 'Tome', rest: 'asiento usted aquí.', en: 'Have a seat here (formal).', wrong: 'Toma' },
          { id: 'abra', cmd: 'Abra', rest: 'usted el menú.', en: 'Open the menu (formal).', wrong: 'Abre' },
          { id: 'pruebe', cmd: 'Pruebe', rest: 'usted esta sopa.', en: 'Try this soup (formal).', wrong: 'Prueba' },
          { id: 'siga', cmd: 'Siga', rest: 'usted todo recto.', en: 'Go straight ahead (formal).', wrong: 'Sigue' },
          { id: 'escriba', cmd: 'Escriba', rest: 'usted su nombre aquí.', en: 'Write your name here (formal).', wrong: 'Escribe' },
        ];
        const pickedFcId = pickFreshId(
          formalCmds.map((f) => f.id),
          tracker
        );
        const fc = formalCmds.find((f) => f.id === pickedFcId) || pickRandom(formalCmds);
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const cleanRest = fc.rest.replace(/[.,]/g, '').split(' ');
          const tokens = [fc.cmd, ...cleanRest];
          return {
            conceptId: `s36_${fc.id}`,
            frameId: `s36_f_${fc.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the polite Spanish command:',
              spanishPrompt: fc.en,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [fc.wrong, 'tú']),
              correctAnswer: tokens.join(' '),
              explanation: `Formal usted commands swap -a ↔ -e ("${fc.cmd}").`,
            },
          };
        }
        return {
          conceptId: `s36_${fc.id}`,
          frameId: `s36_f_${fc.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: fc.en,
            spanishPrompt: `___ ${fc.rest}`,
            choices: [fc.cmd, fc.wrong],
            correctAnswer: fc.cmd,
            explanation: `Formal usted commands swap -a ↔ -e ("${fc.cmd}").`,
          },
        };
      }

      const informalCmds = [
        { id: 'gira_izq', cmd: 'Gira', rest: 'a la izquierda en la esquina, por favor.', en: 'Turn left at the corner, please.', wrong: ['Giro', 'Girar', 'Giras'] },
        { id: 'gira_der', cmd: 'Gira', rest: 'a la derecha después del parque.', en: 'Turn right after the park.', wrong: ['Giro', 'Girar', 'Giras'] },
        { id: 'sigue', cmd: 'Sigue', rest: 'todo recto hasta la estación.', en: 'Go straight ahead to the station.', wrong: ['Sigo', 'Seguir', 'Sigues'] },
        { id: 'cruza', cmd: 'Cruza', rest: 'la calle cerca del semáforo.', en: 'Cross the street near the traffic light.', wrong: ['Cruzo', 'Cruzar', 'Cruzas'] },
        { id: 'abre', cmd: 'Abre', rest: 'la ventana de la cocina, por favor.', en: 'Open the kitchen window, please.', wrong: ['Abro', 'Abrir', 'Abres'] },
        { id: 'cierra', cmd: 'Cierra', rest: 'la puerta antes de salir.', en: 'Close the door before leaving.', wrong: ['Cierro', 'Cerrar', 'Cierras'] },
        { id: 'compra', cmd: 'Compra', rest: 'los billetes en la estación.', en: 'Buy the tickets at the station.', wrong: ['Compro', 'Comprar', 'Compras'] },
        { id: 'toma', cmd: 'Toma', rest: 'el metro porque llueve mucho.', en: 'Take the subway because it is raining hard.', wrong: ['Tomo', 'Tomar', 'Tomas'] },
        { id: 'lee', cmd: 'Lee', rest: 'el correo de la profesora.', en: 'Read the teacher’s email.', wrong: ['Leo', 'Leer', 'Lees'] },
      ];
      const pickedIcId = pickFreshId(
        informalCmds.map((i) => i.id),
        tracker
      );
      const ic = informalCmds.find((i) => i.id === pickedIcId) || pickRandom(informalCmds);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const cleanRest = ic.rest.replace(/[.,]/g, '').split(' ');
        const tokens = [ic.cmd, ...cleanRest];
        return {
          conceptId: `s36_${ic.id}`,
          frameId: `s36_i_${ic.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish instruction:',
            spanishPrompt: ic.en,
            scrambleTokens: addTrapTokens(tokens, levelNumber, ic.wrong.slice(0, 2)),
            correctAnswer: tokens.join(' '),
            explanation: `Affirmative informal commands match 3rd-person singular present: "${ic.cmd}".`,
          },
        };
      }
      return {
        conceptId: `s36_${ic.id}`,
        frameId: `s36_i_${ic.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: ic.en,
          spanishPrompt: `___ ${ic.rest}`,
          choices: shuffleArray([ic.cmd, ...ic.wrong]),
          correctAnswer: ic.cmd,
          explanation: `Affirmative informal commands match 3rd-person singular present: "${ic.cmd}".`,
        },
      };
    }

    // STEP 39: Double Object Pronouns (se lo / se la / se los / se las)
    case 39: {
      const objPool = activeNouns.filter(
        (n) => (n.category === 'object' || n.category === 'food' || n.category === 'drink') && isPhysicalNoun(n) && !n.invariablePlural
      );
      const noun = pickNoun(objPool.length > 0 ? objPool : activeNouns);
      const isPlural = noun.invariablePlural ? true : Math.random() < 0.45;
      const art = defArt(noun, isPlural);
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const dop = getDop(noun, isPlural);
      const correctDouble = `se ${dop}`;
      const wrongLe = `le ${dop}`;
      const wrongOpp = `se ${dop === 'lo' ? 'la' : dop === 'la' ? 'lo' : dop === 'los' ? 'las' : 'los'}`;

      const transfer = pickRandom([
        { es: 'doy', en: 'give', timeEs: 'Ahora', timeEn: 'now' },
        { es: 'traigo', en: 'bring', timeEs: 'Hoy', timeEn: 'today' },
        { es: 'compré', en: 'bought', timeEs: 'Ayer', timeEn: 'yesterday' },
        { es: 'envié', en: 'sent', timeEs: 'Ayer', timeEn: 'yesterday' },
        { es: 'preparo', en: 'prepare', timeEs: 'Ahora', timeEn: 'now' },
      ]);
      const rec = pickRandom([
        { es: 'a mi hermano', en: 'my brother' },
        { es: 'a mi madre', en: 'my mother' },
        { es: 'a mis amigos', en: 'my friends' },
        { es: 'a la profesora', en: 'the teacher' },
        { es: 'al cliente', en: 'the customer' },
      ]);

      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = [transfer.timeEs, 'se', dop, transfer.es, ...rec.es.split(' ')];
        return {
          conceptId: noun.id,
          frameId: `s39_${dop}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: `About "${art} ${targetNoun}" (${isPlural ? noun.englishPl : noun.englishSg}) — build the reply:`,
            spanishPrompt: `I ${transfer.en} ${isPlural ? 'them' : 'it'} to ${rec.en} ${transfer.timeEn}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, ['le', 'les', dop === 'lo' ? 'la' : 'lo']),
            correctAnswer: tokens.join(' '),
            explanation: `"Le / les" changes to "se" before "${dop}" → "${correctDouble} ${transfer.es}".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s39_${dop}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg}? I ${transfer.en} ${
            isPlural ? 'them' : 'it'
          } to ${rec.en} ${transfer.timeEn}.`,
          spanishPrompt: `¿${capitalize(art)} ${targetNoun}? ${transfer.timeEs} ___ ${transfer.es} ${rec.es}.`,
          choices: shuffleArray([correctDouble, wrongLe, wrongOpp, `${dop} se`]),
          correctAnswer: correctDouble,
          explanation: `"Le / les" always changes to "se" before "${dop}" → "${correctDouble}".`,
        },
      };
    }

    // STEP 50: Negative Commands & Pronoun Placement (No + pronoun + opposite vowel)
    case 50: {
      const withPronouns = Math.random() < 0.45;
      if (withPronouns) {
        const negPronCmds = [
          {
            id: 'no_lo_hagas',
            ans: 'lo hagas',
            rest: 'así, por favor.',
            en: 'Do not do it like that, please.',
            tokens: ['No', 'lo', 'hagas', 'así'],
            wrong: ['hazlo', 'hagas lo', 'lo haz', 'la hagas'],
            exp: 'Negative commands put the pronoun BEFORE the opposite-vowel subjunctive: "No lo hagas".',
          },
          {
            id: 'no_lo_compres',
            ans: 'lo compres',
            rest: 'todavía, es muy caro.',
            en: 'Do not buy it yet, it is very expensive.',
            tokens: ['No', 'lo', 'compres', 'todavía'],
            wrong: ['cómpralo', 'compres lo', 'lo compra', 'lo compraste'],
            exp: 'Pronouns always precede negative commands: "No lo compres".',
          },
          {
            id: 'no_me_lo_digas',
            ans: 'me lo digas',
            rest: 'ahora, espera un minuto.',
            en: 'Do not tell it to me now, wait a minute.',
            tokens: ['No', 'me', 'lo', 'digas', 'ahora'],
            wrong: ['dímelo', 'digas me lo', 'me lo dices', 'lo me digas'],
            exp: 'Irregular negative command of decir is "digas"; pronouns stay before the verb: "No me lo digas".',
          },
          {
            id: 'no_te_preocupes',
            ans: 'te preocupes',
            rest: 'por el horario.',
            en: 'Do not worry about the schedule.',
            tokens: ['No', 'te', 'preocupes', 'por', 'el', 'horario'],
            wrong: ['preocúpate', 'preocupes te', 'te preocupas', 'se preocupes'],
            exp: 'Reflexive pronouns move BEFORE the negative command: "No te preocupes".',
          },
          {
            id: 'no_lo_olvides',
            ans: 'lo olvides',
            rest: 'antes de salir.',
            en: 'Do not forget it before leaving.',
            tokens: ['No', 'lo', 'olvides', 'antes', 'de', 'salir'],
            wrong: ['olvídalo', 'olvides lo', 'lo olvidas', 'lo olvidaste'],
            exp: '-ar negative command uses -es ("olvides") with "lo" placed right before it.',
          },
        ];
        const cmd = pickRandom(negPronCmds);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          return {
            conceptId: `s50_${cmd.id}`,
            frameId: `s50_p_${cmd.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the negative Spanish command:',
              spanishPrompt: cmd.en,
              scrambleTokens: addTrapTokens(cmd.tokens, levelNumber, cmd.wrong.slice(0, 2)),
              correctAnswer: cmd.tokens.join(' '),
              explanation: cmd.exp,
            },
          };
        }
        return {
          conceptId: `s50_${cmd.id}`,
          frameId: `s50_p_${cmd.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: cmd.en,
            spanishPrompt: `No ___ ${cmd.rest}`,
            choices: uniqueFourChoices(cmd.ans, cmd.wrong),
            correctAnswer: cmd.ans,
            explanation: cmd.exp,
          },
        };
      }

      const baseNegSpecs = [
        { id: 'hables', verb: 'hablar', ans: 'hables', rest: 'tan rápido, por favor.', en: 'Do not speak so fast, please.', wrong: ['habla', 'hablas', 'hable'] },
        { id: 'comas', verb: 'comer', ans: 'comas', rest: 'antes de cenar.', en: 'Do not eat before dinner.', wrong: ['come', 'comes', 'coma'] },
        { id: 'salgas', verb: 'salir', ans: 'salgas', rest: 'sin paraguas hoy.', en: 'Do not go out without an umbrella today.', wrong: ['sal', 'sales', 'salga'] },
        { id: 'vengas', verb: 'venir', ans: 'vengas', rest: 'tarde mañana.', en: 'Do not come late tomorrow.', wrong: ['ven', 'vienes', 'venga'] },
        { id: 'pongas', verb: 'poner', ans: 'pongas', rest: 'la maleta en la mesa.', en: 'Do not put the suitcase on the table.', wrong: ['pon', 'pones', 'ponga'] },
        { id: 'olvides', verb: 'olvidar', ans: 'olvides', rest: 'tu pasaporte en casa.', en: 'Do not forget your passport at home.', wrong: ['olvida', 'olvidas', 'olvide'] },
        { id: 'tomes', verb: 'tomar', ans: 'tomes', rest: 'café tan tarde.', en: 'Do not drink coffee so late.', wrong: ['toma', 'tomas', 'tome'] },
      ];
      // Add orthographic (-car/-gar/-zar) & irregular verbs built via spanishCommands
      const buscarVerb = ALL_VERBS.find((v) => v.infinitive === 'buscar');
      const pagarVerb = ALL_VERBS.find((v) => v.infinitive === 'pagar');
      const empezarVerb = ALL_VERBS.find((v) => v.infinitive === 'empezar');
      const negCmds = [
        ...baseNegSpecs,
        ...(buscarVerb ? [{ id: 'busques', verb: 'buscar', ans: getNegativeTuCommand(buscarVerb).replace(/^no\s+/, ''), rest: 'el libro ahora.', en: 'Do not look for the book now.', wrong: ['busca', 'busces', 'buscas'] }] : []),
        ...(pagarVerb ? [{ id: 'pagues', verb: 'pagar', ans: getNegativeTuCommand(pagarVerb).replace(/^no\s+/, ''), rest: 'la cuenta todavía.', en: 'Do not pay the bill yet.', wrong: ['paga', 'pages', 'pagas'] }] : []),
        ...(empezarVerb ? [{ id: 'empieces', verb: 'empezar', ans: getNegativeTuCommand(empezarVerb).replace(/^no\s+/, ''), rest: 'sin nosotros.', en: 'Do not start without us.', wrong: ['empieza', 'empiezes', 'empiezas'] }] : []),
      ];
      const pickedId = pickFreshId(
        negCmds.map((c) => c.id),
        tracker
      );
      const nc = negCmds.find((c) => c.id === pickedId) || pickRandom(negCmds);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = ['No', nc.ans, ...nc.rest.replace(/[.,]/g, '').split(' ')];
        return {
          conceptId: `s50_${nc.id}`,
          frameId: `s50_${nc.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the negative Spanish command:',
            spanishPrompt: nc.en,
            scrambleTokens: addTrapTokens(tokens, levelNumber, nc.wrong.slice(0, 2)),
            correctAnswer: tokens.join(' '),
            explanation: `Negative tú commands use the opposite vowel ending (${nc.verb} → "No ${nc.ans}").`,
          },
        };
      }
      return {
        conceptId: `s50_${nc.id}`,
        frameId: `s50_${nc.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${nc.en}${mode === 'CLOZE' ? ` (${nc.verb})` : ''}`,
          spanishPrompt: `No ___ ${nc.rest}`,
          choices: uniqueFourChoices(nc.ans, nc.wrong),
          correctAnswer: nc.ans,
          explanation: `Negative tú commands swap the theme vowel (-ar → -es, -er/-ir → -as): "No ${nc.ans}".`,
        },
      };
    }

    default:
      return null;
  }
}
