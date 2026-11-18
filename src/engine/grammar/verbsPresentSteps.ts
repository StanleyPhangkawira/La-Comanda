import {
  ESTAR_CONJUGATION,
  REFLEXIVE_PRONOUNS,
  SER_CONJUGATION,
  SUBJECT_PRONOUNS,
} from '../../data/lexicon';
import { ALL_ADJECTIVES, ALL_NOUNS, ALL_VERBS } from '../../data/vocabCatalog';
import { NounEntry, VerbEntry } from '../../types/game';
import { numberToSpanishWords } from '../numbersTimeEngine';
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
} from '../spanishHelpers';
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

export function buildVerbsPresentStep(ctx: StepBuildContext): StepBuildOutput | null {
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

        const places = activeNouns.filter((n) => n.category === 'place' && n.singular !== 'mundo' && n.singular !== 'lugar');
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
      const places = activeNouns.filter((n) => n.category === 'place' && n.singular !== 'mundo');
      const place = pickRandom(
        places.length > 0
          ? places
          : [{ singular: 'mesa', plural: 'mesas', gender: 'f', englishSg: 'table', englishPl: 'tables', id: 'n33', category: 'kitchen' } as NounEntry]
      );
      const itemNouns = activeNouns.filter((n) => n.id !== place.id && isPhysicalNoun(n) && !n.invariablePlural && n.singular !== 'ropa');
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
