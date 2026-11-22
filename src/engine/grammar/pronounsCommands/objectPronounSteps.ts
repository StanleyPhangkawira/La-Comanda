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
export function buildObjectPronounStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    default:
      return null;
  }
}
