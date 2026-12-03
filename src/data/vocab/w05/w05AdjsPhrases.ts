import { AdjectiveEntry, PhraseEntry } from '../../../types/game';
import { AdjTuple, buildAdjs, buildPhrases, PhraseTuple } from '../vocabPackBuilders';

/**
 * World 5 Adjectives & Phrases (Lv.129–160): Health, Hobbies, Events & Past Stories.
 */
const W05_ADJ_ROWS: AdjTuple[] = [
  // Shift 129–133: Body, Symptoms, Clinic & Wellness
  ['w05_a_fisico', 'físico', 'física', 'físicos', 'físicas', 'physical', 'ser', ['object', 'person'], 'health', 5, 129],
  ['w05_a_derecho', 'derecho', 'derecha', 'derechos', 'derechas', 'right-side', 'ser', ['object'], 'health', 5, 129],
  ['w05_a_izquierdo', 'izquierdo', 'izquierda', 'izquierdos', 'izquierdas', 'left-side', 'ser', ['object'], 'health', 5, 129],
  ['w05_a_grave', 'grave', 'grave', 'graves', 'graves', 'serious / severe', 'ser', ['object'], 'health', 5, 130],
  ['w05_a_leve', 'leve', 'leve', 'leves', 'leves', 'mild / slight', 'ser', ['object'], 'health', 5, 130],
  ['w05_a_mareado', 'mareado', 'mareada', 'mareados', 'mareadas', 'dizzy', 'estar', ['person'], 'health', 5, 130],
  ['w05_a_herido', 'herido', 'herida', 'heridos', 'heridas', 'injured / wounded', 'estar', ['person'], 'health', 5, 132],
  ['w05_a_alergico', 'alérgico', 'alérgica', 'alérgicos', 'alérgicas', 'allergic', 'ser', ['person'], 'health', 5, 132],
  ['w05_a_curado', 'curado', 'curada', 'curados', 'curadas', 'healed / cured', 'estar', ['person', 'object'], 'health', 5, 132],
  ['w05_a_sano', 'sano', 'sana', 'sanos', 'sanas', 'healthy', 'both', ['person', 'food', 'object'], 'health', 5, 133],
  ['w05_a_saludable', 'saludable', 'saludable', 'saludables', 'saludables', 'wholesome / healthful', 'ser', ['food', 'object'], 'health', 5, 133],
  ['w05_a_activo', 'activo', 'activa', 'activos', 'activas', 'active', 'ser', ['person', 'object'], 'health', 5, 133],
  ['w05_a_relajado', 'relajado', 'relajada', 'relajados', 'relajadas', 'relaxed', 'estar', ['person', 'place'], 'health', 5, 133],
  ['w05_a_atletico', 'atlético', 'atlética', 'atléticos', 'atléticas', 'athletic', 'ser', ['person'], 'health', 5, 133],

  // Shift 135–142: Sports, Arts, Leisure & Glue
  ['w05_a_deportivo', 'deportivo', 'deportiva', 'deportivos', 'deportivas', 'athletic / sporty', 'ser', ['object', 'place'], 'hobbies', 5, 135],
  ['w05_a_competitivo', 'competitivo', 'competitiva', 'competitivos', 'competitivas', 'competitive', 'ser', ['person', 'object'], 'hobbies', 5, 135],
  ['w05_a_justo', 'justo', 'justa', 'justos', 'justas', 'fair / just', 'ser', ['person', 'object'], 'hobbies', 5, 135],
  ['w05_a_exterior', 'exterior', 'exterior', 'exteriores', 'exteriores', 'outdoor / outer', 'ser', ['place', 'object'], 'hobbies', 5, 137],
  ['w05_a_agil', 'ágil', 'ágil', 'ágiles', 'ágiles', 'agile / nimble', 'ser', ['person'], 'hobbies', 5, 137],
  ['w05_a_artistico', 'artístico', 'artística', 'artísticos', 'artísticas', 'artistic', 'ser', ['person', 'object'], 'hobbies', 5, 138],
  ['w05_a_musical', 'musical', 'musical', 'musicales', 'musicales', 'musical', 'ser', ['object', 'person'], 'hobbies', 5, 138],
  ['w05_a_entretenido', 'entretenido', 'entretenida', 'entretenidos', 'entretenidas', 'entertaining', 'ser', ['object'], 'hobbies', 5, 138],
  ['w05_a_creativo', 'creativo', 'creativa', 'creativos', 'creativas', 'creative', 'ser', ['person', 'object'], 'hobbies', 5, 141],
  ['w05_a_divertido', 'divertido', 'divertida', 'divertidos', 'divertidas', 'fun / amusing', 'ser', ['person', 'object', 'place'], 'hobbies', 5, 141],
  ['w05_a_original', 'original', 'original', 'originales', 'originales', 'original', 'ser', ['object', 'person'], 'hobbies', 5, 141],
  ['w05_a_multiple', 'múltiple', 'múltiple', 'múltiples', 'múltiples', 'multiple', 'ser', ['object'], 'grammar_words', 5, 142],
  ['w05_a_identico', 'idéntico', 'idéntica', 'idénticos', 'idénticas', 'identical', 'ser', ['object', 'person'], 'grammar_words', 5, 142],
  ['w05_a_variado', 'variado', 'variada', 'variados', 'variadas', 'varied / assorted', 'ser', ['food', 'object'], 'grammar_words', 5, 142],

  // Shift 145–148: Events, Festivals & Emotional States (15 adjectives)
  ['w05_a_festivo', 'festivo', 'festiva', 'festivos', 'festivas', 'festive', 'ser', ['place', 'object'], 'hobbies', 5, 145],
  ['w05_a_solemne', 'solemne', 'solemne', 'solemnes', 'solemnes', 'solemn / formal', 'ser', ['object', 'place'], 'family', 5, 145],
  ['w05_a_folclorico', 'folclórico', 'folclórica', 'folclóricos', 'folclóricas', 'folkloric', 'ser', ['object', 'place'], 'hobbies', 5, 147],
  ['w05_a_colorido', 'colorido', 'colorida', 'coloridos', 'coloridas', 'colorful', 'ser', ['object', 'place'], 'hobbies', 5, 147],
  ['w05_a_tradicional', 'tradicional', 'tradicional', 'tradicionales', 'tradicionales', 'traditional', 'ser', ['food', 'object', 'place'], 'family', 5, 147],
  ['w05_a_rendido', 'rendido', 'rendida', 'rendidos', 'rendidas', 'worn out / exhausted', 'estar', ['person'], 'health', 5, 148],
  ['w05_a_emocionado', 'emocionado', 'emocionada', 'emocionados', 'emocionadas', 'excited / moved', 'estar', ['person'], 'health', 5, 148],
  ['w05_a_aliviado', 'aliviado', 'aliviada', 'aliviados', 'aliviadas', 'relieved', 'estar', ['person'], 'health', 5, 148],
  ['w05_a_orgulloso', 'orgulloso', 'orgullosa', 'orgullosos', 'orgullosas', 'proud', 'estar', ['person'], 'family', 5, 148],
  ['w05_a_enfadado', 'enfadado', 'enfadada', 'enfadados', 'enfadadas', 'angry / upset', 'estar', ['person'], 'health', 5, 148],
  ['w05_a_asustado', 'asustado', 'asustada', 'asustados', 'asustadas', 'frightened / scared', 'estar', ['person'], 'health', 5, 148],
  ['w05_a_satisfecho', 'satisfecho', 'satisfecha', 'satisfechos', 'satisfechas', 'satisfied', 'estar', ['person'], 'health', 5, 148],
  ['w05_a_despierto', 'despierto', 'despierta', 'despiertos', 'despiertas', 'awake', 'estar', ['person'], 'health', 5, 148],
  ['w05_a_dormido', 'dormido', 'dormida', 'dormidos', 'dormidas', 'asleep', 'estar', ['person'], 'health', 5, 148],
  ['w05_a_agradecido', 'agradecido', 'agradecida', 'agradecidos', 'agradecidas', 'grateful', 'estar', ['person'], 'family', 5, 148],

  // Shift 151–156: Past Stories, Accidents & Milestones
  ['w05_a_reciente', 'reciente', 'reciente', 'recientes', 'recientes', 'recent', 'ser', ['object'], 'numbers_time', 5, 151],
  ['w05_a_breve', 'breve', 'breve', 'breves', 'breves', 'brief / short', 'ser', ['object'], 'numbers_time', 5, 151],
  ['w05_a_eterno', 'eterno', 'eterna', 'eternos', 'eternas', 'endless / eternal', 'ser', ['object'], 'numbers_time', 5, 151],
  ['w05_a_inesperado', 'inesperado', 'inesperada', 'inesperados', 'inesperadas', 'unexpected', 'ser', ['object'], 'grammar_words', 5, 153],
  ['w05_a_asombroso', 'asombroso', 'asombrosa', 'asombrosos', 'asombrosas', 'astonishing / amazing', 'ser', ['object', 'place'], 'grammar_words', 5, 153],
  ['w05_a_perdido', 'perdido', 'perdida', 'perdidos', 'perdidas', 'lost', 'estar', ['person', 'object'], 'travel', 5, 154],
  ['w05_a_atrapado', 'atrapado', 'atrapada', 'atrapados', 'atrapadas', 'trapped / stuck', 'estar', ['person', 'object'], 'travel', 5, 154],
  ['w05_a_ileso', 'ileso', 'ilesa', 'ilesos', 'ilesas', 'unharmed / unscathed', 'estar', ['person'], 'health', 5, 154],
  ['w05_a_brusco', 'brusco', 'brusca', 'bruscos', 'bruscas', 'abrupt / sudden', 'ser', ['object', 'person'], 'grammar_words', 5, 154],
  ['w05_a_inolvidable', 'inolvidable', 'inolvidable', 'inolvidables', 'inolvidables', 'unforgettable', 'ser', ['object', 'place'], 'hobbies', 5, 156],
  ['w05_a_increible', 'increíble', 'increíble', 'increíbles', 'increíbles', 'incredible', 'ser', ['object', 'place', 'person'], 'grammar_words', 5, 156],
  ['w05_a_audaz', 'audaz', 'audaz', 'audaces', 'audaces', 'bold / daring', 'ser', ['person', 'object'], 'grammar_words', 5, 156],
  ['w05_a_exitoso', 'exitoso', 'exitosa', 'exitosos', 'exitosas', 'successful', 'ser', ['person', 'object'], 'work_school', 5, 156],
  ['w05_a_autentico', 'auténtico', 'auténtica', 'auténticos', 'auténticas', 'authentic / genuine', 'ser', ['object', 'food', 'person'], 'grammar_words', 5, 156],
];

