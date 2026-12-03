import { AdjectiveEntry } from '../../../types/game';
import { AdjTuple, buildAdjs } from '../vocabPackBuilders';

/**
 * World 11 Adjectives (Lv.321–352 · Solid B2: Literary, Aesthetic, Psychological, Social & Universal Glue).
 */
const W11_ADJ_TUPLES: AdjTuple[] = [
  // Shift 321 (3)
  ['w11_a_literario', 'literario', 'literaria', 'literarios', 'literarias', 'literary', 'ser', ['object'], 'hobbies', 11, 321],
  ['w11_a_narrativo', 'narrativo', 'narrativa', 'narrativos', 'narrativas', 'narrative', 'ser', ['object'], 'hobbies', 11, 321],
  ['w11_a_poetico', 'poético', 'poética', 'poéticos', 'poéticas', 'poetic', 'ser', ['object'], 'hobbies', 11, 321],

  // Shift 322 (4)
  ['w11_a_insolito', 'insólito', 'insólita', 'insólitos', 'insólitas', 'unprecedented / unusual', 'ser', ['object'], 'hobbies', 11, 322],
  ['w11_a_satirico', 'satírico', 'satírica', 'satíricos', 'satíricas', 'satirical', 'ser', ['object'], 'hobbies', 11, 322],
  ['w11_a_ironico', 'irónico', 'irónica', 'irónicos', 'irónicas', 'ironic', 'ser', ['object', 'person'], 'hobbies', 11, 322],
  ['w11_a_insigne', 'insigne', 'insigne', 'insignes', 'insignes', 'distinguished / illustrious', 'ser', ['person', 'object'], 'hobbies', 11, 322],

  // Shift 324 (3)
  ['w11_a_pictorico', 'pictórico', 'pictórica', 'pictóricos', 'pictóricas', 'pictorial / painterly', 'ser', ['object'], 'hobbies', 11, 324],
  ['w11_a_abstracto', 'abstracto', 'abstracta', 'abstractos', 'abstractas', 'abstract', 'ser', ['object'], 'hobbies', 11, 324],
  ['w11_a_armonioso', 'armonioso', 'armoniosa', 'armoniosos', 'armoniosas', 'harmonious', 'ser', ['object', 'place'], 'hobbies', 11, 324],

  // Shift 325 (3)
  ['w11_a_escenico', 'escénico', 'escénica', 'escénicos', 'escénicas', 'scenic / stage-related', 'ser', ['object'], 'hobbies', 11, 325],
  ['w11_a_dramatico', 'dramático', 'dramática', 'dramáticos', 'dramáticas', 'dramatic', 'ser', ['object'], 'hobbies', 11, 325],
  ['w11_a_conmovedor', 'conmovedor', 'conmovedora', 'conmovedores', 'conmovedoras', 'moving / touching', 'ser', ['object'], 'hobbies', 11, 325],

  // Shift 327 (4)
  ['w11_a_vetusto', 'vetusto', 'vetusta', 'vetustos', 'vetustas', 'ancient / timeworn', 'ser', ['object', 'place'], 'hobbies', 11, 327],
  ['w11_a_mitico', 'mítico', 'mítica', 'míticos', 'míticas', 'mythical / legendary', 'ser', ['object', 'person'], 'hobbies', 11, 327],
  ['w11_a_iconico', 'icónico', 'icónica', 'icónicos', 'icónicas', 'iconic', 'ser', ['object', 'place'], 'hobbies', 11, 327],
  ['w11_a_patrimonial', 'patrimonial', 'patrimonial', 'patrimoniales', 'patrimoniales', 'heritage-related', 'ser', ['object', 'place'], 'hobbies', 11, 327],

  // Shift 329 (4)
  ['w11_a_filosofico', 'filosófico', 'filosófica', 'filosóficos', 'filosóficas', 'philosophical', 'ser', ['object'], 'work_school', 11, 329],
  ['w11_a_racional', 'racional', 'racional', 'racionales', 'racionales', 'rational', 'ser', ['person', 'object'], 'work_school', 11, 329],
  ['w11_a_existencial', 'existencial', 'existencial', 'existenciales', 'existenciales', 'existential', 'ser', ['object'], 'work_school', 11, 329],
  ['w11_a_paradojico', 'paradójico', 'paradójica', 'paradójicos', 'paradójicas', 'paradoxical', 'ser', ['object'], 'work_school', 11, 329],

  // Shift 330 (3)
  ['w11_a_cognitivo', 'cognitivo', 'cognitiva', 'cognitivos', 'cognitivas', 'cognitive', 'ser', ['object'], 'health', 11, 330],
  ['w11_a_intuitivo', 'intuitivo', 'intuitiva', 'intuitivos', 'intuitivas', 'intuitive', 'ser', ['person', 'object'], 'health', 11, 330],
  ['w11_a_clarividente', 'clarividente', 'clarividente', 'clarividentes', 'clarividentes', 'clear-sighted / perceptive', 'both', ['person', 'object'], 'health', 11, 330],

  // Shift 333 (4)
  ['w11_a_empatico', 'empático', 'empática', 'empáticos', 'empáticas', 'empathetic', 'ser', ['person'], 'health', 11, 333],
  ['w11_a_elegiaco', 'elegíaco', 'elegíaca', 'elegíacos', 'elegíacas', 'elegiac / wistful', 'both', ['person', 'object'], 'health', 11, 333],
  ['w11_a_susceptible', 'susceptible', 'susceptible', 'susceptibles', 'susceptibles', 'susceptible / sensitive', 'both', ['person', 'object'], 'health', 11, 333],
  ['w11_a_introspectivo', 'introspectivo', 'introspectiva', 'introspectivos', 'introspectivas', 'introspective', 'ser', ['person', 'object'], 'health', 11, 333],

  // Shift 334 (4)
  ['w11_a_introvertido', 'introvertido', 'introvertida', 'introvertidos', 'introvertidas', 'introverted', 'ser', ['person'], 'family', 11, 334],
  ['w11_a_extrovertido', 'extrovertido', 'extrovertida', 'extrovertidos', 'extrovertidas', 'extroverted', 'ser', ['person'], 'family', 11, 334],
  ['w11_a_juicioso', 'juicioso', 'juiciosa', 'juiciosos', 'juiciosas', 'judicious / level-headed', 'ser', ['person', 'object'], 'family', 11, 334],
  ['w11_a_taciturno', 'taciturno', 'taciturna', 'taciturnos', 'taciturnas', 'taciturn / quiet', 'ser', ['person'], 'family', 11, 334],

  // Shift 337 (4)
  ['w11_a_desinteresado', 'desinteresado', 'desinteresada', 'desinteresados', 'desinteresadas', 'selfless / disinterested', 'ser', ['person', 'object'], 'work_school', 11, 337],
  ['w11_a_inclusivo', 'inclusivo', 'inclusiva', 'inclusivos', 'inclusivas', 'inclusive', 'ser', ['object', 'place'], 'work_school', 11, 337],
  ['w11_a_equitativo', 'equitativo', 'equitativa', 'equitativos', 'equitativas', 'equitable / fair', 'ser', ['object'], 'work_school', 11, 337],
  ['w11_a_cosmopolita', 'cosmopolita', 'cosmopolita', 'cosmopolitas', 'cosmopolitas', 'cosmopolitan', 'ser', ['place', 'person'], 'travel', 11, 337],

  // Shift 339 (3)
  ['w11_a_medular', 'medular', 'medular', 'medulares', 'medulares', 'core / pivotal', 'ser', ['object'], 'work_school', 11, 339],
  ['w11_a_inherente', 'inherente', 'inherente', 'inherentes', 'inherentes', 'inherent', 'ser', ['object'], 'work_school', 11, 339],
  ['w11_a_transversal', 'transversal', 'transversal', 'transversales', 'transversales', 'cross-cutting', 'ser', ['object'], 'work_school', 11, 339],

  // Shift 340 (4)
  ['w11_a_plural', 'plural', 'plural', 'plurales', 'plurales', 'plural / diverse', 'ser', ['object'], 'work_school', 11, 340],
  ['w11_a_dialogante', 'dialogante', 'dialogante', 'dialogantes', 'dialogantes', 'open to dialogue', 'ser', ['person', 'object'], 'work_school', 11, 340],
  ['w11_a_comunitario', 'comunitario', 'comunitaria', 'comunitarios', 'comunitarias', 'community-based', 'ser', ['object'], 'work_school', 11, 340],
  ['w11_a_reivindicativo', 'reivindicativo', 'reivindicativa', 'reivindicativos', 'reivindicativas', 'advocacy-driven / protest', 'ser', ['object'], 'work_school', 11, 340],

  // Shift 343 — Aesthetic & Tone Adjectives (13)
  ['w11_a_prosaico', 'prosaico', 'prosaica', 'prosaicos', 'prosaicas', 'prosaic / commonplace', 'ser', ['object'], 'work_school', 11, 343],
  ['w11_a_foraneo', 'foráneo', 'foránea', 'foráneos', 'foráneas', 'foreign / outside', 'ser', ['object', 'person'], 'work_school', 11, 343],
  ['w11_a_sutil', 'sutil', 'sutil', 'sutiles', 'sutiles', 'subtle', 'ser', ['object'], 'hobbies', 11, 343],
  ['w11_a_evocador', 'evocador', 'evocadora', 'evocadores', 'evocadoras', 'evocative', 'ser', ['object', 'place'], 'hobbies', 11, 343],
  ['w11_a_visceral', 'visceral', 'visceral', 'viscerales', 'viscerales', 'visceral / deep-seated', 'ser', ['object'], 'hobbies', 11, 343],
  ['w11_a_superficial', 'superficial', 'superficial', 'superficiales', 'superficiales', 'superficial / shallow', 'ser', ['object', 'person'], 'work_school', 11, 343],
  ['w11_a_modernista', 'modernista', 'modernista', 'modernistas', 'modernistas', 'modernist', 'ser', ['object', 'person'], 'hobbies', 11, 343],
  ['w11_a_efimero', 'efímero', 'efímera', 'efímeros', 'efímeras', 'ephemeral / fleeting', 'ser', ['object'], 'hobbies', 11, 343],
  ['w11_a_perdurable', 'perdurable', 'perdurable', 'perdurables', 'perdurables', 'enduring / lasting', 'ser', ['object'], 'hobbies', 11, 343],
  ['w11_a_sobresaliente', 'sobresaliente', 'sobresaliente', 'sobresalientes', 'sobresalientes', 'outstanding', 'ser', ['person', 'object'], 'work_school', 11, 343],
  ['w11_a_genuino', 'genuino', 'genuina', 'genuinos', 'genuinas', 'genuine / authentic', 'ser', ['object', 'person'], 'hobbies', 11, 343],
  ['w11_a_peculiar', 'peculiar', 'peculiar', 'peculiares', 'peculiares', 'peculiar / distinctive', 'ser', ['object', 'person'], 'hobbies', 11, 343],
  ['w11_a_sobrio', 'sobrio', 'sobria', 'sobrios', 'sobrias', 'restrained / understated', 'ser', ['object', 'place'], 'hobbies', 11, 343],

  // Shift 345 (3)
  ['w11_a_reflexivo', 'reflexivo', 'reflexiva', 'reflexivos', 'reflexivas', 'reflective / thoughtful', 'ser', ['person', 'object'], 'work_school', 11, 345],
  ['w11_a_analitico', 'analítico', 'analítica', 'analíticos', 'analíticas', 'analytical', 'ser', ['person', 'object'], 'work_school', 11, 345],
  ['w11_a_perspicaz', 'perspicaz', 'perspicaz', 'perspicaces', 'perspicaces', 'perceptive / insightful', 'ser', ['person', 'object'], 'work_school', 11, 345],

  // Shift 346 (3)
  ['w11_a_transgresor', 'transgresor', 'transgresora', 'transgresores', 'transgresoras', 'groundbreaking / boundary-pushing', 'ser', ['object', 'person'], 'hobbies', 11, 346],
  ['w11_a_atemporal', 'atemporal', 'atemporal', 'atemporales', 'atemporales', 'timeless', 'ser', ['object'], 'hobbies', 11, 346],
  ['w11_a_prestigioso', 'prestigioso', 'prestigiosa', 'prestigiosos', 'prestigiosas', 'prestigious', 'ser', ['person', 'place', 'object'], 'work_school', 11, 346],

  // Shift 348 (4)
  ['w11_a_humanista', 'humanista', 'humanista', 'humanistas', 'humanistas', 'humanistic', 'ser', ['person', 'object'], 'work_school', 11, 348],
  ['w11_a_intelectual', 'intelectual', 'intelectual', 'intelectuales', 'intelectuales', 'intellectual', 'ser', ['person', 'object'], 'work_school', 11, 348],
  ['w11_a_ilustrado', 'ilustrado', 'ilustrada', 'ilustrados', 'ilustradas', 'illustrated / enlightened', 'ser', ['object', 'person'], 'hobbies', 11, 348],
  ['w11_a_enriquecedor', 'enriquecedor', 'enriquecedora', 'enriquecedores', 'enriquecedoras', 'enriching', 'ser', ['object'], 'hobbies', 11, 348],
];

export const W11_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W11_ADJ_TUPLES);
