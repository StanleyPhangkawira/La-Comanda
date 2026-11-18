import { ShiftVisualGuide, t } from './types';

// World 9 grammar step guides: Steps 29, 30, 31, 46
export const WORLD_09_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  29: {
    title: '"Used To" & Past Background (Imperfect)',
    badge: '-aba / -ía / era / iba',
    serverGreeting:
      'When you’re sharing childhood memories, habits ("used to"), or setting the scene in the past, use the warm, gentle Imperfect endings!',
    rules: [
      {
        headline: '-ar uses -aba (-aba, -abas, -aba, -ábamos, -aban) · -er/-ir uses -ía',
        detail:
          'Notice "yo" and "él/ella" look identical, and "nosotros -ábamos" gets an accent!',
        transformations: [
          {
            before: [t('habl'), t('aba', 'ending'), t(' · viv'), t('ía', 'ending')],
            after: [t('habl'), t('ábamos', 'ending'), t(' · viv'), t('íamos', 'ending')],
            english: 'used to speak · used to live',
          },
        ],
      },
      {
        headline: 'Only 3 irregulars in the whole tense: ser, ir, ver!',
        detail:
          'ser → era, eras, era, éramos, eran · ir → iba, ibas, iba, íbamos, iban · ver → veía, veías, veía, veíamos, veían.',
        transformations: [
          {
            before: [t('ser → '), t('era', 'stem'), t(' · ir → '), t('iba', 'stem'), t(' · ver → '), t('veía', 'stem')],
            english: 'was / used to be · used to go · used to see',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('De niño viv'), t('ía', 'ending'), t(' cerca de la plaza.')], en: 'As a child I lived near the square.' },
      { es: [t('Siempre tom'), t('ábamos', 'ending'), t(' chocolate caliente.')], en: 'We always used to drink hot chocolate.' },
      { es: [t('En verano '), t('íbamos', 'stem'), t(' a la playa.')], en: 'In summer we used to go to the beach.' },
      { es: [t('La cocina '), t('era', 'stem'), t(' pequeña pero cómoda.')], en: 'The kitchen was small but cozy.' },
    ],
  },

  30: {
    title: 'Background vs. Sudden Event (Imperfect vs. Preterite)',
    badge: 'Ongoing vs. Event',
    serverGreeting:
      'Imagine filming a café scene! The camera background (what was happening, weather, time, feelings) is IMPERFECT; the sudden action that happens in the middle is PRETERITE!',
    rules: [
      {
        headline: 'Background ("was doing" / weather / habit) = Imperfect (-aba / -ía)',
        detail:
          'Words like "mientras" (while) or "siempre" (always) signal background/habit.',
        transformations: [
          {
            before: [t('Mientras ', 'connector'), t('cocin'), t('aba', 'ending'), t('...')],
            english: 'While I was cooking... (ongoing background)',
          },
        ],
      },
      {
        headline: 'Sudden completed action ("arrived" / "started" / "rang") = Preterite',
        detail:
          'Words like "de repente" (suddenly) or "ayer" (yesterday) signal one finished event.',
        transformations: [
          {
            before: [t('...lleg'), t('ó', 'ending'), t(' mi hermano.')],
            english: '...my brother arrived. (sudden event)',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Mientras dorm'), t('ía', 'ending'), t(', son'), t('ó', 'stem'), t(' el teléfono.')], en: 'While I was sleeping, the phone rang.' },
      { es: [t('Hac'), t('ía', 'ending'), t(' frío cuando sal'), t('imos', 'stem'), t('.')], en: 'It was cold when we left.' },
      { es: [t('Yo le'), t('ía', 'ending'), t(' el menú cuando lleg'), t('ó', 'stem'), t(' el té.')], en: 'I was reading the menu when the tea arrived.' },
      { es: [t('Ayer camin'), t('é', 'stem'), t(' porque hac'), t('ía', 'ending'), t(' sol.')], en: 'Yesterday I walked because it was sunny.' },
    ],
  },

  31: {
    title: 'Connecting Your Thoughts (Connectors)',
    badge: 'porque, por eso, aunque',
    serverGreeting:
      'Ready to sound super natural? Use linking words (connectors) to explain WHY, show contrast ("but / however"), or add a second idea!',
    rules: [
      {
        headline: 'Cause & Result: porque (because) vs. por eso (so / therefore)',
        detail:
          'Use "porque" before the reason, and "por eso" before the result!',
        transformations: [
          {
            before: [t('Descanso '), t('porque', 'connector'), t(' estoy cansado.')],
            after: [t('Estoy cansado; '), t('por eso', 'connector'), t(' descanso.')],
            english: 'I rest because I am tired. / I am tired; so I rest.',
          },
        ],
      },
      {
        headline: 'Contrast & Adding: pero (but) · sin embargo (however) · aunque (even though) · además (besides)',
        detail:
          'Swap these smoothly between two clauses.',
        transformations: [
          {
            before: [t('aunque', 'connector'), t(' (although) · '), t('sin embargo', 'connector'), t(' (however) · '), t('además', 'connector'), t(' (besides)')],
            english: 'smooth bridges between two thoughts',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Llueve mucho; '), t('por eso', 'connector'), t(' voy en metro.')], en: 'It is raining hard; so I take the subway.' },
      { es: [t('El café es pequeño, '), t('pero', 'connector'), t(' muy bonito.')], en: 'The café is small, but very pretty.' },
      { es: [t('Salimos '), t('aunque', 'connector'), t(' hace frío hoy.')], en: 'We go out even though it is cold today.' },
      { es: [t('Además', 'connector'), t(', el pastel está fresco.')], en: 'Besides, the cake is fresh.' },
    ],
  },

  46: {
    title: 'Vowel-Swap Verbs: e → i & u → ue',
    badge: 'pedir, servir, jugar',
    serverGreeting:
      'Two quick café classics! Ordering (pedir) and serving (servir) swap e → i inside the boot, while playing (jugar) swaps u → ue—and nosotros/vosotros stay normal!',
    rules: [
      {
        headline: 'e → i boot verbs: pedir (order), servir (serve), repetir, seguir, elegir, vestirse',
        detail:
          'Swap the stem "e" to "i" in yo, tú, él/ella, and ellos/ellas—keep "e" in nosotros!',
        transformations: [
          {
            before: [t('p'), t('e', 'stem'), t('dir')],
            after: [t('yo p'), t('i', 'stem'), t('do · él p'), t('i', 'stem'), t('de · nosotros p'), t('e', 'stem'), t('dimos')],
            english: 'to order → I order · he orders · we order',
          },
        ],
      },
      {
        headline: 'u → ue boot verb: jugar (to play)',
        detail:
          'Only "jugar" swaps u → ue (juego, juegas, juega, jugamos, juegan).',
        transformations: [
          {
            before: [t('j'), t('u', 'stem'), t('gar')],
            after: [t('yo j'), t('ue', 'stem'), t('go · nosotros j'), t('u', 'stem'), t('gamos')],
            english: 'to play → I play · we play',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Yo p'), t('i', 'stem'), t('do la sopa de tomate.')], en: 'I order the tomato soup.' },
      { es: [t('El camarero s'), t('i', 'stem'), t('rve el desayuno.')], en: 'The waiter serves breakfast.' },
      { es: [t('Nosotros s'), t('e', 'stem'), t('guimos todo recto.')], en: 'We continue straight ahead.' },
      { es: [t('Ellos j'), t('ue', 'stem'), t('gan al fútbol hoy.')], en: 'They play soccer today.' },
    ],
  },
};
