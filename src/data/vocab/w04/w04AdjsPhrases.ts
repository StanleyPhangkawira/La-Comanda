import { AdjectiveEntry, PhraseEntry } from '../../../types/game';
import { AdjTuple, buildAdjs, buildPhrases, PhraseTuple } from '../vocabPackBuilders';

/**
 * World 4 Adjectives & Phrases (Lv.97–128): Travel, City, Weather, Work/School & Core Glue.
 */
const W04_ADJ_ROWS: AdjTuple[] = [
  // Shift 97–103: Transit, Hotels, Landmarks & Motion
  ['w04_a_urbano', 'urbano', 'urbana', 'urbanos', 'urbanas', 'urban', 'ser', ['place', 'object'], 'travel', 4, 97],
  ['w04_a_directo', 'directo', 'directa', 'directos', 'directas', 'direct / nonstop', 'ser', ['object', 'place'], 'travel', 4, 98],
  ['w04_a_aereo', 'aéreo', 'aérea', 'aéreos', 'aéreas', 'air / aerial', 'ser', ['object'], 'travel', 4, 98],
  ['w04_a_disponible', 'disponible', 'disponible', 'disponibles', 'disponibles', 'available', 'estar', ['object', 'place', 'person'], 'travel', 4, 100],
  ['w04_a_incluido', 'incluido', 'incluida', 'incluidos', 'incluidas', 'included', 'estar', ['object', 'food'], 'travel', 4, 100],
  ['w04_a_centrico', 'céntrico', 'céntrica', 'céntricos', 'céntricas', 'centrally located', 'ser', ['place'], 'travel', 4, 100],
  ['w04_a_historico', 'histórico', 'histórica', 'históricos', 'históricas', 'historic', 'ser', ['place', 'object'], 'travel', 4, 101],
  ['w04_a_famoso', 'famoso', 'famosa', 'famosos', 'famosas', 'famous', 'ser', ['person', 'place', 'object'], 'travel', 4, 101],
  ['w04_a_publico', 'público', 'pública', 'públicos', 'públicas', 'public', 'ser', ['place', 'object'], 'travel', 4, 101],
  ['w04_a_lento', 'lento', 'lenta', 'lentos', 'lentas', 'slow', 'ser', ['object', 'person'], 'travel', 4, 103],
  ['w04_a_regular', 'regular', 'regular', 'regulares', 'regulares', 'regular / steady', 'ser', ['object'], 'travel', 4, 103],
  ['w04_a_confiable', 'confiable', 'confiable', 'confiables', 'confiables', 'reliable', 'ser', ['person', 'object'], 'travel', 4, 103],

  // Shift 105–106: Weather & Nature
  ['w04_a_soleado', 'soleado', 'soleada', 'soleados', 'soleadas', 'sunny', 'estar', ['place', 'object'], 'weather', 4, 105],
  ['w04_a_nublado', 'nublado', 'nublada', 'nublados', 'nubladas', 'cloudy', 'estar', ['place', 'object'], 'weather', 4, 105],
  ['w04_a_despejado', 'despejado', 'despejada', 'despejados', 'despejadas', 'clear (sky)', 'estar', ['place', 'object'], 'weather', 4, 105],
  ['w04_a_humedo', 'húmedo', 'húmeda', 'húmedos', 'húmedas', 'humid / damp', 'both', ['place', 'object'], 'weather', 4, 105],
  ['w04_a_arido', 'árido', 'árida', 'áridos', 'áridas', 'arid / parched', 'ser', ['place'], 'weather', 4, 105],
  ['w04_a_templado', 'templado', 'templada', 'templados', 'templadas', 'mild / lukewarm', 'both', ['place', 'drink', 'food'], 'weather', 4, 105],
  ['w04_a_lluvioso', 'lluvioso', 'lluviosa', 'lluviosos', 'lluviosas', 'rainy', 'ser', ['place', 'object'], 'weather', 4, 106],
  ['w04_a_mojado', 'mojado', 'mojada', 'mojados', 'mojadas', 'wet', 'estar', ['object', 'place', 'person'], 'weather', 4, 106],
  ['w04_a_congelado', 'congelado', 'congelada', 'congelados', 'congeladas', 'frozen', 'estar', ['food', 'object', 'place'], 'weather', 4, 106],
  ['w04_a_natural', 'natural', 'natural', 'naturales', 'naturales', 'natural', 'ser', ['place', 'food', 'drink', 'object'], 'weather', 4, 106],

  // Shift 109–116: Work, School & Glue Adjectives
  ['w04_a_profesional', 'profesional', 'profesional', 'profesionales', 'profesionales', 'professional', 'ser', ['person', 'object'], 'work_school', 4, 109],
  ['w04_a_oficial', 'oficial', 'oficial', 'oficiales', 'oficiales', 'official', 'ser', ['object', 'place'], 'work_school', 4, 109],
  ['w04_a_responsable', 'responsable', 'responsable', 'responsables', 'responsables', 'responsible', 'ser', ['person'], 'work_school', 4, 110],
  ['w04_a_eficaz', 'eficaz', 'eficaz', 'eficaces', 'eficaces', 'effective', 'ser', ['person', 'object'], 'work_school', 4, 110],
  ['w04_a_exigente', 'exigente', 'exigente', 'exigentes', 'exigentes', 'demanding', 'ser', ['person', 'object'], 'work_school', 4, 113],
  ['w04_a_academico', 'académico', 'académica', 'académicos', 'académicas', 'academic', 'ser', ['object', 'person'], 'work_school', 4, 113],
  ['w04_a_opcional', 'opcional', 'opcional', 'opcionales', 'opcionales', 'optional', 'ser', ['object'], 'work_school', 4, 113],
  ['w04_a_inmediato', 'inmediato', 'inmediata', 'inmediatos', 'inmediatas', 'immediate', 'ser', ['object'], 'work_school', 4, 115],
  ['w04_a_laboral', 'laboral', 'laboral', 'laborales', 'laborales', 'work-related / business', 'ser', ['object'], 'work_school', 4, 115],
  ['w04_a_previsto', 'previsto', 'prevista', 'previstos', 'previstas', 'scheduled / foreseen', 'estar', ['object'], 'work_school', 4, 115],
  ['w04_a_necesario', 'necesario', 'necesaria', 'necesarios', 'necesarias', 'necessary', 'ser', ['object'], 'grammar_words', 4, 116],
  ['w04_a_principal', 'principal', 'principal', 'principales', 'principales', 'main / principal', 'ser', ['place', 'object'], 'grammar_words', 4, 116],
  ['w04_a_fijo', 'fijo', 'fija', 'fijos', 'fijas', 'fixed / steady', 'ser', ['object'], 'grammar_words', 4, 116],

  // Shift 119: Vivid City & Trip Adjectives (10 adjectives)
  ['w04_a_bullicioso', 'bullicioso', 'bulliciosa', 'bulliciosos', 'bulliciosas', 'bustling / lively', 'ser', ['place'], 'travel', 4, 119],
  ['w04_a_contemporaneo', 'contemporáneo', 'contemporánea', 'contemporáneos', 'contemporáneas', 'contemporary', 'ser', ['place', 'object'], 'travel', 4, 119],
  ['w04_a_lejano', 'lejano', 'lejana', 'lejanos', 'lejanas', 'distant / far-off', 'ser', ['place'], 'travel', 4, 119],
  ['w04_a_cercano', 'cercano', 'cercana', 'cercanos', 'cercanas', 'nearby / close', 'ser', ['place', 'person'], 'travel', 4, 119],
  ['w04_a_animado', 'animado', 'animada', 'animados', 'animadas', 'lively / upbeat', 'both', ['place', 'person'], 'travel', 4, 119],
  ['w04_a_pintoresco', 'pintoresco', 'pintoresca', 'pintorescos', 'pintorescas', 'picturesque', 'ser', ['place'], 'travel', 4, 119],
  ['w04_a_funcional', 'funcional', 'funcional', 'funcionales', 'funcionales', 'functional', 'ser', ['object', 'place'], 'work_school', 4, 119],
  ['w04_a_util', 'útil', 'útil', 'útiles', 'útiles', 'useful', 'ser', ['object'], 'work_school', 4, 119],
  ['w04_a_comodo_tr', 'accesible', 'accesible', 'accesibles', 'accesibles', 'accessible', 'ser', ['place', 'object'], 'travel', 4, 119],
  ['w04_a_integro', 'íntegro', 'íntegra', 'íntegros', 'íntegras', 'whole / intact', 'ser', ['object', 'place'], 'grammar_words', 4, 119],

  // Shift 121–124: Errands, Glue & Culture Adjectives
  ['w04_a_libre_cargo', 'exento', 'exenta', 'exentos', 'exentas', 'exempt / free from', 'estar', ['person', 'object'], 'work_school', 4, 121],
  ['w04_a_valido', 'válido', 'válida', 'válidos', 'válidas', 'valid', 'ser', ['object'], 'travel', 4, 121],
  ['w04_a_privado', 'privado', 'privada', 'privados', 'privadas', 'private', 'ser', ['place', 'object'], 'work_school', 4, 121],
  ['w04_a_general', 'general', 'general', 'generales', 'generales', 'general', 'ser', ['object'], 'grammar_words', 4, 122],
  ['w04_a_singular', 'singular', 'singular', 'singulares', 'singulares', 'unique / singular', 'ser', ['object', 'place'], 'grammar_words', 4, 122],
  ['w04_a_nitido', 'nítido', 'nítida', 'nítidos', 'nítidas', 'crisp / clear', 'ser', ['object'], 'grammar_words', 4, 122],
  ['w04_a_local', 'local', 'local', 'locales', 'locales', 'local', 'ser', ['place', 'food', 'person'], 'travel', 4, 124],
  ['w04_a_extranjero', 'extranjero', 'extranjera', 'extranjeros', 'extranjeras', 'foreign', 'ser', ['person', 'place', 'object'], 'travel', 4, 124],
  ['w04_a_regional', 'regional', 'regional', 'regionales', 'regionales', 'regional', 'ser', ['food', 'place', 'object'], 'travel', 4, 124],
  ['w04_a_celebre', 'célebre', 'célebre', 'célebres', 'célebres', 'renowned / celebrated', 'ser', ['person', 'place', 'object'], 'travel', 4, 124],
  ['w04_a_capaz', 'capaz', 'capaz', 'capaces', 'capaces', 'capable', 'ser', ['person'], 'work_school', 4, 124],
];

