import { AdjectiveEntry, PhraseEntry, VerbEntry } from '../../../types/game';
import {
  AdjTuple,
  buildAdjs,
  buildPhrases,
  buildRegVerbs,
  PhraseTuple,
  RegVerbTuple,
} from '../vocabPackBuilders';

const W02_ADJ_ROWS: AdjTuple[] = [
  // Shift 45: Character & Personality
  ['w02_a_amigable', 'amigable', 'amigable', 'amigables', 'amigables', 'friendly', 'ser', ['person', 'place'], 'family', 2, 45],
  ['w02_a_carinoso', 'cariñoso', 'cariñosa', 'cariñosos', 'cariñosas', 'affectionate', 'ser', ['person'], 'family', 2, 45],
  ['w02_a_generoso', 'generoso', 'generosa', 'generosos', 'generosas', 'generous', 'ser', ['person'], 'family', 2, 45],
  ['w02_a_educado', 'educado', 'educada', 'educados', 'educadas', 'polite / well-mannered', 'ser', ['person'], 'greetings', 2, 45],
  ['w02_a_sincero', 'sincero', 'sincera', 'sinceros', 'sinceras', 'sincere / honest', 'ser', ['person'], 'family', 2, 45],
  ['w02_a_honesto', 'honesto', 'honesta', 'honestos', 'honestas', 'honest', 'ser', ['person'], 'family', 2, 45],
  ['w02_a_valiente', 'valiente', 'valiente', 'valientes', 'valientes', 'brave', 'ser', ['person'], 'family', 2, 45],
  ['w02_a_timido', 'tímido', 'tímida', 'tímidos', 'tímidas', 'shy', 'ser', ['person'], 'family', 2, 45],
  ['w02_a_serio', 'serio', 'seria', 'serios', 'serias', 'serious', 'both', ['person', 'object'], 'family', 2, 45],
  ['w02_a_gracioso', 'gracioso', 'graciosa', 'graciosos', 'graciosas', 'funny / amusing', 'ser', ['person', 'object'], 'family', 2, 45],
  ['w02_a_curioso', 'curioso', 'curiosa', 'curiosos', 'curiosas', 'curious', 'ser', ['person', 'object'], 'family', 2, 45],
  ['w02_a_trabajador', 'trabajador', 'trabajadora', 'trabajadores', 'trabajadoras', 'hardworking', 'ser', ['person'], 'work_school', 2, 45],
  ['w02_a_perezoso', 'perezoso', 'perezosa', 'perezosos', 'perezosas', 'lazy', 'ser', ['person'], 'family', 2, 45],
  ['w02_a_ordenado', 'ordenado', 'ordenada', 'ordenados', 'ordenadas', 'tidy / organized', 'both', ['person', 'place'], 'home', 2, 45],

  // Shift 46: Appearance & Home Atmosphere
  ['w02_a_rubio', 'rubio', 'rubia', 'rubios', 'rubias', 'blonde', 'ser', ['person'], 'family', 2, 46],
  ['w02_a_moreno', 'moreno', 'morena', 'morenos', 'morenas', 'dark-haired / tanned', 'ser', ['person'], 'family', 2, 46],
  ['w02_a_pelirrojo', 'pelirrojo', 'pelirroja', 'pelirrojos', 'pelirrojas', 'red-haired', 'ser', ['person'], 'family', 2, 46],
  ['w02_a_delgado', 'delgado', 'delgada', 'delgados', 'delgadas', 'thin / slim', 'ser', ['person', 'object'], 'family', 2, 46],
  ['w02_a_gordo', 'gordo', 'gorda', 'gordos', 'gordas', 'chubby / thick', 'ser', ['person', 'object'], 'family', 2, 46],
  ['w02_a_guapo', 'guapo', 'guapa', 'guapos', 'guapas', 'handsome / good-looking', 'both', ['person'], 'family', 2, 46],
  ['w02_a_espacioso', 'espacioso', 'espaciosa', 'espaciosos', 'espaciosas', 'spacious', 'ser', ['place'], 'home', 2, 46],
  ['w02_a_acogedor', 'acogedor', 'acogedora', 'acogedores', 'acogedoras', 'cozy / welcoming', 'ser', ['place'], 'home', 2, 46],
  ['w02_a_luminoso', 'luminoso', 'luminosa', 'luminosos', 'luminosas', 'bright / well-lit', 'ser', ['place'], 'home', 2, 46],
  ['w02_a_ruidoso', 'ruidoso', 'ruidosa', 'ruidosos', 'ruidosas', 'noisy', 'ser', ['place', 'person'], 'home', 2, 46],
  ['w02_a_silencioso', 'silencioso', 'silenciosa', 'silenciosos', 'silenciosas', 'quiet / silent', 'ser', ['place', 'person'], 'home', 2, 46],
  ['w02_a_moderno', 'moderno', 'moderna', 'modernos', 'modernas', 'modern', 'ser', ['place', 'object'], 'home', 2, 46],
  ['w02_a_desordenado', 'desordenado', 'desordenada', 'desordenados', 'desordenadas', 'messy / untidy', 'estar', ['place', 'person'], 'home', 2, 46],
  ['w02_a_practico', 'práctico', 'práctica', 'prácticos', 'prácticas', 'practical / handy', 'ser', ['object', 'place'], 'home', 2, 46],
];

