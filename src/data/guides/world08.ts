import { ShiftVisualGuide, t } from './types';

// World 8 grammar step guides: Steps 24, 25, 26, 27, 28, 47
export const WORLD_08_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  24: {
    title: 'Yesterday’s -ar Actions (Regular Past)',
    badge: '-é, -aste, -ó...',
    serverGreeting:
      'Time to look back at yesterday’s shift! For completed -ar actions in the past (preterite), swap -ar for our crisp past endings—watch the accent marks on yo (-é) and él/ella (-ó)!',
    rules: [
      {
        headline: 'Drop -ar and add: -é, -aste, -ó, -amos, -asteis, -aron',
        detail:
          'Tip: "nosotros -amos" looks the same as today—look for time words like "ayer" (yesterday) or "anoche" (last night)!',
        transformations: [
          {
            before: [t('trabaj', 'stem'), t('ar', 'ending')],
            after: [t('yo trabaj'), t('é', 'ending'), t(' · tú trabaj'), t('aste', 'ending'), t(' · él trabaj'), t('ó', 'ending')],
            english: 'I worked · you worked · he worked',
          },
          {
            before: [t('compr', 'stem'), t('ar', 'ending')],
            after: [t('nosotros compr'), t('amos', 'ending'), t(' · ellos compr'), t('aron', 'ending')],
            english: 'we bought · they bought',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Ayer trabaj'), t('é', 'ending'), t(' en la cocina.')], en: 'Yesterday I worked in the kitchen.' },
      { es: [t('Ella compr'), t('ó', 'ending'), t(' dos billetes.')], en: 'She bought two tickets.' },
      { es: [t('¿Limpi'), t('aste', 'ending'), t(' la mesa cuatro?')], en: 'Did you clean table four?' },
      { es: [t('Ellos pag'), t('aron', 'ending'), t(' la cuenta.')], en: 'They paid the bill.' },
    ],
  },

  25: {
    title: 'Yesterday’s -er & -ir Actions (Regular Past)',
    badge: '-í, -iste, -ió...',
    serverGreeting:
      'Just like present tense, -er and -ir verbs share the exact same endings for finished past actions (preterite)—this time even "nosotros" (-imos) matches for both!',
    rules: [
      {
        headline: 'Drop -er / -ir and add: -í, -iste, -ió, -imos, -isteis, -ieron',
        detail:
          'Watch the accent marks on yo (-í) and él/ella (-ió).',
        transformations: [
          {
            before: [t('com', 'stem'), t('er', 'ending')],
            after: [t('com'), t('í', 'ending'), t(' · com'), t('iste', 'ending'), t(' · com'), t('ió', 'ending'), t(' · com'), t('imos', 'ending'), t(' · com'), t('ieron', 'ending')],
            english: 'ate (I / you / he / we / they)',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Ayer com'), t('imos', 'ending'), t(' en el restaurante.')], en: 'Yesterday we ate at the restaurant.' },
      { es: [t('Él escrib'), t('ió', 'ending'), t(' un correo largo.')], en: 'He wrote a long email.' },
      { es: [t('¿Beb'), t('iste', 'ending'), t(' el zumo de naranja?')], en: 'Did you drink the orange juice?' },
      { es: [t('Ellas sal'), t('ieron', 'ending'), t(' de casa a las ocho.')], en: 'They left home at eight.' },
    ],
  },

  26: {
    title: 'Big Irregulars of Yesterday (fui, tuve, hice...)',
    badge: 'fui, tuve, hice...',
    serverGreeting:
      'Our favorite everyday verbs change their core stem in the finished past (preterite) and skip accent marks! Plus, IR ("go") and SER ("be") share the exact same past words!',
    rules: [
      {
        headline: 'IR & SER share: fui, fuiste, fue, fuimos, fuisteis, fueron',
        detail:
          'Check the context: "Fui al cine" = I went to the movies; "Fue un buen día" = It was a good day.',
        transformations: [
          {
            before: [t('ir / ser')],
            after: [t('fui · fuiste · fue · fuimos · fueron', 'stem')],
            english: 'went / was / were',
          },
        ],
      },
      {
        headline: 'Strong-stem group (-e, -iste, -o, -imos, -ieron — NO accents)',
        detail:
          'tener → tuv- · estar → estuv- · hacer → hic- (él hizo) · poder → pud- · poner → pus- · venir → vin- · decir → dij- (ellos dijeron).',
        transformations: [
          {
            before: [t('tener → '), t('tuv', 'stem'), t('e'), t(' · hacer → '), t('hic', 'stem'), t('e / '), t('hizo', 'stem')],
            after: [t('venir → '), t('vin', 'stem'), t('e'), t(' · poder → '), t('pud', 'stem'), t('e')],
            english: 'had · did/made · came · could',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Anoche '), t('fui', 'stem'), t(' al concierto.')], en: 'Last night I went to the concert.' },
      { es: [t('Ella '), t('hizo', 'stem'), t(' un pastel delicioso.')], en: 'She made a delicious cake.' },
      { es: [t('Nosotros '), t('tuvimos', 'stem'), t(' mucho trabajo.')], en: 'We had a lot of work.' },
      { es: [t('No '), t('pude', 'stem'), t(' abrir la puerta.')], en: 'I could not open the door.' },
    ],
  },

  27: {
    title: '"Have Done" Today (Present Perfect)',
    badge: 'he, has, ha + -ado/-ido',
    serverGreeting:
      'To talk about what someone "has done" today, this week, or "already" (ya), pair the helper word HABER with the "-ed" form (-ado or -ido)!',
    rules: [
      {
        headline: 'Helper: he, has, ha, hemos, habéis, han + verb (-ado / -ido)',
        detail:
          'Use -ado for -ar verbs and -ido for -er/-ir verbs. The -ado/-ido part ALWAYS stays -o (invariable)!',
        transformations: [
          {
            before: [t('he · has · ha · hemos · han', 'stem'), t(' + '), t('tom'), t('ado', 'ending')],
            after: [t('he · has · ha · hemos · han', 'stem'), t(' + '), t('com'), t('ido', 'ending')],
            english: 'have taken / have eaten',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Hoy '), t('he ', 'stem'), t('descans'), t('ado', 'ending'), t(' mucho.')], en: 'Today I have rested a lot.' },
      { es: [t('¿Ya '), t('has ', 'stem'), t('tom'), t('ado', 'ending'), t(' café?')], en: 'Have you had coffee yet?' },
      { es: [t('Todavía no '), t('ha ', 'stem'), t('lleg'), t('ado', 'ending'), t(' el tren.')], en: 'The train still has not arrived.' },
      { es: [t('Hemos ', 'stem'), t('viv'), t('ido', 'ending'), t(' aquí cinco años.')], en: 'We have lived here five years.' },
    ],
  },

  28: {
    title: 'Rule-Breaker "-ed" Forms (Irregular Participles)',
    badge: 'hecho, visto, puesto',
    serverGreeting:
      'Watch out for a few rule-breaking "-ed" forms after he/has/ha (and when used as describing words like "broken" or "open")!',
    rules: [
      {
        headline: '7 everyday irregular participles to memorize',
        detail:
          'These do NOT use -ado or -ido—use these special forms instead:',
        transformations: [
          {
            before: [t('hacer → '), t('hecho', 'stem'), t(' · ver → '), t('visto', 'stem'), t(' · decir → '), t('dicho', 'stem')],
            after: [t('poner → '), t('puesto', 'stem'), t(' · abrir → '), t('abierto', 'stem'), t(' · escribir → '), t('escrito', 'stem')],
            english: 'done · seen · said · put · opened · written (also volver → vuelto)',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Ya he '), t('escrito', 'stem'), t(' la respuesta.')], en: 'I have already written the answer.' },
      { es: [t('¿Has '), t('visto', 'stem'), t(' esa película nueva?')], en: 'Have you seen that new movie?' },
      { es: [t('Hemos '), t('hecho', 'stem'), t(' sopa casera hoy.')], en: 'We have made homemade soup today.' },
      { es: [t('El vaso está '), t('roto', 'stem'), t('.')], en: 'The glass is broken.' },
    ],
  },

  47: {
    title: 'Spelling Tweaks & "Sandal" Past Verbs',
    badge: '-qué/-gué/-cé & i→y',
    serverGreeting:
      'In the finished past (preterite), a few verbs adjust their spelling to keep the right sound—just in the "yo" form or the bottom row (he/she & they, shaped like a sandal)!',
    rules: [
      {
        headline: '"Yo" only: -car → -qué · -gar → -gué · -zar → -cé',
        detail:
          'busqué (I looked for), llegué (I arrived), empecé (I started). All other forms stay normal (buscaste, buscó)!',
        transformations: [
          {
            before: [t('bus'), t('car', 'ending'), t(' → yo bus'), t('qué', 'ending')],
            after: [t('lle'), t('gar', 'ending'), t(' → yo lle'), t('gué', 'ending')],
            english: 'keeps the hard sound before -é',
          },
        ],
      },
      {
        headline: 'Bottom row ONLY (él/ella & ellos): i → y (leyó) & Sandal e→i / o→u (pidió, durmió)',
        detail:
          'leer/oír/creer swap i→y (leyó, leyeron). Pedir/preferir swap e→i (pidió/pidieron) and dormir swaps o→u (durmió/durmieron) ONLY in he/she & they!',
        transformations: [
          {
            before: [t('yo ped'), t('í', 'ending'), t(' (normal)')],
            after: [t('él p'), t('i', 'stem'), t('di'), t('ó', 'ending'), t(' · ellos d'), t('u', 'stem'), t('rm'), t('ieron', 'ending')],
            english: 'I ordered · he ordered · they slept',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Ayer lle'), t('gué', 'ending'), t(' temprano al café.')], en: 'Yesterday I arrived early at the café.' },
      { es: [t('Empe'), t('cé', 'ending'), t(' a preparar los pasteles.')], en: 'I started preparing the cakes.' },
      { es: [t('El invitado p'), t('i', 'stem'), t('di'), t('ó', 'ending'), t(' un cortado.')], en: 'The guest ordered a cortado.' },
      { es: [t('Ella le'), t('yó', 'ending'), t(' toda la carta.')], en: 'She read the whole menu.' },
    ],
  },
};
