import { ShiftVisualGuide, t } from './types';

// World 4 grammar step guides: Steps 5, 13, 22, 23, 36
export const WORLD_04_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  5: {
    title: 'Gluing "to the" & "of the" (al / del)',
    badge: 'al / del / con',
    serverGreeting:
      'Quick kitchen shortcut! Whenever "a" (to) or "de" (of/from) bumps right into "el" (the, masculine), Spanish snaps them into one short word!',
    rules: [
      {
        headline: 'a + el ALWAYS merges into "al" · de + el ALWAYS merges into "del"',
        detail:
          'Never write "a el" or "de el" separately! Just snap them together.',
        transformations: [
          {
            before: [t('a ', 'connector'), t('+ '), t('el', 'article'), t(' mercado')],
            after: [t('al', 'connector'), t(' mercado')],
            english: 'to the market',
          },
          {
            before: [t('de ', 'connector'), t('+ '), t('el', 'article'), t(' menú')],
            after: [t('del', 'connector'), t(' menú')],
            english: 'of / from the menu',
          },
        ],
      },
      {
        headline: 'With la, los, las — do NOT merge them',
        detail:
          'Keep "a la", "de la", "a los", and "de las" as two separate words.',
        transformations: [
          {
            before: [t('a ', 'connector'), t('la', 'article'), t(' estación')],
            english: 'to the station (stays two words)',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Voy '), t('al', 'connector'), t(' mercado por pan.')], en: 'I go to the market for bread.' },
      { es: [t('El precio '), t('del', 'connector'), t(' café es dos euros.')], en: 'The price of the coffee is two euros.' },
      { es: [t('Cerca '), t('de la', 'connector'), t(' plaza hay un banco.')], en: 'Near the square there is a bank.' },
      { es: [t('Té '), t('con', 'connector'), t(' leche y '), t('sin', 'connector'), t(' azúcar.')], en: 'Tea with milk and without sugar.' },
    ],
  },

  13: {
    title: 'Must-Know Irregular Action Words (Present)',
    badge: 'tengo, hago, voy',
    serverGreeting:
      'A handful of super-common city & kitchen verbs have their own special "yo" form ending in -go (called "yo-go" verbs), plus "ir" (to go) has its own unique pattern!',
    rules: [
      {
        headline: '"Yo-go" verbs add -go ONLY for "yo" (rest stays mostly normal)',
        detail:
          'tener → tengo, hacer → hago, poner → pongo, salir → salgo, venir → vengo, decir → digo.',
        transformations: [
          {
            before: [t('yo ', 'pronoun'), t('hago', 'stem'), t(' · '), t('tengo', 'stem'), t(' · '), t('salgo', 'stem')],
            after: [t('tú ', 'pronoun'), t('haces', 'ending'), t(' · '), t('tienes', 'ending'), t(' · '), t('sales', 'ending')],
            english: 'only "yo" has -go!',
          },
        ],
      },
      {
        headline: 'IR ("to go") uses v- forms: voy, vas, va, vamos, vais, van',
        detail:
          'Use "ir + a + place" to say where you are going.',
        transformations: [
          {
            before: [t('ir', 'stem')],
            after: [t('voy · vas · va · vamos · van', 'stem')],
            english: 'I go · you go · he/she goes · we go · they go',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Yo '), t('hago', 'stem'), t(' la maleta hoy.')], en: 'I pack the suitcase today.' },
      { es: [t('Nosotros '), t('vamos', 'stem'), t(' al museo.')], en: 'We go to the museum.' },
      { es: [t('El tren '), t('sale', 'stem'), t(' a las nueve.')], en: 'The train leaves at nine.' },
      { es: [t('¿'), t('Vienes', 'stem'), t(' en metro conmigo?')], en: 'Are you coming by subway with me?' },
    ],
  },

  22: {
    title: 'Happening Right Now (estar + -ando / -iendo)',
    badge: 'estar + -ando/-iendo',
    serverGreeting:
      'Want to say something is happening right at this very second ("is cooking", "am waiting")? Pair ESTAR with the "-ing" form (-ando or -iendo)!',
    rules: [
      {
        headline: '-ar verbs take -ando · -er and -ir verbs take -iendo',
        detail:
          'The -ando/-iendo word stays the same (invariable)—only ESTAR changes for who is doing it!',
        transformations: [
          {
            before: [t('esper'), t('ar', 'ending')],
            after: [t('estoy ', 'stem'), t('esper'), t('ando', 'ending')],
            english: 'to wait → I am waiting',
          },
          {
            before: [t('com'), t('er', 'ending')],
            after: [t('están ', 'stem'), t('com'), t('iendo', 'ending')],
            english: 'to eat → they are eating',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('El chef '), t('está ', 'stem'), t('cocin'), t('ando', 'ending'), t(' la cena.')], en: 'The chef is cooking dinner.' },
      { es: [t('Estoy ', 'stem'), t('beb'), t('iendo', 'ending'), t(' un zumo fresco.')], en: 'I am drinking a fresh juice.' },
      { es: [t('Estamos ', 'stem'), t('ley'), t('endo', 'ending'), t(' el menú.')], en: 'We are reading the menu.' },
      { es: [t('¿Qué '), t('estás ', 'stem'), t('haci'), t('endo', 'ending'), t(' ahora?')], en: 'What are you doing right now?' },
    ],
  },

  23: {
    title: 'Weekend & Near-Future Plans (ir a + verb)',
    badge: 'ir a + infinitive',
    serverGreeting:
      'Talking about what you are "going to do" later today or this weekend is a breeze! Just put voy/vas/va/vamos/van + "a" + the base verb (-ar/-er/-ir).',
    rules: [
      {
        headline: 'Formula: [voy / vas / va / vamos / van] + a + [base verb]',
        detail:
          'Never forget the tiny bridge word "a" in the middle, and leave the second verb in its base -ar/-er/-ir form (infinitive)!',
        transformations: [
          {
            before: [t('yo '), t('voy', 'stem'), t(' + '), t('a', 'connector'), t(' + '), t('visitar', 'ending')],
            after: [t('nosotros '), t('vamos', 'stem'), t(' + '), t('a', 'connector'), t(' + '), t('salir', 'ending')],
            english: 'I am going to visit · we are going to go out',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Voy ', 'stem'), t('a', 'connector'), t(' pedir una ensalada.')], en: 'I am going to order a salad.' },
      { es: [t('¿'), t('Vas ', 'stem'), t('a', 'connector'), t(' viajar en tren?')], en: 'Are you going to travel by train?' },
      { es: [t('Vamos ', 'stem'), t('a', 'connector'), t(' abrir el café temprano.')], en: 'We are going to open the café early.' },
      { es: [t('Ellos '), t('van ', 'stem'), t('a', 'connector'), t(' pagar en efectivo.')], en: 'They are going to pay in cash.' },
    ],
  },

  36: {
    title: 'Giving Directions & Polite Commands',
    badge: 'gira, sigue, pase',
    serverGreeting:
      'Guiding a tourist to the museum or welcoming a guest to a booth? Casual "tú" commands look just like he/she present tense; polite "usted" commands flip the vowel!',
    rules: [
      {
        headline: 'Casual "tú" command: drop the -s (looks like él/ella present)',
        detail:
          'habla (speak), gira (turn), cruza (cross), sigue (keep going). Watch 2 short irregulars: ven (come), pon (put), ten (have), sal (go out)!',
        transformations: [
          {
            before: [t('gir'), t('as', 'ending'), t(' (you turn)')],
            after: [t('¡Gir'), t('a', 'ending'), t(' a la izquierda!')],
            english: 'Turn left! (casual)',
          },
        ],
      },
      {
        headline: 'Polite "usted" command: swap the vowel (-ar → -e · -er/-ir → -a)',
        detail:
          'Use this to be extra courteous with café guests!',
        transformations: [
          {
            before: [t('pas'), t('ar', 'ending'), t(' → ¡Pas'), t('e', 'ending'), t('!')],
            after: [t('abr'), t('ir', 'ending'), t(' → ¡Abr'), t('a', 'ending'), t('!')],
            english: 'Come in! · Open! (polite)',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Sigue', 'stem'), t(' todo recto dos calles.')], en: 'Go straight ahead two blocks.' },
      { es: [t('Cruza', 'stem'), t(' la plaza y gira allí.')], en: 'Cross the square and turn there.' },
      { es: [t('Pas'), t('e', 'ending'), t(', por favor, la mesa está libre.')], en: 'Come on in, please, the table is free.' },
      { es: [t('Tome', 'stem'), t(' asiento junto a la ventana.')], en: 'Have a seat by the window (polite).' },
    ],
  },
};
