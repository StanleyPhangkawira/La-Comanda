import { getActiveCourseId } from '../courses/activeCourse';
import { getCourseVocabCatalog } from '../courses/courseRegistry';
import { ESTAR_CONJUGATION, SER_CONJUGATION } from '../data/lexicon';
import { ALL_VERBS, VOCAB_BY_ID } from '../data/vocabCatalog';
import { StepDefinition, VerbEntry, VocabItem } from '../types/game';
import {
  getConditionalConjugation,
  getFutureConjugation,
} from './spanishHelpers';
import {
  getAffirmativeTuCommand,
  getNegativeTuCommand,
  getUstedCommand,
} from './spanishCommands';

export interface SituationalVerbPill {
  situation: string;
  form: string;
}

export interface SituationalVerbCardData {
  id: string;
  infinitive: string;
  english: string;
  pills: SituationalVerbPill[];
  usageCue: string;
}

const VERB_BY_ID: Map<string, VerbEntry> = new Map(
  ALL_VERBS.map((v) => [v.id, v])
);

const VERB_BY_HEADWORD: Map<string, VerbEntry> = new Map(
  ALL_VERBS.map((v) => [v.infinitive.toLowerCase(), v])
);

function findVerbEntry(item: VocabItem): VerbEntry | undefined {
  const byId = VERB_BY_ID.get(item.id);
  if (byId) return byId;
  const cleanHead = item.headword.replace(/se$/i, '').toLowerCase();
  return VERB_BY_HEADWORD.get(item.headword.toLowerCase()) || VERB_BY_HEADWORD.get(cleanHead);
}

function getPresentBootCue(verb: VerbEntry): string {
  switch (verb.type) {
    case 'stem_e_ie':
      return 'e → ie when stressed (not nosotros)';
    case 'stem_o_ue':
      return 'o → ue when stressed (not nosotros)';
    case 'stem_e_i':
      return 'e → i when stressed (not nosotros)';
    case 'stem_u_ue':
      return 'u → ue when stressed (not nosotros)';
    case 'irregular':
      return 'Irregular speaker stems (memorize Yo)';
    default:
      return 'Ending changes to match who speaks';
  }
}

