import { NounEntry } from '../../../types/game';
import { buildNouns, NounTuple } from '../vocabPackBuilders';

/**
 * World 6 Nouns (Lv.161–192): Memories, Opinions, Dates, Descriptions & A2->B1 Bridge Glue.
 * Every abstract/intangible noun carries category 'object' + 'abstract' tag for frame safety.
 */
const W06_NOUN_ROWS: NounTuple[] = [
  // Shift 161: Childhood & Family Roots (12 nouns)
  ['w06_n_infancia', 'infancia', 'infancias', 'f', 'childhood', 'childhoods', 'object', ['abstract'], 'family', 6, 161],
  ['w06_n_juventud', 'juventud', 'juventudes', 'f', 'youth', 'youths', 'object', ['abstract'], 'family', 6, 161],
  ['w06_n_bisabuelo', 'bisabuelo', 'bisabuelos', 'm', 'great-grandfather', 'great-grandparents', 'person', [], 'family', 6, 161],
  ['w06_n_ahijado', 'ahijado', 'ahijados', 'm', 'godson', 'godchildren', 'person', [], 'family', 6, 161],
  ['w06_n_ahijada', 'ahijada', 'ahijadas', 'f', 'goddaughter', 'goddaughters', 'person', [], 'family', 6, 161],
  ['w06_n_antepasado', 'antepasado', 'antepasados', 'm', 'ancestor', 'ancestors', 'person', [], 'family', 6, 161],
  ['w06_n_pariente', 'pariente', 'parientes', 'm', 'relative', 'relatives', 'person', [], 'family', 6, 161],
  ['w06_n_hogar', 'hogar', 'hogares', 'm', 'home / hearth', 'homes', 'place', ['place'], 'home', 6, 161],
  ['w06_n_album', 'álbum', 'álbumes', 'm', 'photo album', 'albums', 'object', ['physical'], 'family', 6, 161],
  ['w06_n_retrato', 'retrato', 'retratos', 'm', 'portrait', 'portraits', 'object', ['physical'], 'family', 6, 161],
  ['w06_n_juguete', 'juguete', 'juguetes', 'm', 'toy', 'toys', 'object', ['physical'], 'family', 6, 161],
  ['w06_n_raiz', 'raíz', 'raíces', 'f', 'root / origin', 'roots', 'object', ['abstract'], 'family', 6, 161],

  // Shift 162: School Days & Old Friends (11 nouns)
  ['w06_n_amistad', 'amistad', 'amistades', 'f', 'friendship', 'friendships', 'object', ['abstract'], 'family', 6, 162],
  ['w06_n_alameda', 'alameda', 'alamedas', 'f', 'tree-lined walk', 'tree-lined walks', 'place', ['place'], 'travel', 6, 162],
  ['w06_n_recreo', 'recreo', 'recreos', 'm', 'school recess', 'recesses', 'object', ['abstract', 'study_work'], 'work_school', 6, 162],
  ['w06_n_bitacora', 'bitácora', 'bitácoras', 'f', 'logbook / journal', 'journals', 'object', ['physical'], 'hobbies', 6, 162],
  ['w06_n_correspondencia', 'correspondencia', 'correspondencias', 'f', 'mail / correspondence', 'correspondences', 'object', ['abstract'], 'family', 6, 162],
  ['w06_n_postal', 'postal', 'postales', 'f', 'postcard', 'postcards', 'object', ['physical'], 'travel', 6, 162],
  ['w06_n_fabula', 'fábula', 'fábulas', 'f', 'fable / tale', 'fables / tales', 'object', ['abstract'], 'hobbies', 6, 162],
  ['w06_n_campamento', 'campamento', 'campamentos', 'm', 'summer camp', 'camps', 'place', ['place'], 'hobbies', 6, 162],
  ['w06_n_pandilla', 'pandilla', 'pandillas', 'f', 'circle of friends', 'friend groups', 'object', ['abstract'], 'family', 6, 162],
  ['w06_n_nostalgia', 'nostalgia', 'nostalgias', 'f', 'nostalgia', 'nostalgic feelings', 'object', ['abstract'], 'family', 6, 162],
  ['w06_n_memoria', 'memoria', 'memorias', 'f', 'memory', 'memories / memoirs', 'object', ['abstract'], 'family', 6, 162],

  // Shift 164: Value, Quality & Comparisons (11 nouns)
  ['w06_n_merito', 'mérito', 'méritos', 'm', 'merit / worth', 'merits', 'object', ['abstract'], 'grammar_words', 6, 164],
  ['w06_n_nivel', 'nivel', 'niveles', 'm', 'level / standard', 'levels', 'object', ['abstract'], 'grammar_words', 6, 164],
  ['w06_n_ventaja', 'ventaja', 'ventajas', 'f', 'advantage', 'advantages', 'object', ['abstract'], 'grammar_words', 6, 164],
  ['w06_n_desventaja', 'desventaja', 'desventajas', 'f', 'disadvantage', 'disadvantages', 'object', ['abstract'], 'grammar_words', 6, 164],
  ['w06_n_diferencia', 'diferencia', 'diferencias', 'f', 'difference', 'differences', 'object', ['abstract'], 'grammar_words', 6, 164],
  ['w06_n_semejanza', 'semejanza', 'semejanzas', 'f', 'similarity', 'similarities', 'object', ['abstract'], 'grammar_words', 6, 164],
  ['w06_n_preferencia', 'preferencia', 'preferencias', 'f', 'preference', 'preferences', 'object', ['abstract'], 'hobbies', 6, 164],
  ['w06_n_estilo', 'estilo', 'estilos', 'm', 'style', 'styles', 'object', ['abstract'], 'shopping', 6, 164],
  ['w06_n_sabor', 'sabor', 'sabores', 'm', 'flavor / taste', 'flavors', 'object', ['abstract'], 'food_drink', 6, 164],
  ['w06_n_tamano', 'tamaño', 'tamaños', 'm', 'size', 'sizes', 'object', ['abstract'], 'shopping', 6, 164],
  ['w06_n_peso', 'peso', 'pesos', 'm', 'weight', 'weights', 'object', ['abstract'], 'shopping', 6, 164],

  // Shift 165: Opinions, Arguments & Beliefs (10 nouns)
  ['w06_n_opinion', 'opinión', 'opiniones', 'f', 'opinion', 'opinions', 'object', ['abstract'], 'connectors', 6, 165],
  ['w06_n_consejo', 'consejo', 'consejos', 'm', 'piece of advice', 'advice / tips', 'object', ['abstract'], 'family', 6, 165],
  ['w06_n_acuerdo', 'acuerdo', 'acuerdos', 'm', 'agreement', 'agreements', 'object', ['abstract'], 'connectors', 6, 165],
  ['w06_n_argumento', 'argumento', 'argumentos', 'm', 'argument / plot', 'arguments', 'object', ['abstract'], 'connectors', 6, 165],
  ['w06_n_critica', 'crítica', 'críticas', 'f', 'review / criticism', 'reviews / criticisms', 'object', ['abstract'], 'hobbies', 6, 165],
  ['w06_n_comentario', 'comentario', 'comentarios', 'm', 'comment / remark', 'comments', 'object', ['abstract'], 'connectors', 6, 165],
  ['w06_n_juicio', 'juicio', 'juicios', 'm', 'judgment', 'judgments', 'object', ['abstract'], 'connectors', 6, 165],
  ['w06_n_pensamiento', 'pensamiento', 'pensamientos', 'm', 'thought', 'thoughts', 'object', ['abstract'], 'grammar_words', 6, 165],
  ['w06_n_creencia', 'creencia', 'creencias', 'f', 'belief', 'beliefs', 'object', ['abstract'], 'grammar_words', 6, 165],
  ['w06_n_postura', 'postura', 'posturas', 'f', 'stance / posture', 'stances', 'object', ['abstract'], 'connectors', 6, 165],

  // Shift 167: Recent Changes & Progress (11 nouns)
  ['w06_n_progreso', 'progreso', 'progresos', 'm', 'progress', 'advances', 'object', ['abstract'], 'work_school', 6, 167],
  ['w06_n_mejora', 'mejora', 'mejoras', 'f', 'improvement', 'improvements', 'object', ['abstract'], 'work_school', 6, 167],
  ['w06_n_avance', 'avance', 'avances', 'm', 'advance / breakthrough', 'advances', 'object', ['abstract'], 'work_school', 6, 167],
  ['w06_n_intento', 'intento', 'intentos', 'm', 'attempt / try', 'attempts', 'object', ['abstract'], 'grammar_words', 6, 167],
  ['w06_n_prueba', 'prueba', 'pruebas', 'f', 'test / proof', 'tests / proofs', 'object', ['abstract'], 'work_school', 6, 167],
  ['w06_n_practica', 'práctica', 'prácticas', 'f', 'practice / internship', 'practices', 'object', ['abstract'], 'work_school', 6, 167],
  ['w06_n_novedad', 'novedad', 'novedades', 'f', 'new development / novelty', 'news / novelties', 'object', ['abstract'], 'grammar_words', 6, 167],
  ['w06_n_estado', 'estado', 'estados', 'm', 'state / condition', 'states', 'object', ['abstract'], 'grammar_words', 6, 167],
  ['w06_n_proceso', 'proceso', 'procesos', 'm', 'process', 'processes', 'object', ['abstract'], 'work_school', 6, 167],
  ['w06_n_efecto', 'efecto', 'efectos', 'm', 'effect', 'effects', 'object', ['abstract'], 'grammar_words', 6, 167],
  ['w06_n_causa', 'causa', 'causas', 'f', 'cause', 'causes', 'object', ['abstract'], 'grammar_words', 6, 167],

  // Shift 169: Calendar, Eras & Life Stages (12 nouns)
  ['w06_n_epoca', 'época', 'épocas', 'f', 'era / period', 'eras / periods', 'object', ['abstract', 'time_unit'], 'numbers_time', 6, 169],
  ['w06_n_milenio', 'milenio', 'milenios', 'm', 'millennium', 'millennia', 'object', ['abstract', 'time_unit'], 'numbers_time', 6, 169],
  ['w06_n_lustro', 'lustro', 'lustros', 'm', 'five-year span', 'five-year spans', 'object', ['abstract', 'time_unit'], 'numbers_time', 6, 169],
  ['w06_n_semestre', 'semestre', 'semestres', 'm', 'semester / half-year', 'semesters', 'object', ['abstract', 'time_unit'], 'numbers_time', 6, 169],
  ['w06_n_generacion', 'generación', 'generaciones', 'f', 'generation', 'generations', 'object', ['abstract'], 'family', 6, 169],
  ['w06_n_edad', 'edad', 'edades', 'f', 'age', 'ages', 'object', ['abstract'], 'family', 6, 169],
  ['w06_n_nacimiento', 'nacimiento', 'nacimientos', 'm', 'birth', 'births', 'object', ['abstract'], 'family', 6, 169],
  ['w06_n_almanaque', 'almanaque', 'almanaques', 'm', 'almanac / wall calendar', 'almanacs', 'object', ['physical', 'calendar'], 'numbers_time', 6, 169],
  ['w06_n_periodo', 'periodo', 'periodos', 'm', 'period / span', 'periods', 'object', ['abstract', 'time_unit'], 'numbers_time', 6, 169],
  ['w06_n_duracion', 'duración', 'duraciones', 'f', 'duration / length', 'durations', 'object', ['abstract', 'time_unit'], 'numbers_time', 6, 169],
  ['w06_n_crepusculo', 'crepúsculo', 'crepúsculos', 'm', 'twilight', 'twilights', 'object', ['abstract', 'time_unit'], 'numbers_time', 6, 169],
  ['w06_n_vispera', 'víspera', 'vísperas', 'f', 'eve / day before', 'eves', 'object', ['abstract', 'calendar'], 'numbers_time', 6, 169],

  // Shift 170: Describing Appearances & Personality (11 nouns)
  ['w06_n_caracter', 'carácter', 'caracteres', 'm', 'character / temper', 'characters', 'object', ['abstract'], 'family', 6, 170],
  ['w06_n_personalidad', 'personalidad', 'personalidades', 'f', 'personality', 'personalities', 'object', ['abstract'], 'family', 6, 170],
  ['w06_n_aspecto', 'aspecto', 'aspectos', 'm', 'appearance / aspect', 'aspects', 'object', ['abstract'], 'family', 6, 170],
  ['w06_n_mirada', 'mirada', 'miradas', 'f', 'gaze / look', 'gazes / looks', 'object', ['abstract'], 'family', 6, 170],
  ['w06_n_sonrisa', 'sonrisa', 'sonrisas', 'f', 'smile', 'smiles', 'object', ['abstract'], 'family', 6, 170],
  ['w06_n_voz', 'voz', 'voces', 'f', 'voice', 'voices', 'object', ['abstract'], 'family', 6, 170],
  ['w06_n_gesto', 'gesto', 'gestos', 'm', 'gesture', 'gestures', 'object', ['abstract'], 'family', 6, 170],
  ['w06_n_barba', 'barba', 'barbas', 'f', 'beard', 'beards', 'object', ['body_part'], 'family', 6, 170],
  ['w06_n_pelo', 'pelo', 'pelos', 'm', 'hair', 'hairs', 'object', ['body_part'], 'family', 6, 170],
  ['w06_n_actitud', 'actitud', 'actitudes', 'f', 'attitude', 'attitudes', 'object', ['abstract'], 'family', 6, 170],
  ['w06_n_humor', 'humor', 'humores', 'm', 'mood / humor', 'moods', 'object', ['abstract'], 'family', 6, 170],

  // Shift 173: Old Neighborhoods & Scenery (12 nouns)
  ['w06_n_porche', 'porche', 'porches', 'm', 'porch', 'porches', 'place', ['place'], 'home', 6, 173],
  ['w06_n_azotea', 'azotea', 'azoteas', 'f', 'rooftop terrace', 'rooftops', 'place', ['place'], 'home', 6, 173],
  ['w06_n_fachada', 'fachada', 'fachadas', 'f', 'facade / building front', 'facades', 'object', ['physical'], 'home', 6, 173],
  ['w06_n_travesia', 'travesía', 'travesías', 'f', 'side street / crossing', 'crossings', 'place', ['place'], 'travel', 6, 173],
  ['w06_n_zaguan', 'zaguán', 'zaguanes', 'm', 'entryway / hall', 'entryways', 'place', ['place'], 'home', 6, 173],
  ['w06_n_hogar_fuego', 'hoguera', 'hogueras', 'f', 'bonfire / hearth fire', 'bonfires', 'object', ['abstract'], 'weather', 6, 173],
  ['w06_n_contraventana', 'contraventana', 'contraventanas', 'f', 'window shutter', 'window shutters', 'object', ['physical'], 'home', 6, 173],
  ['w06_n_tapiz', 'tapiz', 'tapices', 'm', 'tapestry / wall rug', 'tapestries', 'object', ['physical'], 'home', 6, 173],
  ['w06_n_marco', 'marco', 'marcos', 'm', 'picture frame / setting', 'frames', 'object', ['physical'], 'home', 6, 173],
  ['w06_n_aroma', 'aroma', 'aromas', 'm', 'aroma / scent', 'aromas', 'object', ['abstract'], 'food_drink', 6, 173],
  ['w06_n_eco', 'eco', 'ecos', 'm', 'echo', 'echoes', 'object', ['abstract'], 'home', 6, 173],
  ['w06_n_luz', 'luz', 'luces', 'f', 'light', 'lights', 'object', ['abstract'], 'home', 6, 173],

  // Shift 174: Past Habits & Nostalgia (10 nouns)
  ['w06_n_rutina', 'rutina', 'rutinas', 'f', 'routine', 'routines', 'object', ['abstract'], 'home', 6, 174],
  ['w06_n_frecuencia', 'frecuencia', 'frecuencias', 'f', 'frequency', 'frequencies', 'object', ['abstract'], 'numbers_time', 6, 174],
  ['w06_n_ritual', 'ritual', 'rituales', 'm', 'ritual', 'rituals', 'object', ['abstract'], 'family', 6, 174],
  ['w06_n_sobremesa', 'sobremesa', 'sobremesas', 'f', 'after-meal table chat', 'table chats', 'object', ['abstract'], 'food_drink', 6, 174],
  ['w06_n_merienda', 'merienda', 'meriendas', 'f', 'afternoon snack', 'afternoon snacks', 'object', ['abstract'], 'food_drink', 6, 174],
  ['w06_n_tertulia', 'tertulia', 'tertulias', 'f', 'social gathering / salon', 'gatherings', 'object', ['abstract'], 'family', 6, 174],
  ['w06_n_constancia', 'constancia', 'constancias', 'f', 'perseverance / steadiness', 'records', 'object', ['abstract'], 'work_school', 6, 174],
  ['w06_n_lealtad', 'lealtad', 'lealtades', 'f', 'loyalty', 'loyalties', 'object', ['abstract'], 'family', 6, 174],
  ['w06_n_carino', 'cariño', 'cariños', 'm', 'affection / fondness', 'affections', 'object', ['abstract'], 'family', 6, 174],
  ['w06_n_compania', 'compañía', 'compañías', 'f', 'company / companionship', 'companies', 'object', ['abstract'], 'family', 6, 174],

  // Shift 177: Storytelling & Vivid Details (11 nouns)
  ['w06_n_relato', 'relato', 'relatos', 'm', 'narrative / story', 'narratives', 'object', ['abstract'], 'hobbies', 6, 177],
  ['w06_n_capitulo', 'capítulo', 'capítulos', 'm', 'chapter', 'chapters', 'object', ['abstract'], 'hobbies', 6, 177],
  ['w06_n_personaje', 'personaje', 'personajes', 'm', 'character (story)', 'characters', 'person', [], 'hobbies', 6, 177],
  ['w06_n_escena', 'escena', 'escenas', 'f', 'scene', 'scenes', 'object', ['abstract'], 'hobbies', 6, 177],
  ['w06_n_trama', 'trama', 'tramas', 'f', 'plot / storyline', 'plots', 'object', ['abstract'], 'hobbies', 6, 177],
  ['w06_n_pista', 'pista', 'pistas', 'f', 'clue / track', 'clues / tracks', 'object', ['abstract'], 'hobbies', 6, 177],
  ['w06_n_secreto', 'secreto', 'secretos', 'm', 'secret', 'secrets', 'object', ['abstract'], 'family', 6, 177],
  ['w06_n_misterio', 'misterio', 'misterios', 'm', 'mystery', 'mysteries', 'object', ['abstract'], 'hobbies', 6, 177],
  ['w06_n_version', 'versión', 'versiones', 'f', 'version / account', 'versions', 'object', ['abstract'], 'grammar_words', 6, 177],
  ['w06_n_sonido', 'sonido', 'sonidos', 'm', 'sound', 'sounds', 'object', ['abstract'], 'hobbies', 6, 177],
  ['w06_n_imagen', 'imagen', 'imágenes', 'f', 'image / picture', 'images', 'object', ['abstract'], 'hobbies', 6, 177],

  // Shift 179: Thoughts, Choices & Mental Nouns (10 nouns)
  ['w06_n_mente', 'mente', 'mentes', 'f', 'mind', 'minds', 'object', ['abstract'], 'grammar_words', 6, 179],
  ['w06_n_imaginacion', 'imaginación', 'imaginaciones', 'f', 'imagination', 'imaginations', 'object', ['abstract'], 'hobbies', 6, 179],
  ['w06_n_atencion', 'atención', 'atenciones', 'f', 'attention', 'attentions', 'object', ['abstract'], 'work_school', 6, 179],
  ['w06_n_interes', 'interés', 'intereses', 'm', 'interest', 'interests', 'object', ['abstract'], 'grammar_words', 6, 179],
  ['w06_n_curiosidad', 'curiosidad', 'curiosidades', 'f', 'curiosity', 'curiosities', 'object', ['abstract'], 'grammar_words', 6, 179],
  ['w06_n_intencion', 'intención', 'intenciones', 'f', 'intention', 'intentions', 'object', ['abstract'], 'grammar_words', 6, 179],
  ['w06_n_proposito', 'propósito', 'propósitos', 'm', 'purpose / resolution', 'purposes', 'object', ['abstract'], 'grammar_words', 6, 179],
  ['w06_n_sentido', 'sentido', 'sentidos', 'm', 'sense / meaning', 'senses / meanings', 'object', ['abstract'], 'grammar_words', 6, 179],
  ['w06_n_significado', 'significado', 'significados', 'm', 'meaning', 'meanings', 'object', ['abstract'], 'work_school', 6, 179],
  ['w06_n_certeza', 'certeza', 'certezas', 'f', 'certainty', 'certainties', 'object', ['abstract'], 'grammar_words', 6, 179],

  // Shift 180: Abstract Themes & B1 Bridge Glue Nouns (14 nouns)
  ['w06_n_situacion', 'situación', 'situaciones', 'f', 'situation', 'situations', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_tema', 'tema', 'temas', 'm', 'topic / theme', 'topics / themes', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_condicion', 'condición', 'condiciones', 'f', 'condition', 'conditions', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_medida', 'medida', 'medidas', 'f', 'measure / measurement', 'measures', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_entorno', 'entorno', 'entornos', 'm', 'environment / surroundings', 'surroundings', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_objetivo', 'objetivo', 'objetivos', 'm', 'objective / aim', 'objectives', 'object', ['abstract'], 'work_school', 6, 180],
  ['w06_n_limite', 'límite', 'límites', 'm', 'limit / boundary', 'limits', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_consecuencia', 'consecuencia', 'consecuencias', 'f', 'consequence', 'consequences', 'object', ['abstract'], 'connectors', 6, 180],
  ['w06_n_relacion', 'relación', 'relaciones', 'f', 'relationship / connection', 'relationships', 'object', ['abstract'], 'family', 6, 180],
  ['w06_n_importancia', 'importancia', 'importancias', 'f', 'importance', 'degrees of importance', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_necesidad', 'necesidad', 'necesidades', 'f', 'need / necessity', 'needs', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_posibilidad', 'posibilidad', 'posibilidades', 'f', 'possibility', 'possibilities', 'object', ['abstract'], 'grammar_words', 6, 180],
  ['w06_n_debate', 'debate', 'debates', 'm', 'debate', 'debates', 'object', ['abstract'], 'connectors', 6, 180],
  ['w06_n_conclusion', 'conclusión', 'conclusiones', 'f', 'conclusion', 'conclusions', 'object', ['abstract'], 'connectors', 6, 180],

  // Shift 183: Discourse & Contrast Nouns (8 nouns)
  ['w06_n_contraste', 'contraste', 'contrastes', 'm', 'contrast', 'contrasts', 'object', ['abstract'], 'connectors', 6, 183],
  ['w06_n_resumen', 'resumen', 'resúmenes', 'm', 'summary', 'summaries', 'object', ['abstract'], 'work_school', 6, 183],
  ['w06_n_explicacion', 'explicación', 'explicaciones', 'f', 'explanation', 'explanations', 'object', ['abstract'], 'work_school', 6, 183],
  ['w06_n_excepcion', 'excepción', 'excepciones', 'f', 'exception', 'exceptions', 'object', ['abstract'], 'connectors', 6, 183],
  ['w06_n_alternativa', 'alternativa', 'alternativas', 'f', 'alternative', 'alternatives', 'object', ['abstract'], 'connectors', 6, 183],
  ['w06_n_contexto', 'contexto', 'contextos', 'm', 'context', 'contexts', 'object', ['abstract'], 'connectors', 6, 183],
  ['w06_n_enfoque', 'enfoque', 'enfoques', 'm', 'approach / focus', 'approaches', 'object', ['abstract'], 'connectors', 6, 183],
  ['w06_n_origen', 'origen', 'orígenes', 'm', 'origin / source', 'origins', 'object', ['abstract'], 'grammar_words', 6, 183],

  // Shift 185: Social Favors & Communication (11 nouns)
  ['w06_n_favor', 'favor', 'favores', 'm', 'favor', 'favors', 'object', ['abstract'], 'family', 6, 185],
  ['w06_n_promesa', 'promesa', 'promesas', 'f', 'promise', 'promises', 'object', ['abstract'], 'family', 6, 185],
  ['w06_n_excusa', 'excusa', 'excusas', 'f', 'excuse / apology', 'excuses', 'object', ['abstract'], 'greetings', 6, 185],
  ['w06_n_agradecimiento', 'agradecimiento', 'agradecimientos', 'm', 'gratitude / thanks', 'thanks', 'object', ['abstract'], 'greetings', 6, 185],
  ['w06_n_apoyo', 'apoyo', 'apoyos', 'm', 'support / backing', 'supports', 'object', ['abstract'], 'family', 6, 185],
  ['w06_n_propuesta', 'propuesta', 'propuestas', 'f', 'proposal / suggestion', 'proposals', 'object', ['abstract'], 'work_school', 6, 185],
  ['w06_n_peticion', 'petición', 'peticiones', 'f', 'request', 'requests', 'object', ['abstract'], 'work_school', 6, 185],
  ['w06_n_conversacion', 'conversación', 'conversaciones', 'f', 'conversation', 'conversations', 'object', ['abstract'], 'family', 6, 185],
  ['w06_n_saludo', 'saludo', 'saludos', 'm', 'greeting', 'greetings', 'object', ['abstract'], 'greetings', 6, 185],
  ['w06_n_despedida', 'despedida', 'despedidas', 'f', 'farewell / goodbye', 'farewells', 'object', ['abstract'], 'greetings', 6, 185],
  ['w06_n_trato', 'trato', 'tratos', 'm', 'deal / treatment', 'deals', 'object', ['abstract'], 'work_school', 6, 185],

  // Shift 186: Nuanced Descriptions (8 nouns)
  ['w06_n_impresion', 'impresión', 'impresiones', 'f', 'impression', 'impressions', 'object', ['abstract'], 'grammar_words', 6, 186],
  ['w06_n_sensacion', 'sensación', 'sensaciones', 'f', 'feeling / sensation', 'sensations', 'object', ['abstract'], 'health', 6, 186],
  ['w06_n_forma', 'forma', 'formas', 'f', 'shape / form', 'shapes / forms', 'object', ['abstract'], 'grammar_words', 6, 186],
  ['w06_n_matiz', 'matiz', 'matices', 'm', 'nuance / shade', 'nuances', 'object', ['abstract'], 'connectors', 6, 186],
  ['w06_n_superficie', 'superficie', 'superficies', 'f', 'surface', 'surfaces', 'object', ['abstract'], 'home', 6, 186],
  ['w06_n_fondo', 'fondo', 'fondos', 'm', 'background / bottom', 'backgrounds', 'object', ['abstract'], 'grammar_words', 6, 186],
  ['w06_n_brillo', 'brillo', 'brillos', 'm', 'shine / brightness', 'sparkles', 'object', ['abstract'], 'home', 6, 186],
  ['w06_n_encanto', 'encanto', 'encantos', 'm', 'charm', 'charms', 'object', ['abstract'], 'travel', 6, 186],

  // Shift 188: Connected Clauses & B1 Bridge Nouns (10 nouns)
  ['w06_n_compromiso', 'compromiso', 'compromisos', 'm', 'commitment / engagement', 'commitments', 'object', ['abstract'], 'work_school', 6, 188],
  ['w06_n_responsabilidad', 'responsabilidad', 'responsabilidades', 'f', 'responsibility', 'responsibilities', 'object', ['abstract'], 'work_school', 6, 188],
  ['w06_n_prioridad', 'prioridad', 'prioridades', 'f', 'priority', 'priorities', 'object', ['abstract'], 'work_school', 6, 188],
  ['w06_n_expectativa', 'expectativa', 'expectativas', 'f', 'expectation', 'expectations', 'object', ['abstract'], 'grammar_words', 6, 188],
  ['w06_n_realidad', 'realidad', 'realidades', 'f', 'reality', 'realities', 'object', ['abstract'], 'grammar_words', 6, 188],
  ['w06_n_perspectiva', 'perspectiva', 'perspectivas', 'f', 'perspective', 'perspectives', 'object', ['abstract'], 'connectors', 6, 188],
  ['w06_n_criterio', 'criterio', 'criterios', 'm', 'criterion / judgment', 'criteria', 'object', ['abstract'], 'connectors', 6, 188],
  ['w06_n_enlace', 'enlace', 'enlaces', 'm', 'link / connection', 'links', 'object', ['abstract'], 'connectors', 6, 188],
  ['w06_n_rotulo', 'rótulo', 'rótulos', 'm', 'signboard / heading', 'signboards', 'object', ['physical'], 'shopping', 6, 188],
  ['w06_n_testimonio', 'testimonio', 'testimonios', 'm', 'account / testimony', 'testimonies', 'object', ['abstract'], 'hobbies', 6, 188],
];

export const W06_NOUNS: NounEntry[] = buildNouns(W06_NOUN_ROWS);
