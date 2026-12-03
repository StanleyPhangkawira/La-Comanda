import { AdjectiveEntry, PhraseEntry, VerbEntry } from '../../../types/game';
import {
  AdjTuple,
  buildAdjs,
  buildPhrases,
  buildRegVerbs,
  PhraseTuple,
  RegVerbTuple,
} from '../vocabPackBuilders';

const W03_ADJ_ROWS: AdjTuple[] = [
  // Shift 69: Habits, Frequency & Rules
  ['w03_a_diario', 'diario', 'diaria', 'diarios', 'diarias', 'daily', 'ser', ['object'], 'numbers_time', 3, 69],
  ['w03_a_semanal', 'semanal', 'semanal', 'semanales', 'semanales', 'weekly', 'ser', ['object'], 'numbers_time', 3, 69],
  ['w03_a_mensual', 'mensual', 'mensual', 'mensuales', 'mensuales', 'monthly', 'ser', ['object'], 'numbers_time', 3, 69],
  ['w03_a_anual', 'anual', 'anual', 'anuales', 'anuales', 'annual / yearly', 'ser', ['object'], 'numbers_time', 3, 69],
  ['w03_a_puntual', 'puntual', 'puntual', 'puntuales', 'puntuales', 'punctual / on time', 'ser', ['person'], 'numbers_time', 3, 69],
  ['w03_a_constante', 'constante', 'constante', 'constantes', 'constantes', 'constant / steady', 'ser', ['person', 'object'], 'numbers_time', 3, 69],
  ['w03_a_habitual', 'habitual', 'habitual', 'habituales', 'habituales', 'usual / customary', 'ser', ['object', 'place'], 'numbers_time', 3, 69],
  ['w03_a_frecuente', 'frecuente', 'frecuente', 'frecuentes', 'frecuentes', 'frequent', 'ser', ['object'], 'numbers_time', 3, 69],
  ['w03_a_urgente', 'urgente', 'urgente', 'urgentes', 'urgentes', 'urgent', 'ser', ['object'], 'work_school', 3, 69],
  ['w03_a_obligatorio', 'obligatorio', 'obligatoria', 'obligatorios', 'obligatorias', 'mandatory / required', 'ser', ['object'], 'work_school', 3, 69],

  // Shift 81: Style, Fit & Price Tags
  ['w03_a_elegante', 'elegante', 'elegante', 'elegantes', 'elegantes', 'elegant / stylish', 'ser', ['person', 'place', 'object'], 'shopping', 3, 81],
  ['w03_a_informal', 'informal', 'informal', 'informales', 'informales', 'casual / informal', 'ser', ['place', 'object'], 'shopping', 3, 81],
  ['w03_a_clasico', 'clásico', 'clásica', 'clásicos', 'clásicas', 'classic', 'ser', ['object', 'place', 'food'], 'shopping', 3, 81],
  ['w03_a_suelto', 'suelto', 'suelta', 'sueltos', 'sueltas', 'loose / baggy', 'both', ['object'], 'shopping', 3, 81],
  ['w03_a_apretado', 'apretado', 'apretada', 'apretados', 'apretadas', 'tight', 'estar', ['object'], 'shopping', 3, 81],
  ['w03_a_ajustado', 'ajustado', 'ajustada', 'ajustados', 'ajustadas', 'fitted / snug', 'both', ['object'], 'shopping', 3, 81],
  ['w03_a_estampado', 'estampado', 'estampada', 'estampados', 'estampadas', 'patterned / printed', 'ser', ['object'], 'shopping', 3, 81],
  ['w03_a_rayado', 'rayado', 'rayada', 'rayados', 'rayadas', 'striped / scratched', 'both', ['object'], 'shopping', 3, 81],
  ['w03_a_aspero', 'áspero', 'áspera', 'ásperos', 'ásperas', 'rough / coarse', 'ser', ['object'], 'shopping', 3, 81],
  ['w03_a_brillante', 'brillante', 'brillante', 'brillantes', 'brillantes', 'shiny / brilliant', 'ser', ['object', 'person'], 'shopping', 3, 81],
  ['w03_a_economico', 'económico', 'económica', 'económicos', 'económicas', 'affordable / economical', 'ser', ['object', 'place', 'food'], 'shopping', 3, 81],
  ['w03_a_costoso', 'costoso', 'costosa', 'costosos', 'costosas', 'costly / pricey', 'ser', ['object', 'place'], 'shopping', 3, 81],
  ['w03_a_gratuito', 'gratuito', 'gratuita', 'gratuitos', 'gratuitas', 'free of charge', 'ser', ['object', 'place'], 'shopping', 3, 81],
  ['w03_a_agotado', 'agotado', 'agotada', 'agotados', 'agotadas', 'sold out / exhausted', 'estar', ['object', 'person', 'food'], 'shopping', 3, 81],

  // Shift 84: Shades & Visual Qualities
  ['w03_a_celeste', 'celeste', 'celeste', 'celestes', 'celestes', 'sky blue', 'ser', ['object'], 'shopping', 3, 84],
  ['w03_a_turquesa', 'turquesa', 'turquesa', 'turquesas', 'turquesas', 'turquoise', 'ser', ['object'], 'shopping', 3, 84],
  ['w03_a_dorado', 'dorado', 'dorada', 'dorados', 'doradas', 'golden', 'ser', ['object', 'food'], 'shopping', 3, 84],
  ['w03_a_plateado', 'plateado', 'plateada', 'plateados', 'plateadas', 'silver-colored', 'ser', ['object'], 'shopping', 3, 84],
  ['w03_a_beige', 'beige', 'beige', 'beiges', 'beiges', 'beige', 'ser', ['object'], 'shopping', 3, 84],
  ['w03_a_violeta', 'violeta', 'violeta', 'violetas', 'violetas', 'violet', 'ser', ['object'], 'shopping', 3, 84],
  ['w03_a_granate', 'granate', 'granate', 'granates', 'granates', 'maroon / burgundy', 'ser', ['object'], 'shopping', 3, 84],
  ['w03_a_palido', 'pálido', 'pálida', 'pálidos', 'pálidas', 'pale', 'both', ['person', 'object'], 'health', 3, 84],
  ['w03_a_intenso', 'intenso', 'intensa', 'intensos', 'intensas', 'intense / rich', 'ser', ['food', 'drink', 'object'], 'food_drink', 3, 84],
  ['w03_a_vivo', 'vivo', 'viva', 'vivos', 'vivas', 'vivid / alive', 'both', ['object', 'person'], 'shopping', 3, 84],
  ['w03_a_transparente', 'transparente', 'transparente', 'transparentes', 'transparentes', 'transparent / clear', 'ser', ['object', 'drink'], 'shopping', 3, 84],
  ['w03_a_opaco', 'opaco', 'opaca', 'opacos', 'opacas', 'opaque / matte', 'ser', ['object'], 'shopping', 3, 84],

  // Shift 89: Amounts, Limits & Contrast Glue
  ['w03_a_demasiado', 'demasiado', 'demasiada', 'demasiados', 'demasiadas', 'too much / too many', 'ser', ['food', 'drink', 'object'], 'grammar_words', 3, 89],
  ['w03_a_bastante', 'bastante', 'bastante', 'bastantes', 'bastantes', 'enough / quite a lot', 'ser', ['food', 'object'], 'grammar_words', 3, 89],
  ['w03_a_suficiente', 'suficiente', 'suficiente', 'suficientes', 'suficientes', 'sufficient / enough', 'ser', ['food', 'drink', 'object'], 'grammar_words', 3, 89],
  ['w03_a_escaso', 'escaso', 'escasa', 'escasos', 'escasas', 'scarce / limited', 'ser', ['food', 'object'], 'shopping', 3, 89],
  ['w03_a_exacto', 'exacto', 'exacta', 'exactos', 'exactas', 'exact / accurate', 'ser', ['object'], 'numbers_time', 3, 89],
  ['w03_a_aproximado', 'aproximado', 'aproximada', 'aproximados', 'aproximadas', 'approximate', 'ser', ['object'], 'numbers_time', 3, 89],
  ['w03_a_entero', 'entero', 'entera', 'enteros', 'enteras', 'whole / entire', 'both', ['food', 'object'], 'numbers_time', 3, 89],
  ['w03_a_completo', 'completo', 'completa', 'completos', 'completas', 'complete / full', 'both', ['food', 'place', 'object'], 'shopping', 3, 89],
  ['w03_a_parcial', 'parcial', 'parcial', 'parciales', 'parciales', 'partial', 'ser', ['object'], 'work_school', 3, 89],
  ['w03_a_unico', 'único', 'única', 'únicos', 'únicas', 'unique / only', 'ser', ['person', 'place', 'object'], 'greetings', 3, 89],
  ['w03_a_diverso', 'diverso', 'diversa', 'diversos', 'diversas', 'diverse / various', 'ser', ['object', 'place'], 'connectors', 3, 89],
  ['w03_a_distinto', 'distinto', 'distinta', 'distintos', 'distintas', 'different / distinct', 'ser', ['food', 'object', 'place'], 'connectors', 3, 89],
  ['w03_a_parecido', 'parecido', 'parecida', 'parecidos', 'parecidas', 'similar', 'ser', ['person', 'object', 'place'], 'connectors', 3, 89],
  ['w03_a_igual', 'igual', 'igual', 'iguales', 'iguales', 'equal / same', 'ser', ['object', 'person'], 'connectors', 3, 89],
];

