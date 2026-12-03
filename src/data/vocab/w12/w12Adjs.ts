import { AdjectiveEntry } from '../../../types/game';
import { AdjTuple, buildAdjs } from '../vocabPackBuilders';

/**
 * World 12 Adjectives (Lv.353–384 · B2 Fluency: Economic, Diplomatic, Rhetorical & High-Impact B2 Modifiers).
 */
const W12_ADJ_TUPLES: AdjTuple[] = [
  // Shift 353 (3)
  ['w12_a_comercial', 'comercial', 'comercial', 'comerciales', 'comerciales', 'commercial / trade', 'ser', ['object'], 'shopping', 12, 353],
  ['w12_a_provechoso', 'provechoso', 'provechosa', 'provechosos', 'provechosas', 'rewarding / profitable', 'ser', ['object'], 'shopping', 12, 353],
  ['w12_a_pujante', 'pujante', 'pujante', 'pujantes', 'pujantes', 'booming / thriving', 'ser', ['object', 'place'], 'shopping', 12, 353],

  // Shift 354 (3)
  ['w12_a_tributario', 'tributario', 'tributaria', 'tributarios', 'tributarias', 'tax-related / fiscal', 'ser', ['object'], 'shopping', 12, 354],
  ['w12_a_bursatil', 'bursátil', 'bursátil', 'bursátiles', 'bursátiles', 'stock-market / financial', 'ser', ['object'], 'shopping', 12, 354],
  ['w12_a_ponderado', 'ponderado', 'ponderada', 'ponderados', 'ponderadas', 'measured / well-balanced', 'both', ['object', 'person'], 'work_school', 12, 354],

  // Shift 356 (3)
  ['w12_a_binacional', 'binacional', 'binacional', 'binacionales', 'binacionales', 'binational', 'ser', ['object'], 'work_school', 12, 356],
  ['w12_a_multilateral', 'multilateral', 'multilateral', 'multilaterales', 'multilaterales', 'multilateral', 'ser', ['object'], 'work_school', 12, 356],
  ['w12_a_hegemonico', 'hegemónico', 'hegemónica', 'hegemónicos', 'hegemónicas', 'hegemonic / dominant', 'ser', ['object', 'person'], 'work_school', 12, 356],

  // Shift 357 (4)
  ['w12_a_filantropico', 'filantrópico', 'filantrópica', 'filantrópicos', 'filantrópicas', 'philanthropic', 'ser', ['object', 'person'], 'work_school', 12, 357],
  ['w12_a_pacificador', 'pacificador', 'pacificadora', 'pacificadores', 'pacificadoras', 'peacemaking / pacifying', 'ser', ['person', 'object'], 'work_school', 12, 357],
  ['w12_a_tirante', 'tirante', 'tirante', 'tirantes', 'tirantes', 'strained / tense', 'both', ['object'], 'work_school', 12, 357],
  ['w12_a_apremiante', 'apremiante', 'apremiante', 'apremiantes', 'apremiantes', 'pressing / urgent', 'ser', ['object'], 'work_school', 12, 357],

  // Shift 359 (3)
  ['w12_a_locuaz', 'locuaz', 'locuaz', 'locuaces', 'locuaces', 'articulate / eloquent', 'ser', ['person', 'object'], 'work_school', 12, 359],
  ['w12_a_escueto', 'escueto', 'escueta', 'escuetos', 'escuetas', 'succinct / terse', 'ser', ['object', 'person'], 'work_school', 12, 359],
  ['w12_a_sugestivo', 'sugestivo', 'sugestiva', 'sugestivos', 'sugestivas', 'compelling / evocative', 'ser', ['person', 'object'], 'work_school', 12, 359],

  // Shift 361 (3)
  ['w12_a_coloquial', 'coloquial', 'coloquial', 'coloquiales', 'coloquiales', 'colloquial', 'ser', ['object'], 'connectors', 12, 361],
  ['w12_a_agudo', 'agudo', 'aguda', 'agudos', 'agudas', 'sharp-witted / acute', 'ser', ['person', 'object'], 'hobbies', 12, 361],
  ['w12_a_expresivo', 'expresivo', 'expresiva', 'expresivos', 'expresivas', 'expressive', 'ser', ['person', 'object'], 'hobbies', 12, 361],

  // Shift 362 (3)
  ['w12_a_figurado', 'figurado', 'figurada', 'figurados', 'figuradas', 'figurative', 'ser', ['object'], 'connectors', 12, 362],
  ['w12_a_literal', 'literal', 'literal', 'literales', 'literales', 'literal', 'ser', ['object'], 'connectors', 12, 362],
  ['w12_a_oportuno', 'oportuno', 'oportuna', 'oportunos', 'oportunas', 'timely / fitting', 'ser', ['object'], 'work_school', 12, 362],

  // Shift 365 (4)
  ['w12_a_ambiguo', 'ambiguo', 'ambigua', 'ambiguos', 'ambiguas', 'ambiguous', 'ser', ['object'], 'work_school', 12, 365],
  ['w12_a_implicito', 'implícito', 'implícita', 'implícitos', 'implícitas', 'implicit', 'ser', ['object'], 'work_school', 12, 365],
  ['w12_a_explicito', 'explícito', 'explícita', 'explícitos', 'explícitas', 'explicit', 'ser', ['object'], 'work_school', 12, 365],
  ['w12_a_comedido', 'comedido', 'comedida', 'comedidos', 'comedidas', 'measured / courteous', 'ser', ['person'], 'greetings', 12, 365],

  // Shift 366 (3)
  ['w12_a_acertado', 'acertado', 'acertada', 'acertados', 'acertadas', 'wise / spot-on', 'ser', ['object'], 'work_school', 12, 366],
  ['w12_a_erroneo', 'erróneo', 'errónea', 'erróneos', 'erróneas', 'erroneous / mistaken', 'ser', ['object'], 'work_school', 12, 366],
  ['w12_a_estancado', 'estancado', 'estancada', 'estancados', 'estancadas', 'stalled / stagnant', 'estar', ['object'], 'work_school', 12, 366],

  // Shift 369 (4)
  ['w12_a_incisivo', 'incisivo', 'incisiva', 'incisivos', 'incisivas', 'incisive / sharp', 'ser', ['object', 'person'], 'work_school', 12, 369],
  ['w12_a_sesgado', 'sesgado', 'sesgada', 'sesgados', 'sesgadas', 'biased / skewed', 'both', ['object'], 'work_school', 12, 369],
  ['w12_a_tendencioso', 'tendencioso', 'tendenciosa', 'tendenciosos', 'tendenciosas', 'tendentious / slanted', 'ser', ['object', 'person'], 'work_school', 12, 369],
  ['w12_a_informativo', 'informativo', 'informativa', 'informativos', 'informativas', 'informative / news-based', 'ser', ['object'], 'work_school', 12, 369],

  // Shift 371 (3)
  ['w12_a_tenaz', 'tenaz', 'tenaz', 'tenaces', 'tenaces', 'tenacious / steadfast', 'ser', ['person'], 'work_school', 12, 371],
  ['w12_a_persistente', 'persistente', 'persistente', 'persistentes', 'persistentes', 'persistent', 'ser', ['object', 'person'], 'work_school', 12, 371],
  ['w12_a_progresivo', 'progresivo', 'progresiva', 'progresivos', 'progresivas', 'progressive / ongoing', 'ser', ['object'], 'work_school', 12, 371],

  // Shift 372 (3)
  ['w12_a_consecutivo', 'consecutivo', 'consecutiva', 'consecutivos', 'consecutivas', 'consecutive', 'ser', ['object'], 'connectors', 12, 372],
  ['w12_a_simultaneo', 'simultáneo', 'simultánea', 'simultáneos', 'simultáneas', 'simultaneous', 'ser', ['object'], 'connectors', 12, 372],
  ['w12_a_correlativo', 'correlativo', 'correlativa', 'correlativos', 'correlativas', 'correlative / corresponding', 'ser', ['object'], 'connectors', 12, 372],

  // Shift 375 — High-Impact B2 Adjectives (13)
  ['w12_a_decisorio', 'decisorio', 'decisoria', 'decisorios', 'decisorias', 'decisive / determining', 'ser', ['object'], 'work_school', 12, 375],
  ['w12_a_unanime', 'unánime', 'unánime', 'unánimes', 'unánimes', 'unanimous', 'ser', ['object'], 'work_school', 12, 375],
  ['w12_a_integral', 'integral', 'integral', 'integrales', 'integrales', 'comprehensive / integral', 'ser', ['object'], 'work_school', 12, 375],
  ['w12_a_rotundo', 'rotundo', 'rotunda', 'rotundos', 'rotundas', 'resounding / flat-out', 'ser', ['object'], 'work_school', 12, 375],
  ['w12_a_notorio', 'notorio', 'notoria', 'notorios', 'notorias', 'notable / conspicuous', 'ser', ['object'], 'work_school', 12, 375],
  ['w12_a_categorico', 'categórico', 'categórica', 'categóricos', 'categóricas', 'categorical / emphatic', 'ser', ['object', 'person'], 'work_school', 12, 375],
  ['w12_a_pudiente', 'pudiente', 'pudiente', 'pudientes', 'pudientes', 'affluent / financially sound', 'ser', ['person', 'object'], 'shopping', 12, 375],
  ['w12_a_idoneo', 'idóneo', 'idónea', 'idóneos', 'idóneas', 'ideal / suitable', 'ser', ['object', 'person'], 'work_school', 12, 375],
  ['w12_a_ejecutivo', 'ejecutivo', 'ejecutiva', 'ejecutivos', 'ejecutivas', 'executive / decisive', 'ser', ['person', 'object'], 'work_school', 12, 375],
  ['w12_a_meridiano', 'meridiano', 'meridiana', 'meridianos', 'meridianas', 'crystal-clear / unmistakable', 'ser', ['object'], 'work_school', 12, 375],
  ['w12_a_sustancial', 'sustancial', 'sustancial', 'sustanciales', 'sustanciales', 'substantial', 'ser', ['object'], 'work_school', 12, 375],
  ['w12_a_esceptico', 'escéptico', 'escéptica', 'escépticos', 'escépticas', 'skeptical', 'both', ['person'], 'work_school', 12, 375],
  ['w12_a_expedito', 'expedito', 'expedita', 'expeditos', 'expeditas', 'expeditious / swift', 'ser', ['object'], 'work_school', 12, 375],

  // Shift 377 (3)
  ['w12_a_subito', 'súbito', 'súbita', 'súbitos', 'súbitas', 'sudden / abrupt', 'ser', ['object'], 'connectors', 12, 377],
  ['w12_a_fortuito', 'fortuito', 'fortuita', 'fortuitos', 'fortuitas', 'fortuitous / unforeseen', 'ser', ['object'], 'connectors', 12, 377],
  ['w12_a_desapercibido', 'desapercibido', 'desapercibida', 'desapercibidos', 'desapercibidas', 'unnoticed', 'both', ['person', 'object'], 'connectors', 12, 377],

  // Shift 378 (3)
  ['w12_a_programatico', 'programático', 'programática', 'programáticos', 'programáticas', 'programmatic / strategic', 'ser', ['object'], 'work_school', 12, 378],
  ['w12_a_osado', 'osado', 'osada', 'osados', 'osadas', 'bold / daring', 'ser', ['person', 'object'], 'work_school', 12, 378],
  ['w12_a_autonomo', 'autónomo', 'autónoma', 'autónomos', 'autónomas', 'autonomous / self-employed', 'ser', ['person', 'object'], 'work_school', 12, 378],

  // Shift 380 (4)
  ['w12_a_fluido', 'fluido', 'fluida', 'fluidos', 'fluidas', 'fluent / smooth', 'ser', ['object'], 'work_school', 12, 380],
  ['w12_a_floreciente', 'floreciente', 'floreciente', 'florecientes', 'florecientes', 'flourishing / thriving', 'ser', ['place', 'object'], 'shopping', 12, 380],
  ['w12_a_global', 'global', 'global', 'globales', 'globales', 'global', 'ser', ['object'], 'work_school', 12, 380],
  ['w12_a_intachable', 'intachable', 'intachable', 'intachables', 'intachables', 'irreproachable / spotless', 'ser', ['object', 'person'], 'work_school', 12, 380],
];

export const W12_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W12_ADJ_TUPLES);
