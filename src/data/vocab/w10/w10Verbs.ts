import { VerbEntry } from '../../../types/game';
import { buildRegVerbs, RegVerbTuple } from '../vocabPackBuilders';

/**
 * World 10 Verbs (Lv.289–320 · Early B2: Law, Science, Environment, Debate & Reasoning Glue).
 */
const W10_VERB_TUPLES: RegVerbTuple[] = [
  // Shift 289 (2)
  ['w10_v_juzgar', 'juzgar', 'to judge', 'judging', 'judged', 'work_school', 10, 289, 'el pleito', 'the lawsuit', 'lo'],
  ['w10_v_legislar', 'legislar', 'to legislate', 'legislating', 'legislated', 'work_school', 10, 289, 'un estatuto', 'a statute', 'lo'],

  // Shift 290 (2)
  ['w10_v_apelar', 'apelar', 'to appeal', 'appealing', 'appealed', 'work_school', 10, 290, 'la sentencia', 'the ruling', 'la'],
  ['w10_v_condenar', 'condenar', 'to convict / condemn', 'convicting', 'convicted', 'work_school', 10, 290, 'el fraude', 'the fraud', 'lo'],

  // Shift 292 — Core B2 Reasoning Verbs (10)
  ['w10_v_cosechar', 'cosechar', 'to reap / achieve', 'reaping', 'reaped', 'work_school', 10, 292, 'éxitos', 'successes', 'los'],
  ['w10_v_eludir', 'eludir', 'to evade / sidestep', 'evading', 'evaded', 'work_school', 10, 292, 'la cuestión', 'the issue', 'la'],
  ['w10_v_emerger', 'emerger', 'to emerge / surface', 'emerging', 'emerged', 'work_school', 10, 292],
  ['w10_v_abordar', 'abordar', 'to address / tackle', 'addressing', 'addressed', 'work_school', 10, 292, 'la cuestión', 'the issue', 'la'],
  ['w10_v_abarcar', 'abarcar', 'to encompass / cover', 'encompassing', 'encompassed', 'work_school', 10, 292, 'la esfera', 'the sphere', 'la'],
  ['w10_v_plantear', 'plantear', 'to raise / propose', 'raising', 'raised', 'work_school', 10, 292, 'una objeción', 'an objection', 'la'],
  ['w10_v_analizar', 'analizar', 'to analyze', 'analyzing', 'analyzed', 'work_school', 10, 292, 'la muestra', 'the sample', 'la'],
  ['w10_v_demandar', 'demandar', 'to sue / formally demand', 'demanding', 'demanded', 'work_school', 10, 292, 'transparencia', 'transparency', 'la'],
  ['w10_v_asumir', 'asumir', 'to assume / take on', 'assuming', 'assumed', 'work_school', 10, 292, 'el desafío', 'the challenge', 'lo'],
  ['w10_v_salvaguardar', 'salvaguardar', 'to safeguard / protect', 'safeguarding', 'safeguarded', 'work_school', 10, 292, 'la legalidad', 'legality', 'la'],

  // Shift 293 (2)
  ['w10_v_pesquisar', 'pesquisar', 'to investigate / search', 'investigating', 'investigated', 'work_school', 10, 293, 'la anomalía', 'the anomaly', 'la'],
  ['w10_v_formular', 'formular', 'to formulate', 'formulating', 'formulated', 'work_school', 10, 293, 'una hipótesis', 'a hypothesis', 'la'],

  // Shift 295 (2)
  ['w10_v_dilucidar', 'dilucidar', 'to elucidate / clarify', 'clarifying', 'clarified', 'work_school', 10, 295, 'la fórmula', 'the formula', 'la'],
  ['w10_v_detectar', 'detectar', 'to detect / spot', 'detecting', 'detected', 'work_school', 10, 295, 'vestigios', 'traces', 'los'],

  // Shift 297 (2)
  ['w10_v_contaminar', 'contaminar', 'to pollute / contaminate', 'polluting', 'polluted', 'weather', 10, 297, 'la cuenca', 'the basin', 'la'],
  ['w10_v_amparar', 'amparar', 'to shelter / protect legally', 'sheltering', 'sheltered', 'weather', 10, 297, 'el hábitat', 'the habitat', 'lo'],

  // Shift 298 (2)
  ['w10_v_reciclar', 'reciclar', 'to recycle', 'recycling', 'recycled', 'weather', 10, 298, 'los residuos', 'the waste', 'los'],
  ['w10_v_paliar', 'paliar', 'to palliate / alleviate', 'alleviating', 'alleviated', 'weather', 10, 298, 'el deterioro', 'the deterioration', 'lo'],

  // Shift 301 (3)
  ['w10_v_deliberar', 'deliberar', 'to deliberate', 'deliberating', 'deliberated', 'work_school', 10, 301],
  ['w10_v_argumentar', 'argumentar', 'to argue / reason', 'arguing', 'argued', 'work_school', 10, 301, 'su alegato', 'their plea', 'lo'],
  ['w10_v_refutar', 'refutar', 'to refute / disprove', 'refuting', 'refuted', 'work_school', 10, 301, 'la falacia', 'the fallacy', 'la'],

  // Shift 302 (3)
  ['w10_v_derivar', 'derivar', 'to stem / derive', 'deriving', 'derived', 'work_school', 10, 302],
  ['w10_v_vincular', 'vincular', 'to link / connect', 'linking', 'linked', 'work_school', 10, 302, 'dos factores', 'two factors', 'los'],
  ['w10_v_concluir', 'concluir', 'to conclude', 'concluding', 'concluded', 'work_school', 10, 302, 'el dictamen', 'the report', 'lo'],

  // Shift 305 (2)
  ['w10_v_ratificar_dato', 'validar', 'to validate', 'validating', 'validated', 'work_school', 10, 305, 'la ecuación', 'the equation', 'la'],
  ['w10_v_constatar', 'constatar', 'to confirm / ascertain', 'confirming', 'confirmed', 'work_school', 10, 305, 'la constancia', 'the record', 'la'],

  // Shift 307 (2)
  ['w10_v_evolucionar', 'evolucionar', 'to evolve', 'evolving', 'evolved', 'work_school', 10, 307],
  ['w10_v_agravar', 'agravar', 'to worsen / aggravate', 'worsening', 'worsened', 'work_school', 10, 307, 'la aridez', 'the aridity', 'la'],

  // Shift 308 (2)
  ['w10_v_reglamentar', 'reglamentar', 'to regulate by law', 'regulating', 'regulated', 'work_school', 10, 308, 'los vertidos', 'discharges', 'los'],
  ['w10_v_acatar', 'acatar', 'to abide by / obey', 'abiding by', 'abided by', 'work_school', 10, 308, 'el fallo', 'the ruling', 'lo'],

  // Shift 311 — Evaluation & Inquiry Verbs (10)
  ['w10_v_cuestionar', 'cuestionar', 'to question / challenge', 'questioning', 'questioned', 'work_school', 10, 311, 'la premisa', 'the premise', 'la'],
  ['w10_v_respaldar', 'respaldar', 'to back / endorse', 'backing', 'backed', 'work_school', 10, 311, 'la moción', 'the motion', 'la'],
  ['w10_v_desestimar', 'desestimar', 'to dismiss / reject', 'dismissing', 'dismissed', 'work_school', 10, 311, 'la rectificación', 'the amendment', 'la'],
  ['w10_v_coincidir', 'coincidir', 'to agree / coincide', 'coinciding', 'coincided', 'work_school', 10, 311],
  ['w10_v_disentir', 'disentir', 'to dissent / disagree', 'dissenting', 'dissented', 'work_school', 10, 311],
  ['w10_v_carecer', 'carecer', 'to lack', 'lacking', 'lacked', 'work_school', 10, 311],
  ['w10_v_instaurar', 'instaurar', 'to institute / establish', 'instituting', 'instituted', 'work_school', 10, 311, 'un protocolo', 'a protocol', 'lo'],
  ['w10_v_propiciar', 'propiciar', 'to foster / bring about', 'fostering', 'fostered', 'work_school', 10, 311, 'la avenencia', 'accord', 'la'],
  ['w10_v_disminuir', 'disminuir', 'to decrease / lessen', 'decreasing', 'decreased', 'work_school', 10, 311, 'el perjuicio', 'the harm', 'lo'],
  ['w10_v_desencadenar', 'desencadenar', 'to trigger / unleash', 'triggering', 'triggered', 'work_school', 10, 311, 'una disputa', 'a dispute', 'la'],

  // Shift 313 (2)
  ['w10_v_matizar', 'matizar', 'to qualify / nuance', 'nuancing', 'nuanced', 'connectors', 10, 313, 'la afirmación', 'the statement', 'la'],
  ['w10_v_recurrir', 'recurrir', 'to resort to / appeal', 'resorting to', 'resorted to', 'work_school', 10, 313],

  // Shift 314 (2)
  ['w10_v_mitigar', 'mitigar', 'to mitigate / ease', 'mitigating', 'mitigated', 'weather', 10, 314, 'la amenaza', 'the threat', 'la'],
  ['w10_v_encarar', 'encarar', 'to face / confront head-on', 'facing', 'faced', 'work_school', 10, 314, 'la encrucijada', 'the dilemma', 'la'],

  // Shift 316 (3)
  ['w10_v_refrendar', 'refrendar', 'to countersign / endorse', 'countersigning', 'countersigned', 'work_school', 10, 316, 'el precepto', 'the precept', 'lo'],
  ['w10_v_promulgar', 'promulgar', 'to enact / promulgate', 'enacting', 'enacted', 'work_school', 10, 316, 'el reglamento', 'the bylaw', 'lo'],
  ['w10_v_incentivar', 'incentivar', 'to incentivize / encourage', 'incentivizing', 'incentivized', 'work_school', 10, 316, 'el compostaje', 'composting', 'lo'],
];

export const W10_VERBS: VerbEntry[] = buildRegVerbs(W10_VERB_TUPLES);