const W03_VERB_ROWS: RegVerbTuple[] = [
  // Shift 65: Morning Self-Care & Routine Reflexive Verbs
  ['w03_v_banarse', 'bañarse', 'take a bath', 'bathing', 'bathed', 'home', 3, 65],
  ['w03_v_afeitarse', 'afeitarse', 'shave', 'shaving', 'shaved', 'home', 3, 65],
  ['w03_v_peinarse', 'peinarse', 'comb one’s hair', 'combing hair', 'combed hair', 'home', 3, 65],
  ['w03_v_cepillarse', 'cepillarse', 'brush (teeth/hair)', 'brushing', 'brushed', 'health', 3, 65, 'los dientes', 'teeth', 'los'],
  ['w03_v_maquillarse', 'maquillarse', 'put on makeup', 'putting on makeup', 'put on makeup', 'shopping', 3, 65],
  ['w03_v_secarse', 'secarse', 'dry off', 'drying off', 'dried off', 'home', 3, 65, 'las manos', 'hands', 'las'],
  ['w03_v_quitarse', 'quitarse', 'take off (clothing)', 'taking off', 'took off', 'shopping', 3, 65, 'el abrigo', 'the coat', 'lo'],
  ['w03_v_relajarse', 'relajarse', 'relax', 'relaxing', 'relaxed', 'health', 3, 65],
  ['w03_v_animarse', 'animarse', 'cheer up / decide to', 'cheering up', 'cheered up', 'health', 3, 65],
  ['w03_v_preocuparse', 'preocuparse', 'worry', 'worrying', 'worried', 'health', 3, 65],
  ['w03_v_aburrirse', 'aburrirse', 'get bored', 'getting bored', 'got bored', 'hobbies', 3, 65],
  ['w03_v_enojarse', 'enojarse', 'get angry', 'getting angry', 'got angry', 'health', 3, 65],
  ['w03_v_enfadarse', 'enfadarse', 'get upset / mad', 'getting upset', 'got upset', 'health', 3, 65],
  ['w03_v_apuntarse', 'apuntarse', 'sign up', 'signing up', 'signed up', 'hobbies', 3, 65],

  // Shift 74: Buying, Spending & Choosing Verbs
  ['w03_v_gastar', 'gastar', 'spend (money)', 'spending', 'spent', 'shopping', 3, 74, 'dinero', 'money', 'lo'],
  ['w03_v_regalar', 'regalar', 'give as a gift', 'gifting', 'gifted', 'shopping', 3, 74, 'un libro', 'a book', 'lo'],
  ['w03_v_prestar', 'prestar', 'lend', 'lending', 'lent', 'shopping', 3, 74, 'un paraguas', 'an umbrella', 'lo'],
  ['w03_v_negociar', 'negociar', 'negotiate', 'negotiating', 'negotiated', 'shopping', 3, 74, 'el precio', 'the price', 'lo'],
  ['w03_v_ofrecer', 'ofrecer', 'offer', 'offering', 'offered', 'shopping', 3, 74, 'un descuento', 'a discount', 'lo'],
  ['w03_v_escoger', 'escoger', 'pick / choose', 'picking', 'picked', 'shopping', 3, 74, 'la talla', 'the size', 'la'],
  ['w03_v_seleccionar', 'seleccionar', 'select', 'selecting', 'selected', 'shopping', 3, 74, 'las frutas', 'the fruits', 'las'],
  ['w03_v_encargar', 'encargar', 'order / commission', 'ordering', 'ordered', 'shopping', 3, 74, 'un pastel', 'a cake', 'lo'],
  ['w03_v_entregar', 'entregar', 'deliver / hand over', 'delivering', 'delivered', 'shopping', 3, 74, 'el paquete', 'the package', 'lo'],
  ['w03_v_pesar', 'pesar', 'weigh', 'weighing', 'weighed', 'shopping', 3, 74, 'las manzanas', 'the apples', 'las'],
  ['w03_v_calcular', 'calcular', 'calculate', 'calculating', 'calculated', 'numbers_time', 3, 74, 'el total', 'the total', 'lo'],
  ['w03_v_sumar', 'sumar', 'add up', 'adding up', 'added up', 'numbers_time', 3, 74, 'los gastos', 'the expenses', 'los'],
  ['w03_v_restar', 'restar', 'subtract', 'subtracting', 'subtracted', 'numbers_time', 3, 74, 'el descuento', 'the discount', 'lo'],
  ['w03_v_etiquetar', 'etiquetar', 'label / tag', 'labeling', 'labeled', 'shopping', 3, 74, 'las cajas', 'the boxes', 'las'],

  // Shift 87: Planning & Everyday Action Glue Verbs
  ['w03_v_organizar', 'organizar', 'organize', 'organizing', 'organized', 'work_school', 3, 87, 'la agenda', 'the planner', 'la'],
  ['w03_v_planear', 'planear', 'plan', 'planning', 'planned', 'work_school', 3, 87, 'la semana', 'the week', 'la'],
  ['w03_v_anotar', 'anotar', 'jot down / note', 'noting down', 'noted down', 'work_school', 3, 87, 'la cita', 'the appointment', 'la'],
  ['w03_v_revisar', 'revisar', 'review / check', 'reviewing', 'reviewed', 'work_school', 3, 87, 'la factura', 'the invoice', 'la'],
  ['w03_v_lograr', 'lograr', 'achieve / manage to', 'achieving', 'achieved', 'work_school', 3, 87, 'la meta', 'the goal', 'la'],
  ['w03_v_intentar', 'intentar', 'try / attempt', 'trying', 'tried', 'work_school', 3, 87, 'otra vez', 'again', 'lo'],
  ['w03_v_evitar', 'evitar', 'avoid', 'avoiding', 'avoided', 'connectors', 3, 87, 'los gastos', 'the expenses', 'los'],
  ['w03_v_aprovechar', 'aprovechar', 'take advantage of', 'making use of', 'made use of', 'shopping', 3, 87, 'la oferta', 'the deal', 'la'],
  ['w03_v_disfrutar', 'disfrutar', 'enjoy', 'enjoying', 'enjoyed', 'hobbies', 3, 87, 'el descanso', 'the break', 'lo'],
  ['w03_v_manejar', 'manejar', 'handle / manage', 'handling', 'handled', 'work_school', 3, 87, 'el presupuesto', 'the budget', 'lo'],
  ['w03_v_funcionar', 'funcionar', 'work / function', 'working', 'worked', 'home', 3, 87],
  ['w03_v_durar', 'durar', 'last (time)', 'lasting', 'lasted', 'numbers_time', 3, 87],
  ['w03_v_tardar', 'tardar', 'take time / be late', 'taking long', 'took long', 'numbers_time', 3, 87],
  ['w03_v_faltar', 'faltar', 'be missing / lack', 'lacking', 'lacked', 'shopping', 3, 87],
  ['w03_v_sobrar', 'sobrar', 'be left over', 'being left over', 'was left over', 'food_drink', 3, 87],

  // Shift 90: Booking, Signing & Feedback Verbs
  ['w03_v_mandar', 'mandar', 'send / command', 'sending', 'sent', 'work_school', 3, 90, 'el recibo', 'the receipt', 'lo'],
  ['w03_v_retirar', 'retirar', 'withdraw / remove', 'withdrawing', 'withdrew', 'shopping', 3, 90, 'efectivo', 'cash', 'lo'],
  ['w03_v_ingresar', 'ingresar', 'deposit / enter', 'depositing', 'deposited', 'shopping', 3, 90, 'dinero', 'money', 'lo'],
  ['w03_v_firmar', 'firmar', 'sign', 'signing', 'signed', 'work_school', 3, 90, 'el cheque', 'the check', 'lo'],
  ['w03_v_anular', 'anular', 'void / cancel', 'canceling', 'canceled', 'shopping', 3, 90, 'el pedido', 'the order', 'lo'],
  ['w03_v_reservar', 'reservar', 'reserve / book', 'booking', 'booked', 'food_drink', 3, 90, 'una mesa', 'a table', 'la'],
  ['w03_v_cancelar', 'cancelar', 'cancel', 'canceling', 'canceled', 'work_school', 3, 90, 'la cita', 'the appointment', 'la'],
  ['w03_v_reclamar', 'reclamar', 'claim / demand', 'claiming', 'claimed', 'shopping', 3, 90, 'la garantía', 'the warranty', 'la'],
  ['w03_v_quejarse', 'quejarse', 'complain', 'complaining', 'complained', 'shopping', 3, 90],
  ['w03_v_disculparse', 'disculparse', 'apologize', 'apologizing', 'apologized', 'greetings', 3, 90],
  ['w03_v_agradecer', 'agradecer', 'thank / appreciate', 'thanking', 'thanked', 'greetings', 3, 90, 'la ayuda', 'the help', 'la'],
  ['w03_v_felicitar', 'felicitar', 'congratulate', 'congratulating', 'congratulated', 'greetings', 3, 90, 'a mi amigo', 'my friend', 'lo'],
  ['w03_v_notar', 'notar', 'notice', 'noticing', 'noticed', 'connectors', 3, 90, 'el cambio', 'the change', 'lo'],
  ['w03_v_marcar', 'marcar', 'mark / dial', 'marking', 'marked', 'numbers_time', 3, 90, 'la fecha', 'the date', 'la'],
];

