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
export function buildPresentSerEstarStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    case 4: {
      const subj = pickRandom(SUBJECT_PRONOUNS);
      const nat = getNaturalEnglishSubject(subj);
      const verb = pickVerb(personalActiveVerbs.length > 0 ? personalActiveVerbs : personalAllVerbs);
      const conj = verb.present[subj.personKey];
      const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
      const engVerb = conjugateEnglishPresent(verb, nat.is3rdSg);
      const distractors = shuffleArray(
        SUBJECT_PRONOUNS.filter((p) => p.pronoun !== subj.pronoun).map((p) => p.pronoun)
      ).slice(0, 3);

      const promptSentence = `${capitalize(nat.text)}${nat.note} ${engVerb} ${obj.en}.`;
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = [subj.pronoun, conj, ...obj.es.split(' ')];
        return {
          conceptId: verb.id,
          frameId: `s4_${mode}_${subj.personKey}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence (include the subject pronoun):',
            spanishPrompt: promptSentence,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              ...distractors.slice(0, 2),
              verb.infinitive,
            ]),
            correctAnswer: tokens.join(' '),
            explanation: `"${nat.withNote}" is "${subj.pronoun}", paired with "${conj}".`,
          },
        };
      }
      if (mode === 'CLOZE') {
        return {
          conceptId: verb.id,
          frameId: `s4_${mode}_${subj.personKey}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'CLOZE',
            tableLabel,
            dishName,
            englishPrompt: promptSentence,
            spanishPrompt: `___ ${conj} ${obj.es}.`,
            correctAnswer: subj.pronoun,
            strictGrammaticalAccent: subj.pronoun === 'tú' || subj.pronoun === 'él',
            explanation: `"${nat.withNote}" is "${subj.pronoun}" in Spanish.`,
          },
        };
      }
      return {
        conceptId: verb.id,
        frameId: `s4_${mode}_${subj.personKey}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: 'FOUR_CHOICE',
          tableLabel,
          dishName,
          englishPrompt: promptSentence,
          spanishPrompt: `___ ${conj} ${obj.es}.`,
          choices: shuffleArray([subj.pronoun, ...distractors]),
          correctAnswer: subj.pronoun,
          explanation: `"${subj.pronoun}" means "${nat.withNote}" and matches "${conj}".`,
        },
      };
    }

    // STEP 6: The Verb Ser
    case 6: {
      const pattern = Math.random();
      if (pattern < 0.42) {
        const countablePool = activeNouns.filter((n) => !n.invariablePlural && n.singular !== 'gente');
        const noun = pickNoun(countablePool.length > 0 ? countablePool : activeNouns);
        const isPlural = noun.invariablePlural ? true : Math.random() < 0.45;
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES, 'ser'));
        const adjEnglish = cleanAdjEnglish(adj.english);
        const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
        const art = defArt(noun, isPlural);
        const targetNoun = isPlural ? noun.plural : noun.singular;
        const correctSer = isPlural ? 'son' : 'es';
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = [art, targetNoun, correctSer, adjForm];
          return {
            conceptId: noun.id,
            frameId: `s6_desc_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
                isPlural ? 'are' : 'is'
              } ${adjEnglish}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                isPlural ? 'es' : 'son',
                isPlural ? 'están' : 'está',
                'muy',
              ]),
              correctAnswer: tokens.join(' '),
              explanation: `"${capitalize(art)} ${targetNoun}" takes "${correctSer}" (from ser) + "${adjForm}".`,
            },
          };
        }

        return {
          conceptId: noun.id,
          frameId: `s6_desc_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
              isPlural ? 'are' : 'is'
            } ${adjEnglish}.`,
            spanishPrompt: `${capitalize(art)} ${targetNoun} ___ ${adjForm}.`,
            choices: shuffleArray(['es', 'son', 'eres', 'somos']),
            correctAnswer: correctSer,
            explanation: `"${capitalize(art)} ${targetNoun}" takes "${correctSer}" (from ser).`,
          },
        };
      } else if (pattern < 0.72) {
        const subj = pickRandom(SUBJECT_PRONOUNS);
        const nat = getNaturalEnglishSubject(subj);
        const correctSer = SER_CONJUGATION[subj.personKey];
        const role = pickRandom([
          { id: 'est', mSg: 'estudiante', fSg: 'estudiante', mPl: 'estudiantes', fPl: 'estudiantes', enSg: 'a student', enPl: 'students' },
          { id: 'prof', mSg: 'profesor', fSg: 'profesora', mPl: 'profesores', fPl: 'profesoras', enSg: 'a teacher', enPl: 'teachers' },
          { id: 'med', mSg: 'médico', fSg: 'médica', mPl: 'médicos', fPl: 'médicas', enSg: 'a doctor', enPl: 'doctors' },
          { id: 'coc', mSg: 'cocinero', fSg: 'cocinera', mPl: 'cocineros', fPl: 'cocineras', enSg: 'a chef', enPl: 'chefs' },
          { id: 'ami', mSg: 'amigo', fSg: 'amiga', mPl: 'amigos', fPl: 'amigas', enSg: 'a friend', enPl: 'friends' },
        ]);
        const roleEs =
          subj.number === 'pl'
            ? subj.gender === 'f'
              ? role.fPl
              : role.mPl
            : subj.gender === 'f'
            ? role.fSg
            : role.mSg;
        const distractors = shuffleArray(
          Object.values(SER_CONJUGATION).filter((v) => v !== correctSer)
        ).slice(0, 3);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = [subj.pronoun, correctSer, roleEs];
          return {
            conceptId: `s6_role_${role.id}`,
            frameId: `s6_role_${role.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${
                subj.number === 'pl' ? role.enPl : role.enSg
              }.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                ...distractors.slice(0, 2),
                ESTAR_CONJUGATION[subj.personKey],
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [`${correctSer} ${roleEs}`],
              explanation: `Identity & profession with "${subj.pronoun}" uses "ser" → "${correctSer}".`,
            },
          };
        }

        return {
          conceptId: `s6_role_${role.id}`,
          frameId: `s6_role_${role.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} ${
              subj.number === 'pl' ? role.enPl : role.enSg
            }.`,
            spanishPrompt: `${capitalize(subj.pronoun)} ___ ${roleEs}.`,
            choices: shuffleArray([correctSer, ...distractors]),
            correctAnswer: correctSer,
            explanation: `Identity & profession with "${subj.pronoun}" uses "ser" → "${correctSer}".`,
          },
        };
      } else if (pattern < 0.88) {
        const itemPool = activeNouns.filter(
          (n) => (n.category === 'food' || n.category === 'drink' || n.category === 'object') && isPhysicalNoun(n) && !n.invariablePlural
        );
        const item = pickNoun(itemPool.length > 0 ? itemPool : activeNouns);
        const origin = pickRandom(['España', 'México', 'Madrid', 'esta ciudad']);
        const isPl = Math.random() < 0.35;
        const ans = isPl ? 'son' : 'es';
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']);
        return {
          conceptId: item.id,
          frameId: `s6_orig_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${isPl ? item.englishPl : item.englishSg} ${isPl ? 'are' : 'is'} from ${origin === 'esta ciudad' ? 'this city' : origin}.`,
            spanishPrompt: `${capitalize(defArt(item, isPl))} ${isPl ? item.plural : item.singular} ___ de ${origin}.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? [ans, isPl ? 'están' : 'está']
                : shuffleArray(['es', 'son', isPl ? 'están' : 'está', 'somos']),
            correctAnswer: ans,
            explanation: `Origin ("from...") always uses "ser" → "${ans}".`,
          },
        };
      } else {
        const hour = pickRandom([
          { es: 'la una', en: 'one', ans: 'Es', wrong: ['Son', 'Está', 'Están'] },
          { es: 'las dos', en: 'two', ans: 'Son', wrong: ['Es', 'Están', 'Está'] },
          { es: 'las tres', en: 'three', ans: 'Son', wrong: ['Es', 'Están', 'Está'] },
          { es: 'las cinco', en: 'five', ans: 'Son', wrong: ['Es', 'Están', 'Está'] },
          { es: 'las ocho', en: 'eight', ans: 'Son', wrong: ['Es', 'Están', 'Está'] },
        ]);
        const tod = pickRandom([
          { es: 'de la mañana', en: 'in the morning' },
          { es: 'de la tarde', en: 'in the afternoon' },
          { es: 'de la noche', en: 'at night' },
        ]);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE']);
        return {
          conceptId: 's6_time',
          frameId: `s6_time_${hour.en}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `It is ${hour.en} ${tod.en}.`,
            spanishPrompt: `___ ${hour.es} ${tod.es}.`,
            choices: shuffleArray([hour.ans, ...hour.wrong]),
            correctAnswer: hour.ans,
            explanation: `Telling time uses "ser" ("Es la una" for 1:00; "Son las..." for 2:00–12:00).`,
          },
        };
      }
    }

    // STEP 7: The Verb Estar
    default:
      return null;
  }
}
