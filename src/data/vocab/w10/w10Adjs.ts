import { AdjectiveEntry } from '../../../types/game';
import { AdjTuple, buildAdjs } from '../vocabPackBuilders';

/**
 * World 10 Adjectives (Lv.289–320 · Early B2: Legal, Scientific, Environmental & Nuanced Modifiers).
 */
const W10_ADJ_TUPLES: AdjTuple[] = [
  // Shift 289 (3)
  ['w10_a_juridico', 'jurídico', 'jurídica', 'jurídicos', 'jurídicas', 'legal / judicial', 'ser', ['object'], 'work_school', 10, 289],
  ['w10_a_estatutario', 'estatutario', 'estatutaria', 'estatutarios', 'estatutarias', 'statutory', 'ser', ['object'], 'work_school', 10, 289],
  ['w10_a_coercitivo', 'coercitivo', 'coercitiva', 'coercitivos', 'coercitivas', 'coercive / binding', 'ser', ['object'], 'work_school', 10, 289],

  // Shift 290 (3)
  ['w10_a_inocente', 'inocente', 'inocente', 'inocentes', 'inocentes', 'innocent', 'ser', ['person'], 'work_school', 10, 290],
  ['w10_a_imputable', 'imputable', 'imputable', 'imputables', 'imputables', 'liable / chargeable', 'ser', ['person'], 'work_school', 10, 290],
  ['w10_a_ecuanime', 'ecuánime', 'ecuánime', 'ecuánimes', 'ecuánimes', 'even-handed / fair-minded', 'ser', ['person', 'object'], 'work_school', 10, 290],

  // Shift 292 (4)
  ['w10_a_ineludible', 'ineludible', 'ineludible', 'ineludibles', 'ineludibles', 'unavoidable / inescapable', 'ser', ['object'], 'work_school', 10, 292],
  ['w10_a_exiguo', 'exiguo', 'exigua', 'exiguos', 'exiguas', 'meager / scant', 'ser', ['object'], 'work_school', 10, 292],
  ['w10_a_manifiesto', 'manifiesto', 'manifiesta', 'manifiestos', 'manifiestas', 'manifest / unmistakable', 'ser', ['object'], 'work_school', 10, 292],
  ['w10_a_cabal', 'cabal', 'cabal', 'cabales', 'cabales', 'thorough / exact', 'ser', ['object', 'person'], 'work_school', 10, 292],

  // Shift 293 (3)
  ['w10_a_empirico', 'empírico', 'empírica', 'empíricos', 'empíricas', 'empirical', 'ser', ['object'], 'work_school', 10, 293],
  ['w10_a_experimental', 'experimental', 'experimental', 'experimentales', 'experimentales', 'experimental', 'ser', ['object'], 'work_school', 10, 293],
  ['w10_a_quimico', 'químico', 'química', 'químicos', 'químicas', 'chemical', 'ser', ['object'], 'work_school', 10, 293],

  // Shift 295 (4)
  ['w10_a_innovador', 'innovador', 'innovadora', 'innovadores', 'innovadoras', 'innovative', 'ser', ['object', 'person'], 'work_school', 10, 295],
  ['w10_a_verificable', 'verificable', 'verificable', 'verificables', 'verificables', 'verifiable', 'ser', ['object'], 'work_school', 10, 295],
  ['w10_a_medible', 'medible', 'medible', 'medibles', 'medibles', 'measurable', 'ser', ['object'], 'work_school', 10, 295],
  ['w10_a_cuantitativo', 'cuantitativo', 'cuantitativa', 'cuantitativos', 'cuantitativas', 'quantitative', 'ser', ['object'], 'work_school', 10, 295],

  // Shift 297 (3)
  ['w10_a_ecologico', 'ecológico', 'ecológica', 'ecológicos', 'ecológicas', 'ecological', 'ser', ['object', 'place'], 'weather', 10, 297],
  ['w10_a_toxico', 'tóxico', 'tóxica', 'tóxicos', 'tóxicas', 'toxic', 'ser', ['object'], 'weather', 10, 297],
  ['w10_a_fragil', 'frágil', 'frágil', 'frágiles', 'frágiles', 'fragile', 'ser', ['object', 'place'], 'weather', 10, 297],

  // Shift 298 (4)
  ['w10_a_renovable', 'renovable', 'renovable', 'renovables', 'renovables', 'renewable', 'ser', ['object'], 'weather', 10, 298],
  ['w10_a_biodegradable', 'biodegradable', 'biodegradable', 'biodegradables', 'biodegradables', 'biodegradable', 'ser', ['object'], 'weather', 10, 298],
  ['w10_a_eficiente', 'eficiente', 'eficiente', 'eficientes', 'eficientes', 'efficient', 'ser', ['object', 'person'], 'weather', 10, 298],
  ['w10_a_eolico', 'eólico', 'eólica', 'eólicos', 'eólicas', 'wind-powered', 'ser', ['object'], 'weather', 10, 298],

  // Shift 301 (3)
  ['w10_a_controvertido', 'controvertido', 'controvertida', 'controvertidos', 'controvertidas', 'controversial / disputed', 'ser', ['object'], 'work_school', 10, 301],
  ['w10_a_irrefutable', 'irrefutable', 'irrefutable', 'irrefutables', 'irrefutables', 'irrefutable', 'ser', ['object'], 'work_school', 10, 301],
  ['w10_a_contundente', 'contundente', 'contundente', 'contundentes', 'contundentes', 'forceful / decisive', 'ser', ['object'], 'work_school', 10, 301],

  // Shift 302 (3)
  ['w10_a_congruente', 'congruente', 'congruente', 'congruentes', 'congruentes', 'congruent / consistent', 'ser', ['object', 'person'], 'work_school', 10, 302],
  ['w10_a_hipotetico', 'hipotético', 'hipotética', 'hipotéticos', 'hipotéticas', 'hypothetical', 'ser', ['object'], 'work_school', 10, 302],
  ['w10_a_contradictorio', 'contradictorio', 'contradictoria', 'contradictorios', 'contradictorias', 'contradictory', 'ser', ['object'], 'work_school', 10, 302],

  // Shift 305 — Precision & Scientific Adjectives (13)
  ['w10_a_drastico', 'drástico', 'drástica', 'drásticos', 'drásticas', 'drastic / stringent', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_practicable', 'practicable', 'practicable', 'practicables', 'practicables', 'workable / practicable', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_acreditado', 'acreditado', 'acreditada', 'acreditados', 'acreditadas', 'accredited / verified', 'ser', ['object', 'person'], 'work_school', 10, 305],
  ['w10_a_verosimil', 'verosímil', 'verosímil', 'verosímiles', 'verosímiles', 'plausible / believable', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_rigido', 'rígido', 'rígida', 'rígidos', 'rígidas', 'rigid / stiff', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_exhaustivo', 'exhaustivo', 'exhaustiva', 'exhaustivos', 'exhaustivas', 'exhaustive / thorough', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_escrupuloso', 'escrupuloso', 'escrupulosa', 'escrupulosos', 'escrupulosas', 'scrupulous / meticulous', 'ser', ['object', 'person'], 'work_school', 10, 305],
  ['w10_a_transitorio', 'transitorio', 'transitoria', 'transitorios', 'transitorias', 'transitional / temporary', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_inapelable', 'inapelable', 'inapelable', 'inapelables', 'inapelables', 'final / unappealable', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_fehaciente', 'fehaciente', 'fehaciente', 'fehacientes', 'fehacientes', 'conclusive / irrefutable', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_nulo', 'nulo', 'nula', 'nulos', 'nulas', 'null / void', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_adverso', 'adverso', 'adversa', 'adversos', 'adversas', 'adverse / unfavorable', 'ser', ['object'], 'work_school', 10, 305],
  ['w10_a_propicio', 'propicio', 'propicia', 'propicios', 'propicias', 'propitious / favorable', 'ser', ['object'], 'work_school', 10, 305],

  // Shift 307 (3)
  ['w10_a_gradual', 'gradual', 'gradual', 'graduales', 'graduales', 'gradual', 'ser', ['object'], 'work_school', 10, 307],
  ['w10_a_paulatino', 'paulatino', 'paulatina', 'paulatinos', 'paulatinas', 'step-by-step / gradual', 'ser', ['object'], 'work_school', 10, 307],
  ['w10_a_irreversible', 'irreversible', 'irreversible', 'irreversibles', 'irreversibles', 'irreversible', 'ser', ['object'], 'work_school', 10, 307],

  // Shift 308 (3)
  ['w10_a_etico', 'ético', 'ética', 'éticos', 'éticas', 'ethical', 'ser', ['object', 'person'], 'work_school', 10, 308],
  ['w10_a_licito', 'lícito', 'lícita', 'lícitos', 'lícitas', 'lawful / licit', 'ser', ['object'], 'work_school', 10, 308],
  ['w10_a_diafano', 'diáfano', 'diáfana', 'diáfanos', 'diáfanas', 'crystal-clear / transparent', 'ser', ['object', 'place'], 'work_school', 10, 308],

  // Shift 311 (4)
  ['w10_a_neutral', 'neutral', 'neutral', 'neutrales', 'neutrales', 'neutral', 'ser', ['object', 'person'], 'work_school', 10, 311],
  ['w10_a_subjetivo', 'subjetivo', 'subjetiva', 'subjetivos', 'subjetivas', 'subjective', 'ser', ['object'], 'work_school', 10, 311],
  ['w10_a_primordial', 'primordial', 'primordial', 'primordiales', 'primordiales', 'paramount / primary', 'ser', ['object'], 'work_school', 10, 311],
  ['w10_a_pertinente', 'pertinente', 'pertinente', 'pertinentes', 'pertinentes', 'pertinent / apt', 'ser', ['object'], 'work_school', 10, 311],

  // Shift 313 (3)
  ['w10_a_opuesto', 'opuesto', 'opuesta', 'opuestos', 'opuestas', 'opposite / opposing', 'both', ['object'], 'connectors', 10, 313],
  ['w10_a_complementario', 'complementario', 'complementaria', 'complementarios', 'complementarias', 'complementary', 'ser', ['object'], 'connectors', 10, 313],
  ['w10_a_equivalente', 'equivalente', 'equivalente', 'equivalentes', 'equivalentes', 'equivalent', 'ser', ['object'], 'connectors', 10, 313],

  // Shift 314 (4)
  ['w10_a_concebible', 'concebible', 'concebible', 'concebibles', 'concebibles', 'conceivable', 'ser', ['object'], 'work_school', 10, 314],
  ['w10_a_incierto', 'incierto', 'incierta', 'inciertos', 'inciertas', 'uncertain', 'ser', ['object'], 'work_school', 10, 314],
  ['w10_a_inminente', 'inminente', 'inminente', 'inminentes', 'inminentes', 'imminent', 'ser', ['object'], 'work_school', 10, 314],
  ['w10_a_cautelar', 'cautelar', 'cautelar', 'cautelares', 'cautelares', 'precautionary / interim', 'ser', ['object'], 'work_school', 10, 314],

  // Shift 316 (5)
  ['w10_a_preceptivo', 'preceptivo', 'preceptiva', 'preceptivos', 'preceptivas', 'mandatory / prescribed', 'ser', ['object'], 'work_school', 10, 316],
  ['w10_a_facultativo', 'facultativo', 'facultativa', 'facultativos', 'facultativas', 'optional / discretionary', 'ser', ['object'], 'work_school', 10, 316],
  ['w10_a_consensuado', 'consensuado', 'consensuada', 'consensuados', 'consensuadas', 'agreed by consensus', 'both', ['object'], 'work_school', 10, 316],
  ['w10_a_imperioso', 'imperioso', 'imperiosa', 'imperiosos', 'imperiosas', 'pressing / imperative', 'ser', ['object'], 'work_school', 10, 316],
  ['w10_a_realizable', 'realizable', 'realizable', 'realizables', 'realizables', 'achievable / feasible', 'ser', ['object'], 'work_school', 10, 316],
];

export const W10_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W10_ADJ_TUPLES);
