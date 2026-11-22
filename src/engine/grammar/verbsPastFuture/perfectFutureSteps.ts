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
export function buildPerfectFutureStep(ctx: StepBuildContext): StepBuildOutput | null {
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
    default:
      return null;
  }
}
