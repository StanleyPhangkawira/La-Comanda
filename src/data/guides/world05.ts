import { ShiftVisualGuide, t } from './types';

// World 5 grammar step guides: Steps 11, 12, 17, 18, 41
export const WORLD_05_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  11: {
    title: 'Vowel-Swap Verbs: e → ie (Boot Verbs)',
    badge: 'querer, preferir',
    serverGreeting:
      'Some popular action words (verbs) widen their middle "e" into "ie" when stressed—like a cozy boot shape! Only nosotros & vosotros stay normal.',
    rules: [
      {
        headline: 'Inside the boot (yo, tú, él/ella, ellos): e turns into ie',
        detail:
          'Keep the normal verb ending (-o, -es, -e, -en), and just swap the stem "e" to "ie".',
        transformations: [
          {
            before: [t('qu'), t('e', 'stem'), t('rer')],
            after: [t('yo qu'), t('ie', 'stem'), t('ro · tú qu'), t('ie', 'stem'), t('res · ellos qu'), t('ie', 'stem'), t('ren')],
            english: 'to want → I want · you want · they want',
          },
        ],
      },
      {
        headline: 'Outside the boot (nosotros / vosotros): keep the original "e"',
        detail:
          'No swap on nosotros or vosotros!',
        transformations: [
          {
            before: [t('nosotros qu'), t('e', 'stem'), t('remos · prefer'), t('imos', 'ending')],
            english: 'we want · we prefer (no ie swap)',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Yo pref'), t('ie', 'stem'), t('ro el té verde.')], en: 'I prefer the green tea.' },
      { es: [t('¿Qué qu'), t('ie', 'stem'), t('re tomar usted?')], en: 'What do you want to drink?' },
      { es: [t('Nosotros c'), t('e', 'stem'), t('rramos a las diez.')], en: 'We close at ten.' },
      { es: [t('¿Ent'), t('ie', 'stem'), t('ndes la receta?')], en: 'Do you understand the recipe?' },
    ],
  },

  12: {
    title: 'Vowel-Swap Verbs: o → ue (Boot Verbs)',
    badge: 'poder, volver',
    serverGreeting:
      'Just like the e → ie boot verbs, these cozy verbs stretch their middle "o" into "ue" everywhere EXCEPT nosotros & vosotros!',
    rules: [
      {
        headline: 'Inside the boot (yo, tú, él/ella, ellos): o turns into ue',
        detail:
          'Works on poder (can), volver (return), dormir (sleep), probar (try/taste), and costar (cost).',
        transformations: [
          {
            before: [t('p'), t('o', 'stem'), t('der')],
            after: [t('yo p'), t('ue', 'stem'), t('do · tú p'), t('ue', 'stem'), t('des · él p'), t('ue', 'stem'), t('de')],
            english: 'can → I can · you can · he can',
          },
        ],
      },
      {
        headline: 'Outside the boot (nosotros / vosotros): keep the "o"',
        detail:
          'Remember: nosotros podemos, volvemos, probamos!',
        transformations: [
          {
            before: [t('nosotros p'), t('o', 'stem'), t('demos · v'), t('o', 'stem'), t('lvemos')],
            english: 'we can · we return',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('¿P'), t('ue', 'stem'), t('des pagar con tarjeta?')], en: 'Can you pay by card?' },
      { es: [t('La sopa c'), t('ue', 'stem'), t('sta seis euros.')], en: 'The soup costs six euros.' },
      { es: [t('Yo pr'), t('ue', 'stem'), t('bo la salsa casera.')], en: 'I taste the homemade sauce.' },
      { es: [t('Nosotros v'), t('o', 'stem'), t('lvemos mañana.')], en: 'We return tomorrow.' },
    ],
  },

  17: {
    title: 'Pointing: This, That & Quantities',
    badge: 'este, ese, aquel',
    serverGreeting:
      'At the boutique or counter, point clearly! Spanish uses three distances for "this/that" plus "mucho/poco" for "a lot/a little"—and they all match gender & count.',
    rules: [
      {
        headline: 'este/a (this, right here) · ese/a (that, near you) · aquel/aquella (that, far)',
        detail:
          'Watch out for masculine singular: este, ese, aquel (NO -o at the end!). Plurals use -os / -as.',
        transformations: [
          {
            before: [t('este', 'article'), t(' bolso · '), t('esta', 'article'), t(' camisa')],
            after: [t('estos', 'article'), t(' bolsos · '), t('estas', 'article'), t(' camisas')],
            english: 'this bag / shirt → these bags / shirts',
          },
        ],
      },
      {
        headline: 'mucho/a/os/as (a lot / many) · poco/a/os/as (a little / few)',
        detail:
          'Match -o, -a, -os, -as to the item right after it.',
        transformations: [
          {
            before: [t('much'), t('a', 'ending'), t(' gente · '), t('poc'), t('os', 'ending'), t(' zapatos')],
            english: 'many people · few shoes',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Este', 'article'), t(' vestido es muy cómodo.')], en: 'This dress is very comfortable.' },
      { es: [t('Prefiero '), t('esa', 'article'), t(' chaqueta azul.')], en: 'I prefer that blue jacket.' },
      { es: [t('Aquella', 'article'), t(' mesa está libre.')], en: 'That table over there is free.' },
      { es: [t('Hoy hay '), t('muchos', 'article'), t(' clientes.')], en: 'Today there are many customers.' },
    ],
  },

  18: {
    title: 'Comparing & Picking the Best (Comparatives)',
    badge: 'más... que / mejor',
    serverGreeting:
      'Want to say something is cheaper, warmer, or the very best on the menu? Just wrap your describing word inside a quick comparison sandwich!',
    rules: [
      {
        headline: 'More / Less / Same: más... que · menos... que · tan... como',
        detail:
          '"más [word] que" = more ... than. "tan [word] como" = as ... as.',
        transformations: [
          {
            before: [t('más ', 'connector'), t('barato '), t('que', 'connector')],
            after: [t('tan ', 'connector'), t('dulce '), t('como', 'connector')],
            english: 'cheaper than · as sweet as',
          },
        ],
      },
      {
        headline: 'Special words & "The Most": mejor (better), peor (worse), el más...',
        detail:
          'Never say "más bueno"! Say mejor (better) or el/la mejor (the best), and add -ísimo to mean "super / extremely"!',
        transformations: [
          {
            before: [t('bueno → '), t('mejor', 'stem'), t(' · malo → '), t('peor', 'stem')],
            after: [t('el ', 'article'), t('más ', 'connector'), t('rápido · riqu'), t('ísimo', 'ending')],
            english: 'better / worse · the fastest · super tasty',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('El té es '), t('más', 'connector'), t(' barato '), t('que', 'connector'), t(' el vino.')], en: 'Tea is cheaper than wine.' },
      { es: [t('Esta sopa es '), t('tan', 'connector'), t(' rica '), t('como', 'connector'), t(' la tuya.')], en: 'This soup is as tasty as yours.' },
      { es: [t('El tren es '), t('mejor', 'stem'), t(' que el autobús.')], en: 'The train is better than the bus.' },
      { es: [t('Es '), t('el mejor', 'stem'), t(' café de la ciudad.')], en: 'It is the best café in the city.' },
    ],
  },

  41: {
    title: 'Big Numbers (0–9,999) & Order (1º–10º)',
    badge: '0–9,999 / 1º–10º',
    serverGreeting:
      'From café bills to floor numbers, let’s count up to 9,999 cleanly! Only put "y" between tens and ones (like 35)—never right after hundreds or thousands!',
    rules: [
      {
        headline: 'Use "y" ONLY between 30–90 and 1–9 (never after 100 or 1,000)',
        detail:
          '100 alone is "cien"; 101–199 starts with "ciento" (ciento cinco = 105).',
        transformations: [
          {
            before: [t('35 → treinta '), t('y', 'connector'), t(' cinco')],
            after: [t('105 → '), t('ciento', 'stem'), t(' cinco  (NO "y"!)')],
            english: 'thirty-five · one hundred five',
          },
        ],
      },
      {
        headline: 'Order numbers (ordinals): primero / tercero drop -o before a masculine noun!',
        detail:
          'Match -o/-a to the item: el primer piso, la primera calle, el tercer día.',
        transformations: [
          {
            before: [t('primer'), t('o', 'ending'), t(' + el piso → '), t('el primer', 'article'), t(' piso')],
            after: [t('la '), t('segund'), t('a', 'ending'), t(' puerta')],
            english: 'the first floor · the second door',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Son '), t('cuarenta y cinco', 'stem'), t(' euros.')], en: 'That is forty-five euros.' },
      { es: [t('Cuesta '), t('doscientos diez', 'stem'), t(' euros.')], en: 'It costs two hundred ten euros.' },
      { es: [t('Vivo en el '), t('tercer', 'article'), t(' piso.')], en: 'I live on the third floor.' },
      { es: [t('La '), t('primera', 'article'), t(' mesa está libre.')], en: 'The first table is free.' },
    ],
  },
};