const W05_PHRASE_ROWS: PhraseTuple[] = [
  // Shift 129–133: Health & Wellness Phrases
  ['w05_p_sentirse_bien', 'sentirse bien', 'to feel well', 'phrase', 'health', 5, 129, 'verb phrase', 'Hoy me siento bien después de dormir.', 'Today I feel well after sleeping.'],
  ['w05_p_ponerse_enfermo', 'ponerse enfermo', 'to get sick', 'phrase', 'health', 5, 130, 'verb phrase', 'No salgas sin abrigo o te pones enfermo.', 'Do not go out without a coat or you will get sick.'],
  ['w05_p_guardar_cama', 'guardar cama', 'to stay in bed (rest)', 'phrase', 'health', 5, 130, 'verb phrase', 'El médico me mandó guardar cama.', 'The doctor told me to stay in bed.'],
  ['w05_p_pedir_cita', 'pedir cita', 'to make an appointment', 'phrase', 'health', 5, 132, 'verb phrase', 'Tengo que pedir cita con el pediatra.', 'I have to make an appointment with the pediatrician.'],
  ['w05_p_en_ayunas', 'en ayunas', 'on an empty stomach', 'phrase', 'health', 5, 132, 'phrase', 'El análisis de sangre es en ayunas.', 'The blood test is on an empty stomach.'],
  ['w05_p_estar_en_forma', 'estar en forma', 'to be in shape', 'phrase', 'health', 5, 133, 'verb phrase', 'Camino mucho para estar en forma.', 'I walk a lot to stay in shape.'],
  ['w05_p_cuidarse', 'cuidarse mucho', 'to take good care of oneself', 'phrase', 'health', 5, 133, 'verb phrase', 'Tienes que cuidarte mucho en invierno.', 'You have to take good care of yourself in winter.'],

  // Shift 135–142: Sports, Leisure & Indefinites
  ['w05_p_hacer_ejercicio', 'hacer ejercicio', 'to work out / exercise', 'phrase', 'hobbies', 5, 135, 'verb phrase', 'Hacemos ejercicio tres veces por semana.', 'We exercise three times a week.'],
  ['w05_p_marcar_un_gol', 'marcar un gol', 'to score a goal', 'phrase', 'hobbies', 5, 135, 'verb phrase', 'Nuestra jugadora marcó un gol increíble.', 'Our player scored an incredible goal.'],
  ['w05_p_al_maximo', 'al máximo', 'to the fullest', 'phrase', 'hobbies', 5, 137, 'adverbial', 'Disfrutamos el maratón al máximo.', 'We enjoyed the marathon to the fullest.'],
  ['w05_p_en_directo', 'en directo', 'live (broadcast / show)', 'phrase', 'hobbies', 5, 138, 'phrase', 'Vimos el concierto en directo.', 'We watched the concert live.'],
  ['w05_p_sacar_fotos', 'sacar fotos', 'to take photos', 'phrase', 'hobbies', 5, 141, 'verb phrase', 'Me encanta sacar fotos en el parque.', 'I love taking photos in the park.'],
  ['w05_p_tiempo_libre', 'tiempo libre', 'free time', 'phrase', 'hobbies', 5, 141, 'noun phrase', 'Hago cerámica en mi tiempo libre.', 'I do pottery in my free time.'],
  ['w05_p_cualquier', 'cualquier', 'any (whatsoever)', 'phrase', 'grammar_words', 5, 142, 'determiner', 'Puedes venir cualquier día.', 'You can come any day.'],
  ['w05_p_cualquiera', 'cualquiera', 'anyone / any one', 'phrase', 'grammar_words', 5, 142, 'pronoun', 'Cualquiera puede aprender este juego.', 'Anyone can learn this game.'],
  ['w05_p_demas', 'los demás', 'the others / everyone else', 'phrase', 'grammar_words', 5, 142, 'pronoun', 'Los demás llegaron más tarde.', 'The others arrived later.'],
  ['w05_p_jamas', 'jamás', 'never ever', 'phrase', 'grammar_words', 5, 142, 'adverb', 'Jamás olvidaré aquella fiesta.', 'I will never forget that party.'],
  ['w05_p_ningun_lado', 'en ningún lado', 'nowhere / anywhere (neg.)', 'phrase', 'grammar_words', 5, 142, 'adverbial', 'No encontré mis llaves en ningún lado.', 'I did not find my keys anywhere.'],
  ['w05_p_en_absoluto', 'en absoluto', 'not at all', 'phrase', 'grammar_words', 5, 142, 'adverbial', 'No me importa en absoluto.', 'I do not mind at all.'],
  ['w05_p_por_suerte', 'por suerte', 'luckily / fortunately', 'phrase', 'connectors', 5, 142, 'adverbial', 'Por suerte, la clínica estaba abierta.', 'Luckily, the clinic was open.'],

  // Shift 145–148: Celebrations & Reactions
  ['w05_p_pasarlo_bien', 'pasarlo bien', 'to have a good time', 'phrase', 'hobbies', 5, 145, 'verb phrase', 'Lo pasamos muy bien en la boda.', 'We had a great time at the wedding.'],
  ['w05_p_enhorabuena', 'enhorabuena', 'congratulations', 'phrase', 'greetings', 5, 145, 'interjection', '¡Enhorabuena por el premio!', 'Congratulations on the prize!'],
  ['w05_p_felicidades', 'felicidades', 'congratulations / happy birthday', 'phrase', 'greetings', 5, 145, 'interjection', '¡Muchas felicidades en tu día!', 'Many congratulations on your day!'],
  ['w05_p_fuegos_artificiales', 'fuegos artificiales', 'fireworks', 'phrase', 'hobbies', 5, 147, 'noun phrase', 'Los fuegos artificiales iluminaron el cielo.', 'The fireworks lit up the sky.'],
  ['w05_p_dia_festivo', 'día festivo', 'public holiday', 'phrase', 'numbers_time', 5, 147, 'noun phrase', 'El lunes es día festivo en toda la región.', 'Monday is a public holiday across the whole region.'],
  ['w05_p_que_pena', 'qué pena', 'what a shame', 'phrase', 'greetings', 5, 148, 'interjection', '¡Qué pena que no pudieras venir!', 'What a shame that you could not come!'],
  ['w05_p_que_alivio', 'qué alivio', 'what a relief', 'phrase', 'greetings', 5, 148, 'interjection', '¡Qué alivio saber que estás sano!', 'What a relief to know you are healthy!'],

  // Shift 151–156: Past Time Markers & Storytelling Glue
  ['w05_p_anteayer', 'anteayer', 'the day before yesterday', 'phrase', 'numbers_time', 5, 151, 'adverb', 'Anteayer jugamos un partido largo.', 'The day before yesterday we played a long match.'],
  ['w05_p_el_mes_pasado', 'el mes pasado', 'last month', 'phrase', 'numbers_time', 5, 151, 'time phrase', 'El mes pasado corrí mi primer maratón.', 'Last month I ran my first marathon.'],
  ['w05_p_el_ano_pasado', 'el año pasado', 'last year', 'phrase', 'numbers_time', 5, 151, 'time phrase', 'El año pasado visitamos la isla.', 'Last year we visited the island.'],
  ['w05_p_hace_unos_dias', 'hace unos días', 'a few days ago', 'phrase', 'numbers_time', 5, 151, 'time phrase', 'Hablé con ella hace unos días.', 'I spoke with her a few days ago.'],
  ['w05_p_aquel_dia', 'aquel día', 'that day', 'phrase', 'numbers_time', 5, 151, 'time phrase', 'Aquel día nevó toda la tarde.', 'That day it snowed all afternoon.'],
  ['w05_p_al_principio', 'al principio', 'at first / at the beginning', 'phrase', 'connectors', 5, 151, 'connector', 'Al principio tuve un poco de miedo.', 'At first I was a little scared.'],
  ['w05_p_al_final', 'al final', 'in the end / finally', 'phrase', 'connectors', 5, 151, 'connector', 'Al final ganamos el campeonato.', 'In the end we won the championship.'],
  ['w05_p_al_dia_siguiente', 'al día siguiente', 'the next day', 'phrase', 'numbers_time', 5, 151, 'time phrase', 'Al día siguiente me sentí mucho mejor.', 'The next day I felt much better.'],
  ['w05_p_de_pronto', 'de pronto', 'all of a sudden', 'phrase', 'connectors', 5, 153, 'adverbial', 'De pronto sonó el teléfono.', 'All of a sudden the phone rang.'],
  ['w05_p_sin_querer', 'sin querer', 'by accident / unintentionally', 'phrase', 'grammar_words', 5, 154, 'adverbial', 'Rompí el vaso sin querer.', 'I broke the glass by accident.'],
  ['w05_p_a_salvo', 'a salvo', 'safe and sound', 'phrase', 'health', 5, 154, 'phrase', 'Todos llegaron a salvo a casa.', 'Everyone arrived home safe and sound.'],
  ['w05_p_al_cabo_de', 'al cabo de', 'after (a period of time)', 'phrase', 'numbers_time', 5, 156, 'preposition', 'Al cabo de dos horas llegó la ambulancia.', 'After two hours the ambulance arrived.'],
  ['w05_p_valer_la_pena', 'valer la pena', 'to be worth it', 'phrase', 'grammar_words', 5, 156, 'verb phrase', 'El esfuerzo valió la pena.', 'The effort was worth it.'],
];

export const W05_ADJECTIVES: AdjectiveEntry[] = buildAdjs(W05_ADJ_ROWS);
export const W05_PHRASES: PhraseEntry[] = buildPhrases(W05_PHRASE_ROWS);
