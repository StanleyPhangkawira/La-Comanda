import { addTrapTokens, pickRandom, shuffleArray } from '../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from './types';

/**
 * Step 43: Complete Interrogatives & Tilde Contrast
 * Extracted from numbersTimeQuestionsSteps.ts to keep every grammar module <= 400 lines.
 */
export function buildInterrogativesStep43(ctx: StepBuildContext): StepBuildOutput {
  const { qId, stepId, stepTitle, tableLabel, dishName, levelNumber, chooseMode } = ctx;

  const branch = Math.random();
  if (branch < 0.32) {
    // Accent mark contrast: por qué vs porque / qué vs que / dónde vs donde / cuándo vs cuando
    const contrastSpecs = [
      {
        id: 'porque_vs',
        en: 'Why do you work on Saturdays?',
        esBlank: '¿___ trabajas los sábados?',
        ans: 'Por qué',
        wrong: 'Porque',
        exp: 'Questions use two words with an accent ("Por qué"); answers use one word ("porque").',
      },
      {
        id: 'porque_ans',
        en: 'I work because I need money.',
        esBlank: 'Trabajo ___ necesito dinero.',
        ans: 'porque',
        wrong: 'por qué',
        exp: 'Statements explaining a reason use one word with no accent: "porque".',
      },
      {
        id: 'donde_q',
        en: 'Where is the train station?',
        esBlank: '¿___ está la estación de tren?',
        ans: 'Dónde',
        wrong: 'Donde',
        exp: 'Direct questions require the written accent: "¿Dónde...?".',
      },
      {
        id: 'cuando_q',
        en: 'When does the flight arrive?',
        esBlank: '¿___ llega el vuelo?',
        ans: 'Cuándo',
        wrong: 'Cuando',
        exp: 'Question word "when" takes a written accent: "¿Cuándo...?".',
      },
      {
        id: 'como_q',
        en: 'How is the soup today?',
        esBlank: '¿___ está la sopa hoy?',
        ans: 'Cómo',
        wrong: 'Como',
        exp: 'Question word "how" takes a written accent: "¿Cómo...?".',
      },
    ];
    const cs = pickRandom(contrastSpecs);
    const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE']);
    return {
      conceptId: `s43_${cs.id}`,
      frameId: `s43_${cs.id}_${mode}`,
      question: {
        id: qId,
        stepId,
        stepTitle,
        inputMode: mode,
        tableLabel,
        dishName,
        englishPrompt: cs.en,
        spanishPrompt: cs.esBlank,
        choices: [cs.ans, cs.wrong],
        correctAnswer: cs.ans,
        strictGrammaticalAccent: true,
        explanation: cs.exp,
      },
    };
  }

  // Full set of interrogatives in natural contexts
  const items = [
    {
      id: 'quien',
      en: 'Who is cooking tonight?',
      es: '¿___ cocina esta noche?',
      ans: 'Quién',
      wrong: ['Qué', 'Cuál', 'Quiénes'],
      tokens: ['¿Quién', 'cocina', 'esta', 'noche?'],
      exp: 'Singular "who?" about a person is "Quién".',
    },
    {
      id: 'quienes',
      en: 'Who (plural) are coming to dinner?',
      es: '¿___ vienen a cenar?',
      ans: 'Quiénes',
      wrong: ['Quién', 'Cuáles', 'Qué'],
      tokens: ['¿Quiénes', 'vienen', 'a', 'cenar?'],
      exp: 'With plural verbs ("vienen"), "who?" becomes plural "Quiénes".',
    },
    {
      id: 'adonde',
      en: 'Where to are you going after class?',
      es: '¿___ vas después de clase?',
      ans: 'Adónde',
      wrong: ['Dónde', 'De dónde', 'Cuándo'],
      tokens: ['¿Adónde', 'vas', 'después', 'de', 'clase?'],
      exp: 'Motion toward a destination uses "¿Adónde...?" (where to?).',
    },
    {
      id: 'de_donde',
      en: 'Where are your parents from?',
      es: '¿___ son tus padres?',
      ans: 'De dónde',
      wrong: ['Dónde', 'Adónde', 'Cuándo'],
      tokens: ['¿De', 'dónde', 'son', 'tus', 'padres?'],
      exp: 'Origin ("where from?") uses "¿De dónde...?".',
    },
    {
      id: 'cual',
      en: 'Which one is your suitcase?',
      es: '¿___ es tu maleta?',
      ans: 'Cuál',
      wrong: ['Qué', 'Quién', 'Cómo'],
      tokens: ['¿Cuál', 'es', 'tu', 'maleta?'],
      exp: 'Before "es/son" when selecting from choices ("which one?"), use "Cuál".',
    },
    {
      id: 'cuantos',
      en: 'How many apples do you want?',
      es: '¿___ manzanas quieres?',
      ans: 'Cuántas',
      wrong: ['Cuántos', 'Cuánto', 'Cuáles'],
      tokens: ['¿Cuántas', 'manzanas', 'quieres?'],
      exp: '"Manzanas" is feminine plural, so "how many" is "Cuántas".',
    },
    {
      id: 'cuanto',
      en: 'How much does this coat cost?',
      es: '¿___ cuesta este abrigo?',
      ans: 'Cuánto',
      wrong: ['Cuántos', 'Cuál', 'Cómo'],
      tokens: ['¿Cuánto', 'cuesta', 'este', 'abrigo?'],
      exp: 'Asking price ("how much?") uses masculine singular "Cuánto".',
    },
  ];

  const item = pickRandom(items);
  const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
  if (mode === 'SCRAMBLE') {
    return {
      conceptId: `s43_${item.id}`,
      frameId: `s43_${item.id}_${mode}`,
      question: {
        id: qId,
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName,
        englishPrompt: 'Build the Spanish question:',
        spanishPrompt: item.en,
        scrambleTokens: addTrapTokens(item.tokens, levelNumber, [item.wrong[0]]),
        correctAnswer: item.tokens.join(' ').replace(/[¿?]/g, ''),
        acceptedAlternatives: [item.tokens.join(' ')],
        strictGrammaticalAccent: true,
        explanation: item.exp,
      },
    };
  }

  return {
    conceptId: `s43_${item.id}`,
    frameId: `s43_${item.id}_${mode}`,
    question: {
      id: qId,
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName,
      englishPrompt: item.en,
      spanishPrompt: item.es,
      choices: uniqueFourChoices(item.ans, shuffleArray(item.wrong)),
      correctAnswer: item.ans,
      strictGrammaticalAccent: true,
      explanation: item.exp,
    },
  };
}
