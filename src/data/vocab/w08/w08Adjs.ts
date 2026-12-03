import { AdjectiveEntry } from '../../../types/game';
import { AdjTuple, buildAdjs } from '../vocabPackBuilders';

/**
 * World 8 Adjectives (Lv.225–256 · Upper B1): Emotions, Personality, Relationships & Subjunctive Triggers.
 */
const W08_ADJ_TUPLES: AdjTuple[] = [
  // Shift 225 (x1)
  ['w08_a_fiel', 'fiel', 'fiel', 'fieles', 'fieles', 'loyal / faithful', 'ser', ['person'], 'family', 8, 225],
  ['w08_a_intimo', 'íntimo', 'íntima', 'íntimos', 'íntimas', 'close / intimate', 'ser', ['person', 'object'], 'family', 8, 225],
  ['w08_a_leal', 'leal', 'leal', 'leales', 'leales', 'loyal / staunch', 'ser', ['person'], 'family', 8, 225],
  ['w08_a_afin', 'afín', 'afín', 'afines', 'afines', 'like-minded / kindred', 'ser', ['person', 'object'], 'family', 8, 225],
  ['w08_a_cordial', 'cordial', 'cordial', 'cordiales', 'cordiales', 'warm / cordial', 'ser', ['person', 'object'], 'greetings', 8, 225],

  // Shift 226 (x2)
  ['w08_a_enamorado', 'enamorado', 'enamorada', 'enamorados', 'enamoradas', 'in love', 'estar', ['person'], 'family', 8, 226],
  ['w08_a_casado', 'casado', 'casada', 'casados', 'casadas', 'married', 'estar', ['person'], 'family', 8, 226],
  ['w08_a_soltero', 'soltero', 'soltera', 'solteros', 'solteras', 'single / unmarried', 'estar', ['person'], 'family', 8, 226],
  ['w08_a_romantico', 'romántico', 'romántica', 'románticos', 'románticas', 'romantic', 'ser', ['person', 'object'], 'family', 8, 226],
  ['w08_a_apasionado', 'apasionado', 'apasionada', 'apasionados', 'apasionadas', 'passionate', 'ser', ['person', 'object'], 'family', 8, 226],

  // Shift 228 (x4)
  ['w08_a_unido', 'unido', 'unida', 'unidos', 'unidas', 'close-knit / united', 'estar', ['person'], 'family', 8, 228],
  ['w08_a_protector', 'protector', 'protectora', 'protectores', 'protectoras', 'protective', 'ser', ['person'], 'family', 8, 228],
  ['w08_a_maternal', 'maternal', 'maternal', 'maternales', 'maternales', 'maternal / motherly', 'ser', ['person', 'object'], 'family', 8, 228],
  ['w08_a_paternal', 'paternal', 'paternal', 'paternales', 'paternales', 'paternal / fatherly', 'ser', ['person', 'object'], 'family', 8, 228],
  ['w08_a_filial', 'filial', 'filial', 'filiales', 'filiales', 'filial', 'ser', ['object'], 'family', 8, 228],

  // Shift 229 (x5)
  ['w08_a_ilusionado', 'ilusionado', 'ilusionada', 'ilusionados', 'ilusionadas', 'excited / hopeful', 'estar', ['person'], 'family', 8, 229],
  ['w08_a_optimista', 'optimista', 'optimista', 'optimistas', 'optimistas', 'optimistic', 'ser', ['person', 'object'], 'family', 8, 229],
  ['w08_a_dichoso', 'dichoso', 'dichosa', 'dichosos', 'dichosas', 'blissful / fortunate', 'ser', ['person', 'object'], 'family', 8, 229],
  ['w08_a_euforico', 'eufórico', 'eufórica', 'eufóricos', 'eufóricas', 'euphoric / elated', 'estar', ['person'], 'family', 8, 229],
  ['w08_a_esperanzado', 'esperanzado', 'esperanzada', 'esperanzados', 'esperanzadas', 'hopeful', 'estar', ['person'], 'family', 8, 229],

  // Shift 231 (x7)
  ['w08_a_conveniente', 'conveniente', 'conveniente', 'convenientes', 'convenientes', 'advisable / convenient', 'ser', ['object'], 'family', 8, 231],
  ['w08_a_aconsejable', 'aconsejable', 'aconsejable', 'aconsejables', 'aconsejables', 'advisable', 'ser', ['object'], 'family', 8, 231],
  ['w08_a_deseable', 'deseable', 'deseable', 'deseables', 'deseables', 'desirable', 'ser', ['object'], 'family', 8, 231],
  ['w08_a_recomendable', 'recomendable', 'recomendable', 'recomendables', 'recomendables', 'recommendable / advisable', 'ser', ['object'], 'family', 8, 231],

  // Shift 233 (x9)
  ['w08_a_ansioso', 'ansioso', 'ansiosa', 'ansiosos', 'ansiosas', 'anxious / eager', 'estar', ['person'], 'health', 8, 233],
  ['w08_a_inseguro', 'inseguro', 'insegura', 'inseguros', 'inseguras', 'insecure / unsure', 'both', ['person', 'object'], 'health', 8, 233],
  ['w08_a_dudoso', 'dudoso', 'dudosa', 'dudosos', 'dudosas', 'doubtful / uncertain', 'ser', ['object'], 'family', 8, 233],
  ['w08_a_agobiado', 'agobiado', 'agobiada', 'agobiados', 'agobiadas', 'overwhelmed', 'estar', ['person'], 'health', 8, 233],
  ['w08_a_inquieto', 'inquieto', 'inquieta', 'inquietos', 'inquietas', 'restless / uneasy', 'both', ['person'], 'health', 8, 233],
  ['w08_a_receloso', 'receloso', 'recelosa', 'recelosos', 'recelosas', 'wary / suspicious', 'ser', ['person'], 'family', 8, 233],

  // Shift 234 (x10)
  ['w08_a_decepcionado', 'decepcionado', 'decepcionada', 'decepcionados', 'decepcionadas', 'disappointed', 'estar', ['person'], 'family', 8, 234],
  ['w08_a_solitario', 'solitario', 'solitaria', 'solitarios', 'solitarias', 'lonely / solitary', 'ser', ['person', 'place'], 'family', 8, 234],
  ['w08_a_doloroso', 'doloroso', 'dolorosa', 'dolorosos', 'dolorosas', 'painful', 'ser', ['object'], 'health', 8, 234],
  ['w08_a_desanimado', 'desanimado', 'desanimada', 'desanimados', 'desanimadas', 'discouraged', 'estar', ['person'], 'family', 8, 234],
  ['w08_a_melancolico', 'melancólico', 'melancólica', 'melancólicos', 'melancólicas', 'melancholic', 'both', ['person', 'object'], 'family', 8, 234],
  ['w08_a_desolado', 'desolado', 'desolada', 'desolados', 'desoladas', 'heartbroken / desolate', 'estar', ['person', 'place'], 'family', 8, 234],
  ['w08_a_afligido', 'afligido', 'afligida', 'afligidos', 'afligidas', 'grief-stricken / distressed', 'estar', ['person'], 'family', 8, 234],

  // Shift 237 (x13)
  ['w08_a_molesto', 'molesto', 'molesta', 'molestos', 'molestas', 'annoyed / bothersome', 'both', ['person', 'object'], 'family', 8, 237],
  ['w08_a_celoso', 'celoso', 'celosa', 'celosos', 'celosas', 'jealous', 'both', ['person'], 'family', 8, 237],
  ['w08_a_frustrado', 'frustrado', 'frustrada', 'frustrados', 'frustradas', 'frustrated', 'estar', ['person'], 'family', 8, 237],
  ['w08_a_tenso', 'tenso', 'tensa', 'tensos', 'tensas', 'tense', 'estar', ['person', 'object'], 'family', 8, 237],
  ['w08_a_indignado', 'indignado', 'indignada', 'indignados', 'indignadas', 'indignant / outraged', 'estar', ['person'], 'family', 8, 237],
  ['w08_a_irritado', 'irritado', 'irritada', 'irritados', 'irritadas', 'irritated / annoyed', 'estar', ['person'], 'family', 8, 237],

  // Shift 238 (x14)
  ['w08_a_comprensivo', 'comprensivo', 'comprensiva', 'comprensivos', 'comprensivas', 'understanding / sympathetic', 'ser', ['person'], 'family', 8, 238],
  ['w08_a_sensible', 'sensible', 'sensible', 'sensibles', 'sensibles', 'sensitive', 'ser', ['person'], 'family', 8, 238],
  ['w08_a_compasivo', 'compasivo', 'compasiva', 'compasivos', 'compasivas', 'compassionate', 'ser', ['person'], 'family', 8, 238],
  ['w08_a_indulgente', 'indulgente', 'indulgente', 'indulgentes', 'indulgentes', 'forgiving / lenient', 'ser', ['person'], 'family', 8, 238],
  ['w08_a_afable', 'afable', 'afable', 'afables', 'afables', 'affable / warm', 'ser', ['person'], 'greetings', 8, 238],
  ['w08_a_considerado', 'considerado', 'considerada', 'considerados', 'consideradas', 'considerate / thoughtful', 'ser', ['person'], 'greetings', 8, 238],

  // Shift 241 (x17)
  ['w08_a_humilde', 'humilde', 'humilde', 'humildes', 'humildes', 'humble / modest', 'ser', ['person'], 'family', 8, 241],
  ['w08_a_terco', 'terco', 'terca', 'tercos', 'tercas', 'stubborn', 'ser', ['person'], 'family', 8, 241],
  ['w08_a_soberbio', 'soberbio', 'soberbia', 'soberbios', 'soberbias', 'arrogant / haughty', 'ser', ['person'], 'family', 8, 241],
  ['w08_a_ingenioso', 'ingenioso', 'ingeniosa', 'ingeniosos', 'ingeniosas', 'witty / clever', 'ser', ['person', 'object'], 'family', 8, 241],
  ['w08_a_altruista', 'altruista', 'altruista', 'altruistas', 'altruistas', 'altruistic / selfless', 'ser', ['person'], 'family', 8, 241],
  ['w08_a_noble', 'noble', 'noble', 'nobles', 'nobles', 'noble / kindhearted', 'ser', ['person', 'object'], 'family', 8, 241],

  // Shift 243 (x19)
  ['w08_a_culpable', 'culpable', 'culpable', 'culpables', 'culpables', 'guilty / to blame', 'ser', ['person'], 'family', 8, 243],
  ['w08_a_egoista', 'egoísta', 'egoísta', 'egoístas', 'egoístas', 'selfish', 'ser', ['person'], 'family', 8, 243],
  ['w08_a_injusto', 'injusto', 'injusta', 'injustos', 'injustas', 'unfair / unjust', 'ser', ['person', 'object'], 'family', 8, 243],
  ['w08_a_hiriente', 'hiriente', 'hiriente', 'hirientes', 'hirientes', 'hurtful', 'ser', ['object'], 'family', 8, 243],
  ['w08_a_rencoroso', 'rencoroso', 'rencorosa', 'rencorosos', 'rencorosas', 'resentful / spiteful', 'ser', ['person'], 'family', 8, 243],
  ['w08_a_hostil', 'hostil', 'hostil', 'hostiles', 'hostiles', 'hostile', 'ser', ['person', 'object'], 'family', 8, 243],

  // Shift 244 (x20)
  ['w08_a_arrepentido', 'arrepentido', 'arrepentida', 'arrepentidos', 'arrepentidas', 'regretful / sorry', 'estar', ['person'], 'family', 8, 244],
  ['w08_a_respetuoso', 'respetuoso', 'respetuosa', 'respetuosos', 'respetuosas', 'respectful', 'ser', ['person'], 'greetings', 8, 244],
  ['w08_a_abierto_mente', 'tolerante', 'tolerante', 'tolerantes', 'tolerantes', 'tolerant', 'ser', ['person'], 'family', 8, 244],
  ['w08_a_conciliador', 'conciliador', 'conciliadora', 'conciliadores', 'conciliadoras', 'conciliatory', 'ser', ['person', 'object'], 'family', 8, 244],
  ['w08_a_reparador', 'reparador', 'reparadora', 'reparadores', 'reparadoras', 'restorative / healing', 'ser', ['object'], 'family', 8, 244],

  // Shift 247 (x23)
  ['w08_a_ajeno', 'ajeno', 'ajena', 'ajenos', 'ajenas', 'someone else’s / foreign to', 'ser', ['object'], 'family', 8, 247],
  ['w08_a_hospitalario', 'hospitalario', 'hospitalaria', 'hospitalarios', 'hospitalarias', 'hospitable / welcoming', 'ser', ['person', 'place'], 'greetings', 8, 247],
  ['w08_a_fraterno', 'fraterno', 'fraterna', 'fraternos', 'fraternas', 'brotherly / fraternal', 'ser', ['object', 'person'], 'family', 8, 247],
  ['w08_a_afectuoso', 'afectuoso', 'afectuosa', 'afectuosos', 'afectuosas', 'affectionate / warm', 'ser', ['person', 'object'], 'greetings', 8, 247],
  ['w08_a_calido', 'cálido', 'cálida', 'cálidos', 'cálidas', 'warm / friendly', 'ser', ['place', 'person', 'object'], 'greetings', 8, 247],

  // Shift 249 (x25)
  ['w08_a_equilibrado', 'equilibrado', 'equilibrada', 'equilibrados', 'equilibradas', 'balanced', 'ser', ['person', 'object'], 'health', 8, 249],
  ['w08_a_resiliente', 'resiliente', 'resiliente', 'resilientes', 'resilientes', 'resilient', 'ser', ['person'], 'health', 8, 249],
  ['w08_a_pleno', 'pleno', 'plena', 'plenos', 'plenas', 'full / complete', 'ser', ['object'], 'health', 8, 249],
  ['w08_a_sosegado', 'sosegado', 'sosegada', 'sosegados', 'sosegadas', 'calm / tranquil', 'both', ['person', 'place'], 'health', 8, 249],
  ['w08_a_lucido', 'lúcido', 'lúcida', 'lúcidos', 'lúcidas', 'lucid / clear-headed', 'both', ['person', 'object'], 'health', 8, 249],

  // Shift 250 (x26)
  ['w08_a_indeciso', 'indeciso', 'indecisa', 'indecisos', 'indecisas', 'indecisive', 'both', ['person'], 'family', 8, 250],
  ['w08_a_irrenunciable', 'irrenunciable', 'irrenunciable', 'irrenunciables', 'irrenunciables', 'inalienable / non-negotiable', 'ser', ['object'], 'family', 8, 250],
  ['w08_a_firme', 'firme', 'firme', 'firmes', 'firmes', 'firm / steadfast', 'both', ['person', 'object'], 'family', 8, 250],
  ['w08_a_tajante', 'tajante', 'tajante', 'tajantes', 'tajantes', 'categorical / blunt', 'ser', ['object', 'person'], 'family', 8, 250],

  // Shift 252 (x28)
  ['w08_a_probable', 'probable', 'probable', 'probables', 'probables', 'likely / probable', 'ser', ['object'], 'connectors', 8, 252],
  ['w08_a_absurdo', 'absurdo', 'absurda', 'absurdos', 'absurdas', 'absurd / ridiculous', 'ser', ['object'], 'family', 8, 252],
  ['w08_a_factible', 'factible', 'factible', 'factibles', 'factibles', 'feasible / doable', 'ser', ['object'], 'connectors', 8, 252],
  ['w08_a_plausible', 'plausible', 'plausible', 'plausibles', 'plausibles', 'plausible', 'ser', ['object'], 'connectors', 8, 252],
];

export const W08_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W08_ADJ_TUPLES);
