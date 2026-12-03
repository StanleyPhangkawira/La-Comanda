import { AdjectiveEntry, PhraseEntry, VerbEntry } from '../../../types/game';
import {
  AdjTuple,
  buildAdjs,
  buildPhrases,
  buildRegVerbs,
  PhraseTuple,
  RegVerbTuple,
} from '../vocabPackBuilders';

const W01_ADJ_ROWS: AdjTuple[] = [
  // Shift 10: Flavors & Textures
  ['w01_a_amargo', 'amargo', 'amarga', 'amargos', 'amargas', 'bitter', 'ser', ['food', 'drink'], 'food_drink', 1, 10],
  ['w01_a_acido', 'ácido', 'ácida', 'ácidos', 'ácidas', 'sour / tart', 'ser', ['food', 'drink'], 'food_drink', 1, 10],
  ['w01_a_crujiente', 'crujiente', 'crujiente', 'crujientes', 'crujientes', 'crispy / crunchy', 'both', ['food'], 'food_drink', 1, 10],
  ['w01_a_suave', 'suave', 'suave', 'suaves', 'suaves', 'soft / mild', 'ser', ['food', 'drink', 'object'], 'food_drink', 1, 10],
  ['w01_a_blando', 'blando', 'blanda', 'blandos', 'blandas', 'soft / tender', 'both', ['food', 'object'], 'food_drink', 1, 10],
  ['w01_a_duro', 'duro', 'dura', 'duros', 'duras', 'hard / tough', 'both', ['food', 'object'], 'food_drink', 1, 10],
  ['w01_a_tierno', 'tierno', 'tierna', 'tiernos', 'tiernas', 'tender', 'both', ['food'], 'food_drink', 1, 10],
  ['w01_a_jugoso', 'jugoso', 'jugosa', 'jugosos', 'jugosas', 'juicy', 'both', ['food'], 'food_drink', 1, 10],
  ['w01_a_seco', 'seco', 'seca', 'secos', 'secas', 'dry', 'both', ['food', 'drink', 'object'], 'food_drink', 1, 10],
  ['w01_a_crudo', 'crudo', 'cruda', 'crudos', 'crudas', 'raw', 'estar', ['food'], 'food_drink', 1, 10],
  ['w01_a_asado', 'asado', 'asada', 'asados', 'asadas', 'roasted', 'estar', ['food'], 'food_drink', 1, 10],
  ['w01_a_frito', 'frito', 'frita', 'fritos', 'fritas', 'fried', 'estar', ['food'], 'food_drink', 1, 10],

  // Shift 13: Sizes, Shapes & Quality
  ['w01_a_enorme', 'enorme', 'enorme', 'enormes', 'enormes', 'huge / enormous', 'ser', ['food', 'place', 'object', 'kitchen'], 'food_drink', 1, 13],
  ['w01_a_diminuto', 'diminuto', 'diminuta', 'diminutos', 'diminutas', 'tiny', 'ser', ['food', 'object', 'place'], 'food_drink', 1, 13],
  ['w01_a_redondo', 'redondo', 'redonda', 'redondos', 'redondas', 'round', 'ser', ['food', 'kitchen', 'object'], 'home', 1, 13],
  ['w01_a_cuadrado', 'cuadrado', 'cuadrada', 'cuadrados', 'cuadradas', 'square', 'ser', ['kitchen', 'place', 'object'], 'home', 1, 13],
  ['w01_a_plano', 'plano', 'plana', 'planos', 'planas', 'flat', 'ser', ['kitchen', 'place', 'object'], 'home', 1, 13],
  ['w01_a_hondo', 'hondo', 'honda', 'hondos', 'hondas', 'deep', 'ser', ['kitchen', 'place'], 'food_drink', 1, 13],
  ['w01_a_fino', 'fino', 'fina', 'finos', 'finas', 'thin / fine', 'ser', ['food', 'object'], 'food_drink', 1, 13],
  ['w01_a_grueso', 'grueso', 'gruesa', 'gruesos', 'gruesas', 'thick', 'ser', ['food', 'object'], 'food_drink', 1, 13],
  ['w01_a_liso', 'liso', 'lisa', 'lisos', 'lisas', 'smooth / plain', 'ser', ['object', 'kitchen'], 'home', 1, 13],
  ['w01_a_sencillo', 'sencillo', 'sencilla', 'sencillos', 'sencillas', 'simple', 'ser', ['food', 'place', 'object'], 'greetings', 1, 13],
  ['w01_a_perfecto', 'perfecto', 'perfecta', 'perfectos', 'perfectas', 'perfect', 'both', ['food', 'drink', 'place', 'object'], 'greetings', 1, 13],
  ['w01_a_especial', 'especial', 'especial', 'especiales', 'especiales', 'special', 'ser', ['food', 'drink', 'person', 'place', 'object'], 'food_drink', 1, 13],

  // Shift 20: Core Traits & Descriptions
  ['w01_a_bonito', 'bonito', 'bonita', 'bonitos', 'bonitas', 'pretty / nice', 'ser', ['place', 'object', 'person'], 'home', 1, 20],
  ['w01_a_feo', 'feo', 'fea', 'feos', 'feas', 'ugly', 'ser', ['place', 'object', 'person'], 'home', 1, 20],
  ['w01_a_claro', 'claro', 'clara', 'claros', 'claras', 'clear / light', 'ser', ['drink', 'place', 'object'], 'greetings', 1, 20],
  ['w01_a_oscuro', 'oscuro', 'oscura', 'oscuros', 'oscuras', 'dark', 'ser', ['drink', 'place', 'object'], 'home', 1, 20],
  ['w01_a_cierto', 'cierto', 'cierta', 'ciertos', 'ciertas', 'true / certain', 'ser', ['object'], 'greetings', 1, 20],
  ['w01_a_falso', 'falso', 'falsa', 'falsos', 'falsas', 'false / fake', 'ser', ['object'], 'greetings', 1, 20],
  ['w01_a_real', 'real', 'real', 'reales', 'reales', 'real / royal', 'ser', ['place', 'object'], 'greetings', 1, 20],
  ['w01_a_comun', 'común', 'común', 'comunes', 'comunes', 'common', 'ser', ['food', 'object', 'place'], 'greetings', 1, 20],
  ['w01_a_raro', 'raro', 'rara', 'raros', 'raras', 'rare / strange', 'ser', ['food', 'object', 'person'], 'greetings', 1, 20],
  ['w01_a_normal', 'normal', 'normal', 'normales', 'normales', 'normal / regular', 'ser', ['food', 'drink', 'object', 'person'], 'greetings', 1, 20],
  ['w01_a_tipico', 'típico', 'típica', 'típicos', 'típicas', 'typical / traditional', 'ser', ['food', 'drink', 'place'], 'food_drink', 1, 20],
  ['w01_a_popular', 'popular', 'popular', 'populares', 'populares', 'popular', 'ser', ['food', 'place', 'person'], 'food_drink', 1, 20],
];

