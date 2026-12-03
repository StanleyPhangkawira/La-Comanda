import { VerbEntry } from '../../../types/game';
import { buildRegVerbs, RegVerbTuple } from '../vocabPackBuilders';

/**
 * World 7 Regular & Orthographic Verbs (Lv.193–224 · B1 Core).
 * Every verb here follows strictly regular/orthographic patterns handled by buildRegVerbs.
 */
const W07_REG_VERB_TUPLES: RegVerbTuple[] = [
  // Shift 193 (x1)
  ['w07_v_solicitar', 'solicitar', 'apply for / request', 'applying for', 'applied for', 'work_school', 7, 193, 'el puesto', 'the position', 'lo'],
  ['w07_v_postular', 'postular', 'apply for / nominate', 'applying for', 'applied for', 'work_school', 7, 193, 'una vacante', 'a vacancy', 'la'],
  ['w07_v_capacitar', 'capacitar', 'train / qualify', 'training', 'trained', 'work_school', 7, 193, 'al aprendiz', 'the trainee', 'lo'],
  ['w07_v_desempenar', 'desempeñar', 'perform / fulfill (a role)', 'performing', 'performed', 'work_school', 7, 193, 'el cargo', 'the role', 'lo'],
  ['w07_v_aspirar', 'aspirar', 'aspire / aim for', 'aspiring', 'aspired', 'work_school', 7, 193],

  // Shift 194 (x2)
  ['w07_v_convocar', 'convocar', 'convene / summon', 'convening', 'convened', 'work_school', 7, 194, 'la junta', 'the meeting', 'la'],
  ['w07_v_gestionar', 'gestionar', 'manage / process', 'managing', 'managed', 'work_school', 7, 194, 'el expediente', 'the dossier', 'lo'],
  ['w07_v_fotocopiar', 'fotocopiar', 'photocopy', 'photocopying', 'photocopied', 'work_school', 7, 194, 'el memorando', 'the memo', 'lo'],
  ['w07_v_reprogramar', 'reprogramar', 'reschedule', 'rescheduling', 'rescheduled', 'work_school', 7, 194, 'la citación', 'the appointment', 'la'],

  // Shift 196 (x4)
  ['w07_v_depositar', 'depositar', 'deposit', 'depositing', 'deposited', 'shopping', 7, 196, 'la cuota', 'the installment', 'la'],
  ['w07_v_adeudar', 'adeudar', 'owe / debit', 'owing', 'owed', 'shopping', 7, 196, 'el saldo', 'the balance', 'lo'],
  ['w07_v_abonar', 'abonar', 'pay / credit an account', 'paying', 'paid', 'shopping', 7, 196, 'la comisión', 'the fee', 'la'],
  ['w07_v_reembolsar', 'reembolsar', 'reimburse / refund', 'reimbursing', 'reimbursed', 'shopping', 7, 196, 'el recargo', 'the surcharge', 'lo'],

  // Shift 197 (x5)
  ['w07_v_financiar', 'financiar', 'finance / fund', 'financing', 'financed', 'shopping', 7, 197, 'la inversión', 'the investment', 'la'],
  ['w07_v_cotizar', 'cotizar', 'quote / trade (shares)', 'quoting', 'quoted', 'shopping', 7, 197, 'la divisa', 'the currency', 'la'],
  ['w07_v_estimar', 'estimar', 'estimate / appraise', 'estimating', 'estimated', 'numbers_time', 7, 197, 'la cifra', 'the figure', 'la'],

  // Shift 199 (x7)
  ['w07_v_ubicar', 'ubicar', 'locate / place', 'locating', 'located', 'travel', 7, 199, 'la sede', 'the headquarters', 'la'],
  ['w07_v_trasladar', 'trasladar', 'move / transfer', 'moving', 'moved', 'work_school', 7, 199, 'el mobiliario', 'the furniture', 'lo'],

  // Shift 201 (x9)
  ['w07_v_conectar', 'conectar', 'connect', 'connecting', 'connected', 'work_school', 7, 201, 'el cable', 'the cable', 'lo'],
  ['w07_v_cargar', 'cargar', 'charge / load', 'charging', 'charged', 'work_school', 7, 201, 'la batería', 'the battery', 'la'],
  ['w07_v_pulsar', 'pulsar', 'press / click', 'pressing', 'pressed', 'work_school', 7, 201, 'el teclado', 'the keyboard', 'lo'],
  ['w07_v_enchufar', 'enchufar', 'plug in', 'plugging in', 'plugged in', 'work_school', 7, 201, 'el proyector', 'the projector', 'lo'],
  ['w07_v_reiniciar', 'reiniciar', 'restart / reboot', 'restarting', 'restarted', 'work_school', 7, 201, 'el portátil', 'the laptop', 'lo'],

  // Shift 202 (x10)
  ['w07_v_descargar', 'descargar', 'download', 'downloading', 'downloaded', 'work_school', 7, 202, 'la aplicación', 'the app', 'la'],
  ['w07_v_instalar', 'instalar', 'install', 'installing', 'installed', 'work_school', 7, 202, 'el programa', 'the software', 'lo'],
  ['w07_v_actualizar', 'actualizar', 'update', 'updating', 'updated', 'work_school', 7, 202, 'el sistema', 'the system', 'lo'],
  ['w07_v_configurar', 'configurar', 'configure / set up', 'configuring', 'configured', 'work_school', 7, 202, 'el cortafuegos', 'the firewall', 'lo'],
  ['w07_v_cifrar', 'cifrar', 'encrypt / encode', 'encrypting', 'encrypted', 'work_school', 7, 202, 'la contraseña', 'the password', 'la'],

  // Shift 205 (x13)
  ['w07_v_planificar', 'planificar', 'plan out', 'planning', 'planned', 'work_school', 7, 205, 'el cronograma', 'the timeline', 'lo'],
  ['w07_v_emprender', 'emprender', 'undertake / launch', 'undertaking', 'undertook', 'work_school', 7, 205, 'la fase', 'the phase', 'la'],
  ['w07_v_ejecutar', 'ejecutar', 'execute / carry out', 'executing', 'executed', 'work_school', 7, 205, 'el encargo', 'the assignment', 'lo'],
  ['w07_v_supervisar', 'supervisar', 'supervise / oversee', 'supervising', 'supervised', 'work_school', 7, 205, 'el seguimiento', 'the tracking', 'lo'],

  // Shift 206 (x14)
  ['w07_v_alertar', 'alertar', 'alert / warn', 'alerting', 'alerted', 'work_school', 7, 206, 'al equipo', 'the team', 'lo'],
  ['w07_v_vigilar', 'vigilar', 'watch over / monitor', 'monitoring', 'monitored', 'work_school', 7, 206, 'el perímetro', 'the perimeter', 'lo'],
  ['w07_v_restringir', 'restringir', 'restrict / limit', 'restricting', 'restricted', 'work_school', 7, 206, 'el acceso', 'the access', 'lo'],

  // Shift 209 (x17)
  ['w07_v_pactar', 'pactar', 'agree upon / make a pact', 'agreeing on', 'agreed on', 'work_school', 7, 209, 'la prórroga', 'the extension', 'la'],
  ['w07_v_estipular', 'estipular', 'stipulate / specify', 'stipulating', 'stipulated', 'work_school', 7, 209, 'la cláusula', 'the clause', 'la'],
  ['w07_v_ratificar', 'ratificar', 'ratify / confirm', 'ratifying', 'ratified', 'work_school', 7, 209, 'la concesión', 'the concession', 'la'],
  ['w07_v_discrepar', 'discrepar', 'disagree / differ', 'disagreeing', 'disagreed', 'work_school', 7, 209],

  // Shift 211 (x19)
  ['w07_v_delegar', 'delegar', 'delegate', 'delegating', 'delegated', 'work_school', 7, 211, 'el cargo', 'the role', 'lo'],
  ['w07_v_motivar', 'motivar', 'motivate / inspire', 'motivating', 'motivated', 'work_school', 7, 211, 'al subordinado', 'the subordinate', 'lo'],
  ['w07_v_encabezar', 'encabezar', 'head / lead', 'heading', 'headed', 'work_school', 7, 211, 'la iniciativa', 'the initiative', 'la'],

  // Shift 212 (x20)
  ['w07_v_priorizar', 'priorizar', 'prioritize', 'prioritizing', 'prioritized', 'work_school', 7, 212, 'la planificación', 'the planning', 'la'],
  ['w07_v_optimizar', 'optimizar', 'optimize', 'optimizing', 'optimized', 'work_school', 7, 212, 'el rendimiento', 'the performance', 'lo'],
  ['w07_v_agilizar', 'agilizar', 'speed up / streamline', 'streamlining', 'streamlined', 'work_school', 7, 212, 'la gestión', 'the procedure', 'la'],

  // Shift 215 (x23)
  ['w07_v_aumentar', 'aumentar', 'increase', 'increasing', 'increased', 'work_school', 7, 215, 'el rendimiento', 'the output', 'lo'],
  ['w07_v_cuantificar', 'cuantificar', 'quantify', 'quantifying', 'quantified', 'numbers_time', 7, 215, 'el porcentaje', 'the percentage', 'lo'],
  ['w07_v_perfeccionar', 'perfeccionar', 'perfect / refine', 'refining', 'refined', 'work_school', 7, 215, 'el estándar', 'the standard', 'lo'],
  ['w07_v_duplicar', 'duplicar', 'double / duplicate', 'doubling', 'doubled', 'numbers_time', 7, 215, 'la capacidad', 'the capacity', 'la'],

  // Shift 217 (x25)
  ['w07_v_desarrollar', 'desarrollar', 'develop', 'developing', 'developed', 'work_school', 7, 217, 'la estrategia', 'the strategy', 'la'],
  ['w07_v_disenar', 'diseñar', 'design', 'designing', 'designed', 'work_school', 7, 217, 'el producto', 'the product', 'lo'],
  ['w07_v_innovar', 'innovar', 'innovate', 'innovating', 'innovated', 'work_school', 7, 217],
  ['w07_v_transformar', 'transformar', 'transform', 'transforming', 'transformed', 'work_school', 7, 217, 'la industria', 'the industry', 'la'],

  // Shift 218 (x26)
  ['w07_v_aclarar', 'aclarar', 'clarify', 'clarifying', 'clarified', 'work_school', 7, 218, 'la sugerencia', 'the suggestion', 'la'],
  ['w07_v_detallar', 'detallar', 'detail / spell out', 'detailing', 'detailed', 'work_school', 7, 218, 'el esquema', 'the outline', 'lo'],
  ['w07_v_enfatizar', 'enfatizar', 'emphasize / stress', 'emphasizing', 'emphasized', 'work_school', 7, 218, 'la síntesis', 'the synthesis', 'la'],
  ['w07_v_sintetizar', 'sintetizar', 'summarize / synthesize', 'synthesizing', 'synthesized', 'work_school', 7, 218, 'la ponencia', 'the talk', 'la'],

  // Shift 220 (x28)
  ['w07_v_optar', 'optar', 'opt / choose', 'opting', 'opted', 'work_school', 7, 220],
  ['w07_v_afrontar', 'afrontar', 'face / confront', 'facing', 'faced', 'work_school', 7, 220, 'la coyuntura', 'the situation', 'la'],
  ['w07_v_descartar', 'descartar', 'rule out / discard', 'ruling out', 'ruled out', 'work_school', 7, 220, 'un despido', 'a layoff', 'lo'],
  ['w07_v_consolidar', 'consolidar', 'consolidate / strengthen', 'consolidating', 'consolidated', 'work_school', 7, 220, 'la trayectoria', 'the career path', 'la'],
];

