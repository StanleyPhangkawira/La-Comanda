import {
  ESTAR_CONJUGATION,
  HABER_PRESENT,
  REFLEXIVE_PRONOUNS,
  SER_CONJUGATION,
  SUBJECT_PRONOUNS,
} from '../../data/lexicon';
import { ALL_ADJECTIVES, ALL_NOUNS, ALL_VERBS } from '../../data/vocabCatalog';
import { NounEntry, VerbEntry, VerbPerson } from '../../types/game';
import { numberToSpanishWords } from '../numbersTimeEngine';
import {
  addTrapTokens,
  capitalize,
  cleanAdjEnglish,
  conjugateEnglishPresent,
  defArt,
  getAdjectiveForm,
  getConditionalConjugation,
  getDynamicComplementsForVerb,
  getEnglishGoingToInf,
  getEnglishPastParticiple,
  getEnglishVerbBase,
  getFutureConjugation,
  getMatchingAdjectives,
  getNaturalEnglishSubject,
  indefArt,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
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

export function buildVerbsTenseStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    // STEP 4: Subject Pronouns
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
        const countablePool = activeNouns.filter((n) => !n.invariablePlural);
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
    case 7: {
      const branch = Math.random();
      if (branch < 0.45) {
        const nounPool = activeNouns.filter(
          (n) =>
            (n.category === 'food' || n.category === 'drink' || n.category === 'kitchen' || n.category === 'place' || n.category === 'object') &&
            isPhysicalNoun(n) &&
            !n.invariablePlural
        );
        const noun = pickNoun(nounPool.length > 0 ? nounPool : activeNouns);
        const isPlural = Math.random() < 0.4;
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES, 'estar'));
        const adjEnglish = cleanAdjEnglish(adj.english);
        const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
        const art = defArt(noun, isPlural);
        const targetNoun = isPlural ? noun.plural : noun.singular;
        const correctEstar = isPlural ? 'están' : 'está';
        const wrongSer = isPlural ? 'son' : 'es';
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

        if (mode === 'SCRAMBLE') {
          const tokens = [art, targetNoun, correctEstar, adjForm];
          return {
            conceptId: noun.id,
            frameId: `s7_state_${mode}`,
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
              } ${adjEnglish} right now.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                wrongSer,
                isPlural ? 'está' : 'están',
                'muy',
              ]),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: true,
              explanation: `Current state (${adjEnglish}) uses "estar" (${correctEstar}) + "${adjForm}".`,
            },
          };
        }

        return {
          conceptId: noun.id,
          frameId: `s7_state_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${
              isPlural ? 'are' : 'is'
            } ${adjEnglish} right now.`,
            spanishPrompt: `${capitalize(art)} ${targetNoun} ___ ${adjForm}.`,
            choices:
              mode === 'BINARY_TOGGLE'
                ? [correctEstar, wrongSer]
                : shuffleArray(['está', 'están', 'es', 'son']),
            correctAnswer: correctEstar,
            strictGrammaticalAccent: true,
            explanation: `Current state or condition (${adjEnglish}) uses "estar" (${correctEstar}), not "ser".`,
          },
        };
      } else {
        const subj = pickRandom(SUBJECT_PRONOUNS);
        const nat = getNaturalEnglishSubject(subj);
        const conjEstar = ESTAR_CONJUGATION[subj.personKey];
        const distractors = shuffleArray(
          Object.values(ESTAR_CONJUGATION).filter((v) => v !== conjEstar)
        ).slice(0, 3);

        const places = activeNouns.filter((n) => n.category === 'place');
        const place = pickNoun(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'));
        const placeArt = defArt(place);
        const useMood = Math.random() < 0.4;

        if (useMood) {
          const moodPool = activeAdjs.filter(
            (a) => a.copula === 'estar' && a.applicableCategories.includes('person')
          );
          const moodAdj =
            moodPool.length > 0 ? pickAdj(moodPool) : ALL_ADJECTIVES.find((a) => a.id === 'a34')!;
          const moodForm = getAdjectiveForm(moodAdj, subj.gender, subj.number);
          const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

          if (mode === 'SCRAMBLE') {
            const tokens = ['Hoy', subj.pronoun, conjEstar, moodForm];
            return {
              conceptId: moodAdj.id,
              frameId: `s7_mood_${mode}`,
              question: {
                id: qId,
                stepId,
                stepTitle,
                inputMode: 'SCRAMBLE',
                tableLabel,
                dishName,
                englishPrompt: 'Build the Spanish sentence:',
                spanishPrompt: `Today ${nat.withNote} ${nat.bePresent} ${cleanAdjEnglish(moodAdj.english)}.`,
                scrambleTokens: addTrapTokens(tokens, levelNumber, [
                  SER_CONJUGATION[subj.personKey],
                  ...distractors.slice(0, 2),
                ]),
                correctAnswer: tokens.join(' '),
                acceptedAlternatives: [`Hoy ${conjEstar} ${moodForm}`],
                strictGrammaticalAccent: conjEstar.includes('á'),
                explanation: `Moods and feelings use "estar" → "${conjEstar}" + "${moodForm}".`,
              },
            };
          }

          return {
            conceptId: moodAdj.id,
            frameId: `s7_mood_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: mode,
              tableLabel,
              dishName,
              englishPrompt: `Today ${nat.withNote} ${nat.bePresent} ${cleanAdjEnglish(moodAdj.english)}.`,
              spanishPrompt: `Hoy ${subj.pronoun} ___ ${moodForm}.`,
              choices: shuffleArray([conjEstar, ...distractors]),
              correctAnswer: conjEstar,
              strictGrammaticalAccent: conjEstar.includes('á'),
              explanation: `Moods and feelings use "estar" → "${conjEstar}" for "${subj.pronoun}".`,
            },
          };
        }

        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [subj.pronoun, conjEstar, 'en', placeArt, place.singular];
          return {
            conceptId: place.id,
            frameId: `s7_loc_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} in the ${place.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [
                SER_CONJUGATION[subj.personKey],
                ...distractors.slice(0, 1),
                'de',
              ]),
              correctAnswer: tokens.join(' '),
              acceptedAlternatives: [`${conjEstar} en ${placeArt} ${place.singular}`],
              strictGrammaticalAccent: conjEstar.includes('á'),
              explanation: `Locations always use "estar" → "${conjEstar}" + "en ${placeArt} ${place.singular}".`,
            },
          };
        }

        return {
          conceptId: place.id,
          frameId: `s7_loc_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `${capitalize(nat.text)}${nat.note} ${nat.bePresent} in the ${place.englishSg} right now.`,
            spanishPrompt: `${capitalize(subj.pronoun)} ___ en ${placeArt} ${place.singular} ahora.`,
            choices: shuffleArray([conjEstar, ...distractors]),
            correctAnswer: conjEstar,
            strictGrammaticalAccent: conjEstar.includes('á'),
            explanation: `Locations always use "estar" → "${conjEstar}" for "${subj.pronoun}".`,
          },
        };
      }
    }

    // STEP 8: Existence with Hay vs Estar
    case 8: {
      const places = activeNouns.filter((n) => n.category === 'place');
      const place = pickRandom(
        places.length > 0
          ? places
          : [{ singular: 'mesa', plural: 'mesas', gender: 'f', englishSg: 'table', englishPl: 'tables', id: 'n33', category: 'kitchen' } as NounEntry]
      );
      const itemNouns = activeNouns.filter((n) => n.id !== place.id && isPhysicalNoun(n) && !n.invariablePlural);
      const noun = pickNoun(itemNouns.length > 0 ? itemNouns : activeNouns);
      const isPlural = Math.random() < 0.55;
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const placePrep = `en ${defArt(place)} ${place.singular}`;
      const placeEn = `in the ${place.englishSg}`;

      if (Math.random() < 0.35) {
        const ans = isPlural ? 'están' : 'está';
        const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [defArt(noun, isPlural), targetNoun, ans, 'en', defArt(place), place.singular];
          return {
            conceptId: noun.id,
            frameId: `s8_estar_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${isPlural ? 'are' : 'is'} ${placeEn}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['hay', isPlural ? 'está' : 'están']),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: true,
              explanation: `Specific known items use "estar" (${ans}), not "hay".`,
            },
          };
        }
        return {
          conceptId: noun.id,
          frameId: `s8_estar_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg} ${isPlural ? 'are' : 'is'} ${placeEn}.`,
            spanishPrompt: `${capitalize(defArt(noun, isPlural))} ${targetNoun} ___ ${placePrep}.`,
            choices: mode === 'BINARY_TOGGLE' ? [ans, 'hay'] : shuffleArray(['está', 'están', 'hay', 'son']),
            correctAnswer: ans,
            strictGrammaticalAccent: true,
            explanation: `Specific known items ("the ${isPlural ? noun.englishPl : noun.englishSg}") use "estar" (${ans}), not "hay".`,
          },
        };
      }

      const quantSpec = isPlural
        ? pickRandom([
            { es: 'dos', en: 'two' },
            { es: 'tres', en: 'three' },
            { es: 'cuatro', en: 'four' },
            { es: 'muchos', en: 'many' },
            { es: 'unos', en: 'some' },
          ])
        : { es: indefArt(noun, false), en: '' };

      const fixedQuant =
        quantSpec.es === 'muchos' && noun.gender === 'f'
          ? 'muchas'
          : quantSpec.es === 'unos' && noun.gender === 'f'
          ? 'unas'
          : quantSpec.es;

      const mode = chooseMode(['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = ['Hay', fixedQuant, targetNoun, 'en', defArt(place), place.singular];
        return {
          conceptId: noun.id,
          frameId: `s8_hay_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `There ${isPlural ? 'are' : 'is'} ${
              isPlural ? `${quantSpec.en} ${noun.englishPl}` : withIndefiniteArticle(noun.englishSg)
            } ${placeEn}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [isPlural ? 'están' : 'está', 'es']),
            correctAnswer: tokens.join(' '),
            explanation: `"Hay" means both "there is" and "there are".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s8_hay_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `There ${isPlural ? 'are' : 'is'} ${
            isPlural ? `${quantSpec.en} ${noun.englishPl}` : withIndefiniteArticle(noun.englishSg)
          } ${placeEn}.`,
          spanishPrompt: `___ ${fixedQuant} ${targetNoun} ${placePrep}.`,
          choices: mode === 'BINARY_TOGGLE' ? ['Hay', isPlural ? 'Están' : 'Está'] : shuffleArray(['Hay', 'Está', 'Están', 'Son']),
          correctAnswer: 'Hay',
          explanation: `"Hay" means both "there is" and "there are".`,
        },
      };
    }

    // STEPS 9–13: Present Tense Verbs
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
        { es: 'De niño,', en: 'As a child,' },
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
            ? `When ${nat.withNote} ${subj.pronoun === 'yo' || subj.pronoun === 'él' || subj.pronoun === 'ella' ? 'was' : 'were'} a child, ${nat.withNote} always used to ${getEnglishGoingToInf(verb)} ${obj.en}.`
            : `Yesterday ${nat.withNote} ${verb.englishPast} ${obj.en}.`,
          spanishPrompt: isHabit
            ? `Cuando era niño, ${subj.pronoun} siempre ___ ${obj.es}.`
            : `Ayer ${subj.pronoun} ___ ${obj.es}.`,
          choices: [ans, wrong],
          correctAnswer: ans,
          explanation: isHabit
            ? `Repeated past habits use the Imperfect ("${ans}").`
            : `Single completed past day ("Ayer") uses the Preterite ("${ans}").`,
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
        // Age with tener X años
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
          // Fake un-shifted boot trap e.g. *pedo / *jugo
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

    // STEP 47: Preterite Spelling Changes (-car/-gar/-zar, i->y, sandal e->i / o->u)
    case 47: {
      const ruleRoll = Math.random();
      if (ruleRoll < 0.4) {
        // -car / -gar / -zar in YO preterite
        const cgzTags = new Set(['car_gar_zar', 'car', 'gar', 'zar']);
        const cgzPool = ALL_VERBS.filter((v) => v.preteriteRule && cgzTags.has(v.preteriteRule));
        const unlockedCgz = activeVerbs.filter((v) => v.preteriteRule && cgzTags.has(v.preteriteRule));
        const verb = pickVerb(unlockedCgz.length > 0 ? unlockedCgz : cgzPool);
        const correctYo = verb.preterite['yo'];
        const obj = pickRandom(getDynamicComplementsForVerb(verb, activeNouns));
        // Wrong phonetic trap e.g. *buscé, *llegé, *empezé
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
        // i -> y preterite (leer, oír)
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
        // Sandal e->i / o->u (pedir, servir, preferir, dormir, seguir, repetir, elegir)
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

      const hasAccent =
        correctFut.includes('é') || correctFut.includes('á');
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
        // Polite requests with me gustaría / podría / querría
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
        const tokens = ['Yo', 'que', subj.pronoun === 'yo' ? 'tú' : subj.pronoun, correctCond, ...obj.es.split(' ')];
        // Simpler clean conditional frame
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
            acceptedAlternatives: [cleanTokens.join(' '), ...tokens.slice(0, 0)],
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
