import { AdjectiveEntry } from '../../../types/game';
import { AdjTuple, buildAdjs } from '../vocabPackBuilders';

/**
 * World 9 Adjectives (Lv.257–288 · B1→B2 Bridge): Journalism, History, Civic Life & Editorial Nuance.
 */
const W09_ADJ_TUPLES: AdjTuple[] = [
  // Shift 257 (x1)
  ['w09_a_periodistico', 'periodístico', 'periodística', 'periodísticos', 'periodísticas', 'journalistic', 'ser', ['object'], 'work_school', 9, 257],
  ['w09_a_inedito', 'inédito', 'inédita', 'inéditos', 'inéditas', 'unprecedented / unpublished', 'ser', ['object'], 'work_school', 9, 257],
  ['w09_a_noticioso', 'noticioso', 'noticiosa', 'noticiosos', 'noticiosas', 'newsworthy / news-related', 'ser', ['object'], 'work_school', 9, 257],
  ['w09_a_impreso', 'impreso', 'impresa', 'impresos', 'impresas', 'printed / in print', 'both', ['object'], 'work_school', 9, 257],

  // Shift 258 (x2)
  ['w09_a_fiable', 'fiable', 'fiable', 'fiables', 'fiables', 'reliable / trustworthy', 'ser', ['object', 'person'], 'work_school', 9, 258],
  ['w09_a_veraz', 'veraz', 'veraz', 'veraces', 'veraces', 'truthful / accurate', 'ser', ['object', 'person'], 'work_school', 9, 258],
  ['w09_a_anonimo', 'anónimo', 'anónima', 'anónimos', 'anónimas', 'anonymous', 'ser', ['person', 'object'], 'work_school', 9, 258],
  ['w09_a_exclusivo', 'exclusivo', 'exclusiva', 'exclusivos', 'exclusivas', 'exclusive', 'ser', ['object', 'place'], 'work_school', 9, 258],

  // Shift 260 (x4)
  ['w09_a_audiovisual', 'audiovisual', 'audiovisual', 'audiovisuales', 'audiovisuales', 'audiovisual', 'ser', ['object'], 'hobbies', 9, 260],
  ['w09_a_nacional', 'nacional', 'nacional', 'nacionales', 'nacionales', 'national', 'ser', ['object', 'place'], 'travel', 9, 260],
  ['w09_a_masivo', 'masivo', 'masiva', 'masivos', 'masivas', 'massive / mass', 'ser', ['object'], 'work_school', 9, 260],
  ['w09_a_radiofonico', 'radiofónico', 'radiofónica', 'radiofónicos', 'radiofónicas', 'radio / broadcast', 'ser', ['object'], 'hobbies', 9, 260],
  ['w09_a_televisivo', 'televisivo', 'televisiva', 'televisivos', 'televisivas', 'television / TV', 'ser', ['object'], 'hobbies', 9, 260],

  // Shift 261 (x5)
  ['w09_a_viral', 'viral', 'viral', 'virales', 'virales', 'viral', 'ser', ['object'], 'work_school', 9, 261],
  ['w09_a_enganoso', 'engañoso', 'engañosa', 'engañosos', 'engañosas', 'misleading / deceptive', 'ser', ['object'], 'work_school', 9, 261],
  ['w09_a_mediatico', 'mediático', 'mediática', 'mediáticos', 'mediáticas', 'media-related / high-profile', 'ser', ['object', 'person'], 'work_school', 9, 261],
  ['w09_a_sensacionalista', 'sensacionalista', 'sensacionalista', 'sensacionalistas', 'sensacionalistas', 'sensationalist', 'ser', ['object', 'person'], 'work_school', 9, 261],

  // Shift 263 (x7)
  ['w09_a_medieval', 'medieval', 'medieval', 'medievales', 'medievales', 'medieval', 'ser', ['place', 'object'], 'travel', 9, 263],
  ['w09_a_milenario', 'milenario', 'milenaria', 'milenarios', 'milenarias', 'ancient / thousand-year-old', 'ser', ['place', 'object'], 'travel', 9, 263],
  ['w09_a_arcaico', 'arcaico', 'arcaica', 'arcaicos', 'arcaicas', 'archaic / ancient', 'ser', ['object'], 'travel', 9, 263],
  ['w09_a_feudal', 'feudal', 'feudal', 'feudales', 'feudales', 'feudal', 'ser', ['object', 'place'], 'travel', 9, 263],

  // Shift 265 (x9)
  ['w09_a_revolucionario', 'revolucionario', 'revolucionaria', 'revolucionarios', 'revolucionarias', 'revolutionary', 'ser', ['object', 'person'], 'work_school', 9, 265],
  ['w09_a_decisivo', 'decisivo', 'decisiva', 'decisivos', 'decisivas', 'decisive', 'ser', ['object'], 'work_school', 9, 265],
  ['w09_a_pacifico', 'pacífico', 'pacífica', 'pacíficos', 'pacíficas', 'peaceful', 'ser', ['object', 'person', 'place'], 'work_school', 9, 265],
  ['w09_a_soberano', 'soberano', 'soberana', 'soberanos', 'soberanas', 'sovereign / supreme', 'ser', ['person', 'object'], 'work_school', 9, 265],

  // Shift 266 (x10)
  ['w09_a_cultural', 'cultural', 'cultural', 'culturales', 'culturales', 'cultural', 'ser', ['object', 'place'], 'hobbies', 9, 266],
  ['w09_a_emblematico', 'emblemático', 'emblemática', 'emblemáticos', 'emblemáticas', 'iconic / emblematic', 'ser', ['place', 'object'], 'travel', 9, 266],
  ['w09_a_ancestral', 'ancestral', 'ancestral', 'ancestrales', 'ancestrales', 'ancestral / age-old', 'ser', ['object'], 'hobbies', 9, 266],
  ['w09_a_inmemorial', 'inmemorial', 'inmemorial', 'inmemoriales', 'inmemoriales', 'immemorial / timeless', 'ser', ['object'], 'numbers_time', 9, 266],

  // Shift 269 (x13)
  ['w09_a_municipal', 'municipal', 'municipal', 'municipales', 'municipales', 'municipal / city', 'ser', ['object', 'place'], 'work_school', 9, 269],
  ['w09_a_estatal', 'estatal', 'estatal', 'estatales', 'estatales', 'state-run / national', 'ser', ['object', 'place'], 'work_school', 9, 269],
  ['w09_a_legal', 'legal', 'legal', 'legales', 'legales', 'legal / lawful', 'ser', ['object'], 'work_school', 9, 269],
  ['w09_a_constitucional', 'constitucional', 'constitucional', 'constitucionales', 'constitucionales', 'constitutional', 'ser', ['object'], 'work_school', 9, 269],
  ['w09_a_vigente', 'vigente', 'vigente', 'vigentes', 'vigentes', 'in force / current', 'estar', ['object'], 'work_school', 9, 269],

  // Shift 270 (x14)
  ['w09_a_electoral', 'electoral', 'electoral', 'electorales', 'electorales', 'electoral', 'ser', ['object'], 'work_school', 9, 270],
  ['w09_a_democratico', 'democrático', 'democrática', 'democráticos', 'democráticas', 'democratic', 'ser', ['object', 'place'], 'work_school', 9, 270],
  ['w09_a_politico', 'político', 'política', 'políticos', 'políticas', 'political', 'ser', ['object', 'person'], 'work_school', 9, 270],
  ['w09_a_mayoritario', 'mayoritario', 'mayoritaria', 'mayoritarios', 'mayoritarias', 'majority / mainstream', 'ser', ['object'], 'work_school', 9, 270],

  // Shift 273 (x17)
  ['w09_a_rural', 'rural', 'rural', 'rurales', 'rurales', 'rural', 'ser', ['place', 'object'], 'travel', 9, 273],
  ['w09_a_sostenible', 'sostenible', 'sostenible', 'sostenibles', 'sostenibles', 'sustainable', 'ser', ['object'], 'work_school', 9, 273],
  ['w09_a_asistencial', 'asistencial', 'asistencial', 'asistenciales', 'asistenciales', 'welfare / social-care', 'ser', ['object'], 'health', 9, 273],
  ['w09_a_subvencionado', 'subvencionado', 'subvencionada', 'subvencionados', 'subvencionadas', 'subsidized / state-funded', 'both', ['object'], 'shopping', 9, 273],

  // Shift 275 (x19)
  ['w09_a_civico', 'cívico', 'cívica', 'cívicos', 'cívicas', 'civic', 'ser', ['object', 'person'], 'work_school', 9, 275],
  ['w09_a_social', 'social', 'social', 'sociales', 'sociales', 'social', 'ser', ['object'], 'work_school', 9, 275],
  ['w09_a_colectivo', 'colectivo', 'colectiva', 'colectivos', 'colectivas', 'collective', 'ser', ['object'], 'work_school', 9, 275],
  ['w09_a_legitimo', 'legítimo', 'legítima', 'legítimos', 'legítimas', 'legitimate', 'ser', ['object'], 'work_school', 9, 275],
  ['w09_a_inalienable', 'inalienable', 'inalienable', 'inalienables', 'inalienables', 'inalienable', 'ser', ['object'], 'work_school', 9, 275],

  // Shift 276 (x20)
  ['w09_a_critico', 'crítico', 'crítica', 'críticos', 'críticas', 'critical', 'ser', ['object', 'person'], 'health', 9, 276],
  ['w09_a_preventivo', 'preventivo', 'preventiva', 'preventivos', 'preventivas', 'preventive', 'ser', ['object'], 'health', 9, 276],
  ['w09_a_humanitario', 'humanitario', 'humanitaria', 'humanitarios', 'humanitarias', 'humanitarian', 'ser', ['object'], 'work_school', 9, 276],
  ['w09_a_devastador', 'devastador', 'devastadora', 'devastadores', 'devastadoras', 'devastating', 'ser', ['object'], 'weather', 9, 276],

  // Shift 279 (x23)
  ['w09_a_internacional', 'internacional', 'internacional', 'internacionales', 'internacionales', 'international', 'ser', ['object', 'place'], 'travel', 9, 279],
  ['w09_a_mundial', 'mundial', 'mundial', 'mundiales', 'mundiales', 'worldwide / global', 'ser', ['object'], 'travel', 9, 279],
  ['w09_a_diplomatico', 'diplomático', 'diplomática', 'diplomáticos', 'diplomáticas', 'diplomatic', 'ser', ['object', 'person'], 'work_school', 9, 279],
  ['w09_a_bilateral', 'bilateral', 'bilateral', 'bilaterales', 'bilaterales', 'bilateral', 'ser', ['object'], 'work_school', 9, 279],
  ['w09_a_vecino_adj', 'fronterizo', 'fronteriza', 'fronterizos', 'fronterizas', 'border / bordering', 'ser', ['place', 'object'], 'travel', 9, 279],

  // Shift 281 (x25)
  ['w09_a_desigual', 'desigual', 'desigual', 'desiguales', 'desiguales', 'unequal / uneven', 'ser', ['object'], 'work_school', 9, 281],
  ['w09_a_demografico', 'demográfico', 'demográfica', 'demográficos', 'demográficas', 'demographic', 'ser', ['object'], 'work_school', 9, 281],
  ['w09_a_precario', 'precario', 'precaria', 'precarios', 'precarias', 'precarious / unstable', 'ser', ['object'], 'work_school', 9, 281],
  ['w09_a_prospero', 'próspero', 'próspera', 'prósperos', 'prósperas', 'prosperous', 'ser', ['place', 'object'], 'shopping', 9, 281],
  ['w09_a_relevante', 'relevante', 'relevante', 'relevantes', 'relevantes', 'relevant / significant', 'ser', ['object'], 'work_school', 9, 281],

  // Shift 282 (x26)
  ['w09_a_objetivo_adj', 'imparcial', 'imparcial', 'imparciales', 'imparciales', 'impartial / unbiased', 'ser', ['person', 'object'], 'work_school', 9, 282],
  ['w09_a_polemico', 'polémico', 'polémica', 'polémicos', 'polémicas', 'controversial', 'ser', ['object'], 'work_school', 9, 282],
  ['w09_a_riguroso', 'riguroso', 'rigurosa', 'rigurosos', 'rigurosas', 'rigorous / strict', 'ser', ['object', 'person'], 'work_school', 9, 282],
  ['w09_a_convincente', 'convincente', 'convincente', 'convincentes', 'convincentes', 'convincing', 'ser', ['object'], 'work_school', 9, 282],

  // Shift 284 (x28)
  ['w09_a_posterior', 'posterior', 'posterior', 'posteriores', 'posteriores', 'later / subsequent', 'ser', ['object'], 'numbers_time', 9, 284],
  ['w09_a_notable', 'notable', 'notable', 'notables', 'notables', 'notable / remarkable', 'ser', ['object', 'person'], 'work_school', 9, 284],
  ['w09_a_permanente', 'permanente', 'permanente', 'permanentes', 'permanentes', 'permanent', 'ser', ['object'], 'work_school', 9, 284],
  ['w09_a_fidedigno', 'fidedigno', 'fidedigna', 'fidedignos', 'fidedignas', 'trustworthy / authentic', 'ser', ['object', 'person'], 'work_school', 9, 284],
];

export const W09_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W09_ADJ_TUPLES);
