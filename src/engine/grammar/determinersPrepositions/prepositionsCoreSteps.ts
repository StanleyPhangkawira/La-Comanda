import { ALL_ADJECTIVES } from '../../../data/vocabCatalog';
import { NounEntry } from '../../../types/game';
import {
  addTrapTokens,
  capitalize,
  cleanAdjEnglish,
  defArt,
  getAdjectiveForm,
  getEnglishComparative,
  getEnglishSuperlative,
  getMatchingAdjectives,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
} from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';
export function buildPrepositionsCoreStep(ctx: StepBuildContext): StepBuildOutput | null {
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



  switch (stepId) {
    case 33: {
      const noun = pickNoun(activeNouns);
      const isPlural = noun.invariablePlural ? true : Math.random() < 0.45;
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const engNoun = isPlural ? noun.englishPl : noun.englishSg;
      const possSpec = pickRandom([
        { key: 'my', m_sg: 'mi', f_sg: 'mi', m_pl: 'mis', f_pl: 'mis' },
        { key: 'your', m_sg: 'tu', f_sg: 'tu', m_pl: 'tus', f_pl: 'tus' },
        { key: 'their', m_sg: 'su', f_sg: 'su', m_pl: 'sus', f_pl: 'sus' },
        { key: 'our', m_sg: 'nuestro', f_sg: 'nuestra', m_pl: 'nuestros', f_pl: 'nuestras' },
      ]);
      const correctPoss =
        noun.gender === 'm'
          ? isPlural ? possSpec.m_pl : possSpec.m_sg
          : isPlural ? possSpec.f_pl : possSpec.f_sg;
      const distractors = shuffleArray(
        Array.from(
          new Set(
            ['mi', 'mis', 'tu', 'tus', 'su', 'sus', 'nuestro', 'nuestra', 'nuestros', 'nuestras'].filter(
              (p) => p !== correctPoss
            )
          )
        )
      ).slice(0, 3);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const adj = pickAdj(getMatchingAdjectives(noun, activeAdjs, ALL_ADJECTIVES, 'ser'));
        const adjForm = getAdjectiveForm(adj, noun.gender, isPlural ? 'pl' : 'sg');
        const cop = isPlural ? 'son' : 'es';
        const tokens = [correctPoss, targetNoun, cop, adjForm];
        return {
          conceptId: noun.id,
          frameId: `s33_${possSpec.key}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `${capitalize(possSpec.key)} ${engNoun} ${isPlural ? 'are' : 'is'} ${cleanAdjEnglish(adj.english)}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, [
              ...distractors.slice(0, 2),
              isPlural ? 'es' : 'son',
            ]),
            correctAnswer: tokens.join(' '),
            explanation: `"${possSpec.key} ${engNoun}" is "${correctPoss} ${targetNoun}" + "${cop} ${adjForm}".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s33_${possSpec.key}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `How do you say "${possSpec.key} ${engNoun}"?`,
          spanishPrompt: `___ ${targetNoun}`,
          choices: shuffleArray([correctPoss, ...distractors]),
          correctAnswer: correctPoss,
          explanation: `"${targetNoun}" is ${noun.gender === 'm' ? 'masculine' : 'feminine'} ${
            isPlural ? 'plural' : 'singular'
          }, so "${possSpec.key}" is "${correctPoss}".`,
        },
      };
    }

    // STEP 45: Spatial & Time Prepositions
    case 45: {
      if (Math.random() < 0.35) {
        const timeFrames = [
          {
            id: 'desde',
            esPrefix: 'Trabajo',
            esMid: 'las nueve todos los días.',
            en: 'I work from / starting at nine every day.',
            ans: 'desde',
            wrong: ['hasta', 'durante', 'entre'],
            exp: '"Desde" marks the starting point in time ("from / since").',
          },
          {
            id: 'hasta',
            esPrefix: 'La tienda está abierta',
            esMid: 'las ocho.',
            en: 'The shop is open until eight.',
            ans: 'hasta',
            wrong: ['desde', 'durante', 'delante de'],
            exp: '"Hasta" marks the endpoint ("until").',
          },
          {
            id: 'durante',
            esPrefix: 'Viajamos mucho',
            esMid: 'el verano.',
            en: 'We travel a lot during the summer.',
            ans: 'durante',
            wrong: ['desde', 'hasta', 'entre'],
            exp: '"Durante" means "during" a period of time.',
          },
          {
            id: 'antes_de',
            esPrefix: 'Me lavo las manos',
            esMid: 'comer.',
            en: 'I wash my hands before eating.',
            ans: 'antes de',
            wrong: ['después de', 'durante', 'hasta'],
            exp: '"Antes de + infinitive" means "before doing something".',
          },
          {
            id: 'despues_de',
            esPrefix: 'Descanso un poco',
            esMid: 'trabajar.',
            en: 'I rest a little after working.',
            ans: 'después de',
            wrong: ['antes de', 'desde', 'entre'],
            exp: '"Después de + infinitive" means "after doing something".',
          },
        ];
        const tf = pickRandom(timeFrames);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const tokens = [...tf.esPrefix.split(' '), ...tf.ans.split(' '), ...tf.esMid.replace('.', '').split(' ')];
          return {
            conceptId: `s45_${tf.id}`,
            frameId: `s45_${tf.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: tf.en,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [tf.wrong[0], 'para']),
              correctAnswer: tokens.join(' '),
              strictGrammaticalAccent: tf.ans.includes('é'),
              explanation: tf.exp,
            },
          };
        }
        return {
          conceptId: `s45_${tf.id}`,
          frameId: `s45_${tf.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: tf.en,
            spanishPrompt: `${tf.esPrefix} ___ ${tf.esMid}`,
            choices: uniqueFourChoices(tf.ans, tf.wrong),
            correctAnswer: tf.ans,
            strictGrammaticalAccent: tf.ans.includes('é'),
            explanation: tf.exp,
          },
        };
      }

      const itemPool = activeNouns.filter(
        (n) => (n.category === 'object' || n.category === 'kitchen') && isPhysicalNoun(n) && !n.invariablePlural
      );
      const subjectItem = pickNoun(
        itemPool.length > 0
          ? itemPool
          : [{ id: 'n59', singular: 'llave', plural: 'llaves', gender: 'f', englishSg: 'key', englishPl: 'keys', category: 'object' } as NounEntry]
      );
      const anchorPool = activeNouns.filter(
        (n) => (n.category === 'place' || n.category === 'kitchen') && n.id !== subjectItem.id
      );
      const anchor = pickRandom(
        anchorPool.length > 0
          ? anchorPool
          : [{ id: 'n33', singular: 'mesa', plural: 'mesas', gender: 'f', englishSg: 'table', englishPl: 'tables', category: 'kitchen' } as NounEntry]
      );

      if (Math.random() < 0.25 && anchorPool.length >= 2) {
        const anchor2 = pickRandom(anchorPool.filter((a) => a.id !== anchor.id)) || anchor;
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        const tokens = [defArt(subjectItem), subjectItem.singular, 'está', 'entre', defArt(anchor), anchor.singular, 'y', defArt(anchor2), anchor2.singular];
        if (mode === 'SCRAMBLE') {
          return {
            conceptId: 'p_entre',
            frameId: `s45_entre_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the Spanish sentence:',
              spanishPrompt: `The ${subjectItem.englishSg} is between the ${anchor.englishSg} and the ${anchor2.englishSg}.`,
              scrambleTokens: addTrapTokens(tokens, levelNumber, ['debajo', 'de', 'es']),
              correctAnswer: tokens.join(' '),
              explanation: `"Entre" means "between" (and does NOT take "de").`,
            },
          };
        }
        return {
          conceptId: 'p_entre',
          frameId: `s45_entre_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: `The ${subjectItem.englishSg} is between the ${anchor.englishSg} and the ${anchor2.englishSg}.`,
            spanishPrompt: `${capitalize(defArt(subjectItem))} ${subjectItem.singular} está ___ ${defArt(anchor)} ${anchor.singular} y ${defArt(anchor2)} ${anchor2.singular}.`,
            choices: uniqueFourChoices('entre', ['debajo de', 'al lado de', 'detrás de', 'encima de']),
            correctAnswer: 'entre',
            explanation: `"Entre" means "between" (without "de").`,
          },
        };
      }

      const preps = [
        { id: 'sobre', base: 'sobre', en: 'on top of', noDe: true },
        { id: 'debajo', base: 'debajo de', en: 'under', noDe: false },
        { id: 'delante', base: 'delante de', en: 'in front of', noDe: false },
        { id: 'detras', base: 'detrás de', en: 'behind', noDe: false },
        { id: 'al_lado', base: 'al lado de', en: 'next to', noDe: false },
        { id: 'enfrente', base: 'enfrente de', en: 'across from', noDe: false },
      ];
      const prep = pickRandom(preps);
      const fullPrepPhrase = prep.noDe
        ? `${prep.base} ${defArt(anchor)} ${anchor.singular}`
        : anchor.gender === 'm' && !anchor.singularArticle
        ? `${prep.base.slice(0, -3)} del ${anchor.singular}`
        : `${prep.base} ${defArt(anchor)} ${anchor.singular}`;

      const needsDel = !prep.noDe && anchor.gender === 'm' && !anchor.singularArticle;
      const expectedAnswer = needsDel ? `${prep.base.slice(0, -2)}del` : `${prep.base} ${defArt(anchor)}`;
      const promptAfter = anchor.singular;

      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = [defArt(subjectItem), subjectItem.singular, 'está', ...fullPrepPhrase.split(' ')];
        return {
          conceptId: `p_${prep.id}`,
          frameId: `s45_${prep.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish sentence:',
            spanishPrompt: `The ${subjectItem.englishSg} is ${prep.en} the ${anchor.englishSg}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, ['entre', 'es', needsDel ? 'el' : 'del']),
            correctAnswer: tokens.join(' '),
            strictGrammaticalAccent: prep.base.includes('á'),
            explanation: `"${capitalize(prep.en)}" uses "${prep.base}"${needsDel ? ' (+ el → del)' : ''}.`,
          },
        };
      }

      const distractors = preps
        .filter((p) => p.id !== prep.id)
        .map((p) => {
          if (p.noDe) return `${p.base} ${defArt(anchor)}`;
          return needsDel ? `${p.base.slice(0, -2)}del` : `${p.base} ${defArt(anchor)}`;
        });

      return {
        conceptId: `p_${prep.id}`,
        frameId: `s45_${prep.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `The ${subjectItem.englishSg} is ${prep.en} the ${anchor.englishSg}.`,
          spanishPrompt: `${capitalize(defArt(subjectItem))} ${subjectItem.singular} está ___ ${promptAfter}.`,
          choices: uniqueFourChoices(expectedAnswer, distractors),
          correctAnswer: expectedAnswer,
          strictGrammaticalAccent: expectedAnswer.includes('á'),
          explanation: `"${capitalize(prep.en)}" is "${prep.base}"${needsDel ? ' (+ el → del)' : ''}.`,
        },
      };
    }

    // STEP 51: Muy vs. Mucho, Stressed Possessives (mío/tuyo/suyo) & Conmigo/Contigo
    default:
      return null;
  }
}
