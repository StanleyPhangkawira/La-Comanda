import { VerbEntry } from '../../../types/game';
import { buildRegVerbs, RegVerbTuple } from '../vocabPackBuilders';

/**
 * World 12 Verbs (Lv.353–384 · B2 Fluency: Global Economics, Diplomacy, Rhetoric, Strategy & Nuance).
 */
const W12_VERB_TUPLES: RegVerbTuple[] = [
  // Shift 353 (2)
  ['w12_v_exportar', 'exportar', 'to export', 'exporting', 'exported', 'shopping', 12, 353, 'mercancía', 'merchandise', 'la'],
  ['w12_v_importar', 'importar', 'to import / matter', 'importing', 'imported', 'shopping', 12, 353, 'insumos', 'inputs', 'los'],

  // Shift 354 (2)
  ['w12_v_tasar', 'tasar', 'to appraise / value', 'appraising', 'appraised', 'shopping', 12, 354, 'la mercancía', 'the merchandise', 'la'],
  ['w12_v_equilibrar', 'equilibrar', 'to balance', 'balancing', 'balanced', 'shopping', 12, 354, 'la partida', 'the budget line', 'la'],

  // Shift 356 (2)
  ['w12_v_interceder', 'interceder', 'to intercede / mediate', 'interceding', 'interceded', 'work_school', 12, 356],
  ['w12_v_rubricar', 'rubricar', 'to sign off on / seal', 'signing off on', 'signed off on', 'work_school', 12, 356, 'la capitulación', 'the surrender terms', 'la'],

  // Shift 357 (2)
  ['w12_v_cooperar', 'cooperar', 'to cooperate', 'cooperating', 'cooperated', 'work_school', 12, 357],
  ['w12_v_reedificar', 'reedificar', 'to rebuild / reconstruct', 'rebuilding', 'rebuilt', 'work_school', 12, 357, 'la legación', 'the mission', 'la'],

  // Shift 359 (3)
  ['w12_v_compendiar', 'compendiar', 'to summarize / abridge', 'summarizing', 'summarized', 'work_school', 12, 359, 'la tesis', 'the thesis', 'la'],
  ['w12_v_condensar', 'condensar', 'to condense / distill', 'condensing', 'condensed', 'work_school', 12, 359, 'los puntos', 'the points', 'los'],
  ['w12_v_persuadir', 'persuadir', 'to persuade', 'persuading', 'persuaded', 'work_school', 12, 359, 'al oyente', 'the listener', 'lo'],

  // Shift 361 (2)
  ['w12_v_bromear', 'bromear', 'to joke / kid around', 'joking', 'joked', 'hobbies', 12, 361],
  ['w12_v_captar', 'captar', 'to grasp / pick up on', 'grasping', 'grasped', 'work_school', 12, 361, 'la ironía', 'the irony', 'la'],

  // Shift 362 (2)
  ['w12_v_aludir', 'aludir', 'to allude to / refer to', 'alluding to', 'alluded to', 'work_school', 12, 362],
  ['w12_v_sobrellevar', 'sobrellevar', 'to cope with / endure', 'coping with', 'coped with', 'health', 12, 362, 'el bache', 'the rough patch', 'lo'],

  // Shift 365 (2)
  ['w12_v_suavizar', 'suavizar', 'to soften / tone down', 'softening', 'softened', 'work_school', 12, 365, 'el tono', 'the tone', 'lo'],
  ['w12_v_disimular', 'disimular', 'to conceal / disguise', 'concealing', 'concealed', 'family', 12, 365, 'el asombro', 'amazement', 'lo'],

  // Shift 366 — Precision B2 Verbs I (8)
  ['w12_v_afianzar', 'afianzar', 'to strengthen / solidify', 'strengthening', 'strengthened', 'work_school', 12, 366, 'la confederación', 'the confederation', 'la'],
  ['w12_v_estancar', 'estancar', 'to stall / stagnate', 'stalling', 'stalled', 'shopping', 12, 366, 'la expansión', 'expansion', 'la'],
  ['w12_v_desplomar', 'desplomar', 'to plunge / collapse', 'plunging', 'plunged', 'shopping', 12, 366],
  ['w12_v_repuntar', 'repuntar', 'to rebound / pick up', 'rebounding', 'rebounded', 'shopping', 12, 366],
  ['w12_v_desbloquear', 'desbloquear', 'to unblock / unlock', 'unblocking', 'unblocked', 'work_school', 12, 366, 'la negociación', 'the negotiation', 'la'],
  ['w12_v_subvencionar', 'subvencionar', 'to subsidize', 'subsidizing', 'subsidized', 'shopping', 12, 366, 'el abastecimiento', 'supply', 'lo'],
  ['w12_v_gravar', 'gravar', 'to tax / levy', 'taxing', 'taxed', 'shopping', 12, 366, 'las importaciones', 'imports', 'las'],
  ['w12_v_especular', 'especular', 'to speculate', 'speculating', 'speculated', 'shopping', 12, 366],

  // Shift 369 (2)
  ['w12_v_notificar', 'notificar', 'to notify / report officially', 'notifying', 'notified', 'work_school', 12, 369, 'el comunicado', 'the statement', 'lo'],
  ['w12_v_propagar', 'propagar', 'to spread / propagate', 'spreading', 'spread', 'work_school', 12, 369, 'la exclusiva', 'the scoop', 'la'],

  // Shift 371 — Precision B2 Verbs II (8)
  ['w12_v_materializar', 'materializar', 'to bring to fruition / realize', 'realizing', 'realized', 'work_school', 12, 371, 'la táctica', 'the tactic', 'la'],
  ['w12_v_administrar', 'administrar', 'to administer / manage', 'administering', 'administered', 'work_school', 12, 371, 'la tesorería', 'the treasury', 'la'],
  ['w12_v_orquestar', 'orquestar', 'to orchestrate / coordinate', 'orchestrating', 'orchestrated', 'work_school', 12, 371, 'la campaña', 'the campaign', 'la'],
  ['w12_v_consumar', 'consumar', 'to consummate / carry through', 'carrying through', 'carried through', 'work_school', 12, 371, 'la fusión', 'the merger', 'la'],
  ['w12_v_incumplir', 'incumplir', 'to breach / fail to comply', 'breaching', 'breached', 'work_school', 12, 371, 'el concordato', 'the treaty', 'lo'],
  ['w12_v_culminar', 'culminar', 'to culminate / complete', 'culminating', 'culminated', 'work_school', 12, 371, 'la transición', 'the transition', 'la'],
  ['w12_v_prosperar', 'prosperar', 'to prosper / thrive', 'prospering', 'prospered', 'shopping', 12, 371],
  ['w12_v_fracasar', 'fracasar', 'to fail / fall through', 'failing', 'failed', 'work_school', 12, 371],

  // Shift 372 (1)
  ['w12_v_enlazar', 'enlazar', 'to link / connect', 'linking', 'linked', 'connectors', 12, 372, 'los párrafos', 'the paragraphs', 'los'],

  // Shift 375 (2)
  ['w12_v_avalar', 'avalar', 'to endorse / vouch for', 'endorsing', 'endorsed', 'work_school', 12, 375, 'el consorcio', 'the consortium', 'lo'],
  ['w12_v_ponderar', 'ponderar', 'to weigh carefully', 'weighing', 'weighed', 'work_school', 12, 375, 'el desempeño', 'the performance', 'lo'],

  // Shift 377 (1)
  ['w12_v_remediar', 'remediar', 'to remedy / fix', 'remedying', 'remedied', 'work_school', 12, 377, 'el fiasco', 'the fiasco', 'lo'],

  // Shift 378 (2)
  ['w12_v_acometer', 'acometer', 'to undertake / tackle', 'undertaking', 'undertook', 'work_school', 12, 378, 'el cometido', 'the mission', 'lo'],
  ['w12_v_liderar', 'liderar', 'to lead / spearhead', 'leading', 'led', 'work_school', 12, 378, 'la transformación', 'the transformation', 'la'],

  // Shift 380 (2)
  ['w12_v_dominar', 'dominar', 'to master / command', 'mastering', 'mastered', 'work_school', 12, 380, 'el léxico', 'the lexicon', 'lo'],
  ['w12_v_pulir', 'pulir', 'to polish / refine', 'polishing', 'polished', 'work_school', 12, 380, 'la elocuencia', 'eloquence', 'la'],
];

export const W12_VERBS: VerbEntry[] = buildRegVerbs(W12_VERB_TUPLES);