function buildSpecialCatalogVerbCard(
  item: VocabItem,
  step: StepDefinition | null
): SituationalVerbCardData | null {
  const stepNum = step?.stepNumber ?? null;
  const hw = item.headword.toLowerCase();

  if (hw === 'ser') {
    if (stepNum === 29 || stepNum === 30) {
      return {
        id: item.id,
        infinitive: 'ser',
        english: item.english,
        pills: [
          { situation: 'Used to (Yo)', form: 'era' },
          { situation: 'They were', form: 'eran' },
          { situation: 'Event (Past)', form: 'fue' },
        ],
        usageCue: 'Ongoing background trait vs. finished event',
      };
    }
    return {
      id: item.id,
      infinitive: 'ser',
      english: item.english,
      pills: [
        { situation: 'Yo (I)', form: SER_CONJUGATION['yo'] },
        { situation: 'Tú (You)', form: SER_CONJUGATION['tú'] },
        { situation: 'Él / Ella', form: SER_CONJUGATION['él/ella/ud.'] },
      ],
      usageCue: 'Identity, origin, jobs & permanent traits',
    };
  }

  if (hw === 'estar') {
    if (stepNum === 22) {
      return {
        id: item.id,
        infinitive: 'estar + -ando/-iendo',
        english: 'to be doing (right now)',
        pills: [
          { situation: 'Yo', form: 'estoy comiendo' },
          { situation: 'Tú', form: 'estás hablando' },
          { situation: 'Nosotros', form: 'estamos yendo' },
        ],
        usageCue: 'Pair estar with -ando (-ar) or -iendo (-er/-ir)',
      };
    }
    return {
      id: item.id,
      infinitive: 'estar',
      english: item.english,
      pills: [
        { situation: 'Yo (I)', form: ESTAR_CONJUGATION['yo'] },
        { situation: 'Tú (You)', form: ESTAR_CONJUGATION['tú'] },
        { situation: 'Él / Ella', form: ESTAR_CONJUGATION['él/ella/ud.'] },
      ],
      usageCue: 'Where someone is, moods & temp states',
    };
  }

  if (hw === 'hay') {
    return {
      id: item.id,
      infinitive: 'hay',
      english: item.english,
      pills: [
        { situation: '1 item', form: 'Hay un menú' },
        { situation: '2+ items', form: 'Hay dos mesas' },
      ],
      usageCue: 'One invariable form for singular and plural',
    };
  }

  if (hw === 'gustar' || hw === 'encantar' || hw === 'doler' || hw === 'interesar') {
    const sg = hw === 'gustar' ? 'gusta' : hw === 'encantar' ? 'encanta' : hw === 'interesar' ? 'interesa' : 'duele';
    const pl = hw === 'gustar' ? 'gustan' : hw === 'encantar' ? 'encantan' : hw === 'interesar' ? 'interesan' : 'duelen';
    const sgSample = hw === 'doler' ? 'me duele la cabeza' : `me ${sg} el té`;
    const plSample = hw === 'doler' ? 'me duelen los pies' : `me ${pl} los cafés`;
    const thirdSample = hw === 'doler' ? 'le duele...' : `le ${sg} / nos ${pl}`;
    return {
      id: item.id,
      infinitive: item.headword,
      english: item.english,
      pills: [
        { situation: '1 thing', form: sgSample },
        { situation: '2+ things', form: plSample },
        { situation: 'Other person', form: thirdSample },
      ],
      usageCue: 'Ending agrees with the thing, pronoun with person',
    };
  }

  if (hw === 'saber') {
    return {
      id: item.id,
      infinitive: 'saber',
      english: item.english,
      pills: [
        { situation: 'Yo (I)', form: 'sé' },
        { situation: 'Tú (You)', form: 'sabes' },
        { situation: 'Use', form: 'facts / how to' },
      ],
      usageCue: 'Irregular Yo "sé" — facts, info & skills (+ inf.)',
    };
  }

  if (hw === 'conocer') {
    return {
      id: item.id,
      infinitive: 'conocer',
      english: item.english,
      pills: [
        { situation: 'Yo (I)', form: 'conozco' },
        { situation: 'Tú (You)', form: 'conoces' },
        { situation: 'Use', form: 'people / places' },
      ],
      usageCue: 'Irregular Yo "-zco" — familiarity with people or spots',
    };
  }

  if (hw === 'levantarse' || hw === 'lavarse' || hw === 'sentarse') {
    const yo = hw === 'levantarse' ? 'me levanto' : hw === 'lavarse' ? 'me lavo' : 'me siento';
    const tu = hw === 'levantarse' ? 'te levantas' : hw === 'lavarse' ? 'te lavas' : 'te sientas';
    const el = hw === 'levantarse' ? 'se levanta' : hw === 'lavarse' ? 'se lava' : 'se sienta';
    return {
      id: item.id,
      infinitive: item.headword,
      english: item.english,
      pills: [
        { situation: 'Yo (I)', form: yo },
        { situation: 'Tú (You)', form: tu },
        { situation: 'Él / Ella', form: el },
      ],
      usageCue: 'Pronoun (me/te/se) goes before the action to show "self"',
    };
  }

  return null;
}

