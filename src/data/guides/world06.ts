import { ShiftVisualGuide, t } from './types';

// World 6 grammar step guides: Steps 14, 15, 16, 45
export const WORLD_06_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  14: {
    title: 'Talking About Likes (Gustar)',
    badge: 'me gusta / gustan',
    serverGreeting:
      'Spanish flips how "like" works! Instead of "I like coffee", you literally say "Coffee pleases TO ME"—so pick the person first (me/te/le/nos/les), then match gusta or gustan to the thing!',
    rules: [
      {
        headline: 'Pick who likes it (indirect receiver): me, te, le, nos, os, les',
        detail:
          'me (to me), te (to you), le (to him/her/you polite), nos (to us), les (to them).',
        transformations: [
          {
            before: [t('Me', 'pronoun'), t(' (I) · '), t('Te', 'pronoun'), t(' (you) · '), t('Le', 'pronoun'), t(' (he/she) · '), t('Nos', 'pronoun'), t(' (we) · '), t('Les', 'pronoun'), t(' (they)')],
            english: 'always put this person word first!',
          },
        ],
      },
      {
        headline: 'Pick "gusta" (1 thing OR action) vs. "gustan" (2+ things)',
        detail:
          'One item or an action word (infinitive like bailar) uses "gusta". More than one item (plural) uses "gustan"!',
        transformations: [
          {
            before: [t('Me ', 'pronoun'), t('gust'), t('a', 'ending'), t(' el café / leer.')],
            after: [t('Me ', 'pronoun'), t('gust'), t('an', 'ending'), t(' los cafés.')],
            english: '1 item or verb → gusta · 2+ items → gustan',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Me ', 'pronoun'), t('gust'), t('a', 'ending'), t(' la música tranquila.')], en: 'I like calm music.' },
      { es: [t('¿Te ', 'pronoun'), t('gust'), t('an', 'ending'), t(' las galletas dulces?')], en: 'Do you like sweet cookies?' },
      { es: [t('Nos ', 'pronoun'), t('gust'), t('a', 'ending'), t(' viajar en tren.')], en: 'We like to travel by train.' },
      { es: [t('A ellos les ', 'pronoun'), t('gust'), t('an', 'ending'), t(' los deportes.')], en: 'They like sports.' },
    ],
  },

  15: {
    title: 'Loving Things & Aches (Verbs Like Gustar)',
    badge: 'encantar, doler',
    serverGreeting:
      'Once you know "gustar", you automatically know "encantar" (to love), "interesar" (to interest), and "doler" (to hurt/ache)! They follow the exact same rule.',
    rules: [
      {
        headline: 'Match -a / -an (or -e / -en for doler) to the thing!',
        detail:
          'Notice doler has an o → ue swap: duele (1 body part hurts) / duelen (2+ body parts hurt).',
        transformations: [
          {
            before: [t('Me ', 'pronoun'), t('encant'), t('a', 'ending'), t(' el cine.')],
            after: [t('Me ', 'pronoun'), t('encant'), t('an', 'ending'), t(' las flores.')],
            english: 'I love the cinema. / I love flowers.',
          },
          {
            before: [t('Me ', 'pronoun'), t('duel'), t('e', 'ending'), t(' la cabeza.')],
            after: [t('Me ', 'pronoun'), t('duel'), t('en', 'ending'), t(' los pies.')],
            english: 'My head hurts. / My feet hurt.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('A ella le ', 'pronoun'), t('encant'), t('an', 'ending'), t(' los postres.')], en: 'She loves desserts.' },
      { es: [t('Me ', 'pronoun'), t('duel'), t('e', 'ending'), t(' la garganta hoy.')], en: 'My throat hurts today.' },
      { es: [t('¿Te ', 'pronoun'), t('interes'), t('a', 'ending'), t(' este libro?')], en: 'Does this book interest you?' },
      { es: [t('Nos ', 'pronoun'), t('encant'), t('a', 'ending'), t(' cocinar juntos.')], en: 'We love cooking together.' },
    ],
  },

  16: {
    title: 'Daily Routine Actions on Yourself (Reflexives)',
    badge: 'me levanto, se lava',
    serverGreeting:
      'When you do an action to yourself—like waking up, showering, or sitting down—Spanish adds a little "self" word (me, te, se, nos, os, se) right in front of the verb!',
    rules: [
      {
        headline: 'Match the "self" word (reflexive pronoun) to the person',
        detail:
          'yo → me · tú → te · él/ella/ud. → se · nosotros → nos · vosotros → os · ellos/uds. → se.',
        transformations: [
          {
            before: [t('levantar'), t('se', 'pronoun')],
            after: [t('yo '), t('me ', 'pronoun'), t('levanto · tú '), t('te ', 'pronoun'), t('levantas')],
            english: 'to get up → I get (myself) up · you get up',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Me ', 'pronoun'), t('levant'), t('o', 'ending'), t(' a las siete.')], en: 'I get up at seven.' },
      { es: [t('Nos ', 'pronoun'), t('lav'), t('amos', 'ending'), t(' las manos.')], en: 'We wash our hands.' },
      { es: [t('Ella '), t('se ', 'pronoun'), t('sienta junto a la ventana.')], en: 'She sits down by the window.' },
      { es: [t('¿A qué hora '), t('te ', 'pronoun'), t('duchas?')], en: 'What time do you shower?' },
    ],
  },

  45: {
    title: 'Where Things Are & Time Bounds (Prepositions)',
    badge: 'debajo de, desde, hasta',
    serverGreeting:
      'Whether a guest dropped a napkin under the chair or wants to know our hours from morning until evening, these location & time words get it exact!',
    rules: [
      {
        headline: 'Location words with "de" (remember: de + el → del!)',
        detail:
          'sobre (on top of), debajo de (under), delante de (in front of), detrás de (behind), entre (between), al lado de (next to), enfrente de (across from).',
        transformations: [
          {
            before: [t('debajo '), t('de la', 'connector'), t(' silla')],
            after: [t('enfrente '), t('del', 'connector'), t(' parque (de + el)')],
            english: 'under the chair · across from the park',
          },
        ],
      },
      {
        headline: 'Time window words: desde (from/since) · hasta (until) · durante (during)',
        detail:
          'Also pair antes de (before) and después de (after).',
        transformations: [
          {
            before: [t('desde', 'connector'), t(' las nueve '), t('hasta', 'connector'), t(' las cinco')],
            english: 'from nine until five',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('El menú está '), t('sobre', 'connector'), t(' la mesa.')], en: 'The menu is on top of the table.' },
      { es: [t('El café está '), t('entre', 'connector'), t(' el banco y el cine.')], en: 'The café is between the bank and the cinema.' },
      { es: [t('Trabajamos '), t('desde', 'connector'), t(' las ocho '), t('hasta', 'connector'), t(' las cuatro.')], en: 'We work from eight until four.' },
      { es: [t('Descanso '), t('después de', 'connector'), t(' comer.')], en: 'I rest after eating.' },
    ],
  },
};
