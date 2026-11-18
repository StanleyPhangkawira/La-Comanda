import { ShiftVisualGuide, t } from './types';

// World 11 grammar step guides: Steps 32, 39, 50, 52
export const WORLD_11_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  32: {
    title: 'Full Multi-Sentence Stories (A2 Cohesion)',
    badge: 'Multi-Clause Mastery',
    serverGreeting:
      'Now let’s put everything together across 2 or 3 connected sentences! Check WHO is talking, WHEN it happens (past, present, or future), and which pronoun keeps the story flowing.',
    rules: [
      {
        headline: 'Read the full note from start to finish before picking!',
        detail:
          'Clues in sentence 1 (like "ayer" or "mañana") tell you the tense and person needed in sentence 2.',
        transformations: [
          {
            before: [t('Ayer ', 'connector'), t('compr'), t('é', 'ending'), t(' un libro')],
            after: [t('y mañana '), t('se lo ', 'pronoun'), t('dar'), t('é', 'ending'), t(' a Ana.')],
            english: 'Yesterday I bought a book and tomorrow I will give it to Ana.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Como hacía frío, '), t('pedí', 'stem'), t(' una sopa '), t('caliente', 'ending'), t('.')], en: 'Since it was cold, I ordered a hot soup.' },
      { es: [t('Aunque'), t(' estaba cansado, '), t('terminé', 'stem'), t(' el proyecto.')], en: 'Although I was tired, I finished the project.' },
      { es: [t('Si tienes hambre, '), t('podemos', 'stem'), t(' comer aquí.')], en: 'If you are hungry, we can eat here.' },
      { es: [t('La persona '), t('con quien', 'connector'), t(' hablé llega hoy.')], en: 'The person I spoke with arrives today.' },
    ],
  },

  39: {
    title: 'Two Pronouns Together (se lo / se la)',
    badge: 'se lo, se la',
    serverGreeting:
      'When you say BOTH who gets it AND what it is ("I bring it to her"), put the person first and the item second—and whenever "le" or "les" meets "lo/la/los/las", swap le/les into "se"!',
    rules: [
      {
        headline: 'Order: [who gets it: me / te / se / nos] + [item: lo / la / los / las]',
        detail:
          'Never say "le lo" or "les las"! Spanish always swaps "le / les" → "se" right before lo/la/los/las.',
        transformations: [
          {
            before: [t('le', 'pronoun'), t(' + '), t('lo', 'pronoun'), t(' (forbidden!)')],
            after: [t('se ', 'pronoun'), t('lo ', 'pronoun'), t('traigo.')],
            english: 'I bring it to him/her/you.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('¿La cuenta? '), t('Se la ', 'pronoun'), t('traigo ahora.')], en: 'The bill? I bring it to you right now.' },
      { es: [t('¿Los platos? '), t('Se los ', 'pronoun'), t('llevo a la mesa.')], en: 'The plates? I bring them to them.' },
      { es: [t('¿El menú? '), t('Me lo ', 'pronoun'), t('das, por favor.')], en: 'The menu? Give it to me, please.' },
      { es: [t('Te las ', 'pronoun'), t('envié ayer.')], en: 'I sent them to you yesterday.' },
    ],
  },

  50: {
    title: 'Saying "Don’t Do That!" (Negative Commands)',
    badge: 'No hables / No lo hagas',
    serverGreeting:
      'Need to warn someone gently ("Don’t forget!", "Don’t touch it!")? For negative "tú" commands, put "No" + any pronoun BEFORE the verb, and swap the verb’s vowel!',
    rules: [
      {
        headline: 'Vowel swap: -ar verbs → -es · -er / -ir verbs → -as',
        detail:
          'Formula: No + [pronoun if needed] + [swapped-vowel verb]. Watch irregulars: no vayas (don’t go), no seas (don’t be), no hagas (don’t do).',
        transformations: [
          {
            before: [t('habl'), t('ar', 'ending'), t(' → No habl'), t('es', 'ending')],
            after: [t('com'), t('er', 'ending'), t(' → No com'), t('as', 'ending')],
            english: 'Don’t speak! · Don’t eat!',
          },
          {
            before: [t('No '), t('lo ', 'pronoun'), t('compr'), t('es', 'ending')],
            english: 'Pronoun ALWAYS goes before the verb in negative commands!',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('No ', 'connector'), t('olvid'), t('es', 'ending'), t(' el pasaporte.')], en: 'Do not forget the passport.' },
      { es: [t('No ', 'connector'), t('lo ', 'pronoun'), t('hag'), t('as', 'ending'), t(' todavía.')], en: 'Do not do it yet.' },
      { es: [t('No ', 'connector'), t('te ', 'pronoun'), t('preocup'), t('es', 'ending'), t('.')], en: 'Do not worry.' },
      { es: [t('No ', 'connector'), t('beb'), t('as', 'ending'), t(' el café tan rápido.')], en: 'Do not drink the coffee so fast.' },
    ],
  },

  52: {
    title: '"Just Did", "Do Again" & Relative Clauses',
    badge: 'acabar de, volver a, que',
    serverGreeting:
      'Last recipe before graduation! Connect actions effortlessly with "acabar de" (just did), "volver a" (do again), and link sentences smoothly with "que", "donde", and "quien"!',
    rules: [
      {
        headline: 'Action helpers + base verb (-ar/-er/-ir): acabar de · volver a · empezar a · dejar de',
        detail:
          'acabar de = just did · volver a = do again · empezar a = start to · dejar de = stop doing.',
        transformations: [
          {
            before: [t('Acabo de ', 'stem'), t('llegar.')],
            after: [t('Volvemos a ', 'stem'), t('abrir mañana.')],
            english: 'I just arrived. / We open again tomorrow.',
          },
        ],
      },
      {
        headline: 'Linking clauses: que (that/which/who) · donde (where) · quien (who, after a preposition)',
        detail:
          'Use "que" for most things/people, "donde" for places, and "quien / quienes" right after words like "con" or "para".',
        transformations: [
          {
            before: [t('el café '), t('donde', 'connector'), t(' trabajo')],
            after: [t('la amiga '), t('con quien', 'connector'), t(' hablé')],
            english: 'the café where I work · the friend whom I spoke with',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Acabo de ', 'stem'), t('preparar el café.')], en: 'I just prepared the coffee.' },
      { es: [t('Voy a '), t('volver a ', 'stem'), t('pedir ese pastel.')], en: 'I am going to order that cake again.' },
      { es: [t('El libro '), t('que', 'connector'), t(' leí es muy bueno.')], en: 'The book that I read is very good.' },
      { es: [t('La plaza '), t('donde', 'connector'), t(' nos vimos está cerca.')], en: 'The square where we met is nearby.' },
    ],
  },
};
