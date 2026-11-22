import {
  ESTAR_CONJUGATION,
  HABER_PRESENT,
  SER_CONJUGATION,
  SUBJECT_PRONOUNS,
} from '../../../data/lexicon';
import { ALL_VERBS } from '../../../data/vocabCatalog';
import { VerbEntry, VerbPerson } from '../../../types/game';
import {
  addTrapTokens,
  capitalize,
  getConditionalConjugation,
  getDynamicComplementsForVerb,
  getEnglishGoingToInf,
  getEnglishPastParticiple,
  getFutureConjugation,
  getNaturalEnglishSubject,
  pickRandom,
  shuffleArray,
} from '../../spanishHelpers';
import { pickFreshId } from '../../shiftSession';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';

function getChildClauseForSubject(subj: (typeof SUBJECT_PRONOUNS)[number]): string {
  switch (subj.pronoun) {
    case 'tú':
      return 'Cuando eras niño';
    case 'ella':
      return 'Cuando era niña';
    case 'nosotros':
      return 'Cuando éramos niños';
    case 'nosotras':
      return 'Cuando éramos niñas';
    case 'ellos':
    case 'ustedes':
      return 'Cuando eran niños';
    case 'ellas':
      return 'Cuando eran niñas';
    case 'usted':
      return 'Cuando usted era joven';
    default:
      return 'Cuando era niño';
  }
}