const W02_VERB_ROWS: RegVerbTuple[] = [
  // Shift 49: Home & Social -ar Verbs I
  ['w02_v_visitar', 'visitar', 'visit', 'visiting', 'visited', 'family', 2, 49, 'a los abuelos', 'grandparents', 'los'],
  ['w02_v_saludar', 'saludar', 'greet', 'greeting', 'greeted', 'greetings', 2, 49, 'al vecino', 'the neighbor', 'lo'],
  ['w02_v_abrazar', 'abrazar', 'hug', 'hugging', 'hugged', 'family', 2, 49, 'a mi hermana', 'my sister', 'la'],
  ['w02_v_besar', 'besar', 'kiss', 'kissing', 'kissed', 'family', 2, 49, 'al bebé', 'the baby', 'lo'],
  ['w02_v_cuidar', 'cuidar', 'care for / look after', 'caring for', 'cared for', 'family', 2, 49, 'las plantas', 'the plants', 'las'],
  ['w02_v_alquilar', 'alquilar', 'rent', 'renting', 'rented', 'home', 2, 49, 'un piso', 'an apartment', 'lo'],
  ['w02_v_decorar', 'decorar', 'decorate', 'decorating', 'decorated', 'home', 2, 49, 'el salón', 'the living room', 'lo'],
  ['w02_v_arreglar', 'arreglar', 'fix / tidy up', 'fixing', 'fixed', 'home', 2, 49, 'la puerta', 'the door', 'la'],
  ['w02_v_ordenar', 'ordenar', 'tidy / organize', 'tidying', 'tidied', 'home', 2, 49, 'el armario', 'the closet', 'lo'],
  ['w02_v_colocar', 'colocar', 'place / arrange', 'placing', 'placed', 'home', 2, 49, 'los libros', 'the books', 'los'],
  ['w02_v_doblar', 'doblar', 'fold / turn', 'folding', 'folded', 'home', 2, 49, 'las toallas', 'the towels', 'las'],
  ['w02_v_planchar', 'planchar', 'iron', 'ironing', 'ironed', 'home', 2, 49, 'la camisa', 'the shirt', 'la'],
  ['w02_v_podar', 'podar', 'prune / trim', 'pruning', 'pruned', 'home', 2, 49, 'el jardín', 'the garden', 'lo'],
  ['w02_v_pasear', 'pasear', 'stroll / walk', 'strolling', 'strolled', 'hobbies', 2, 49, 'al perro', 'the dog', 'lo'],
  ['w02_v_charlar', 'charlar', 'chat', 'chatting', 'chatted', 'greetings', 2, 49, 'con amigos', 'with friends', 'los'],
  ['w02_v_contestar', 'contestar', 'answer / reply', 'answering', 'answered', 'greetings', 2, 49, 'el teléfono', 'the phone', 'lo'],

  // Shift 51: Everyday -ar Verbs II (Universal Glue)
  ['w02_v_aceptar', 'aceptar', 'accept', 'accepting', 'accepted', 'greetings', 2, 51, 'la invitación', 'the invitation', 'la'],
  ['w02_v_admirar', 'admirar', 'admire', 'admiring', 'admired', 'hobbies', 2, 51, 'el cuadro', 'the painting', 'lo'],
  ['w02_v_ahorrar', 'ahorrar', 'save (money/time)', 'saving', 'saved', 'shopping', 2, 51, 'dinero', 'money', 'lo'],
  ['w02_v_apoyar', 'apoyar', 'support', 'supporting', 'supported', 'family', 2, 51, 'a la familia', 'the family', 'la'],
  ['w02_v_avisar', 'avisar', 'notify / warn', 'notifying', 'notified', 'greetings', 2, 51, 'al jefe', 'the boss', 'lo'],
  ['w02_v_brindar', 'brindar', 'toast / offer', 'toasting', 'toasted', 'food_drink', 2, 51, 'por el éxito', 'to success', 'lo'],
  ['w02_v_calmar', 'calmar', 'calm / soothe', 'calming', 'calmed', 'health', 2, 51, 'al niño', 'the child', 'lo'],
  ['w02_v_cobrar', 'cobrar', 'charge / collect pay', 'charging', 'charged', 'shopping', 2, 51, 'la cuenta', 'the bill', 'la'],
  ['w02_v_colaborar', 'colaborar', 'collaborate', 'collaborating', 'collaborated', 'work_school', 2, 51, 'en el proyecto', 'on the project', 'lo'],
  ['w02_v_combinar', 'combinar', 'combine / match', 'combining', 'combined', 'shopping', 2, 51, 'los colores', 'the colors', 'los'],
  ['w02_v_comparar', 'comparar', 'compare', 'comparing', 'compared', 'shopping', 2, 51, 'los precios', 'the prices', 'los'],
  ['w02_v_completar', 'completar', 'complete', 'completing', 'completed', 'work_school', 2, 51, 'la tarea', 'the task', 'la'],
  ['w02_v_confirmar', 'confirmar', 'confirm', 'confirming', 'confirmed', 'greetings', 2, 51, 'la cita', 'the appointment', 'la'],
  ['w02_v_conservar', 'conservar', 'preserve / keep', 'preserving', 'preserved', 'home', 2, 51, 'la receta', 'the recipe', 'la'],
  ['w02_v_consultar', 'consultar', 'consult / check', 'consulting', 'consulted', 'work_school', 2, 51, 'el horario', 'the schedule', 'lo'],
  ['w02_v_crear', 'crear', 'create', 'creating', 'created', 'work_school', 2, 51, 'un plato', 'a dish', 'lo'],

  // Shift 52: Essential -er & -ir Verbs
  ['w02_v_barrer', 'barrer', 'sweep', 'sweeping', 'swept', 'home', 2, 52, 'el suelo', 'the floor', 'lo'],
  ['w02_v_coser', 'coser', 'sew', 'sewing', 'sewed', 'home', 2, 52, 'un botón', 'a button', 'lo'],
  ['w02_v_tejer', 'tejer', 'knit / weave', 'knitting', 'knitted', 'hobbies', 2, 52, 'una manta', 'a blanket', 'la'],
  ['w02_v_esconder', 'esconder', 'hide', 'hiding', 'hid', 'home', 2, 52, 'la llave', 'the key', 'la'],
  ['w02_v_depender', 'depender', 'depend', 'depending', 'depended', 'connectors', 2, 52, 'del tiempo', 'on the weather', 'lo'],
  ['w02_v_comprender', 'comprender', 'understand / grasp', 'understanding', 'understood', 'work_school', 2, 52, 'la idea', 'the idea', 'la'],
  ['w02_v_prometer', 'prometer', 'promise', 'promising', 'promised', 'family', 2, 52, 'la verdad', 'the truth', 'la'],
  ['w02_v_temer', 'temer', 'fear', 'fearing', 'feared', 'health', 2, 52, 'el ruido', 'the noise', 'lo'],
  ['w02_v_toser', 'toser', 'cough', 'coughing', 'coughed', 'health', 2, 52],
  ['w02_v_recoger', 'recoger', 'pick up / tidy', 'picking up', 'picked up', 'home', 2, 52, 'la mesa', 'the table', 'la'],
  ['w02_v_proteger', 'proteger', 'protect', 'protecting', 'protected', 'family', 2, 52, 'la casa', 'the house', 'la'],
  ['w02_v_cubrir', 'cubrir', 'cover', 'covering', 'covered', 'home', 2, 52, 'la cama', 'the bed', 'la', { irregularParticiple: 'cubierto' }],
  ['w02_v_descubrir', 'descubrir', 'discover', 'discovering', 'discovered', 'travel', 2, 52, 'un rincón', 'a nook', 'lo', { irregularParticiple: 'descubierto' }],
  ['w02_v_decidir', 'decidir', 'decide', 'deciding', 'decided', 'work_school', 2, 52, 'el menú', 'the menu', 'lo'],
  ['w02_v_permitir', 'permitir', 'allow / permit', 'allowing', 'allowed', 'home', 2, 52, 'mascotas', 'pets', 'las'],
  ['w02_v_anadir', 'añadir', 'add', 'adding', 'added', 'food_drink', 2, 52, 'aceite', 'oil', 'lo'],
];

