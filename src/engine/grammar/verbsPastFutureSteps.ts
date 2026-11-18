import {
  ESTAR_CONJUGATION,
  HABER_PRESENT,
  SER_CONJUGATION,
  SUBJECT_PRONOUNS,
} from '../../data/lexicon';
import { ALL_VERBS } from '../../data/vocabCatalog';
import { VerbEntry, VerbPerson } from '../../types/game';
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
} from '../spanishHelpers';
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

export function buildVerbsPastFutureStep(ctx: StepBuildContext): StepBuildOutput | null {
  const {
    qId,
    stepId,
    stepTitle,
    tableLabel,
    dishName,
    levelNumber,
    activeNouns,
    activeVerbs,
    pickVerb,
    chooseMode,
    tracker,
  } = ctx;

  const personalActiveVerbs = activeVerbs.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);
  const personalAllVerbs = ALL_VERBS.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);

  switch (stepId) {
    // STEP 22: Present Continuous (estar + gerundio)
    case 22: {
      const regVerbs = personalActiveVerbs.filter((v) => v.type === 'ar' || v.type === 'er' || v.type === 'ir');
      const verb = pickVerb(
        regVerbs.length > 0 ? regVerbs : personalAllVerbs.filter((v) => v.type === 'ar' || v.type === 'er' || v.type === 'ir')
      );
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const estarForm = ESTAR_CONJUGATION[subj.personKey];
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const fullContinuous = `${estarForm} ${verb.gerund}`;
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [subj.pronoun, estarForm, verb.gerund, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s22_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${verb.englishGerund} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              SER_CONJUGATION[subj.personKey],
              verb.participle,
              verb.infinitive,
              'muy',
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[estarForm, verb.gerund, ...obj.es.split(' ')].join(' ')],
            strictGrammaticalAccent: estarForm.includes('á'),
            explanation: `Use estar (${estarForm}) + -ndo form (${verb.gerund}).`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s22_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `Right now, ${nat.withNote} ${nat.bePresent} ${verb.englishGerund} ${obj.en}.${
            mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
          }`,
          spanishPrompt: `Ahora mismo ${subj.pronoun} ___ ${obj.es}.`,
          choices: shuffleArray([
            fullContinuous,
            `${SER_CONJUGATION[subj.personKey]} ${verb.gerund}`,
            `${estarForm} ${verb.participle}`,
            `${estarForm} ${verb.infinitive}`,
          ]),
          correctAnswer: fullContinuous,
          strictGrammaticalAccent: estarForm.includes('á'),
          explanation: `Present continuous uses estar (${estarForm}) + gerund (${verb.gerund}).`,
        },
      };
    }

    // STEP 23: Immediate Future (ir a + infinitive)
    case 23: {
      const futPool = personalActiveVerbs.filter((v) => v.id !== 'v30');
      const verb = pickVerb(futPool.length > 0 ? futPool : personalAllVerbs.filter((v) => v.id !== 'v30'));
      const irVerb = ALL_VERBS.find((v) => v.id === 'v30')!;
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const irConj = irVerb.present[subj.personKey];
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const correctFuture = `${irConj} a ${verb.infinitive}`;
      const engInf = getEnglishGoingToInf(verb);
      const futureTime = pickRandom([
        { es: 'Mañana', en: 'Tomorrow' },
        { es: 'Esta tarde', en: 'This afternoon' },
        { es: 'El sábado', en: 'On Saturday' },
        { es: 'Luego', en: 'Later' },
      ]);

      const mode = chooseMode(['FOUR_CHOICE', 'SCRAMBLE', 'CLOZE']);
      if (mode === 'SCRAMBLE') {
        const tokens = [subj.pronoun, irConj, 'a', verb.infinitive, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s23_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} going to ${engInf} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              'va',
              'de',
              verb.present[subj.personKey],
              'en',
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[irConj, 'a', verb.infinitive, ...obj.es.split(' ')].join(' ')],
            explanation: `Near future uses "${irConj}" + "a" + "${verb.infinitive}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s23_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${futureTime.en}, ${nat.withNote} ${nat.bePresent} going to ${engInf} ${obj.en}.${
            mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
          }`,
          spanishPrompt: `${futureTime.es} ${subj.pronoun} ___ ${obj.es}.`,
          choices: uniqueFourChoices(correctFuture, [
            `${irConj} ${verb.infinitive}`,
            `${irConj} a ${verb.present[subj.personKey]}`,
            `va a ${verb.infinitive}`,
            `voy a ${verb.infinitive}`,
          ]),
          correctAnswer: correctFuture,
          explanation: `Use "${irConj} a" + infinitive "${verb.infinitive}".`,
        },
      };
    }

    // STEPS 24–26: Preterite
    case 24:
    case 25:
    case 26: {
      const pretFilter =
        stepId === 24
          ? (v: VerbEntry) => v.type === 'ar'
          : stepId === 25
          ? (v: VerbEntry) => v.type === 'er' || v.type === 'ir'
          : (v: VerbEntry) => v.type === 'irregular' || v.id === 'v16' || v.id === 'v21';
      const filteredPret = personalActiveVerbs.filter(pretFilter);
      const verbPool = filteredPret.length > 0 ? filteredPret : personalAllVerbs.filter(pretFilter);

      const verb = pickVerb(verbPool);
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const correctPret = verb.preterite[subj.personKey];
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const distractors = shuffleArray(
        Array.from(
          new Set([
            ...Object.values(verb.preterite),
            verb.present[subj.personKey],
            verb.imperfect[subj.personKey],
          ])
        ).filter((v) => v !== correctPret)
      ).slice(0, 3);

      const pastMarker = pickRandom([
        { es: 'Ayer', en: 'Yesterday' },
        { es: 'Anoche', en: 'Last night' },
        { es: 'El sábado pasado', en: 'Last Saturday' },
        { es: 'La semana pasada', en: 'Last week' },
      ]);

      const hasGrammaticalAccent =
        correctPret.includes('é') ||
        correctPret.includes('í') ||
        correctPret.includes('ó');
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [...pastMarker.es.split(' '), subj.pronoun, correctPret, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s${stepId}_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${pastMarker.en}, ${nat.withNote} ${verb.englishPast} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              verb.present[subj.personKey],
              ...distractors.slice(0, 2),
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[...pastMarker.es.split(' '), correctPret, ...obj.es.split(' ')].join(' ')],
            strictGrammaticalAccent: hasGrammaticalAccent,
            explanation: `Completed past of "${verb.infinitive}" for "${subj.pronoun}" is "${correctPret}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s${stepId}_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${pastMarker.en}, ${nat.withNote} ${verb.englishPast} ${obj.en}.${
            mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
          }`,
          spanishPrompt: `${pastMarker.es} ${subj.pronoun} ___ ${obj.es}.`,
          choices: shuffleArray([correctPret, ...distractors]),
          correctAnswer: correctPret,
          acceptedAlternatives: [`${subj.pronoun} ${correctPret}`],
          strictGrammaticalAccent: hasGrammaticalAccent,
          explanation: `Completed past of "${verb.infinitive}" for "${subj.pronoun}" is "${correctPret}"${
            hasGrammaticalAccent ? ' (accent required!)' : ''
          }.`,
        },
      };
    }

    // STEPS 27–28: Present Perfect & Irregular Participles
    case 27:
    case 28: {
      const partFilter =
        stepId === 28
          ? (v: VerbEntry) => Boolean(v.isIrregularParticiple)
          : (v: VerbEntry) => !v.isIrregularParticiple;
      const filteredPart = personalActiveVerbs.filter(partFilter);
      const verbPool = filteredPart.length > 0 ? filteredPart : personalAllVerbs.filter(partFilter);
      const verb = pickVerb(verbPool);
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const haberForm = HABER_PRESENT[subj.personKey];
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const fullPerfect = `${haberForm} ${verb.participle}`;
      const engParticiple = getEnglishPastParticiple(verb);
      const marker = pickRandom([
        { es: 'Hoy', en: 'Today' },
        { es: 'Esta mañana', en: 'This morning' },
        { es: 'Ya', en: 'Already' },
      ]);

      const fakeRegParticiple =
        verb.infinitive.slice(0, -2) + (verb.infinitive.endsWith('ar') ? 'ado' : 'ido');
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [...marker.es.split(' '), subj.pronoun, haberForm, verb.participle, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s${stepId}_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${marker.en}, ${nat.withNote} ${nat.havePresent} ${engParticiple} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              stepId === 28 ? fakeRegParticiple : verb.gerund,
              haberForm === 'he' ? 'ha' : 'he',
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[...marker.es.split(' '), haberForm, verb.participle, ...obj.es.split(' ')].join(' ')],
            explanation: `Present perfect uses "${haberForm}" + "${verb.participle}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s${stepId}_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${marker.en}, ${nat.withNote} ${nat.havePresent} ${engParticiple} ${obj.en}.${
            mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
          }`,
          spanishPrompt: `${marker.es} ${subj.pronoun} ___ ${obj.es}.`,
          choices: uniqueFourChoices(fullPerfect, [
            stepId === 28 ? `${haberForm} ${fakeRegParticiple}` : `ha ${verb.participle}`,
            `${haberForm} ${verb.gerund}`,
            `he ${verb.participle}`,
            `han ${verb.participle}`,
          ]),
          correctAnswer: fullPerfect,
          acceptedAlternatives: [`${subj.pronoun} ${fullPerfect}`],
          explanation: `Present perfect uses "${haberForm}" + "${verb.participle}".`,
        },
      };
    }

    // STEP 29: The Imperfect Tense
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
    case 47: {
      const ruleRoll = Math.random();
      if (ruleRoll < 0.4) {
        const cgzTags = new Set(['car_gar_zar', 'car', 'gar', 'zar']);
        const cgzPool = ALL_VERBS.filter((v) => v.preteriteRule && cgzTags.has(v.preteriteRule));
        const unlockedCgz = activeVerbs.filter((v) => v.preteriteRule && cgzTags.has(v.preteriteRule));
        const verb = pickVerb(unlockedCgz.length > 0 ? unlockedCgz : cgzPool);
        const correctYo = verb.preterite['yo'];
        const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
        const badTrap = `${verb.infinitive.slice(0, -2)}é`;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = ['Ayer', 'yo', correctYo, ...obj.es.split(' ')];
          return {
            conceptId: verb.id,
            frameId: `s47_cgz_${verb.infinitive}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `Yesterday I ${verb.englishPast} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [badTrap, verb.preterite['él/ella/ud.']]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [['Ayer', correctYo, ...obj.es.split(' ')].join(' ')],
              strictGrammaticalAccent: true,
              explanation: `In "yo" preterite: -car → -qué, -gar → -gué, -zar → -cé ("${correctYo}").`,
            },
          };
        }
        return {
          conceptId: verb.id,
          frameId: `s47_cgz_${verb.infinitive}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `Yesterday I ${verb.englishPast} ${obj.en}.${
              mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `Ayer yo ___ ${obj.es}.`,
            choices: uniqueFourChoices(correctYo, [
              badTrap,
              verb.preterite['él/ella/ud.'],
              verb.present['yo'],
              verb.imperfect['yo'],
            ]),
            correctAnswer: correctYo,
            acceptedAlternatives: [`yo ${correctYo}`],
            strictGrammaticalAccent: true,
            explanation: `To preserve sound before "e" in yo preterite, "${verb.infinitive}" becomes "${correctYo}".`,
          },
        };
      } else if (ruleRoll < 0.7) {
        const iyPool = ALL_VERBS.filter((v) => v.preteriteRule === 'i_to_y');
        const verb = pickVerb(iyPool.length > 0 ? iyPool : [ALL_VERBS.find((v) => v.id === 'v10')!]);
        const isPl = Math.random() < 0.45;
        const subj = isPl
          ? pickRandom([
              { es: 'Ellos', en: 'They', key: 'ellos/ellas/uds.' as VerbPerson },
              { es: 'Mis amigos', en: 'My friends', key: 'ellos/ellas/uds.' as VerbPerson },
            ])
          : pickRandom([
              { es: 'Ella', en: 'She', key: 'él/ella/ud.' as VerbPerson },
              { es: 'Él', en: 'He', key: 'él/ella/ud.' as VerbPerson },
            ]);
        const correct = verb.preterite[subj.key];
        const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
        const fakeRegular = isPl ? `${verb.infinitive.slice(0, -2)}ieron` : `${verb.infinitive.slice(0, -2)}ió`;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = ['Anoche', subj.es.toLowerCase(), correct, ...obj.es.split(' ')];
          return {
            conceptId: verb.id,
            frameId: `s47_iy_${verb.infinitive}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `Last night ${subj.en.toLowerCase()} ${verb.englishPast} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [fakeRegular, verb.imperfect[subj.key]]),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: correct.includes('ó'),
              explanation: `3rd-person preterite changes unaccented "i" between vowels to "y" → "${correct}".`,
            },
          };
        }
        return {
          conceptId: verb.id,
          frameId: `s47_iy_${verb.infinitive}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `Last night ${subj.en.toLowerCase()} ${verb.englishPast} ${obj.en}.${
              mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `Anoche ${subj.es.toLowerCase()} ___ ${obj.es}.`,
            choices: uniqueFourChoices(correct, [
              fakeRegular,
              verb.imperfect[subj.key],
              verb.preterite['yo'],
              verb.present[subj.key],
            ]),
            correctAnswer: correct,
            strictGrammaticalAccent: correct.includes('ó'),
            explanation: `Between vowels in 3rd-person preterite, "${verb.infinitive}" changes i → y: "${correct}".`,
          },
        };
      } else {
        const sandalPool = ALL_VERBS.filter(
          (v) => (v.preteriteRule === 'sandal_e_i' || v.preteriteRule === 'sandal_o_u') && !v.isReflexive
        );
        const verb = pickVerb(sandalPool.length > 0 ? sandalPool : [ALL_VERBS.find((v) => v.id === 'v18')!]);
        const isPl = Math.random() < 0.45;
        const subj = isPl
          ? pickRandom([
              { es: 'Los clientes', en: 'The customers', key: 'ellos/ellas/uds.' as VerbPerson },
              { es: 'Ellos', en: 'They', key: 'ellos/ellas/uds.' as VerbPerson },
            ])
          : pickRandom([
              { es: 'Mi hermano', en: 'My brother', key: 'él/ella/ud.' as VerbPerson },
              { es: 'Ella', en: 'She', key: 'él/ella/ud.' as VerbPerson },
            ]);
        const correct = verb.preterite[subj.key];
        const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
        const unshiftedTrap =
          verb.preterite['nosotros'].replace(/imos$/, isPl ? 'ieron' : 'ió');
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = ['Ayer', ...subj.es.toLowerCase().split(' '), correct, ...obj.es.split(' ')];
          return {
            conceptId: verb.id,
            frameId: `s47_sandal_${verb.infinitive}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `Yesterday ${subj.en.toLowerCase()} ${verb.englishPast} ${obj.en}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [unshiftedTrap, verb.imperfect[subj.key]]),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: correct.includes('ó'),
              explanation: `Preterite -ir stem-changers shift ${
                verb.preteriteRule === 'sandal_o_u' ? 'o → u' : 'e → i'
              } in 3rd-person singular/plural → "${correct}".`,
            },
          };
        }
        return {
          conceptId: verb.id,
          frameId: `s47_sandal_${verb.infinitive}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `Yesterday ${subj.en.toLowerCase()} ${verb.englishPast} ${obj.en}.${
              mode === 'CLOZE' ? ` (${verb.infinitive})` : ''
            }`,
            spanishPrompt: `Ayer ${subj.es.toLowerCase()} ___ ${obj.es}.`,
            choices: uniqueFourChoices(correct, [
              unshiftedTrap,
              verb.present[subj.key],
              verb.imperfect[subj.key],
              verb.preterite['yo'],
            ]),
            correctAnswer: correct,
            strictGrammaticalAccent: correct.includes('ó'),
            explanation: `Sandal preterite: 3rd-person shifts ${
              verb.preteriteRule === 'sandal_o_u' ? 'o → u' : 'e → i'
            } ("${correct}").`,
          },
        };
      }
    }

    // STEP 48: Simple Future Tense (-é, -ás, -á, -emos, -éis, -án + irregular stems)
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
