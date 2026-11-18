import { ShiftVisualGuide, t } from './types';

// World 12 (Connected A2 Fluency) introduces 0 brand-new step numbers;
// its shifts synthesize all A2 skills, Mini-Notes, and Boss capstone challenges.
export const WORLD_12_STEP_GUIDES: Record<number, ShiftVisualGuide> = {};

export const WORLD_12_CAPSTONE_GUIDE: ShiftVisualGuide = {
  title: 'Connected A2 Fluency Capstone',
  badge: 'Full A2 Synthesis',
  serverGreeting:
    'Welcome to the Grand Café Finale! Today’s tables blend every tense, pronoun, connector, and everyday expression from Worlds 1–11 into smooth, natural Spanish.',
  rules: [
    {
      headline: 'Spot time markers first: ayer (past) · ahora (present) · mañana (future)',
      detail:
        'Check who is speaking, whether the tone is casual (tú) or polite (usted), and match pronouns cleanly across clauses.',
      transformations: [
        {
          before: [t('Aunque', 'connector'), t(' ayer llov'), t('ió', 'ending'), t(',')],
          after: [t('hoy '), t('se lo ', 'pronoun'), t('traer'), t('é', 'ending'), t(' con mucho gusto.')],
          english: 'Even though it rained yesterday, today I will bring it to you gladly.',
        },
      ],
    },
  ],
  menuExamples: [
    { es: [t('Me '), t('gustar', 'stem'), t('ía', 'ending'), t(' reservar una mesa para las ocho.')], en: 'I would like to reserve a table for eight.' },
    { es: [t('Acabo de ', 'stem'), t('preparar el café '), t('que', 'connector'), t(' pediste.')], en: 'I just prepared the coffee that you ordered.' },
    { es: [t('No ', 'connector'), t('se lo ', 'pronoun'), t('digas todavía, por favor.')], en: 'Do not tell them yet, please.' },
    { es: [t('Como hacía calor, '), t('pedimos', 'stem'), t(' agua fría.')], en: 'Since it was hot, we ordered cold water.' },
  ],
};