export function buildSituationalVerbCard(
  item: VocabItem,
  step: StepDefinition | null = null
): SituationalVerbCardData {
  const activeCourse = getActiveCourseId();
  if (activeCourse !== 'es') {
    const extraForms = (item.forms || []).filter(
      (f) => f && f.toLowerCase() !== item.headword.toLowerCase()
    );
    const pills: SituationalVerbPill[] = [{ situation: 'Base', form: item.headword }];
    if (extraForms[0]) {
      pills.push({ situation: activeCourse === 'ja' ? 'Reading' : 'Form', form: extraForms[0] });
    }
    if (item.exampleEs) {
      pills.push({ situation: 'Example', form: item.exampleEs });
    }
    return {
      id: item.id,
      infinitive: item.headword,
      english: item.english,
      pills: pills.slice(0, 3),
      usageCue: item.exampleEn || item.partOfSpeechLabel || item.english,
    };
  }

  const special = buildSpecialCatalogVerbCard(item, step);
  if (special) return special;

  const verb = findVerbEntry(item);
  if (!verb) {
    return {
      id: item.id,
      infinitive: item.headword,
      english: item.english,
      pills: [
        { situation: 'Base', form: item.headword },
        { situation: 'Example', form: item.exampleEs },
      ],
      usageCue: item.exampleEn,
    };
  }

  if (verb.impersonal3sgOnly) {
    return {
      id: item.id,
      infinitive: item.headword,
      english: item.english,
      pills: [
        { situation: 'Now', form: verb.present['él/ella/ud.'] },
        { situation: 'Yesterday', form: verb.preterite['él/ella/ud.'] },
        { situation: 'Background', form: verb.imperfect['él/ella/ud.'] },
      ],
      usageCue: 'Weather verb — always uses 3rd-person singular',
    };
  }

  const stepNum = step?.stepNumber ?? null;

  // Reflexive verbs (ducharse, acostarse, vestirse, llamarse)
  if (verb.isReflexive || stepNum === 16) {
    const yoPrefix = verb.isReflexive ? 'me ' : '';
    const tuPrefix = verb.isReflexive ? 'te ' : '';
    const nosPrefix = verb.isReflexive ? 'nos ' : '';
    if (stepNum === 24 || stepNum === 25 || stepNum === 26 || stepNum === 47) {
      return {
        id: item.id,
        infinitive: item.headword,
        english: item.english,
        pills: [
          { situation: 'Ayer (Yo)', form: `${yoPrefix}${verb.preterite['yo']}` },
          { situation: 'Tú', form: `${tuPrefix}${verb.preterite['tú']}` },
          { situation: 'Él / Ella', form: `${verb.isReflexive ? 'se ' : ''}${verb.preterite['él/ella/ud.']}` },
        ],
        usageCue: 'Completed past action — keep pronoun before verb',
      };
    }
    return {
      id: item.id,
      infinitive: item.headword,
      english: item.english,
      pills: [
        { situation: 'Yo', form: `${yoPrefix}${verb.present['yo']}` },
        { situation: 'Tú', form: `${tuPrefix}${verb.present['tú']}` },
        { situation: 'Nosotros', form: `${nosPrefix}${verb.present['nosotros']}` },
      ],
      usageCue: verb.isReflexive
        ? 'Pronoun (me/te/nos) matches speaker; action reflects back'
        : 'Present forms shift ending by speaker',
    };
  }

  // Stem-changing spotlight (Steps 11, 12, 46): contrast stressed singular vs. nosotros
  if (
    (stepNum === 11 || stepNum === 12 || stepNum === 46) ||
    (stepNum === null &&
      (verb.type === 'stem_e_ie' ||
        verb.type === 'stem_o_ue' ||
        verb.type === 'stem_e_i' ||
        verb.type === 'stem_u_ue'))
  ) {
    return {
      id: item.id,
      infinitive: item.headword,
      english: item.english,
      pills: [
        { situation: 'Yo (I)', form: verb.present['yo'] },
        { situation: 'Él / Ella', form: verb.present['él/ella/ud.'] },
        { situation: 'Nosotros', form: verb.present['nosotros'] },
      ],
      usageCue: getPresentBootCue(verb),
    };
  }

  // Immediate future (Step 23)
  if (stepNum === 23) {
    return {
      id: item.id,
      infinitive: verb.infinitive,
      english: item.english,
      pills: [
        { situation: 'Yo', form: `voy a ${verb.infinitive}` },
        { situation: 'Tú', form: `vas a ${verb.infinitive}` },
        { situation: 'Nosotros', form: `vamos a ${verb.infinitive}` },
      ],
      usageCue: 'Conjugate ir + a + infinitive for near plans',
    };
  }

  // Present continuous (Step 22)
  if (stepNum === 22) {
    return {
      id: item.id,
      infinitive: verb.infinitive,
      english: item.english,
      pills: [
        { situation: 'Yo (now)', form: `estoy ${verb.gerund}` },
        { situation: 'Él / Ella', form: `está ${verb.gerund}` },
      ],
      usageCue: 'Use estar + gerund (-ando / -iendo) for right now',
    };
  }

  // Preterite (Steps 24, 25, 26, 47)
  if (stepNum === 24 || stepNum === 25 || stepNum === 26 || stepNum === 47) {
    let cue = 'Finished past action — ending marks past + speaker';
    if (verb.preteriteRule === 'car_gar_zar') {
      cue = 'Yo changes -c/-g/-z → -qué/-gué/-cé to keep sound';
    } else if (verb.preteriteRule === 'i_to_y') {
      cue = '3rd person shifts i → y between vowels';
    } else if (verb.preteriteRule === 'sandal_e_i' || verb.preteriteRule === 'sandal_o_u') {
      cue = 'Sandal shift in 3rd person only (Él / Ellos)';
    } else if (verb.type === 'irregular') {
      cue = 'Strong irregular past stem (no accent marks)';
    }
    return {
      id: item.id,
      infinitive: verb.infinitive,
      english: item.english,
      pills: [
        { situation: 'Ayer (Yo)', form: verb.preterite['yo'] },
        { situation: 'Él / Ella', form: verb.preterite['él/ella/ud.'] },
        { situation: 'Ellos', form: verb.preterite['ellos/ellas/uds.'] },
      ],
      usageCue: cue,
    };
  }

  // Present Perfect / Participles (Steps 27, 28)
  if (stepNum === 27 || stepNum === 28) {
    return {
      id: item.id,
      infinitive: verb.infinitive,
      english: item.english,
      pills: [
        { situation: 'Yo', form: `he ${verb.participle}` },
        { situation: 'Tú', form: `has ${verb.participle}` },
        { situation: 'Nosotros', form: `hemos ${verb.participle}` },
      ],
      usageCue: verb.isIrregularParticiple
        ? `Irregular participle "${verb.participle}" stays fixed`
        : `Haber changes for speaker; "-${verb.participle.slice(-3)}" stays fixed`,
    };
  }

  // Imperfect / Preterite vs Imperfect (Steps 29, 30)
  if (stepNum === 29 || stepNum === 30) {
    return {
      id: item.id,
      infinitive: verb.infinitive,
      english: item.english,
      pills: [
        { situation: 'Used to (Yo)', form: verb.imperfect['yo'] },
        { situation: 'We used to', form: verb.imperfect['nosotros'] },
        { situation: 'Event (Yo)', form: verb.preterite['yo'] },
      ],
      usageCue:
        stepNum === 30
          ? 'Imperfect (-aba/-ía) for scene; Preterite for sudden event'
          : 'Ongoing past habits, age & background states',
    };
  }

  // Commands (Steps 36, 50)
  if (stepNum === 36 || stepNum === 50) {
    const posTu = getAffirmativeTuCommand(verb);
    const negTu = getNegativeTuCommand(verb);
    const ustedCmd = getUstedCommand(verb);

    return {
      id: item.id,
      infinitive: verb.infinitive,
      english: item.english,
      pills: [
        { situation: 'Tú (+)', form: posTu },
        { situation: 'Usted', form: ustedCmd },
        { situation: 'No (−)', form: negTu },
      ],
      usageCue: 'Polite & negative commands swap -ar↔e and -er/-ir↔a',
    };
  }

  // Simple Future (Step 48)
  if (stepNum === 48) {
    return {
      id: item.id,
      infinitive: verb.infinitive,
      english: item.english,
      pills: [
        { situation: 'Yo (I will)', form: getFutureConjugation(verb, 'yo') },
        { situation: 'Tú', form: getFutureConjugation(verb, 'tú') },
        { situation: 'Nosotros', form: getFutureConjugation(verb, 'nosotros') },
      ],
      usageCue: verb.futureStem
        ? `Irregular future stem "${verb.futureStem}-" + -é, -ás, -emos`
        : 'Attach -é, -ás, -á, -emos to the full infinitive',
    };
  }

  // Polite Conditional (Step 49)
  if (stepNum === 49) {
    return {
      id: item.id,
      infinitive: verb.infinitive,
      english: item.english,
      pills: [
        { situation: 'Yo (would)', form: getConditionalConjugation(verb, 'yo') },
        { situation: 'Polite (Ud.)', form: getConditionalConjugation(verb, 'él/ella/ud.') },
        { situation: 'Nosotros', form: getConditionalConjugation(verb, 'nosotros') },
      ],
      usageCue: 'Add -ía / -íamos for polite requests & "would" wishes',
    };
  }

  // Default (Vocab & Present Shifts): clear speaker variation
  return {
    id: item.id,
    infinitive: item.headword,
    english: item.english,
    pills: [
      { situation: 'Yo (I)', form: verb.present['yo'] },
      { situation: 'Tú (You)', form: verb.present['tú'] },
      { situation: 'Él / Ella', form: verb.present['él/ella/ud.'] },
    ],
    usageCue: getPresentBootCue(verb),
  };
}

