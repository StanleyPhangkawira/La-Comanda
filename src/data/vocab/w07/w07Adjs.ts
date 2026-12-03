import { AdjectiveEntry } from '../../../types/game';
import { AdjTuple, buildAdjs } from '../vocabPackBuilders';

/**
 * World 7 Adjectives (Lv.193–224 · B1 Core): Career, Finance, Tech, Precision & Universal Qualities.
 */
const W07_ADJ_TUPLES: AdjTuple[] = [
  // Shift 193 (x1)
  ['w07_a_cualificado', 'cualificado', 'cualificada', 'cualificados', 'cualificadas', 'qualified / skilled', 'ser', ['person'], 'work_school', 7, 193],
  ['w07_a_experto', 'experto', 'experta', 'expertos', 'expertas', 'expert / experienced', 'ser', ['person'], 'work_school', 7, 193],
  ['w07_a_ambicioso', 'ambicioso', 'ambiciosa', 'ambiciosos', 'ambiciosas', 'ambitious', 'ser', ['person', 'object'], 'work_school', 7, 193],
  ['w07_a_vocacional', 'vocacional', 'vocacional', 'vocacionales', 'vocacionales', 'vocational', 'ser', ['object'], 'work_school', 7, 193],

  // Shift 194 (x2)
  ['w07_a_administrativo', 'administrativo', 'administrativa', 'administrativos', 'administrativas', 'administrative', 'ser', ['object', 'person'], 'work_school', 7, 194],
  ['w07_a_operativo', 'operativo', 'operativa', 'operativos', 'operativas', 'operational / active', 'both', ['object'], 'work_school', 7, 194],
  ['w07_a_presencial', 'presencial', 'presencial', 'presenciales', 'presenciales', 'in-person / on-site', 'ser', ['object'], 'work_school', 7, 194],
  ['w07_a_aplazado', 'aplazado', 'aplazada', 'aplazados', 'aplazadas', 'postponed / deferred', 'estar', ['object'], 'work_school', 7, 194],

  // Shift 196 (x4)
  ['w07_a_financiero', 'financiero', 'financiera', 'financieros', 'financieras', 'financial', 'ser', ['object'], 'shopping', 7, 196],
  ['w07_a_bancario', 'bancario', 'bancaria', 'bancarios', 'bancarias', 'banking', 'ser', ['object', 'place'], 'shopping', 7, 196],
  ['w07_a_solvente', 'solvente', 'solvente', 'solventes', 'solventes', 'solvent / creditworthy', 'ser', ['person', 'object'], 'shopping', 7, 196],
  ['w07_a_acumulado', 'acumulado', 'acumulada', 'acumulados', 'acumuladas', 'accumulated', 'estar', ['object'], 'shopping', 7, 196],
  ['w07_a_crediticio', 'crediticio', 'crediticia', 'crediticios', 'crediticias', 'credit-related', 'ser', ['object'], 'shopping', 7, 196],

  // Shift 197 (x5)
  ['w07_a_rentable', 'rentable', 'rentable', 'rentables', 'rentables', 'profitable', 'ser', ['object'], 'shopping', 7, 197],
  ['w07_a_lucrativo', 'lucrativo', 'lucrativa', 'lucrativos', 'lucrativas', 'lucrative', 'ser', ['object'], 'shopping', 7, 197],
  ['w07_a_presupuestario', 'presupuestario', 'presupuestaria', 'presupuestarios', 'presupuestarias', 'budgetary', 'ser', ['object'], 'shopping', 7, 197],
  ['w07_a_asequible', 'asequible', 'asequible', 'asequibles', 'asequibles', 'affordable / reachable', 'ser', ['object'], 'shopping', 7, 197],

  // Shift 199 (x7)
  ['w07_a_interior', 'interior', 'interior', 'interiores', 'interiores', 'indoor / inner', 'ser', ['place', 'object'], 'home', 7, 199],
  ['w07_a_contiguo', 'contiguo', 'contigua', 'contiguos', 'contiguas', 'adjoining / next door', 'ser', ['place', 'object'], 'home', 7, 199],
  ['w07_a_adyacente', 'adyacente', 'adyacente', 'adyacentes', 'adyacentes', 'adjacent', 'ser', ['place', 'object'], 'travel', 7, 199],
  ['w07_a_subterraneo', 'subterráneo', 'subterránea', 'subterráneos', 'subterráneas', 'underground', 'ser', ['place', 'object'], 'travel', 7, 199],
  ['w07_a_periferico', 'periférico', 'periférica', 'periféricos', 'periféricas', 'outer / peripheral', 'ser', ['place', 'object'], 'travel', 7, 199],

  // Shift 201 (x9)
  ['w07_a_digital', 'digital', 'digital', 'digitales', 'digitales', 'digital', 'ser', ['object'], 'work_school', 7, 201],
  ['w07_a_electrico', 'eléctrico', 'eléctrica', 'eléctricos', 'eléctricas', 'electric', 'ser', ['object'], 'work_school', 7, 201],
  ['w07_a_inalambrico', 'inalámbrico', 'inalámbrica', 'inalámbricos', 'inalámbricas', 'wireless', 'ser', ['object'], 'work_school', 7, 201],
  ['w07_a_compatible', 'compatible', 'compatible', 'compatibles', 'compatibles', 'compatible', 'ser', ['object'], 'work_school', 7, 201],
  ['w07_a_tactil', 'táctil', 'táctil', 'táctiles', 'táctiles', 'touchscreen / tactile', 'ser', ['object'], 'work_school', 7, 201],
  ['w07_a_ergonomico', 'ergonómico', 'ergonómica', 'ergonómicos', 'ergonómicas', 'ergonomic', 'ser', ['object'], 'work_school', 7, 201],

  // Shift 202 (x10)
  ['w07_a_automatico', 'automático', 'automática', 'automáticos', 'automáticas', 'automatic', 'ser', ['object'], 'work_school', 7, 202],
  ['w07_a_actualizado', 'actualizado', 'actualizada', 'actualizados', 'actualizadas', 'up to date', 'estar', ['object'], 'work_school', 7, 202],
  ['w07_a_cifrado', 'cifrado', 'cifrada', 'cifrados', 'cifradas', 'encrypted / coded', 'estar', ['object'], 'work_school', 7, 202],
  ['w07_a_vulnerable', 'vulnerable', 'vulnerable', 'vulnerables', 'vulnerables', 'vulnerable', 'ser', ['object', 'person'], 'work_school', 7, 202],

  // Shift 205 (x13)
  ['w07_a_inicial', 'inicial', 'inicial', 'iniciales', 'iniciales', 'initial / starting', 'ser', ['object'], 'work_school', 7, 205],
  ['w07_a_provisional', 'provisional', 'provisional', 'provisionales', 'provisionales', 'provisional / temporary', 'ser', ['object'], 'work_school', 7, 205],
  ['w07_a_secuencial', 'secuencial', 'secuencial', 'secuenciales', 'secuenciales', 'sequential', 'ser', ['object'], 'work_school', 7, 205],
  ['w07_a_viable', 'viable', 'viable', 'viables', 'viables', 'viable / feasible', 'ser', ['object'], 'work_school', 7, 205],
  ['w07_a_prioritario', 'prioritario', 'prioritaria', 'prioritarios', 'prioritarias', 'top-priority', 'ser', ['object'], 'work_school', 7, 205],

  // Shift 206 (x14)
  ['w07_a_prohibido', 'prohibido', 'prohibida', 'prohibidos', 'prohibidas', 'forbidden / prohibited', 'estar', ['object'], 'work_school', 7, 206],
  ['w07_a_arriesgado', 'arriesgado', 'arriesgada', 'arriesgados', 'arriesgadas', 'risky', 'ser', ['object'], 'work_school', 7, 206],
  ['w07_a_estricto', 'estricto', 'estricta', 'estrictos', 'estrictas', 'strict', 'ser', ['person', 'object'], 'work_school', 7, 206],
  ['w07_a_imprudente', 'imprudente', 'imprudente', 'imprudentes', 'imprudentes', 'reckless / careless', 'ser', ['person', 'object'], 'work_school', 7, 206],
  ['w07_a_cauteloso', 'cauteloso', 'cautelosa', 'cautelosos', 'cautelosas', 'cautious / wary', 'ser', ['person'], 'work_school', 7, 206],

  // Shift 209 (x17)
  ['w07_a_mutuo', 'mutuo', 'mutua', 'mutuos', 'mutuas', 'mutual', 'ser', ['object'], 'work_school', 7, 209],
  ['w07_a_vinculante', 'vinculante', 'vinculante', 'vinculantes', 'vinculantes', 'binding (contract)', 'ser', ['object'], 'work_school', 7, 209],
  ['w07_a_negociable', 'negociable', 'negociable', 'negociables', 'negociables', 'negotiable', 'ser', ['object'], 'work_school', 7, 209],
  ['w07_a_reciproco', 'recíproco', 'recíproca', 'recíprocos', 'recíprocas', 'reciprocal / mutual', 'ser', ['object'], 'work_school', 7, 209],
  ['w07_a_favorable', 'favorable', 'favorable', 'favorables', 'favorables', 'favorable', 'ser', ['object'], 'work_school', 7, 209],

  // Shift 211 (x19)
  ['w07_a_comprometido', 'comprometido', 'comprometida', 'comprometidos', 'comprometidas', 'committed', 'estar', ['person'], 'work_school', 7, 211],
  ['w07_a_independiente', 'independiente', 'independiente', 'independientes', 'independientes', 'independent', 'ser', ['person', 'object'], 'work_school', 7, 211],
  ['w07_a_resolutivo', 'resolutivo', 'resolutiva', 'resolutivos', 'resolutivas', 'resourceful / decisive', 'ser', ['person'], 'work_school', 7, 211],
  ['w07_a_ejemplar', 'ejemplar', 'ejemplar', 'ejemplares', 'ejemplares', 'exemplary', 'ser', ['person', 'object'], 'work_school', 7, 211],
  ['w07_a_colaborativo', 'colaborativo', 'colaborativa', 'colaborativos', 'colaborativas', 'collaborative', 'ser', ['person', 'object'], 'work_school', 7, 211],

  // Shift 212 (x20)
  ['w07_a_productivo', 'productivo', 'productiva', 'productivos', 'productivas', 'productive', 'ser', ['person', 'object'], 'work_school', 7, 212],
  ['w07_a_metodico', 'metódico', 'metódica', 'metódicos', 'metódicas', 'methodical', 'ser', ['person', 'object'], 'work_school', 7, 212],
  ['w07_a_sistematico', 'sistemático', 'sistemática', 'sistemáticos', 'sistemáticas', 'systematic', 'ser', ['object', 'person'], 'work_school', 7, 212],
  ['w07_a_disciplinado', 'disciplinado', 'disciplinada', 'disciplinados', 'disciplinadas', 'disciplined', 'ser', ['person'], 'work_school', 7, 212],

  // Shift 215 (x23)
  ['w07_a_minucioso', 'minucioso', 'minuciosa', 'minuciosos', 'minuciosas', 'thorough / meticulous', 'ser', ['person', 'object'], 'work_school', 7, 215],
  ['w07_a_proporcional', 'proporcional', 'proporcional', 'proporcionales', 'proporcionales', 'proportional', 'ser', ['object'], 'numbers_time', 7, 215],
  ['w07_a_optimo', 'óptimo', 'óptima', 'óptimos', 'óptimas', 'optimal / ideal', 'ser', ['object'], 'work_school', 7, 215],
  ['w07_a_mediocre', 'mediocre', 'mediocre', 'mediocres', 'mediocres', 'mediocre / subpar', 'ser', ['object', 'person'], 'work_school', 7, 215],

  // Shift 217 (x25)
  ['w07_a_estable', 'estable', 'estable', 'estables', 'estables', 'stable', 'ser', ['object'], 'work_school', 7, 217],
  ['w07_a_pionero', 'pionero', 'pionera', 'pioneros', 'pioneras', 'pioneering', 'ser', ['person', 'object'], 'work_school', 7, 217],
  ['w07_a_vanguardista', 'vanguardista', 'vanguardista', 'vanguardistas', 'vanguardistas', 'cutting-edge / avant-garde', 'ser', ['object', 'person'], 'work_school', 7, 217],
  ['w07_a_estrategico', 'estratégico', 'estratégica', 'estratégicos', 'estratégicas', 'strategic', 'ser', ['object', 'place'], 'work_school', 7, 217],

  // Shift 218 (x26)
  ['w07_a_concreto', 'concreto', 'concreta', 'concretos', 'concretas', 'specific / concrete', 'ser', ['object'], 'work_school', 7, 218],
  ['w07_a_formal', 'formal', 'formal', 'formales', 'formales', 'formal', 'ser', ['person', 'object'], 'work_school', 7, 218],
  ['w07_a_elocuente', 'elocuente', 'elocuente', 'elocuentes', 'elocuentes', 'eloquent', 'ser', ['person', 'object'], 'work_school', 7, 218],
  ['w07_a_conciso', 'conciso', 'concisa', 'concisos', 'concisas', 'concise', 'ser', ['object'], 'work_school', 7, 218],
  ['w07_a_persuasivo', 'persuasivo', 'persuasiva', 'persuasivos', 'persuasivas', 'persuasive', 'ser', ['person', 'object'], 'work_school', 7, 218],

  // Shift 220 (x28)
  ['w07_a_fundamental', 'fundamental', 'fundamental', 'fundamentales', 'fundamentales', 'fundamental / key', 'ser', ['object'], 'work_school', 7, 220],
  ['w07_a_externo', 'externo', 'externa', 'externos', 'externas', 'external', 'ser', ['object', 'person'], 'work_school', 7, 220],
  ['w07_a_crucial', 'crucial', 'crucial', 'cruciales', 'cruciales', 'crucial / pivotal', 'ser', ['object'], 'work_school', 7, 220],
  ['w07_a_determinante', 'determinante', 'determinante', 'determinantes', 'determinantes', 'decisive / determining', 'ser', ['object'], 'work_school', 7, 220],
  ['w07_a_reversible', 'reversible', 'reversible', 'reversibles', 'reversibles', 'reversible', 'ser', ['object'], 'work_school', 7, 220],
  ['w07_a_trascendental', 'trascendental', 'trascendental', 'trascendentales', 'trascendentales', 'momentous / far-reaching', 'ser', ['object'], 'work_school', 7, 220],
];

export const W07_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W07_ADJ_TUPLES);
