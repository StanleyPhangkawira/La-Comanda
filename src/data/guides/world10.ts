import { ShiftVisualGuide, t } from './types';

// World 10 grammar step guides: Steps 48, 49, 51
export const WORLD_10_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  48: {
    title: 'Talking About the Future (Simple Future)',
    badge: '-é, -ás, -á, -emos...',
    serverGreeting:
      'Making big plans for next week or next year? Good news: do NOT chop off -ar/-er/-ir! Just glue the future endings straight onto the whole verb!',
    rules: [
      {
        headline: 'Keep the WHOLE verb + add: -é, -ás, -á, -emos, -éis, -án',
        detail:
          'All -ar, -er, and -ir verbs share this exact same set of endings!',
        transformations: [
          {
            before: [t('hablar'), t('é', 'ending'), t(' · comer'), t('ás', 'ending')],
            after: [t('vivir'), t('á', 'ending'), t(' · viajar'), t('emos', 'ending')],
            english: 'I will speak · you will eat · he will live · we will travel',
          },
        ],
      },
      {
        headline: '7 short stem changers (same endings: -é, -ás, -á...)',
        detail:
          'tener → tendr- · poder → podr- · hacer → har- · poner → pondr- · salir → saldr- · venir → vendr- · decir → dir-.',
        transformations: [
          {
            before: [t('tener → '), t('tendr', 'stem'), t('é'), t(' · hacer → '), t('har', 'stem'), t('emos')],
            english: 'I will have · we will do/make',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Mañana viajar'), t('é', 'ending'), t(' a Madrid.')], en: 'Tomorrow I will travel to Madrid.' },
      { es: [t('Tendr'), t('emos', 'ending'), t(' mesas nuevas el sábado.')], en: 'We will have new tables on Saturday.' },
      { es: [t('¿Qué har'), t('ás', 'ending'), t(' el domingo?')], en: 'What will you do on Sunday?' },
      { es: [t('El tren saldr'), t('á', 'ending'), t(' en diez minutos.')], en: 'The train will leave in ten minutes.' },
    ],
  },

  49: {
    title: 'Warmly Polite Requests ("Would / Could")',
    badge: '-ía, me gustaría, podría',
    serverGreeting:
      'Want your café service to sound super courteous and refined? Swap future endings for "-ía" endings (conditional) to say "I would like..." and "Could you...?"!',
    rules: [
      {
        headline: 'Same base (whole verb or short stem) + add: -ía, -ías, -ía, -íamos, -ían',
        detail:
          '"Me gustaría..." (I would like) and "¿Podría...?" (Could you polite?) are your golden hospitality phrases.',
        transformations: [
          {
            before: [t('gustar'), t('ía', 'ending'), t(' · podr'), t('ía', 'ending')],
            after: [t('tendr'), t('íamos', 'ending'), t(' · viajar'), t('ían', 'ending')],
            english: 'would like · could · we would have · they would travel',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Me '), t('gustar', 'stem'), t('ía', 'ending'), t(' una mesa junto a la ventana.')], en: 'I would like a table by the window.' },
      { es: [t('¿'), t('Podr', 'stem'), t('ía', 'ending'), t(' traer la cuenta, por favor?')], en: 'Could you bring the bill, please?' },
      { es: [t('¿'), t('Podr', 'stem'), t('ías', 'ending'), t(' ayudarme con la silla?')], en: 'Could you help me with the chair? (casual)' },
      { es: [t('Yo '), t('preferir', 'stem'), t('ía', 'ending'), t(' el té sin azúcar.')], en: 'I would prefer the tea without sugar.' },
    ],
  },

  51: {
    title: 'Muy vs. Mucho, "Mine" & "With Me"',
    badge: 'muy/mucho, mío, conmigo',
    serverGreeting:
      'Let’s polish three everyday details people mix up! Remember when to use "muy" vs. "mucho", how to say "mine/yours", and the special words for "with me / with you"!',
    rules: [
      {
        headline: '"muy" (invariable) + describing word · "mucho/a/os/as" + noun or after a verb',
        detail:
          'Say "muy caliente" (very hot), "mucho frío" (a lot of cold), or "trabajo mucho" (I work a lot).',
        transformations: [
          {
            before: [t('muy', 'connector'), t(' rico (before adj.)')],
            after: [t('much'), t('a', 'ending'), t(' hambre (before noun)')],
            english: 'very tasty · very hungry ("a lot of hunger")',
          },
        ],
      },
      {
        headline: 'Mine/Yours: mío/a · tuyo/a · suyo/a · Special: conmigo / contigo',
        detail:
          'Never say "con mí" or "con tú"! Always snap them into conmigo (with me) and contigo (with you).',
        transformations: [
          {
            before: [t('conmigo', 'pronoun'), t(' (with me) · '), t('contigo', 'pronoun'), t(' (with you)')],
            after: [t('Ese vaso es '), t('mío', 'pronoun'), t(' / '), t('tuyo', 'pronoun'), t('.')],
            english: 'with me · with you · mine / yours',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Hoy hace '), t('mucho', 'article'), t(' calor aquí.')], en: 'Today it is very hot here.' },
      { es: [t('Esta sopa está '), t('muy', 'connector'), t(' caliente.')], en: 'This soup is very hot.' },
      { es: [t('¿Quieres tomar café '), t('conmigo', 'pronoun'), t('?')], en: 'Do you want to have coffee with me?' },
      { es: [t('¿Esa taza es '), t('tuya', 'pronoun'), t(' o '), t('mía', 'pronoun'), t('?')], en: 'Is that cup yours or mine?' },
    ],
  },
};