const STEP_FEATURED_VERB_IDS: Record<number, string[]> = {
  6: ['v_ser'],
  7: ['v_estar'],
  8: ['v_hay'],
  9: ['v5', 'v_trabajar', 'v1'], // hablar, trabajar, preparar
  10: ['v8', 'v9', 'v_vivir'], // comer, beber, vivir
  11: ['v16', 'v19', 'v20'], // querer, preferir, cerrar
  12: ['v21', 'v22', 'v23'], // poder, volver, dormir
  13: ['v25', 'v26', 'v30'], // tener, hacer, ir
  14: ['v_gustar'],
  15: ['v_encantar', 'v_doler', 'v_interesar'],
  16: ['v_levantarse', 'v_lavarse', 'v_sentarse'],
  22: ['v_estar', 'v8', 'v1'],
  23: ['v30', 'v8', 'v2'],
  24: ['v5', 'v_trabajar', 'v4'],
  25: ['v8', 'v9', 'v12'],
  26: ['v30', 'v25', 'v26'],
  27: ['v1', 'v8', 'v_vivir'],
  28: ['v26', 'v12', 'v27'],
  29: ['v_ser', 'v30', 'v_vivir'],
  30: ['v30', 'v25', 'v8'],
  34: ['v25', 'v_hay'],
  36: ['v1', 'v13', 'v30'],
  37: ['p_saber', 'p_conocer'],
  44: ['v25'],
  46: ['vx_pedir', 'vx_servir', 'vx_jugar'],
  47: ['vx_buscar', 'vx_llegar', 'vx_pedir'],
  48: ['v25', 'v21', 'v26'],
  49: ['v_gustar', 'v21', 'v25'],
  50: ['v5', 'v8', 'v26'],
};

/**
 * Surfaces key verbs for grammar shifts that do not already declare a vocabFocusShift list.
 */
export function getGrammarShiftFeaturedVerbs(step: StepDefinition | null): VocabItem[] {
  if (!step) return [];
  const activeCourse = getActiveCourseId();
  if (activeCourse !== 'es') {
    const catalogVerbs = getCourseVocabCatalog(activeCourse).filter(
      (v) => v.wordType === 'verb'
    );
    const inWorld = catalogVerbs.filter((v) => v.world === step.sector);
    if (inWorld.length > 0) return inWorld.slice(0, 3);
    const upToWorld = catalogVerbs.filter((v) => v.world <= step.sector);
    return (upToWorld.length > 0 ? upToWorld : catalogVerbs).slice(0, 3);
  }
  const ids = STEP_FEATURED_VERB_IDS[step.stepNumber];
  if (!ids) return [];
  return ids
    .map((id) => VOCAB_BY_ID[id])
    .filter((v): v is VocabItem => Boolean(v && v.wordType === 'verb'));
}