const W01_VERB_ROWS: RegVerbTuple[] = [
  // Shift 23: First Kitchen & Everyday Regular Verbs
  ['w01_v_amar', 'amar', 'love', 'loving', 'loved', 'family', 1, 23, 'la cocina', 'cooking', 'la'],
  ['w01_v_cantar', 'cantar', 'sing', 'singing', 'sang', 'hobbies', 1, 23, 'una canción', 'a song', 'la'],
  ['w01_v_saltar', 'saltar', 'jump', 'jumping', 'jumped', 'hobbies', 1, 23, 'de alegría', 'for joy', 'la'],
  ['w01_v_dibujar', 'dibujar', 'draw', 'drawing', 'drew', 'hobbies', 1, 23, 'el menú', 'the menu', 'lo'],
  ['w01_v_pintar', 'pintar', 'paint', 'painting', 'painted', 'hobbies', 1, 23, 'la pared', 'the wall', 'la'],
  ['w01_v_cortar', 'cortar', 'cut', 'cutting', 'cut', 'food_drink', 1, 23, 'el pan', 'the bread', 'lo'],
  ['w01_v_mezclar', 'mezclar', 'mix', 'mixing', 'mixed', 'food_drink', 1, 23, 'la salsa', 'the sauce', 'la'],
  ['w01_v_pelar', 'pelar', 'peel', 'peeling', 'peeled', 'food_drink', 1, 23, 'la fruta', 'the fruit', 'la'],
  ['w01_v_asar', 'asar', 'roast / grill', 'roasting', 'roasted', 'food_drink', 1, 23, 'el pollo', 'the chicken', 'lo'],
  ['w01_v_hornear', 'hornear', 'bake', 'baking', 'baked', 'food_drink', 1, 23, 'el pastel', 'the cake', 'lo'],
  ['w01_v_llenar', 'llenar', 'fill', 'filling', 'filled', 'food_drink', 1, 23, 'el vaso', 'the glass', 'lo'],
  ['w01_v_echar', 'echar', 'pour / add', 'pouring', 'poured', 'food_drink', 1, 23, 'la sal', 'the salt', 'la'],
  ['w01_v_guardar', 'guardar', 'keep / put away', 'keeping', 'kept', 'home', 1, 23, 'la caja', 'the box', 'la'],
  ['w01_v_sacar', 'sacar', 'take out', 'taking out', 'took out', 'food_drink', 1, 23, 'los platos', 'the plates', 'los'],
  ['w01_v_dejar', 'dejar', 'leave / let', 'leaving', 'left', 'greetings', 1, 23, 'la propina', 'the tip', 'la'],
  ['w01_v_soplar', 'soplar', 'blow', 'blowing', 'blew', 'food_drink', 1, 23, 'la sopa', 'the soup', 'la'],
];