const W04_PHRASE_ROWS: PhraseTuple[] = [
  // Shift 97–103: Transit & Orientation
  ['w04_p_a_pie', 'a pie', 'on foot', 'phrase', 'travel', 4, 97, 'phrase', 'Voy al trabajo a pie cada mañana.', 'I go to work on foot every morning.'],
  ['w04_p_en_marcha', 'en marcha', 'underway / running', 'phrase', 'travel', 4, 97, 'phrase', 'El tren ya está en marcha.', 'The train is already underway.'],
  ['w04_p_a_bordo', 'a bordo', 'on board', 'phrase', 'travel', 4, 98, 'phrase', 'Todos los pasajeros están a bordo.', 'All passengers are on board.'],
  ['w04_p_de_ida_y_vuelta', 'de ida y vuelta', 'round-trip', 'phrase', 'travel', 4, 98, 'phrase', 'Quiero un billete de ida y vuelta.', 'I want a round-trip ticket.'],
  ['w04_p_por_noche', 'por noche', 'per night', 'phrase', 'travel', 4, 100, 'phrase', 'La habitación cuesta cien euros por noche.', 'The room costs one hundred euros per night.'],
  ['w04_p_con_antelacion', 'con antelación', 'in advance', 'phrase', 'travel', 4, 100, 'phrase', 'Conviene reservar el hostal con antelación.', 'It is wise to book the hostel in advance.'],
  ['w04_p_al_final_de', 'al final de', 'at the end of', 'phrase', 'travel', 4, 101, 'phrase', 'La torre está al final del bulevar.', 'The tower is at the end of the boulevard.'],
  ['w04_p_a_dos_cuadras', 'a dos pasos', 'just steps away', 'phrase', 'travel', 4, 101, 'phrase', 'El mirador está a dos pasos del palacio.', 'The lookout is just steps away from the palace.'],
  ['w04_p_en_hora', 'en hora', 'right on schedule', 'phrase', 'travel', 4, 103, 'phrase', 'El vuelo salió en hora hoy.', 'The flight departed right on schedule today.'],
  ['w04_p_de_prisa', 'de prisa', 'in a hurry / quickly', 'phrase', 'grammar_words', 4, 103, 'phrase', 'Camina de prisa porque llueve.', 'Walk quickly because it is raining.'],

  // Shift 105–106: Weather & Outdoors
  ['w04_p_hace_viento', 'hace viento', 'it is windy', 'phrase', 'weather', 4, 105, 'weather phrase', 'Hoy hace viento en la costa.', 'Today it is windy on the coast.'],
  ['w04_p_hace_calor', 'hace calor', 'it is hot (weather)', 'phrase', 'weather', 4, 105, 'weather phrase', 'En agosto hace calor en el centro.', 'In August it is hot downtown.'],
  ['w04_p_hace_buen_tiempo', 'hace buen tiempo', 'the weather is nice', 'phrase', 'weather', 4, 105, 'weather phrase', 'Si hace buen tiempo, vamos al lago.', 'If the weather is nice, we go to the lake.'],
  ['w04_p_al_aire_libre', 'al aire libre', 'outdoors / in the open air', 'phrase', 'weather', 4, 106, 'phrase', 'Nos gusta comer al aire libre.', 'We like eating outdoors.'],
  ['w04_p_bajo_cero', 'bajo cero', 'below zero', 'phrase', 'weather', 4, 106, 'weather phrase', 'En invierno estamos a dos grados bajo cero.', 'In winter we are at two degrees below zero.'],

  // Shift 109–116: Workplace, Study & Schedule Phrases
  ['w04_p_a_tiempo_completo', 'a tiempo completo', 'full-time', 'phrase', 'work_school', 4, 109, 'phrase', 'Ella trabaja a tiempo completo.', 'She works full-time.'],
  ['w04_p_por_cuenta_propia', 'por cuenta propia', 'self-employed / on one’s own', 'phrase', 'work_school', 4, 109, 'phrase', 'Mi tío trabaja por cuenta propia.', 'My uncle works on his own.'],
  ['w04_p_en_equipo', 'en equipo', 'as a team', 'phrase', 'work_school', 4, 110, 'phrase', 'Trabajamos mejor en equipo.', 'We work better as a team.'],
  ['w04_p_a_cargo_de', 'a cargo de', 'in charge of', 'phrase', 'work_school', 4, 110, 'phrase', 'La gerente está a cargo del proyecto.', 'The manager is in charge of the project.'],
  ['w04_p_de_memoria', 'de memoria', 'by heart', 'phrase', 'work_school', 4, 113, 'phrase', 'Sé este poema de memoria.', 'I know this poem by heart.'],
  ['w04_p_en_voz_alta', 'en voz alta', 'out loud', 'phrase', 'work_school', 4, 113, 'phrase', 'Lee la pregunta en voz alta.', 'Read the question out loud.'],
  ['w04_p_a_partir_de', 'a partir de', 'starting from', 'phrase', 'numbers_time', 4, 115, 'preposition', 'El museo abre a partir de las diez.', 'The museum opens starting from ten.'],
  ['w04_p_a_corto_plazo', 'a corto plazo', 'in the short term', 'phrase', 'work_school', 4, 115, 'adverbial', 'Necesitamos un plan a corto plazo.', 'We need a short-term plan.'],
  ['w04_p_por_lo_menos', 'por lo menos', 'at least', 'phrase', 'grammar_words', 4, 115, 'adverbial', 'Estudio español por lo menos una hora.', 'I study Spanish for at least one hour.'],
  ['w04_p_en_seguida', 'enseguida', 'right away', 'phrase', 'grammar_words', 4, 116, 'adverb', 'Llego enseguida a la oficina.', 'I will arrive at the office right away.'],
  ['w04_p_sin_aviso', 'sin previo aviso', 'without prior notice', 'phrase', 'work_school', 4, 116, 'adverbial', 'El horario cambió sin previo aviso.', 'The schedule changed without prior notice.'],
  ['w04_p_por_cierto', 'por cierto', 'by the way', 'phrase', 'connectors', 4, 116, 'connector', 'Por cierto, ¿tienes el mapa?', 'By the way, do you have the map?'],

  // Shift 119–124: Practical Glue, Adverbs & Street Idioms
  ['w04_p_en_realidad', 'en realidad', 'actually / in reality', 'phrase', 'connectors', 4, 119, 'connector', 'En realidad, el centro está muy cerca.', 'Actually, downtown is very close.'],
  ['w04_p_por_ejemplo', 'por ejemplo', 'for example', 'phrase', 'connectors', 4, 121, 'connector', 'Hay muchos servicios, por ejemplo el taller.', 'There are many services, for example the workshop.'],
  ['w04_p_hacer_cola', 'hacer cola', 'to wait in line', 'phrase', 'travel', 4, 121, 'verb phrase', 'Tenemos que hacer cola en la aduana.', 'We have to wait in line at customs.'],
  ['w04_p_casi', 'casi', 'almost / nearly', 'phrase', 'grammar_words', 4, 122, 'adverb', 'Casi siempre tomo el tranvía.', 'I almost always take the tram.'],
  ['w04_p_apenas', 'apenas', 'barely / hardly', 'phrase', 'grammar_words', 4, 122, 'adverb', 'Apenas hay tráfico hoy.', 'There is barely any traffic today.'],
  ['w04_p_suficiente', 'suficientemente', 'sufficiently / enough', 'phrase', 'grammar_words', 4, 122, 'adverb', 'El aula es suficientemente grande.', 'The classroom is large enough.'],
  ['w04_p_en_exceso', 'en exceso', 'excessively / too much', 'phrase', 'grammar_words', 4, 122, 'adverbial', 'No conviene correr en exceso.', 'It is not wise to rush excessively.'],
  ['w04_p_pronto', 'pronto', 'soon', 'phrase', 'numbers_time', 4, 122, 'adverb', 'El autobús llega pronto.', 'The bus arrives soon.'],
  ['w04_p_despacio', 'despacio', 'slowly', 'phrase', 'grammar_words', 4, 122, 'adverb', 'Habla más despacio, por favor.', 'Speak more slowly, please.'],
  ['w04_p_afuera', 'afuera', 'outside', 'phrase', 'travel', 4, 122, 'adverb', 'Hace frío afuera.', 'It is cold outside.'],
  ['w04_p_adentro', 'adentro', 'inside', 'phrase', 'travel', 4, 122, 'adverb', 'Hace calor adentro del palacio.', 'It is warm inside the palace.'],
  ['w04_p_hacia', 'hacia', 'toward', 'phrase', 'travel', 4, 122, 'preposition', 'Caminamos hacia el puerto.', 'We walk toward the harbor.'],
  ['w04_p_contra', 'contra', 'against', 'phrase', 'grammar_words', 4, 122, 'preposition', 'La bici está apoyada contra la pared.', 'The bike is leaning against the wall.'],
  ['w04_p_a_traves_de', 'a través de', 'through / across', 'phrase', 'travel', 4, 124, 'preposition', 'El sendero pasa a través del valle.', 'The trail passes through the valley.'],
  ['w04_p_a_lo_largo_de', 'a lo largo de', 'along / throughout', 'phrase', 'travel', 4, 124, 'preposition', 'Hay árboles a lo largo de la costa.', 'There are trees along the coast.'],
  ['w04_p_en_cambio', 'en cambio', 'on the other hand', 'phrase', 'connectors', 4, 124, 'connector', 'El metro es rápido; en cambio, el coche es lento.', 'The subway is fast; on the other hand, the car is slow.'],
  ['w04_p_desde_luego', 'desde luego', 'certainly / of course', 'phrase', 'greetings', 4, 124, 'phrase', 'Desde luego, conozco muy bien la capital.', 'Of course, I know the capital very well.'],
];

export const W04_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W04_ADJ_ROWS);
export const W04_PHRASES: PhraseEntry[] = buildPhrases(W04_PHRASE_ROWS);
