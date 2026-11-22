import {
  ESTAR_CONJUGATION,
  REFLEXIVE_PRONOUNS,
  SER_CONJUGATION,
  SUBJECT_PRONOUNS,
} from '../../../data/lexicon';
import { ALL_ADJECTIVES, ALL_NOUNS, ALL_VERBS } from '../../../data/vocabCatalog';
import { NounEntry, VerbEntry } from '../../../types/game';
import { numberToSpanishWords } from '../../numbersTimeEngine';
import {
  addTrapTokens,
  capitalize,
  cleanAdjEnglish,
  conjugateEnglishPresent,
  defArt,
  getAdjectiveForm,
  getDynamicComplementsForVerb,
  getMatchingAdjectives,
  getNaturalEnglishSubject,
  indefArt,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
} from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';
export function buildPresentStemIrregStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    case 9:
    case 10:
    case 11:
    case 12:
    case 13: {
      const typeFilter =
        stepId === 9
          ? (v: VerbEntry) => v.type === 'ar'
          : stepId === 10
          ? (v: VerbEntry) => v.type === 'er' || v.type === 'ir'
          : stepId === 11
          ? (v: VerbEntry) => v.type === 'stem_e_ie'
          : stepId === 12
          ? (v: VerbEntry) => v.type === 'stem_o_ue'
          : (v: VerbEntry) => v.type === 'irregular';

      const filteredVerbs = personalActiveVerbs.filter(typeFilter);
      const verb = pickVerb(filteredVerbs.length > 0 ? filteredVerbs : personalAllVerbs.filter(typeFilter));
      const pool =
        (stepId === 11 || stepId === 12) && Math.random() < 0.8
          ? SUBJECT_PRONOUNS.filter((p) => p.personKey !== 'nosotros' && p.personKey !== 'vosotros')
          : SUBJECT_PRONOUNS;
      const subj = pickRandom(pool);
      const nat = getNaturalEnglishSubject(subj);
      const correctConj = verb.present[subj.personKey];
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const engVerb = conjugateEnglishPresent(verb, nat.is3rdSg);
      const distractors = shuffleArray(
        Array.from(new Set(Object.values(verb.present))).filter((v) => v !== correctConj)
      ).slice(0, 3);

      const timeMod = pickRandom([
        { es: '', en: '' },
        { es: 'hoy', en: 'today' },
        { es: 'siempre', en: 'always' },
        { es: 'todos los días', en: 'every day' },
      ]);

      const naturalSentence = `${capitalize(nat.text)}${nat.note} ${
        timeMod.en === 'always' ? 'always ' : ''
      }${engVerb} ${obj.en}${timeMod.en && timeMod.en !== 'always' ? ` ${timeMod.en}` : ''}.`;

      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = [subj.pronoun, correctConj, ...obj.es.split(' ')];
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
            spanishPrompt: `${capitalize(nat.text)}${nat.note} ${engVerb} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              ...distractors.slice(0, 2),
              'el',
              'la',
              'muy',
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[correctConj, ...obj.es.split(' ')].join(' ')],
            explanation: `"${subj.pronoun}" + "${correctConj}" (${verb.infinitive}) + "${obj.es}".`,
          },
        };
      }

      const spanishGap =
        timeMod.es === 'siempre'
          ? `${capitalize(subj.pronoun)} siempre ___ ${obj.es}.`
          : `${capitalize(subj.pronoun)} ___ ${obj.es}${timeMod.es ? ` ${timeMod.es}` : ''}.`;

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
          englishPrompt:
            mode === 'CLOZE' ? `${naturalSentence} (${verb.infinitive})` : naturalSentence,
          spanishPrompt: spanishGap,
          choices: shuffleArray([correctConj, ...distractors]),
          correctAnswer: correctConj,
          acceptedAlternatives: [`${subj.pronoun} ${correctConj}`],
          strictGrammaticalAccent:
            correctConj.includes('á') || correctConj.includes('é') || correctConj.includes('í'),
          explanation: `For "${subj.pronoun}", "${verb.infinitive}" is "${correctConj}".`,
        },
      };
    }

    // STEP 44: Tener Idioms & Age
    case 44: {
      const tenerVerb = ALL_VERBS.find((v) => v.id === 'v25')!;
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const tenerConj = tenerVerb.present[subj.personKey];
      const wrongSer = SER_CONJUGATION[subj.personKey];
      const wrongEstar = ESTAR_CONJUGATION[subj.personKey];

      if (Math.random() < 0.28) {
        const age = pickRandom([19, 21, 24, 28, 32, 35, 40, 45, 52, 60]);
        const ageEs = numberToSpanishWords(age, 'm');
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [subj.pronoun, tenerConj, ...ageEs.split(' '), 'años'];
          return {
            conceptId: 's44_age',
            frameId: `s44_age_${subj.personKey}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${age} years old.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [wrongSer, wrongEstar]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [[tenerConj, ...ageEs.split(' '), 'años'].join(' '), `${tenerConj} ${age} años`],
              explanation: `Age uses "tener" + [number] + "años" ("${tenerConj} ${ageEs} años"), never "ser".`,
            },
          };
        }
        return {
          conceptId: 's44_age',
          frameId: `s44_age_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${age} years old.`,
            spanishPrompt: `${capitalize(subj.pronoun)} ___ ${ageEs} años.`,
            choices: uniqueFourChoices(tenerConj, [
              wrongSer,
              wrongEstar,
              tenerConj === 'tengo' ? 'tienes' : 'tengo',
              'tiene',
            ]),
            correctAnswer: tenerConj,
            acceptedAlternatives: [`${subj.pronoun} ${tenerConj}`],
            explanation: `Age in Spanish uses "tener" → "${tenerConj} ${ageEs} años" (never "ser" or "estar").`,
          },
        };
      }

      const idioms = [
        { id: 'nx_hambre', es: 'hambre', enAdj: 'hungry', fem: true },
        { id: 'nx_sed', es: 'sed', enAdj: 'thirsty', fem: true },
        { id: 'nx_frio_n', es: 'frío', enAdj: 'cold', fem: false },
        { id: 'nx_calor_n', es: 'calor', enAdj: 'hot / warm', fem: false },
        { id: 'nx_sueno_n', es: 'sueño', enAdj: 'sleepy', fem: false },
        { id: 'nx_miedo', es: 'miedo', enAdj: 'afraid / scared', fem: false },
        { id: 'nx_prisa', es: 'prisa', enAdj: 'in a hurry', fem: true },
        { id: 'nx_razon', es: 'razón', enAdj: 'right (correct)', fem: true },
        { id: 'nx_suerte', es: 'suerte', enAdj: 'lucky', fem: true },
      ];
      const idiom = pickRandom(idioms);
      const useVery = Math.random() < 0.35 && idiom.id !== 'nx_razon';
      const muyMucho = idiom.fem ? 'mucha' : 'mucho';
      const idiomEs = useVery ? `${muyMucho} ${idiom.es}` : idiom.es;
      const idiomEn = useVery ? `very ${idiom.enAdj}` : idiom.enAdj;

      const askVerb = Math.random() < 0.5;
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [subj.pronoun, tenerConj, ...idiomEs.split(' '), 'hoy'];
        return {
          conceptId: idiom.id,
          frameId: `s44_${idiom.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${idiomEn} today.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              wrongEstar,
              wrongSer,
              useVery ? 'muy' : 'mucha',
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [[tenerConj, ...idiomEs.split(' '), 'hoy'].join(' ')],
            strictGrammaticalAccent: idiom.es.includes('í') || idiom.es.includes('ó'),
            explanation: `Spanish says "${tenerConj} ${idiomEs}" (literally "have ${idiom.es}").`,
          },
        };
      }

      if (askVerb) {
        return {
          conceptId: idiom.id,
          frameId: `s44_verb_${idiom.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${idiomEn} now.`,
            spanishPrompt: `${capitalize(subj.pronoun)} ___ ${idiomEs} ahora.`,
            choices: uniqueFourChoices(tenerConj, [
              wrongEstar,
              wrongSer,
              tenerConj === 'tengo' ? 'tiene' : 'tengo',
              'están',
            ]),
            correctAnswer: tenerConj,
            explanation: `"${capitalize(idiomEn)}" uses "tener" → "${tenerConj} ${idiomEs}", NOT ser or estar.`,
          },
        };
      }

      return {
        conceptId: idiom.id,
        frameId: `s44_noun_${idiom.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${idiomEn} now.`,
          spanishPrompt: `${capitalize(subj.pronoun)} ${tenerConj}${useVery ? ` ${muyMucho}` : ''} ___ ahora.`,
          choices: uniqueFourChoices(idiom.es, [
            'hambre',
            'sed',
            'prisa',
            'suerte',
            'frío',
            'calor',
          ]),
          correctAnswer: idiom.es,
          strictGrammaticalAccent: idiom.es.includes('í') || idiom.es.includes('ó'),
          explanation: `"Tener ${idiom.es}" expresses "${idiom.enAdj}".`,
        },
      };
    }

    // STEP 46: Stem-Changing Verbs (e -> i & u -> ue)
    case 46: {
      const pool = ALL_VERBS.filter((v) => v.type === 'stem_e_i' || v.type === 'stem_u_ue');
      const unlockedPool = activeVerbs.filter((v) => v.type === 'stem_e_i' || v.type === 'stem_u_ue');
      const verb = pickVerb(unlockedPool.length > 0 ? unlockedPool : pool);
      const subj = pickRandom(
        Math.random() < 0.78
          ? SUBJECT_PRONOUNS.filter((p) => p.personKey !== 'nosotros' && p.personKey !== 'vosotros')
          : SUBJECT_PRONOUNS
      );
      const nat = getNaturalEnglishSubject(subj);
      const conj = verb.present[subj.personKey];
      const refPr = verb.isReflexive ? REFLEXIVE_PRONOUNS[subj.personKey] : '';
      const fullAns = verb.isReflexive ? `${refPr} ${conj}` : conj;
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const engVerb = conjugateEnglishPresent(verb, nat.is3rdSg);

      const distractors = Array.from(
        new Set([
          ...Object.values(verb.present).map((c) => (verb.isReflexive ? `${refPr} ${c}` : c)),
          verb.type === 'stem_e_i'
            ? verb.infinitive.replace(/e([^e]*)(ir|er)$/, 'e$1o')
            : verb.infinitive.replace(/u([^u]*)(ar)$/, 'u$1o'),
          `${verb.infinitive.slice(0, -2)}e`,
        ])
      ).filter((d) => d !== fullAns);

      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = verb.isReflexive
          ? [subj.pronoun, refPr, conj, ...obj.es.split(' ')]
          : [subj.pronoun, conj, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s46_${verb.infinitive}_${subj.personKey}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${capitalize(nat.text)}${nat.note} ${engVerb} ${obj.en}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              ...distractors.slice(0, 2),
              verb.infinitive,
            ]),
            correctAnswer: tokens.join(' '),
            acceptedAlternatives: [
              (verb.isReflexive ? [refPr, conj, ...obj.es.split(' ')] : [conj, ...obj.es.split(' ')]).join(' '),
            ],
            explanation: `"${verb.infinitive}" shifts ${
              verb.type === 'stem_e_i' ? 'e → i' : 'u → ue'
            } in the boot forms → "${fullAns}".`,
          },
        };
      }

      return {
        conceptId: verb.id,
        frameId: `s46_${verb.infinitive}_${subj.personKey}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${capitalize(nat.text)}${nat.note} ${engVerb} ${obj.en}.${
            mode === 'CLOZE' ? ` (${verb.isReflexive ? `${verb.infinitive}se` : verb.infinitive})` : ''
          }`,
          spanishPrompt: `${capitalize(subj.pronoun)} ___ ${obj.es}.`,
          choices: uniqueFourChoices(fullAns, distractors),
          correctAnswer: fullAns,
          acceptedAlternatives: [`${subj.pronoun} ${fullAns}`],
          explanation: `"${verb.infinitive}" is ${
            verb.type === 'stem_e_i' ? 'e → i' : 'u → ue'
          } (nosotros/vosotros keep the stem vowel): "${fullAns}".`,
        },
      };
    }
    default:
      return null;
  }
}