const W02_PHRASE_ROWS: PhraseTuple[] = [
  // Shift 58: Places & Asking Around Town
  ['w02_p_encima_de', 'encima de', 'on top of / above', 'phrase', 'home', 2, 58, 'preposition', 'Las llaves están encima de la mesa.', 'The keys are on top of the table.'],
  ['w02_p_alrededor_de', 'alrededor de', 'around', 'phrase', 'travel', 2, 58, 'preposition', 'Hay árboles alrededor de la plaza.', 'There are trees around the square.'],
  ['w02_p_a_la_vuelta', 'a la vuelta', 'around the corner', 'phrase', 'travel', 2, 58, 'adverbial', 'La panadería está a la vuelta.', 'The bakery is around the corner.'],
  ['w02_p_en_la_esquina', 'en la esquina', 'on the corner', 'phrase', 'travel', 2, 58, 'adverbial', 'Nos vemos en la esquina del parque.', 'We will meet on the corner of the park.'],
  ['w02_p_en_el_centro', 'en el centro', 'downtown / in the center', 'phrase', 'travel', 2, 58, 'adverbial', 'Mi tía vive en el centro.', 'My aunt lives downtown.'],
  ['w02_p_al_fondo', 'al fondo', 'at the back / at the end', 'phrase', 'home', 2, 58, 'adverbial', 'El baño está al fondo del pasillo.', 'The bathroom is at the end of the hallway.'],
  ['w02_p_a_mano_derecha', 'a mano derecha', 'on the right-hand side', 'phrase', 'travel', 2, 58, 'adverbial', 'La biblioteca está a mano derecha.', 'The library is on the right-hand side.'],
  ['w02_p_a_mano_izquierda', 'a mano izquierda', 'on the left-hand side', 'phrase', 'travel', 2, 58, 'adverbial', 'La puerta está a mano izquierda.', 'The door is on the left-hand side.'],
  ['w02_p_cuanto_tiempo', 'cuánto tiempo', 'how long', 'phrase', 'numbers_time', 2, 58, 'question', '¿Cuánto tiempo vives en este barrio?', 'How long have you lived in this neighborhood?'],
  ['w02_p_que_hora', 'qué hora', 'what time', 'phrase', 'numbers_time', 2, 58, 'question', '¿Qué hora es ahora?', 'What time is it now?'],
  ['w02_p_quien_es', 'quién es', 'who is it / who is', 'phrase', 'greetings', 2, 58, 'question', '¿Quién es ese vecino nuevo?', 'Who is that new neighbor?'],
  ['w02_p_para_que', 'para qué', 'what for / for what purpose', 'phrase', 'grammar_words', 2, 58, 'question', '¿Para qué sirve esta llave?', 'What is this key for?'],
  ['w02_p_con_quien', 'con quién', 'with whom', 'phrase', 'family', 2, 58, 'question', '¿Con quién compartes el piso?', 'Who do you share the apartment with?'],
  ['w02_p_desde_cuando', 'desde cuándo', 'since when', 'phrase', 'numbers_time', 2, 58, 'question', '¿Desde cuándo está abierta la librería?', 'Since when has the bookstore been open?'],

  // Shift 60: Home & Family Glue Phrases
  ['w02_p_en_casa', 'en casa', 'at home', 'phrase', 'home', 2, 60, 'adverbial', 'Hoy comemos tranquilos en casa.', 'Today we are eating calmly at home.'],
  ['w02_p_a_gusto', 'a gusto', 'comfortable / at ease', 'phrase', 'home', 2, 60, 'expression', 'Estamos muy a gusto en este salón.', 'We feel very at ease in this living room.'],
  ['w02_p_de_visita', 'de visita', 'visiting / on a visit', 'phrase', 'family', 2, 60, 'adverbial', 'Mis abuelos están de visita este mes.', 'My grandparents are visiting this month.'],
  ['w02_p_en_familia', 'en familia', 'with family / as a family', 'phrase', 'family', 2, 60, 'adverbial', 'Los domingos cenamos en familia.', 'On Sundays we have dinner as a family.'],
];

export const W02_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W02_ADJ_ROWS);
export const W02_VERBS: VerbEntry[] = buildRegVerbs(W02_VERB_ROWS);
export const W02_PHRASES: PhraseEntry[] = buildPhrases(W02_PHRASE_ROWS);