/**
 * World 7 Stem-Changing & Irregular Verbs (explicitly conjugated for 100% Spanish accuracy).
 */
const W07_IRREG_VERBS: VerbEntry[] = [
  {
    id: 'w07_v_invertir', infinitive: 'invertir', englishInf: 'invest', englishGerund: 'investing', englishPast: 'invested',
    type: 'stem_e_ie', gerund: 'invirtiendo', participle: 'invertido', preteriteRule: 'sandal_e_i', domain: 'shopping', world: 7, unlockShift: 197,
    present: { 'yo': 'invierto', 'tú': 'inviertes', 'él/ella/ud.': 'invierte', 'nosotros': 'invertimos', 'vosotros': 'invertís', 'ellos/ellas/uds.': 'invierten' },
    preterite: { 'yo': 'invertí', 'tú': 'invertiste', 'él/ella/ud.': 'invirtió', 'nosotros': 'invertimos', 'vosotros': 'invertisteis', 'ellos/ellas/uds.': 'invirtieron' },
    imperfect: { 'yo': 'invertía', 'tú': 'invertías', 'él/ella/ud.': 'invertía', 'nosotros': 'invertíamos', 'vosotros': 'invertíais', 'ellos/ellas/uds.': 'invertían' },
    sampleObjects: [{ es: 'el dividendo', en: 'the dividend', dop: 'lo' }],
  },
  {
    id: 'w07_v_descontar', infinitive: 'descontar', englishInf: 'deduct / discount', englishGerund: 'deducting', englishPast: 'deducted',
    type: 'stem_o_ue', gerund: 'descontando', participle: 'descontado', domain: 'shopping', world: 7, unlockShift: 197,
    present: { 'yo': 'descuento', 'tú': 'descuentas', 'él/ella/ud.': 'descuenta', 'nosotros': 'descontamos', 'vosotros': 'descontáis', 'ellos/ellas/uds.': 'descuentan' },
    preterite: { 'yo': 'desconté', 'tú': 'descontaste', 'él/ella/ud.': 'descontó', 'nosotros': 'descontamos', 'vosotros': 'descontasteis', 'ellos/ellas/uds.': 'descontaron' },
    imperfect: { 'yo': 'descontaba', 'tú': 'descontabas', 'él/ella/ud.': 'descontaba', 'nosotros': 'descontábamos', 'vosotros': 'descontabais', 'ellos/ellas/uds.': 'descontaban' },
    sampleObjects: [{ es: 'el recargo', en: 'the surcharge', dop: 'lo' }],
  },
  {
    id: 'w07_v_situar', infinitive: 'situar', englishInf: 'situate / place', englishGerund: 'placing', englishPast: 'placed',
    type: 'irregular', gerund: 'situando', participle: 'situado', domain: 'travel', world: 7, unlockShift: 199,
    present: { 'yo': 'sitúo', 'tú': 'sitúas', 'él/ella/ud.': 'sitúa', 'nosotros': 'situamos', 'vosotros': 'situáis', 'ellos/ellas/uds.': 'sitúan' },
    preterite: { 'yo': 'situé', 'tú': 'situaste', 'él/ella/ud.': 'situó', 'nosotros': 'situamos', 'vosotros': 'situasteis', 'ellos/ellas/uds.': 'situaron' },
    imperfect: { 'yo': 'situaba', 'tú': 'situabas', 'él/ella/ud.': 'situaba', 'nosotros': 'situábamos', 'vosotros': 'situabais', 'ellos/ellas/uds.': 'situaban' },
    sampleObjects: [{ es: 'la sede', en: 'the headquarters', dop: 'la' }],
  },
  {
    id: 'w07_v_ampliar', infinitive: 'ampliar', englishInf: 'expand / enlarge', englishGerund: 'expanding', englishPast: 'expanded',
    type: 'irregular', gerund: 'ampliando', participle: 'ampliado', domain: 'work_school', world: 7, unlockShift: 199,
    present: { 'yo': 'amplío', 'tú': 'amplías', 'él/ella/ud.': 'amplía', 'nosotros': 'ampliamos', 'vosotros': 'ampliáis', 'ellos/ellas/uds.': 'amplían' },
    preterite: { 'yo': 'amplié', 'tú': 'ampliaste', 'él/ella/ud.': 'amplió', 'nosotros': 'ampliamos', 'vosotros': 'ampliasteis', 'ellos/ellas/uds.': 'ampliaron' },
    imperfect: { 'yo': 'ampliaba', 'tú': 'ampliabas', 'él/ella/ud.': 'ampliaba', 'nosotros': 'ampliábamos', 'vosotros': 'ampliabais', 'ellos/ellas/uds.': 'ampliaban' },
    sampleObjects: [{ es: 'el almacén', en: 'the warehouse', dop: 'lo' }],
  },
  {
    id: 'w07_v_prevenir', infinitive: 'prevenir', englishInf: 'prevent / warn ahead', englishGerund: 'preventing', englishPast: 'prevented',
    type: 'irregular', gerund: 'previniendo', participle: 'prevenido', futureStem: 'prevendr', domain: 'work_school', world: 7, unlockShift: 206,
    present: { 'yo': 'prevengo', 'tú': 'previenes', 'él/ella/ud.': 'previene', 'nosotros': 'prevenimos', 'vosotros': 'prevenís', 'ellos/ellas/uds.': 'previenen' },
    preterite: { 'yo': 'previne', 'tú': 'previniste', 'él/ella/ud.': 'previno', 'nosotros': 'previnimos', 'vosotros': 'previnisteis', 'ellos/ellas/uds.': 'previnieron' },
    imperfect: { 'yo': 'prevenía', 'tú': 'prevenías', 'él/ella/ud.': 'prevenía', 'nosotros': 'preveníamos', 'vosotros': 'preveníais', 'ellos/ellas/uds.': 'prevenían' },
    sampleObjects: [{ es: 'la avería', en: 'the malfunction', dop: 'la' }],
  },
  {
    id: 'w07_v_posponer', infinitive: 'posponer', englishInf: 'postpone / put off', englishGerund: 'postponing', englishPast: 'postponed',
    type: 'irregular', gerund: 'posponiendo', participle: 'pospuesto', isIrregularParticiple: true, futureStem: 'pospondr', domain: 'work_school', world: 7, unlockShift: 212,
    present: { 'yo': 'pospongo', 'tú': 'pospones', 'él/ella/ud.': 'pospone', 'nosotros': 'posponemos', 'vosotros': 'posponéis', 'ellos/ellas/uds.': 'posponen' },
    preterite: { 'yo': 'pospuse', 'tú': 'pospusiste', 'él/ella/ud.': 'pospuso', 'nosotros': 'pospusimos', 'vosotros': 'pospusisteis', 'ellos/ellas/uds.': 'pospusieron' },
    imperfect: { 'yo': 'posponía', 'tú': 'posponías', 'él/ella/ud.': 'posponía', 'nosotros': 'posponíamos', 'vosotros': 'posponíais', 'ellos/ellas/uds.': 'posponían' },
    sampleObjects: [{ es: 'la junta', en: 'the meeting', dop: 'la' }],
  },
  {
    id: 'w07_v_reducir', infinitive: 'reducir', englishInf: 'reduce / cut down', englishGerund: 'reducing', englishPast: 'reduced',
    type: 'irregular', gerund: 'reduciendo', participle: 'reducido', domain: 'shopping', world: 7, unlockShift: 215,
    present: { 'yo': 'reduzco', 'tú': 'reduces', 'él/ella/ud.': 'reduce', 'nosotros': 'reducimos', 'vosotros': 'reducís', 'ellos/ellas/uds.': 'reducen' },
    preterite: { 'yo': 'reduje', 'tú': 'redujiste', 'él/ella/ud.': 'redujo', 'nosotros': 'redujimos', 'vosotros': 'redujisteis', 'ellos/ellas/uds.': 'redujeron' },
    imperfect: { 'yo': 'reducía', 'tú': 'reducías', 'él/ella/ud.': 'reducía', 'nosotros': 'reducíamos', 'vosotros': 'reducíais', 'ellos/ellas/uds.': 'reducían' },
    sampleObjects: [{ es: 'el déficit', en: 'the deficit', dop: 'lo' }],
  },
];

export const W07_VERBS: VerbEntry[] = [
  ...buildRegVerbs(W07_REG_VERB_TUPLES),
  ...W07_IRREG_VERBS,
];
