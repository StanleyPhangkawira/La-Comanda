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
export function buildConditionalSubjunctiveStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    case 48: {
      const irregularFutVerbs = personalActiveVerbs.filter((v) => Boolean(v.futureStem));
      const useIrreg = irregularFutVerbs.length > 0 && Math.random() < 0.48;
      const pool = useIrreg ? irregularFutVerbs : personalActiveVerbs;
      const verb = pickVerb(pool.length > 0 ? pool : personalAllVerbs);
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const correctFut = getFutureConjugation(verb, subj.personKey);
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const engInf = getEnglishGoingToInf(verb);
      const timeMarker = pickRandom([
        { es: 'Mañana', en: 'Tomorrow' },
        { es: 'La próxima semana', en: 'Next week' },
        { es: 'El mes que viene', en: 'Next month' },
        { es: 'El año que viene', en: 'Next year' },
      ]);

      const fakeRegular = `${verb.infinitive}${
        subj.personKey === 'yo'
          ? 'é'
          : subj.personKey === 'tú'
          ? 'ás'
          : subj.personKey === 'nosotros'
          ? 'emos'
          : subj.personKey === 'vosotros'
          ? 'éis'
          : subj.personKey === 'ellos/ellas/uds.'
          ? 'án'
          : 'á'
      }`;

      const distractors = [
        ...Object.values(
          (['yo', 'tú', 'él/ella/ud.', 'nosotros', 'ellos/ellas/uds.'] as VerbPerson[])
        ).map((pk) => getFutureConjugation(verb, pk)),
        ...(verb.futureStem ? [fakeRegular] : []),
        verb.present[subj.personKey],
      ];

      const hasAccent = correctFut.includes('é') || correctFut.includes('á');
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [...timeMarker.es.split(' '), subj.pronoun, correctFut, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s48_${verb.futureStem ? 'irreg' : 'reg'}_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish future sentence:',
            spanishPrompt: `${timeMarker.en}, ${nat.withNote} will ${engInf} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              verb.present[subj.personKey],
              ...(verb.futureStem ? [fakeRegular] : [getFutureConjugation(verb, subj.personKey === 'yo' ? 'tú' : 'yo')]),
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[...timeMarker.es.split(' '), correctFut, ...obj.es.split(' ')].join(' ')],
            strictGrammaticalAccent: hasAccent,
            explanation: `Simple future uses ${
              verb.futureStem ? `irregular stem "${verb.futureStem}-"` : `infinitive "${verb.infinitive}"`
            } + future ending → "${correctFut}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s48_${verb.futureStem ? 'irreg' : 'reg'}_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${timeMarker.en}, ${nat.withNote} will ${engInf} ${obj.en}.${
            mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
          }`,
          spanishPrompt: `${timeMarker.es}, ${subj.pronoun} ___ ${obj.es}.`,
          choices: uniqueFourChoices(correctFut, distractors),
          correctAnswer: correctFut,
          acceptedAlternatives: [`${subj.pronoun} ${correctFut}`],
          strictGrammaticalAccent: hasAccent,
          explanation: `Simple future of "${verb.infinitive}" for "${subj.pronoun}" is "${correctFut}".`,
        },
      };
    }

    // STEP 49: Polite Conditional & Wishes (-ía, me gustaría, podría)
    case 49: {
      if (Math.random() < 0.45) {
        const politeFrames = [
          {
            id: 'gustaria_mesa',
            es: 'Me ___ una mesa cerca de la ventana, por favor.',
            tokens: ['Me', 'gustaría', 'una', 'mesa', 'cerca', 'de', 'la', 'ventana'],
            en: 'I would like a table near the window, please.',
            ans: 'gustaría',
            wrong: ['gusta', 'gustará', 'gustaba'],
            exp: '"Me gustaría..." politely means "I would like...".',
          },
          {
            id: 'podria_usted',
            es: '¿___ usted traer la cuenta, por favor?',
            tokens: ['¿Podría', 'usted', 'traer', 'la', 'cuenta', 'por', 'favor?'],
            en: 'Could you (formal) bring the bill, please?',
            ans: 'Podría',
            wrong: ['Puede', 'Pudo', 'Podía'],
            exp: 'Polite formal request uses conditional "Podría" ("Could you...?").',
          },
          {
            id: 'podrias_tu',
            es: '¿___ ayudarme con estas maletas?',
            tokens: ['¿Podrías', 'ayudarme', 'con', 'estas', 'maletas?'],
            en: 'Could you (informal) help me with these suitcases?',
            ans: 'Podrías',
            wrong: ['Puedes', 'Pudiste', 'Podrás'],
            exp: 'Polite informal request for "tú" uses conditional "Podrías".',
          },
          {
            id: 'querria_cafe',
            es: 'Buenos días, ___ pedir dos cafés con leche.',
            tokens: ['Querría', 'pedir', 'dos', 'cafés', 'con', 'leche'],
            en: 'Good morning, I would like to order two coffees with milk.',
            ans: 'querría',
            wrong: ['quiero', 'quise', 'querré'],
            exp: 'Softening a request uses conditional "querría" ("I would like to").',
          },
          {
            id: 'nos_gustaria',
            es: 'Nos ___ probar el postre del día.',
            tokens: ['Nos', 'gustaría', 'probar', 'el', 'postre', 'del', 'día'],
            en: 'We would like to try the dessert of the day.',
            ans: 'gustaría',
            wrong: ['gustamos', 'gustan', 'gustará'],
            exp: 'Before an infinitive ("probar"), "gustaría" stays singular.',
          },
        ];
        const pf = pickRandom(politeFrames);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          return {
            conceptId: `s49_${pf.id}`,
            frameId: `s49_${pf.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the polite Spanish request:',
              spanishPrompt: pf.en,
              scrambleTokens: addTrapTokens(pf.tokens, levelNumber, [pf.wrong[0], pf.wrong[1]]),
              correctAnswer: pf.tokens.join(' ').replace(/[¿?]/g, ''),
              acceptedAlternatives: [pf.tokens.join(' ')],
              strictGrammaticalAccent: true,
              explanation: pf.exp,
            },
          };
        }
        return {
          conceptId: `s49_${pf.id}`,
          frameId: `s49_${pf.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: pf.en,
            spanishPrompt: pf.es,
            choices: uniqueFourChoices(pf.ans, pf.wrong),
            correctAnswer: pf.ans,
            strictGrammaticalAccent: true,
            explanation: pf.exp,
          },
        };
      }

      const verb = pickVerb(personalActiveVerbs);
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const correctCond = getConditionalConjugation(verb, subj.personKey);
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const engInf = getEnglishGoingToInf(verb);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const cleanTokens = ['Con', 'más', 'tiempo,', subj.pronoun, correctCond, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s49_wish_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish conditional sentence:',
            spanishPrompt: `With more time, ${nat.withNote} would ${engInf} ${obj.en}.`,
            scrambleTokens: addTrapTokens(cleanTokens, levelNumber, [
              getFutureConjugation(verb, subj.personKey),
              verb.present[subj.personKey],
            ]),
            correctAnswer: cleanTokens.join(' ').replace(',', ''),
            acceptedAlternatives: [cleanTokens.join(' ')],
            strictGrammaticalAccent: true,
            explanation: `Conditional uses the future stem + "-ía/-ías/-íamos/-ían" → "${correctCond}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s49_wish_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `With more time, ${nat.withNote} would ${engInf} ${obj.en}.${
            mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
          }`,
          spanishPrompt: `Con más tiempo, ${subj.pronoun} ___ ${obj.es}.`,
          choices: uniqueFourChoices(correctCond, [
            getFutureConjugation(verb, subj.personKey),
            verb.present[subj.personKey],
            verb.preterite[subj.personKey],
            getConditionalConjugation(verb, subj.personKey === 'nosotros' ? 'yo' : 'nosotros'),
          ]),
          correctAnswer: correctCond,
          acceptedAlternatives: [`${subj.pronoun} ${correctCond}`],
          strictGrammaticalAccent: true,
          explanation: `Conditional of "${verb.infinitive}" for "${subj.pronoun}" is "${correctCond}".`,
        },
      };
    }
    default:
      return null;
  }
}
