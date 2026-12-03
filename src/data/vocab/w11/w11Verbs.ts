import { VerbEntry } from '../../../types/game';
import { buildRegVerbs, RegVerbTuple } from '../vocabPackBuilders';

/**
 * World 11 Verbs (Lv.321–352 · Solid B2: Literature, Arts, Philosophy, Psychology, Society & Reflection).
 */
const W11_VERB_TUPLES: RegVerbTuple[] = [
  // Shift 321 (2)
  ['w11_v_glosar', 'glosar', 'to gloss / comment on', 'commenting on', 'glossed', 'hobbies', 11, 321, 'la epopeya', 'the epic', 'la'],
  ['w11_v_trazar', 'trazar', 'to trace / outline', 'tracing', 'traced', 'work_school', 11, 321, 'el bosquejo', 'the outline', 'lo'],

  // Shift 322 (2)
  ['w11_v_editar', 'editar', 'to edit / publish', 'editing', 'edited', 'hobbies', 11, 322, 'la antología', 'the anthology', 'la'],
  ['w11_v_recopilar', 'recopilar', 'to compile / anthologize', 'compiling', 'compiled', 'hobbies', 11, 322, 'la antología', 'the anthology', 'la'],

  // Shift 324 (2)
  ['w11_v_plasmar', 'plasmar', 'to capture / express visually', 'capturing', 'captured', 'hobbies', 11, 324, 'la belleza', 'beauty', 'la'],
  ['w11_v_cincelar', 'cincelar', 'to chisel / sculpt', 'chiseling', 'chiseled', 'hobbies', 11, 324, 'la estatua', 'the statue', 'la'],

  // Shift 325 (2)
  ['w11_v_estrenar', 'estrenar', 'to premiere / debut', 'premiering', 'premiered', 'hobbies', 11, 325, 'el guion', 'the script', 'lo'],
  ['w11_v_escenificar', 'escenificar', 'to stage / dramatize', 'staging', 'staged', 'hobbies', 11, 325, 'el guion', 'the script', 'lo'],

  // Shift 327 (2)
  ['w11_v_velar', 'velar', 'to watch over / guard', 'watching over', 'watched over', 'hobbies', 11, 327, 'el acervo', 'the collection', 'lo'],
  ['w11_v_legar', 'legar', 'to bequeath / hand down', 'bequeathing', 'bequeathed', 'family', 11, 327, 'la reliquia', 'the heirloom', 'la'],

  // Shift 329 (2)
  ['w11_v_meditar', 'meditar', 'to meditate / ponder', 'meditating', 'meditated', 'work_school', 11, 329],
  ['w11_v_razonar', 'razonar', 'to reason', 'reasoning', 'reasoned', 'work_school', 11, 329],

  // Shift 330 (3)
  ['w11_v_vislumbrar', 'vislumbrar', 'to glimpse / discern', 'glimpsing', 'glimpsed', 'health', 11, 330, 'un atisbo', 'a glimpse', 'lo'],
  ['w11_v_interiorizar', 'interiorizar', 'to internalize', 'internalizing', 'internalized', 'health', 11, 330, 'la enseñanza', 'the lesson', 'la'],
  ['w11_v_intuir', 'intuir', 'to intuit / sense', 'intuiting', 'intuited', 'health', 11, 330, 'la intriga', 'the intrigue', 'la'],

  // Shift 333 (2)
  ['w11_v_sobrepasar', 'sobrepasar', 'to surpass / overcome', 'surpassing', 'surpassed', 'health', 11, 333, 'el trauma', 'the trauma', 'lo'],
  ['w11_v_apaciguar', 'apaciguar', 'to calm / soothe', 'soothing', 'soothed', 'health', 11, 333, 'la angustia', 'the distress', 'la'],

  // Shift 334 (2)
  ['w11_v_forjar', 'forjar', 'to forge / shape', 'forging', 'forged', 'family', 11, 334, 'su temple', 'their grit', 'lo'],
  ['w11_v_moldear', 'moldear', 'to mold / shape', 'molding', 'molded', 'family', 11, 334, 'la índole', 'the disposition', 'la'],

  // Shift 337 (2)
  ['w11_v_congregar', 'congregar', 'to gather / bring together', 'gathering', 'gathered', 'work_school', 11, 337, 'la colectividad', 'the community', 'la'],
  ['w11_v_coexistir', 'coexistir', 'to coexist', 'coexisting', 'coexisted', 'family', 11, 337],

  // Shift 339 (2)
  ['w11_v_resaltar', 'resaltar', 'to highlight / stand out', 'highlighting', 'highlighted', 'work_school', 11, 339, 'la faceta', 'the facet', 'la'],
  ['w11_v_reflejar', 'reflejar', 'to reflect / mirror', 'reflecting', 'reflected', 'hobbies', 11, 339, 'el trasfondo', 'the background', 'lo'],

  // Shift 340 (2)
  ['w11_v_propugnar', 'propugnar', 'to champion / advocate', 'championing', 'championed', 'work_school', 11, 340, 'la equidad', 'equity', 'la'],
  ['w11_v_censurar', 'censurar', 'to censor', 'censoring', 'censored', 'work_school', 11, 340, 'la reseña', 'the review', 'la'],

  // Shift 343 (2)
  ['w11_v_rememorar', 'rememorar', 'to recall / reminisce', 'reminiscing', 'reminisced', 'hobbies', 11, 343, 'la añoranza', 'longing', 'la'],
  ['w11_v_embellecer', 'embellecer', 'to embellish / beautify', 'embellishing', 'embellished', 'hobbies', 11, 343, 'el pórtico', 'the portico', 'lo'],

  // Shift 345 — Analytical & Reflective Verbs (13)
  ['w11_v_elogiar', 'elogiar', 'to praise / commend', 'praising', 'praised', 'hobbies', 11, 345, 'la actuación', 'the performance', 'la'],
  ['w11_v_resenar', 'reseñar', 'to review / summarize', 'reviewing', 'reviewed', 'hobbies', 11, 345, 'la antología', 'the anthology', 'la'],
  ['w11_v_diseminar', 'diseminar', 'to disseminate / spread', 'disseminating', 'disseminated', 'work_school', 11, 345, 'las humanidades', 'the humanities', 'las'],
  ['w11_v_inspirar', 'inspirar', 'to inspire', 'inspiring', 'inspired', 'hobbies', 11, 345, 'al poeta', 'the poet', 'lo'],
  ['w11_v_contemplar', 'contemplar', 'to contemplate / gaze at', 'contemplating', 'contemplated', 'hobbies', 11, 345, 'el autorretrato', 'the self-portrait', 'lo'],
  ['w11_v_retratar', 'retratar', 'to portray / depict', 'portraying', 'portrayed', 'hobbies', 11, 345, 'el período', 'the era', 'lo'],
  ['w11_v_simbolizar', 'simbolizar', 'to symbolize', 'symbolizing', 'symbolized', 'hobbies', 11, 345, 'la dignidad', 'dignity', 'la'],
  ['w11_v_encarnar', 'encarnar', 'to embody / personify', 'embodying', 'embodied', 'hobbies', 11, 345, 'la virtud', 'virtue', 'la'],
  ['w11_v_enriquecer', 'enriquecer', 'to enrich', 'enriching', 'enriched', 'hobbies', 11, 345, 'la interlocución', 'dialogue', 'la'],
  ['w11_v_perdurar', 'perdurar', 'to endure / last', 'enduring', 'endured', 'hobbies', 11, 345],
  ['w11_v_incidir', 'incidir', 'to have an impact on / bear upon', 'impacting', 'impacted', 'work_school', 11, 345],
  ['w11_v_suscitar', 'suscitar', 'to spark / arouse', 'sparking', 'sparked', 'work_school', 11, 345, 'asombro', 'wonder', 'lo'],
  ['w11_v_profundizar', 'profundizar', 'to delve deeper', 'delving deeper', 'delved deeper', 'work_school', 11, 345],

  // Shift 346 (2)
  ['w11_v_homenajear', 'homenajear', 'to pay tribute to', 'paying tribute to', 'paid tribute to', 'hobbies', 11, 346, 'a la poeta', 'the poet', 'la'],
  ['w11_v_galardonar', 'galardonar', 'to award / honor', 'awarding', 'awarded', 'hobbies', 11, 346, 'la creación', 'the artwork', 'la'],

  // Shift 348 (4)
  ['w11_v_dialogar', 'dialogar', 'to hold a dialogue', 'conversing', 'conversed', 'work_school', 11, 348],
  ['w11_v_departir', 'departir', 'to converse / chat formally', 'conversing', 'conversed', 'hobbies', 11, 348],
  ['w11_v_arraigar', 'arraigar', 'to take root', 'taking root', 'took root', 'family', 11, 348],
  ['w11_v_rehabilitar', 'rehabilitar', 'to refurbish / restore', 'refurbishing', 'refurbished', 'hobbies', 11, 348, 'la cúpula', 'the dome', 'la'],
];

export const W11_VERBS: VerbEntry[] = buildRegVerbs(W11_VERB_TUPLES);