const W01_PHRASE_ROWS: PhraseTuple[] = [
  // Shift 1: Core Greetings
  ['w01_p_buenas_noches', 'buenas noches', 'good evening / good night', 'phrase', 'greetings', 1, 1, 'greeting', '¡Buenas noches, bienvenidos al café!', 'Good evening, welcome to the café!'],
  ['w01_p_hasta_luego', 'hasta luego', 'see you later', 'phrase', 'greetings', 1, 1, 'farewell', 'Gracias por venir, ¡hasta luego!', 'Thanks for coming, see you later!'],
  ['w01_p_que_tal', 'qué tal', 'how is it going', 'phrase', 'greetings', 1, 1, 'greeting', 'Hola, ¿qué tal el día?', 'Hi, how is the day going?'],
  ['w01_p_mucho_gusto', 'mucho gusto', 'nice to meet you', 'phrase', 'greetings', 1, 1, 'greeting', 'Soy Ana, mucho gusto.', 'I am Ana, nice to meet you.'],

  // Shift 14: Warm Welcomes & Courtesy
  ['w01_p_de_nada', 'de nada', 'you are welcome', 'phrase', 'greetings', 1, 14, 'expression', '—Muchas gracias. —¡De nada!', '—Thank you very much. —You are welcome!'],
  ['w01_p_perdon', 'perdón', 'excuse me / sorry', 'phrase', 'greetings', 1, 14, 'expression', 'Perdón, ¿dónde está el menú?', 'Excuse me, where is the menu?'],
  ['w01_p_disculpa', 'disculpa', 'pardon me / sorry', 'phrase', 'greetings', 1, 14, 'expression', 'Disculpa, falta una cuchara.', 'Pardon me, a spoon is missing.'],
  ['w01_p_con_permiso', 'con permiso', 'excuse me (passing by)', 'phrase', 'greetings', 1, 14, 'expression', 'Con permiso, paso con la bandeja.', 'Excuse me, coming through with the tray.'],
  ['w01_p_hasta_pronto', 'hasta pronto', 'see you soon', 'phrase', 'greetings', 1, 14, 'farewell', '¡Hasta pronto, amigos!', 'See you soon, friends!'],
  ['w01_p_hasta_manana', 'hasta mañana', 'see you tomorrow', 'phrase', 'greetings', 1, 14, 'farewell', 'Cerramos ahora, ¡hasta mañana!', 'We are closing now, see you tomorrow!'],
  ['w01_p_bienvenido', 'bienvenido', 'welcome', 'phrase', 'greetings', 1, 14, 'greeting', '¡Bienvenido a nuestro bistró!', 'Welcome to our bistro!'],
  ['w01_p_buen_provecho', 'buen provecho', 'enjoy your meal', 'phrase', 'food_drink', 1, 14, 'expression', 'Aquí está su plato, ¡buen provecho!', 'Here is your dish, enjoy your meal!'],
  ['w01_p_a_tu_salud', 'a tu salud', 'cheers / to your health', 'phrase', 'food_drink', 1, 14, 'expression', 'Levantamos la copa: ¡a tu salud!', 'We raise the glass: cheers!'],
  ['w01_p_como_estas', 'cómo estás', 'how are you', 'phrase', 'greetings', 1, 14, 'greeting', 'Hola, ¿cómo estás hoy?', 'Hello, how are you today?'],
  ['w01_p_muy_bien', 'muy bien', 'very well', 'phrase', 'greetings', 1, 14, 'expression', 'Todo está muy bien, gracias.', 'Everything is very well, thanks.'],
  ['w01_p_lo_siento', 'lo siento', 'I am sorry', 'phrase', 'greetings', 1, 14, 'expression', 'Lo siento, no queda tarta.', 'I am sorry, there is no cake left.'],

  // Shift 28: Universal Everyday Expressions
  ['w01_p_claro_que_si', 'claro que sí', 'of course / sure', 'phrase', 'greetings', 1, 28, 'expression', '—¿Me trae agua? —¡Claro que sí!', '—Can you bring me water? —Of course!'],
  ['w01_p_por_supuesto', 'por supuesto', 'of course / certainly', 'phrase', 'connectors', 1, 28, 'expression', 'Por supuesto, la mesa está libre.', 'Of course, the table is free.'],
  ['w01_p_sin_duda', 'sin duda', 'without a doubt', 'phrase', 'connectors', 1, 28, 'expression', 'Sin duda, es el mejor café.', 'Without a doubt, it is the best coffee.'],
  ['w01_p_de_acuerdo', 'de acuerdo', 'agreed / okay', 'phrase', 'greetings', 1, 28, 'expression', 'De acuerdo, nos vemos a las seis.', 'Okay, see you at six.'],
  ['w01_p_mas_o_menos', 'más o menos', 'more or less', 'phrase', 'connectors', 1, 28, 'expression', 'Cuesta más o menos diez euros.', 'It costs more or less ten euros.'],
  ['w01_p_un_poco', 'un poco', 'a little / a bit', 'phrase', 'grammar_words', 1, 28, 'adverbial', 'Quiero un poco de miel en el té.', 'I want a little honey in the tea.'],
  ['w01_p_a_menudo', 'a menudo', 'often', 'phrase', 'numbers_time', 1, 28, 'adverbial', 'Venimos a menudo a desayunar.', 'We often come for breakfast.'],
  ['w01_p_de_repente', 'de repente', 'suddenly', 'phrase', 'connectors', 1, 28, 'adverbial', 'De repente llegó mucha gente.', 'Suddenly many people arrived.'],
  ['w01_p_en_seguida', 'en seguida', 'right away / immediately', 'phrase', 'numbers_time', 1, 28, 'adverbial', 'Traigo la cuenta en seguida.', 'I will bring the bill right away.'],
  ['w01_p_por_fin', 'por fin', 'at last / finally', 'phrase', 'connectors', 1, 28, 'adverbial', '¡Por fin llega el verano!', 'At last summer is arriving!'],
  ['w01_p_otra_vez', 'otra vez', 'again', 'phrase', 'numbers_time', 1, 28, 'adverbial', 'Pedimos el mismo plato otra vez.', 'We ordered the same dish again.'],
  ['w01_p_tal_vez', 'tal vez', 'maybe / perhaps', 'phrase', 'connectors', 1, 28, 'adverbial', 'Tal vez mañana haya sol.', 'Maybe tomorrow it will be sunny.'],
];

export const W01_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W01_ADJ_ROWS);
export const W01_VERBS: VerbEntry[] = buildRegVerbs(W01_VERB_ROWS);
export const W01_PHRASES: PhraseEntry[] = buildPhrases(W01_PHRASE_ROWS);
