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
export function buildPreteriteStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    default:
      return null;
  }
}
