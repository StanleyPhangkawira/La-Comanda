import { ShiftVisualGuide, t } from './types';

// World 2 grammar step guides: Steps 4, 6, 7, 33, 40, 43
export const WORLD_02_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  4: {
    title: 'Who Is Talking? (Subject Pronouns)',
    badge: 'yo, tú, él...',
    serverGreeting:
      'Before we take orders, let’s match who is speaking or acting (subject pronouns) so every guest and staff member gets addressed properly!',
    rules: [
      {
        headline: 'One person (singular): yo, tú, usted, él, ella',
        detail:
          'Use "tú" with friends/family (informal you) and "usted" with guests you want to show extra respect to (formal you).',
        transformations: [
          {
            before: [t('yo', 'pronoun'), t(' (I)  ·  '), t('tú', 'pronoun'), t(' (you, casual)')],
            after: [t('usted', 'pronoun'), t(' (you, polite)')],
            english: 'casual vs. polite "you"',
          },
        ],
      },
      {
        headline: 'Groups (plural): nosotros/as, vosotros/as, ellos/ellas, ustedes',
        detail:
          'Any mixed group with even one male uses -os (nosotros, ellos); an all-female group uses -as (nosotras, ellas).',
        transformations: [
          {
            before: [t('nosotr', 'stem'), t('os', 'ending'), t(' (we mixed)')],
            after: [t('nosotr', 'stem'), t('as', 'ending'), t(' (we, all female)')],
            english: 'matching group gender',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Yo', 'pronoun'), t(' trabajo en el café.')], en: 'I work at the café.' },
      { es: [t('¿Cómo está '), t('usted', 'pronoun'), t(' hoy?')], en: 'How are you today? (polite)' },
      { es: [t('Nosotras', 'pronoun'), t(' queremos dos tés.')], en: 'We (all women) want two teas.' },
      { es: [t('Ellos', 'pronoun'), t(' piden la cuenta.')], en: 'They ask for the bill.' },
    ],
  },

  6: {
    title: 'Who & What Something Is (Ser)',
    badge: 'soy, eres, es...',
    serverGreeting:
      'Spanish has two words for "to be"! Use SER when talking about who someone is, their job, where they are from, or what something is always like.',
    rules: [
      {
        headline: 'The 6 forms of SER (identity, jobs, origin, permanent traits)',
        detail:
          'Think: Name, Job, Home country, Material, or Normal personality → use SER.',
        transformations: [
          {
            before: [t('yo ', 'pronoun'), t('soy', 'stem'), t(' · tú ', 'pronoun'), t('eres', 'stem'), t(' · él/ella ', 'pronoun'), t('es', 'stem')],
            after: [t('nosotros ', 'pronoun'), t('somos', 'stem'), t(' · ellos ', 'pronoun'), t('son', 'stem')],
            english: 'I am · you are · he/she is · we are · they are',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Yo '), t('soy', 'stem'), t(' camarero aquí.')], en: 'I am a waiter here.' },
      { es: [t('Mi hermana '), t('es', 'stem'), t(' médica.')], en: 'My sister is a doctor.' },
      { es: [t('Nosotros '), t('somos', 'stem'), t(' de Madrid.')], en: 'We are from Madrid.' },
      { es: [t('Los pasteles '), t('son', 'stem'), t(' caseros.')], en: 'The cakes are homemade.' },
    ],
  },

  7: {
    title: 'Where & How Right Now (Estar)',
    badge: 'estoy, está...',
    serverGreeting:
      'Our second "to be" verb is ESTAR! Use ESTAR for where someone or something is located right now, or how it feels at the moment (hot, cold, tired, open).',
    rules: [
      {
        headline: 'The 6 forms of ESTAR (location + temporary feelings or states)',
        detail:
          'Notice the accent marks on estás, está, estáis, and están!',
        transformations: [
          {
            before: [t('est', 'stem'), t('oy', 'ending'), t(' · est'), t('ás', 'ending'), t(' · est'), t('á', 'ending')],
            after: [t('est', 'stem'), t('amos', 'ending'), t(' · est'), t('án', 'ending')],
            english: 'I am · you are · he/she/it is · we are · they are',
          },
        ],
      },
      {
        headline: 'Quick check: SER (who/what it is) vs. ESTAR (where/how right now)',
        detail:
          'Soup is normally good (es buena), or it is hot right now (está caliente).',
        transformations: [
          {
            before: [t('La mesa '), t('está', 'stem'), t(' limpia.')],
            english: 'The table is clean (right now — state).',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('El café '), t('está', 'stem'), t(' muy caliente.')], en: 'The coffee is very hot.' },
      { es: [t('Nosotros '), t('estamos', 'stem'), t(' en el salón.')], en: 'We are in the living room.' },
      { es: [t('¿Cómo '), t('estás', 'stem'), t(' hoy?')], en: 'How are you today?' },
      { es: [t('Las ventanas '), t('están', 'stem'), t(' abiertas.')], en: 'The windows are open.' },
    ],
  },

  33: {
    title: 'My, Your, His, Our (Possessive Adjectives)',
    badge: 'mi, tu, su, nuestro',
    serverGreeting:
      'Showing who owns something is easy! Just match the word to whether the OWNED thing is one (singular) or more than one (plural)!',
    rules: [
      {
        headline: 'mi/mis (my) · tu/tus (your) · su/sus (his/her/their/your polite)',
        detail:
          'These only change for 1 vs. 2+ items—they do NOT change for masculine/feminine!',
        transformations: [
          {
            before: [t('mi ', 'article'), t('hermana · '), t('tu ', 'article'), t('plato')],
            after: [t('mis ', 'article'), t('hermanas · '), t('tus ', 'article'), t('platos')],
            english: 'my sister / your plate → my sisters / your plates',
          },
        ],
      },
      {
        headline: 'nuestro / nuestra / nuestros / nuestras ("our") matches BOTH gender & count!',
        detail:
          'Unlike mi/tu/su, "our" has all 4 endings (-o, -a, -os, -as).',
        transformations: [
          {
            before: [t('nuestr'), t('a', 'ending'), t(' casa')],
            after: [t('nuestr'), t('os', 'ending'), t(' amigos')],
            english: 'our house · our friends',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Mi ', 'article'), t('café está caliente.')], en: 'My coffee is hot.' },
      { es: [t('¿Dónde están '), t('tus ', 'article'), t('llaves?')], en: 'Where are your keys?' },
      { es: [t('Su ', 'article'), t('oficina está cerca.')], en: 'Her/His office is nearby.' },
      { es: [t('Nuestra ', 'article'), t('mesa está lista.')], en: 'Our table is ready.' },
    ],
  },

  40: {
    title: 'Reading & Completing Mini-Notes',
    badge: 'A2 Short Messages',
    serverGreeting:
      'Guests sometimes leave 2–3 sentence notes on napkins or emails! Read the whole message first so every blank matches the same person, timeframe, and topic.',
    rules: [
      {
        headline: 'Check 3 clues before filling each blank: Who · When · What',
        detail:
          'Look for time markers (ayer, hoy, mañana), who is talking (yo, nosotros), and earlier naming words (el café → lo).',
        transformations: [
          {
            before: [t('¡Hola! '), t('Ayer', 'connector'), t(' compr'), t('é', 'ending'), t(' dos entradas.')],
            after: [t('¿Quieres ir '), t('conmigo', 'pronoun'), t(' el sábado?')],
            english: 'Match past ("ayer") + person ("conmigo") across sentences.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Hoy '), t('hace sol', 'stem'), t('; '), t('por eso', 'connector'), t(' vamos al parque.')], en: 'Today it is sunny; so we go to the park.' },
      { es: [t('¿El regalo? Ya '), t('se lo ', 'pronoun'), t('di a mi madre.')], en: 'The gift? I already gave it to my mother.' },
      { es: [t('Cuando lleg'), t('ué', 'ending'), t(', todos '), t('estaban', 'stem'), t(' aquí.')], en: 'When I arrived, everyone was here.' },
      { es: [t('No te preocupes; '), t('lo', 'pronoun'), t(' haremos mañana.')], en: 'Do not worry; we will do it tomorrow.' },
    ],
  },

  43: {
    title: 'Asking Questions & Accent Marks (Interrogatives)',
    badge: 'qué, quién, dónde...',
    serverGreeting:
      'Need to ask a guest where they’re from, what they want, or why? Every Spanish question word gets a written accent mark—and you put "¿" at the start too!',
    rules: [
      {
        headline: 'Question words ALWAYS carry a written accent mark',
        detail:
          'qué (what), quién (who), dónde (where), adónde (where to), de dónde (from where), cuándo (when), cuánto (how much/many), cuál (which), cómo (how), por qué (why).',
        transformations: [
          {
            before: [t('¿Por ', 'connector'), t('qué', 'stem'), t(' estudias?')],
            after: [t('Porque', 'connector'), t(' me gusta. (no accent in answer!)')],
            english: 'Why? (por qué — 2 words + accent) vs. Because (porque — 1 word)',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('¿'), t('Qué', 'stem'), t(' desea tomar usted?')], en: 'What would you like to drink?' },
      { es: [t('¿'), t('Dónde', 'stem'), t(' está el baño, por favor?')], en: 'Where is the bathroom, please?' },
      { es: [t('¿'), t('Cuánto', 'stem'), t(' cuesta el menú del día?')], en: 'How much does the daily menu cost?' },
      { es: [t('¿'), t('Adónde', 'stem'), t(' vas en autobús?')], en: 'Where are you going by bus?' },
    ],
  },
};