const W03_PHRASE_ROWS: PhraseTuple[] = [
  // Shift 69: Frequency & Time Glue
  ['w03_p_rara_vez', 'rara vez', 'rarely / seldom', 'phrase', 'numbers_time', 3, 69, 'adverbial', 'Rara vez llego tarde al trabajo.', 'I rarely arrive late to work.'],
  ['w03_p_todos_los_dias', 'todos los días', 'every day', 'phrase', 'numbers_time', 3, 69, 'adverbial', 'Me levanto temprano todos los días.', 'I get up early every day.'],
  ['w03_p_a_tiempo', 'a tiempo', 'on time', 'phrase', 'numbers_time', 3, 69, 'adverbial', 'Salimos pronto para llegar a tiempo.', 'We leave early to arrive on time.'],
  ['w03_p_de_vez_en_cuando', 'de vez en cuando', 'from time to time', 'phrase', 'numbers_time', 3, 69, 'adverbial', 'Compramos flores de vez en cuando.', 'We buy flowers from time to time.'],

  // Shift 92: Market & Schedule Discourse Phrases
  ['w03_p_en_oferta', 'en oferta', 'on sale', 'phrase', 'shopping', 3, 92, 'expression', 'Esas zapatillas están en oferta hoy.', 'Those sneakers are on sale today.'],
  ['w03_p_a_mitad_de_precio', 'a mitad de precio', 'at half price', 'phrase', 'shopping', 3, 92, 'expression', 'Compré este abrigo a mitad de precio.', 'I bought this coat at half price.'],
  ['w03_p_en_efectivo', 'en efectivo', 'in cash', 'phrase', 'shopping', 3, 92, 'adverbial', 'Prefiero pagar el café en efectivo.', 'I prefer to pay for coffee in cash.'],
  ['w03_p_con_tarjeta', 'con tarjeta', 'by card', 'phrase', 'shopping', 3, 92, 'adverbial', '¿Puedo pagar la compra con tarjeta?', 'Can I pay for the purchase by card?'],
  ['w03_p_por_adelantado', 'por adelantado', 'in advance', 'phrase', 'shopping', 3, 92, 'adverbial', 'Hay que reservar por adelantado.', 'You have to book in advance.'],
  ['w03_p_a_plazos', 'a plazos', 'in installments', 'phrase', 'shopping', 3, 92, 'adverbial', 'Pagamos el sofá a plazos sin interés.', 'We pay for the sofa in installments without interest.'],
  ['w03_p_sin_cargo', 'sin cargo', 'free of charge / no fee', 'phrase', 'shopping', 3, 92, 'expression', 'El cambio de talla es sin cargo.', 'The size exchange is free of charge.'],
  ['w03_p_a_primera_hora', 'a primera hora', 'first thing in the morning', 'phrase', 'numbers_time', 3, 92, 'adverbial', 'Abrimos la tienda a primera hora.', 'We open the shop first thing in the morning.'],
  ['w03_p_a_ultima_hora', 'a última hora', 'at the last minute', 'phrase', 'numbers_time', 3, 92, 'adverbial', 'No dejes las compras para última hora.', 'Do not leave shopping for the last minute.'],
  ['w03_p_de_lunes_a_viernes', 'de lunes a viernes', 'from Monday to Friday', 'phrase', 'numbers_time', 3, 92, 'adverbial', 'Trabajo de lunes a viernes por la mañana.', 'I work Monday to Friday in the morning.'],
  ['w03_p_fin_de_semana', 'fin de semana', 'weekend', 'phrase', 'numbers_time', 3, 92, 'noun phrase', 'El fin de semana vamos a la feria.', 'On the weekend we are going to the fair.'],
  ['w03_p_por_la_manana', 'por la mañana', 'in the morning', 'phrase', 'numbers_time', 3, 92, 'adverbial', 'Hago deporte por la mañana.', 'I exercise in the morning.'],
  ['w03_p_cuanto_antes', 'cuanto antes', 'as soon as possible', 'phrase', 'connectors', 3, 92, 'adverbial', 'Necesito el recibo cuanto antes.', 'I need the receipt as soon as possible.'],
  ['w03_p_poco_a_poco', 'poco a poco', 'little by little', 'phrase', 'connectors', 3, 92, 'adverbial', 'Poco a poco ahorramos para el viaje.', 'Little by little we save for the trip.'],
];

export const W03_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W03_ADJ_ROWS);
export const W03_VERBS: VerbEntry[] = buildRegVerbs(W03_VERB_ROWS);
export const W03_PHRASES: PhraseEntry[] = buildPhrases(W03_PHRASE_ROWS);
