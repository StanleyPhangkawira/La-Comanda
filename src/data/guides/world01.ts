import { ShiftVisualGuide, t } from './types';

// World 1 grammar step guides: Steps 1, 2, 3, 8, 44
export const WORLD_01_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  1: {
    title: 'Matching "The" (el / la)',
    badge: 'el / la',
    serverGreeting:
      'Welcome behind the counter! In Spanish, every naming word (noun) has a team—masculine or feminine—so pick "el" or "la" for "the" (definite article).',
    rules: [
      {
        headline: 'Masculine words usually take "el" (often ending in -o, -or, -ón)',
        detail:
          'If a single word ends in -o (or is a drink/item like el café or el pan), pair it with "el".',
        transformations: [
          {
            before: [t('el ', 'article'), t('plat', 'plain'), t('o', 'ending')],
            english: 'the plate',
          },
          {
            before: [t('el ', 'article'), t('café', 'plain')],
            english: 'the coffee',
          },
        ],
      },
      {
        headline: 'Feminine words usually take "la" (often ending in -a, -ción, -dad)',
        detail:
          'Most words ending in -a (and endings like -ción or -dad) belong on the "la" team.',
        transformations: [
          {
            before: [t('la ', 'article'), t('mes', 'plain'), t('a', 'ending')],
            english: 'the table',
          },
          {
            before: [t('la ', 'article'), t('ciud', 'plain'), t('ad', 'ending')],
            english: 'the city',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('el ', 'article'), t('vas'), t('o', 'ending'), t(' de vidrio')], en: 'the glass (made of glass)' },
      { es: [t('la ', 'article'), t('taz'), t('a', 'ending'), t(' de té')], en: 'the cup of tea' },
      { es: [t('el ', 'article'), t('tened'), t('or', 'ending'), t(' limpio')], en: 'the clean fork' },
      { es: [t('la ', 'article'), t('sop'), t('a', 'ending'), t(' del día')], en: 'the soup of the day' },
    ],
    tip: 'Watch out for one tricky regular at the café: el agua (the water) uses "el" to sound smooth even though agua is feminine!',
  },

  2: {
    title: '"A", "Some" & More Than One (Plurals)',
    badge: 'un / una / -s / -es',
    serverGreeting:
      'If a guest orders more than one item (plurals), just check the very last letter of the word—and swap "a" (un / una) to "some" (unos / unas)!',
    rules: [
      {
        headline: 'Words ending with a vowel (a, e, i, o, u): just add -s',
        detail:
          'Keep the word intact and tack on -s at the end. Change un → unos or una → unas ("a" → "some" — indefinite article).',
        transformations: [
          {
            before: [t('una ', 'article'), t('taz'), t('a', 'ending')],
            after: [t('unas ', 'article'), t('taz'), t('as', 'ending')],
            english: 'a cup → some cups',
          },
          {
            before: [t('un ', 'article'), t('plat'), t('o', 'ending')],
            after: [t('unos ', 'article'), t('plat'), t('os', 'ending')],
            english: 'a plate → some plates',
          },
        ],
      },
      {
        headline: 'Words ending with a consonant (l, n, r, d, s): add -es',
        detail:
          'When a word ends in a consonant instead of a vowel, add -es so it rolls smoothly off the tongue.',
        transformations: [
          {
            before: [t('un ', 'article'), t('paste'), t('l', 'ending')],
            after: [t('unos ', 'article'), t('pastel'), t('es', 'ending')],
            english: 'a cake → some cakes',
          },
          {
            before: [t('un ', 'article'), t('pa'), t('n', 'ending')],
            after: [t('unos ', 'article'), t('pan'), t('es', 'ending')],
            english: 'a bread → some breads',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('unas ', 'article'), t('mes'), t('as', 'ending'), t(' libres')], en: 'some free tables' },
      { es: [t('unos ', 'article'), t('vas'), t('os', 'ending'), t(' de agua')], en: 'some glasses of water' },
      { es: [t('unos ', 'article'), t('tenedor'), t('es', 'ending')], en: 'some forks' },
      { es: [t('unas ', 'article'), t('manzan'), t('as', 'ending'), t(' frescas')], en: 'some fresh apples' },
    ],
  },

  3: {
    title: 'Describing Words & Matching (Adjectives)',
    badge: 'Noun + Adj.',
    serverGreeting:
      'In Spanish, describing words (adjectives) usually come AFTER the item and match both its team (masculine/feminine) and count (one or more than one)!',
    rules: [
      {
        headline: 'Words ending in -o change all 4 ways (-o / -a / -os / -as)',
        detail:
          'Match the ending of the describing word to the item right before it.',
        transformations: [
          {
            before: [t('el ', 'article'), t('café '), t('frí'), t('o', 'ending')],
            after: [t('los ', 'article'), t('cafés '), t('frí'), t('os', 'ending')],
            english: 'the cold coffee → the cold coffees',
          },
          {
            before: [t('la ', 'article'), t('sopa '), t('frí'), t('a', 'ending')],
            after: [t('las ', 'article'), t('sopas '), t('frí'), t('as', 'ending')],
            english: 'the cold soup → the cold soups',
          },
        ],
      },
      {
        headline: 'Words ending in -e or a consonant stay the same (invariable) for gender',
        detail:
          'Words like caliente (hot), grande (large), or dulce (sweet) keep the same ending for both el and la—just add -s or -es when there is more than one!',
        transformations: [
          {
            before: [t('la ', 'article'), t('sopa '), t('calient'), t('e', 'ending')],
            after: [t('las ', 'article'), t('sopas '), t('calient'), t('es', 'ending')],
            english: 'the hot soup → the hot soups',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('un ', 'article'), t('té '), t('dulc'), t('e', 'ending')], en: 'a sweet tea' },
      { es: [t('unas ', 'article'), t('galletas '), t('dulc'), t('es', 'ending')], en: 'some sweet cookies' },
      { es: [t('el ', 'article'), t('pan '), t('fresc'), t('o', 'ending')], en: 'the fresh bread' },
      { es: [t('las ', 'article'), t('ensaladas '), t('fresc'), t('as', 'ending')], en: 'the fresh salads' },
    ],
  },

  8: {
    title: '"There Is" & "There Are" (Hay)',
    badge: 'hay + noun',
    serverGreeting:
      'Here’s the friendliest word in Spanish: HAY! It stays the same (invariable) whether there is one item or a hundred items.',
    rules: [
      {
        headline: 'Use "hay" for BOTH "there is" (1) and "there are" (2+)',
        detail:
          'Never change "hay" to plural! Pair it with un / una ("a"), numbers (dos, tres), or "muchos / muchas" ("many").',
        transformations: [
          {
            before: [t('Hay', 'stem'), t(' '), t('un', 'article'), t(' parque cerca.')],
            after: [t('Hay', 'stem'), t(' '), t('dos', 'article'), t(' parques cerca.')],
            english: 'There is one park → There are two parks',
          },
        ],
      },
      {
        headline: 'Hay (existence) vs. Está / Están (where a specific thing is)',
        detail:
          'Use "hay" for "There is a..." and "está/están" for "The [item] is...".',
        transformations: [
          {
            before: [t('Hay', 'stem'), t(' '), t('una', 'article'), t(' mesa libre.')],
            after: [t('La', 'article'), t(' mesa '), t('está', 'stem'), t(' libre.')],
            english: 'There is a free table. vs. The table is free.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('¿'), t('Hay', 'stem'), t(' mesas libres ahora?')], en: 'Are there free tables right now?' },
      { es: [t('Hay', 'stem'), t(' '), t('un', 'article'), t(' menú en la mesa.')], en: 'There is a menu on the table.' },
      { es: [t('No '), t('hay', 'stem'), t(' azúcar en el té.')], en: 'There is no sugar in the tea.' },
      { es: [t('Hay', 'stem'), t(' mucha gente hoy.')], en: 'There are many people today.' },
    ],
  },

  44: {
    title: 'Hungry, Cold & Age with "Tener"',
    badge: 'tener hambre/sed/años',
    serverGreeting:
      'Careful! In English we say "I AM hungry / cold / 20 years old", but in Spanish you say "I HAVE hunger / cold / 20 years" using the verb TENER!',
    rules: [
      {
        headline: 'Use TENER (tengo, tienes, tiene, tenemos, tienen) + the noun',
        detail:
          'Works for: hambre (hungry), sed (thirsty), calor (hot), frío (cold), sueño (sleepy), prisa (in a hurry), miedo (scared), suerte (lucky), razón (right), and años (age).',
        transformations: [
          {
            before: [t('I am hungry → Yo '), t('tengo ', 'stem'), t('hambre')],
            after: [t('I am 20 → '), t('Tengo ', 'stem'), t('veinte '), t('años', 'ending')],
            english: 'never use "ser" or "estar" with these!',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Tengo ', 'stem'), t('mucha hambre y sed.')], en: 'I am very hungry and thirsty.' },
      { es: [t('¿'), t('Tienes ', 'stem'), t('frío? Te traigo un té.')], en: 'Are you cold? I bring you a tea.' },
      { es: [t('Ella '), t('tiene ', 'stem'), t('prisa hoy.')], en: 'She is in a hurry today.' },
      { es: [t('Nosotros '), t('tenemos ', 'stem'), t('mucha suerte.')], en: 'We are very lucky.' },
    ],
  },
};