export function buildImperfectStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    case 29: {
      if (Math.random() < 0.25) {
        const serImp: Record<VerbPerson, string> = {
          'yo': 'era',
          'tú': 'eras',
          'él/ella/ud.': 'era',
          'nosotros': 'éramos',
          'vosotros': 'erais',
          'ellos/ellas/uds.': 'eran',
        };
        const subj = pickRandom(SUBJECT_PRONOUNS);
        const nat = getNaturalEnglishSubject(subj);
        const correct = serImp[subj.personKey];
        const adj = subj.number === 'pl' ? 'tranquilos' : subj.gender === 'f' ? 'tranquila' : 'tranquilo';
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = ['Antes', subj.pronoun, correct, 'muy', adj];
          return {
            conceptId: 'v_ser',
            frameId: `s29_ser_${subj.personKey}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `Before, ${nat.withNote} used to be very calm.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                SER_CONJUGATION[subj.personKey],
                correct === 'era' ? 'eran' : 'era',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [`Antes ${correct} muy ${adj}`],
              explanation: `Irregular imperfect of "ser" for "${subj.pronoun}" is "${correct}".`,
            },
          };
        }
        return {
          conceptId: 'v_ser',
          frameId: `s29_ser_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `Before, ${nat.withNote} used to be very calm.`,
            spanishPrompt: `Antes, ${subj.pronoun} ___ muy ${adj}.`,
            choices: uniqueFourChoices(correct, ['era', 'eras', 'éramos', 'erais', 'eran']),
            correctAnswer: correct,
            explanation: `Irregular imperfect of "ser" for "${subj.pronoun}" is "${correct}".`,
          },
        };
      }

      const verb = pickVerb(personalActiveVerbs.length > 0 ? personalActiveVerbs : personalAllVerbs);
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const correctImp = verb.imperfect[subj.personKey];
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const engInf = getEnglishGoingToInf(verb);
      const marker = pickRandom([
        { es: 'Antes,', en: 'Before,' },
        { es: 'Todos los veranos,', en: 'Every summer,' },
      ]);
      const distractors = shuffleArray(
        Array.from(
          new Set([
            ...Object.values(verb.imperfect),
            verb.preterite[subj.personKey],
            verb.present[subj.personKey],
          ])
        ).filter((v) => v !== correctImp)
      ).slice(0, 3);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const markerWords = marker.es.replace(',', '').split(' ');
        const tokens = [...markerWords, subj.pronoun, 'siempre', correctImp, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s29_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${marker.en} ${nat.withNote} always used to ${engInf} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              verb.preterite[subj.personKey],
              verb.present[subj.personKey],
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[...markerWords, 'siempre', correctImp, ...obj.es.split(' ')].join(' ')],
            strictGrammaticalAccent: correctImp.includes('í') || correctImp.includes('á'),
            explanation: `Repeated past habits use the Imperfect: "${correctImp}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s29_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${marker.en} ${nat.withNote} always used to ${engInf} ${obj.en}.${
            mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
          }`,
          spanishPrompt: `${marker.es} ${subj.pronoun} siempre ___ ${obj.es}.`,
          choices: shuffleArray([correctImp, ...distractors]),
          correctAnswer: correctImp,
          acceptedAlternatives: [`${subj.pronoun} ${correctImp}`],
          strictGrammaticalAccent: correctImp.includes('í') || correctImp.includes('á'),
          explanation: `Repeated past habits use the Imperfect: "${correctImp}".`,
        },
      };
    }

    // STEP 30: Preterite vs. Imperfect Contrast
    case 30: {
      if (Math.random() < 0.6) {
        const bgList = [
          { id: 'cocinar', imp: 'cocinaba', pret: 'cociné', esObj: 'la cena', en: 'I was cooking dinner' },
          { id: 'leer', imp: 'leía', pret: 'leí', esObj: 'un libro', en: 'I was reading a book' },
          { id: 'caminar', imp: 'caminaba', pret: 'caminé', esObj: 'por el parque', en: 'I was walking in the park' },
          { id: 'estudiar', imp: 'estudiaba', pret: 'estudié', esObj: 'español', en: 'I was studying Spanish' },
          { id: 'trabajar', imp: 'trabajaba', pret: 'trabajé', esObj: 'en la oficina', en: 'I was working at the office' },
          { id: 'limpiar', imp: 'limpiaba', pret: 'limpié', esObj: 'la cocina', en: 'I was cleaning the kitchen' },
          { id: 'esperar', imp: 'esperaba', pret: 'esperé', esObj: 'el tren', en: 'I was waiting for the train' },
        ];
        const evList = [
          { id: 'hermano', pret: 'llegó', imp: 'llegaba', rest: 'mi hermano', en: 'my brother arrived' },
          { id: 'llover', pret: 'empezó', imp: 'empezaba', rest: 'a llover', en: 'it started to rain' },
          { id: 'cliente', pret: 'entró', imp: 'entraba', rest: 'un cliente', en: 'a customer walked in' },
          { id: 'amiga', pret: 'vino', imp: 'venía', rest: 'mi amiga', en: 'my friend came over' },
          { id: 'tienda', pret: 'cerró', imp: 'cerraba', rest: 'la tienda', en: 'the shop closed' },
        ];
        const pickedBgId = pickFreshId(
          bgList.map((b) => b.id),
          tracker
        );
        const bg = bgList.find((b) => b.id === pickedBgId) || pickRandom(bgList);
        const ev = pickRandom(evList);
        const askImperfect = Math.random() < 0.5;
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = ['Mientras', 'yo', bg.imp, ...bg.esObj.split(' '), ev.pret, ...ev.rest.split(' ')];
          return {
            conceptId: `s30_${bg.id}_${ev.id}`,
            frameId: `s30_mientras_${askImperfect ? 'imp' : 'pret'}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `While ${bg.en}, ${ev.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [bg.pret, ev.imp]),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: ev.pret.includes('ó'),
              explanation: `Background action uses Imperfect ("${bg.imp}"); interrupting event uses Preterite ("${ev.pret}").`,
            },
          };
        }

        if (askImperfect) {
          return {
            conceptId: `s30_${bg.id}_${ev.id}`,
            frameId: `s30_mientras_imp_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `While ${bg.en}, ${ev.en}.`,
              spanishPrompt: `Mientras yo ___ ${bg.esObj}, ${ev.pret} ${ev.rest}.`,
              choices: [bg.imp, bg.pret],
              correctAnswer: bg.imp,
              explanation: `Ongoing background action after "mientras" uses the Imperfect: "${bg.imp}".`,
            },
          };
        }
        return {
          conceptId: `s30_${bg.id}_${ev.id}`,
          frameId: `s30_mientras_pret_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `While ${bg.en}, ${ev.en}.`,
            spanishPrompt: `Mientras yo ${bg.imp} ${bg.esObj}, ___ ${ev.rest}.`,
            choices: [ev.pret, ev.imp],
            correctAnswer: ev.pret,
            strictGrammaticalAccent: ev.pret.includes('ó'),
            explanation: `Sudden interrupting event uses the Preterite: "${ev.pret}".`,
          },
        };
      }

      const verb = pickVerb(personalActiveVerbs);
      const subj = pickRandom(SUBJECT_PRONOUNS.filter((p) => p.personKey !== 'vosotros'));
      const nat = getNaturalEnglishSubject(subj);
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const isHabit = Math.random() < 0.5;
      const impForm = verb.imperfect[subj.personKey];
      const pretForm = verb.preterite[subj.personKey];
      const ans = isHabit ? impForm : pretForm;
      const wrong = isHabit ? pretForm : impForm;
      const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE' && !isHabit) {
        const tokens = ['Ayer', subj.pronoun, pretForm, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s30_single_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `Yesterday ${nat.withNote} ${verb.englishPast} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [impForm, verb.present[subj.personKey]]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [['Ayer', pretForm, ...obj.es.split(' ')].join(' ')],
            explanation: `Single completed past day ("Ayer") uses the Preterite ("${pretForm}").`,
          },
        };
      }

      const childClause = getChildClauseForSubject(subj);
      const childAgeEn = subj.pronoun === 'usted' ? 'were younger' : `${subj.pronoun === 'yo' || subj.pronoun === 'él' || subj.pronoun === 'ella' ? 'was' : 'were'} ${subj.number === 'pl' ? 'children' : 'a child'}`;
      return {
        conceptId: verb.id,
        frameId: `s30_${isHabit ? 'habit' : 'single'}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode === 'SCRAMBLE' ? 'CLOZE' : mode,
          tableLabel,
          dishName,
          englishPrompt: isHabit
            ? `When ${nat.withNote} ${childAgeEn}, ${nat.withNote} always used to ${getEnglishGoingToInf(verb)} ${obj.en}.`
            : `Yesterday ${nat.withNote} ${verb.englishPast} ${obj.en}.`,
          spanishPrompt: isHabit
            ? `${childClause}, ${subj.pronoun} siempre ___ ${obj.es}.`
            : `Ayer ${subj.pronoun} ___ ${obj.es}.`,
          choices: [ans, wrong],
          correctAnswer: ans,
          explanation: isHabit
            ? `Repeated past habits use the Imperfect ("${ans}").`
            : `Single completed past day ("Ayer") uses the Preterite ("${ans}").`,
        },
      };
    }

    // STEP 47: Preterite Spelling Changes (-car/-gar/-zar, i->y, sandal e->i / o->u)
    default:
      return null;
  }
}
