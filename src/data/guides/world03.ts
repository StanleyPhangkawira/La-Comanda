import { ShiftVisualGuide, t } from './types';

// World 3 grammar step guides: Steps 9, 10, 34, 42
export const WORLD_03_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  9: {
    title: 'Everyday Actions Ending in -ar (Present)',
    badge: '-o, -as, -a...',
    serverGreeting:
      'Most Spanish action words (verbs) end in -ar (like trabajar, cocinar, tomar). To show who is acting right now, chop off -ar and snap on the person’s ending!',
    rules: [
      {
        headline: 'Drop -ar and add the matching person ending',
        detail:
          'yo → -o · tú → -as · él/ella/usted → -a · nosotros → -amos · vosotros → -áis · ellos/ustedes → -an.',
        transformations: [
          {
            before: [t('trabaj', 'stem'), t('ar', 'ending')],
            after: [t('yo trabaj', 'stem'), t('o', 'ending'), t(' · tú trabaj'), t('as', 'ending'), t(' · él trabaj'), t('a', 'ending')],
            english: 'to work → I work · you work · he works',
          },
          {
            before: [t('cocin', 'stem'), t('ar', 'ending')],
            after: [t('nosotros cocin', 'stem'), t('amos', 'ending'), t(' · ellos cocin'), t('an', 'ending')],
            english: 'to cook → we cook · they cook',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Yo prepar'), t('o', 'ending'), t(' el café.')], en: 'I prepare the coffee.' },
      { es: [t('¿Tú tom'), t('as', 'ending'), t(' té o café?')], en: 'Do you drink tea or coffee?' },
      { es: [t('Nosotros limpi'), t('amos', 'ending'), t(' las mesas.')], en: 'We clean the tables.' },
      { es: [t('Los invitados habl'), t('an', 'ending'), t(' español.')], en: 'The guests speak Spanish.' },
    ],
  },

  10: {
    title: 'Everyday Actions Ending in -er & -ir (Present)',
    badge: '-o, -es, -e...',
    serverGreeting:
      'Actions ending in -er (comer, beber) and -ir (vivir, abrir) work almost identically to -ar—just swap the "a" in the ending to an "e" (except in nosotros)!',
    rules: [
      {
        headline: '-er endings: -o, -es, -e, -emos, -éis, -en',
        detail:
          'Chop off -er and snap on the -e- endings.',
        transformations: [
          {
            before: [t('com', 'stem'), t('er', 'ending')],
            after: [t('yo com', 'stem'), t('o', 'ending'), t(' · tú com'), t('es', 'ending'), t(' · com'), t('emos', 'ending')],
            english: 'to eat → I eat · you eat · we eat',
          },
        ],
      },
      {
        headline: '-ir endings: same as -er, except nosotros uses -imos!',
        detail:
          'Only "nosotros" (-imos) and "vosotros" (-ís) show the "i"!',
        transformations: [
          {
            before: [t('viv', 'stem'), t('ir', 'ending')],
            after: [t('tú viv', 'stem'), t('es', 'ending'), t(' · nosotros viv'), t('imos', 'ending'), t(' · ellos viv'), t('en', 'ending')],
            english: 'to live → you live · we live · they live',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Yo beb'), t('o', 'ending'), t(' agua fría.')], en: 'I drink cold water.' },
      { es: [t('¿Tú le'), t('es', 'ending'), t(' el menú?')], en: 'Are you reading the menu?' },
      { es: [t('Nosotros compart'), t('imos', 'ending'), t(' un pastel.')], en: 'We share a cake.' },
      { es: [t('El café abr'), t('e', 'ending'), t(' a las ocho.')], en: 'The café opens at eight.' },
    ],
  },

  34: {
    title: 'Have To & House Rules (tener que / hay que)',
    badge: 'tener que + inf.',
    serverGreeting:
      'At a busy bistro, there’s always something we have to do! Use "tener que" when a specific person has to do it, and "hay que" for general rules everyone follows.',
    rules: [
      {
        headline: 'Specific person: [tengo / tienes / tiene / tenemos / tienen] + que + [base verb]',
        detail:
          'Always keep "que" between tener and the action word!',
        transformations: [
          {
            before: [t('Tengo ', 'stem'), t('que', 'connector'), t(' trabajar hoy.')],
            after: [t('Tenemos ', 'stem'), t('que', 'connector'), t(' estudiar.')],
            english: 'I have to work today. / We have to study.',
          },
        ],
      },
      {
        headline: 'General rule (no specific person): Hay que + [base verb]',
        detail:
          '"Hay que" stays the same (invariable) and means "one must / we need to".',
        transformations: [
          {
            before: [t('Hay ', 'stem'), t('que', 'connector'), t(' limpiar la mesa.')],
            english: 'We need to / One must clean the table.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Tengo ', 'stem'), t('que', 'connector'), t(' preparar dos tés.')], en: 'I have to prepare two teas.' },
      { es: [t('¿'), t('Tienes ', 'stem'), t('que', 'connector'), t(' salir temprano?')], en: 'Do you have to leave early?' },
      { es: [t('Hay ', 'stem'), t('que', 'connector'), t(' pagar en la caja.')], en: 'One must pay at the register.' },
      { es: [t('Ellos '), t('tienen ', 'stem'), t('que', 'connector'), t(' descansar.')], en: 'They have to rest.' },
    ],
  },

  42: {
    title: 'Telling Clock Time & Dates',
    badge: 'Son las... / el 15 de...',
    serverGreeting:
      'Opening and closing times are vital! For 1 o’clock, everything is singular ("Es la una"); for 2 to 12, use plural ("Son las...").',
    rules: [
      {
        headline: '1:xx uses "Es la una..." · 2:00–12:00 uses "Son las..."',
        detail:
          'Add minutes up to :30 with "y" (y cuarto = :15, y media = :30). From :31 to :59, jump to the NEXT hour and subtract with "menos"!',
        transformations: [
          {
            before: [t('1:15 → '), t('Es la una ', 'article'), t('y cuarto', 'connector')],
            after: [t('3:45 → '), t('Son las cuatro ', 'article'), t('menos cuarto', 'connector')],
            english: '1:15 (one + quarter) · 3:45 (four minus quarter)',
          },
        ],
      },
      {
        headline: 'Dates always follow: el + [number] + de + [month]',
        detail:
          'Only the 1st of the month uses "el primero" (or el uno); every other day uses normal numbers!',
        transformations: [
          {
            before: [t('el ', 'article'), t('catorce '), t('de ', 'connector'), t('abril')],
            english: 'April 14th',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Son las ocho '), t('en punto', 'connector'), t('.')], en: 'It is eight o’clock sharp.' },
      { es: [t('Abrimos a las nueve '), t('y media', 'connector'), t('.')], en: 'We open at nine-thirty.' },
      { es: [t('El tren sale a las cinco '), t('menos cuarto', 'connector'), t('.')], en: 'The train leaves at 4:45.' },
      { es: [t('Hoy es '), t('el veinte de mayo', 'article'), t('.')], en: 'Today is May 20th.' },
    ],
  },
};
