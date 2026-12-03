import { PhraseEntry } from '../../../types/game';
import { buildPhrases, PhraseTuple } from '../vocabPackBuilders';

/**
 * World 8 Phrases, Subjunctive Triggers & Relationship Expressions (Lv.225–256 · Upper B1).
 */
const W08_PHRASE_TUPLES: PhraseTuple[] = [
  // Shift 225 (x1)
  ['w08_p_llevarse_bien', 'llevarse bien', 'get along well', 'phrase', 'family', 8, 225, 'Verb Phrase', 'Mis colegas y yo nos llevamos muy bien.', 'My colleagues and I get along very well.'],
  ['w08_p_contar_con', 'contar con', 'count on / rely on', 'phrase', 'family', 8, 225, 'Verb Phrase', 'Siempre puedes contar con mi apoyo.', 'You can always count on my support.'],
  ['w08_p_hacer_buenas_migas', 'hacer buenas migas', 'hit it off / get along great', 'phrase', 'family', 8, 225, 'Idiom', 'Sofía y Marta hicieron buenas migas enseguida.', 'Sofía and Marta hit it off right away.'],
  ['w08_p_de_toda_confianza', 'de toda confianza', 'completely trustworthy', 'phrase', 'family', 8, 225, 'Expression', 'Es una amiga de toda confianza.', 'She is a completely trustworthy friend.'],

  // Shift 226 (x2)
  ['w08_p_salir_con', 'salir con', 'date / go out with', 'phrase', 'family', 8, 226, 'Verb Phrase', 'Lleva seis meses saliendo con Lucía.', 'He has been dating Lucía for six months.'],
  ['w08_p_de_todo_corazon', 'de todo corazón', 'with all one’s heart', 'phrase', 'family', 8, 226, 'Expression', 'Te deseo felicidad de todo corazón.', 'I wish you happiness with all my heart.'],
  ['w08_p_media_naranja', 'media naranja', 'soulmate / better half', 'phrase', 'family', 8, 226, 'Idiom', 'Dice que encontró a su media naranja.', 'He says he found his better half.'],

  // Shift 228 (x4)
  ['w08_p_parecerse_a', 'parecerse a', 'resemble / look like', 'phrase', 'family', 8, 228, 'Verb Phrase', 'Tu nieto se parece mucho a su abuelo.', 'Your grandson looks a lot like his grandfather.'],
  ['w08_p_hacerse_mayor', 'hacerse mayor', 'grow older', 'phrase', 'family', 8, 228, 'Verb Phrase', 'Al hacerse mayor, valora más la calma.', 'As she grows older, she values calm more.'],
  ['w08_p_de_generacion', 'de generación en generación', 'from generation to generation', 'phrase', 'family', 8, 228, 'Expression', 'Esta costumbre pasa de generación en generación.', 'This custom passes from generation to generation.'],

  // Shift 229 (x5)
  ['w08_p_me_alegra_que', 'me alegra que', 'I am glad that (+ subj.)', 'phrase', 'connectors', 8, 229, 'Subjunctive Trigger', 'Me alegra que estés tan ilusionado.', 'I am glad that you are so excited.'],
  ['w08_p_menos_mal', 'menos mal', 'thank goodness', 'phrase', 'greetings', 8, 229, 'Expression', 'Menos mal que llegaste antes de la lluvia.', 'Thank goodness you arrived before the rain.'],
  ['w08_p_que_bien', '¡qué bien!', 'how great! / wonderful!', 'phrase', 'greetings', 8, 229, 'Exclamation', '¡Qué bien que hayas conseguido el puesto!', 'How great that you got the position!'],
  ['w08_p_en_las_nubes', 'estar en las nubes', 'be on cloud nine / daydreaming', 'phrase', 'family', 8, 229, 'Idiom', 'Desde ayer está en las nubes de alegría.', 'Since yesterday she has been on cloud nine with joy.'],

  // Shift 231 (x7)
  ['w08_p_espero_que', 'espero que', 'I hope that (+ subj.)', 'phrase', 'connectors', 8, 231, 'Subjunctive Trigger', 'Espero que tengas una semana tranquila.', 'I hope you have a peaceful week.'],
  ['w08_p_ojala', 'ojalá', 'hopefully / I wish (+ subj.)', 'phrase', 'connectors', 8, 231, 'Subjunctive Trigger', 'Ojalá puedan venir a la cena del sábado.', 'Hopefully they can come to Saturday’s dinner.'],
  ['w08_p_vale_la_pena', 'vale la pena', 'it is worth it', 'phrase', 'family', 8, 231, 'Expression', 'Vale la pena escuchar antes de juzgar.', 'It is worth listening before judging.'],
  ['w08_p_mas_vale_que', 'más vale que', 'you had better (+ subj.)', 'phrase', 'connectors', 8, 231, 'Subjunctive Trigger', 'Más vale que hables con sinceridad.', 'You had better speak honestly.'],

  // Shift 233 (x9)
  ['w08_p_por_si', 'dudo que', 'I doubt that (+ subj.)', 'phrase', 'connectors', 8, 233, 'Subjunctive Trigger', 'Dudo que cambien de opinión hoy.', 'I doubt they will change their mind today.'],
  ['w08_p_sin_saber', 'sin saber qué hacer', 'at a loss / not knowing what to do', 'phrase', 'family', 8, 233, 'Expression', 'Se quedó sin saber qué hacer ante la noticia.', 'He was left not knowing what to do at the news.'],

  // Shift 234 (x10)
  ['w08_p_es_una_lastima', 'es una lástima', 'it is a shame / pity', 'phrase', 'connectors', 8, 234, 'Subjunctive Trigger', 'Es una lástima que no puedan quedarse.', 'It is a shame that they cannot stay.'],
  ['w08_p_tener_pena', 'dar pena', 'make sad / be a pity', 'phrase', 'family', 8, 234, 'Verb Phrase', 'Me da pena despedirme de mis amigos.', 'It makes me sad to say goodbye to my friends.'],
  ['w08_p_corazon_roto', 'tener el corazón roto', 'be heartbroken', 'phrase', 'family', 8, 234, 'Idiom', 'Tras la despedida tenía el corazón roto.', 'After the farewell she was heartbroken.'],

  // Shift 237 (x13)
  ['w08_p_perder_la_paciencia', 'perder la paciencia', 'lose one’s patience', 'phrase', 'family', 8, 237, 'Verb Phrase', 'Intento no perder la paciencia en el tráfico.', 'I try not to lose my patience in traffic.'],
  ['w08_p_ponerse_nervioso', 'ponerse nervioso', 'get nervous', 'phrase', 'health', 8, 237, 'Verb Phrase', 'Siempre se pone nervioso antes de hablar.', 'He always gets nervous before speaking.'],
  ['w08_p_dar_rabia', 'dar rabia', 'make angry / infuriate', 'phrase', 'family', 8, 237, 'Verb Phrase', 'Me da rabia cuando alguien miente.', 'It makes me angry when someone lies.'],

  // Shift 238 (x14)
  ['w08_p_ponerse_en_su_lugar', 'ponerse en su lugar', 'put oneself in their shoes', 'phrase', 'family', 8, 238, 'Verb Phrase', 'Intenta ponerte en su lugar por un momento.', 'Try to put yourself in their shoes for a moment.'],
  ['w08_p_prestar_atencion', 'prestar atención', 'pay attention', 'phrase', 'family', 8, 238, 'Verb Phrase', 'Es clave prestar atención cuando te hablan.', 'It is key to pay attention when they speak to you.'],
  ['w08_p_dar_animo', 'dar ánimo', 'cheer up / encourage', 'phrase', 'family', 8, 238, 'Verb Phrase', 'Sus palabras me dieron mucho ánimo.', 'Her words gave me a lot of encouragement.'],

  // Shift 241 (x17)
  ['w08_p_en_el_fondo', 'en el fondo', 'deep down', 'phrase', 'connectors', 8, 241, 'Expression', 'En el fondo, él es una persona muy noble.', 'Deep down, he is a very noble person.'],
  ['w08_p_de_buen_humor', 'de buen humor', 'in a good mood', 'phrase', 'family', 8, 241, 'Expression', 'Hoy la jefa llegó de muy buen humor.', 'Today the boss arrived in a very good mood.'],
  ['w08_p_de_mal_humor', 'de mal humor', 'in a bad mood', 'phrase', 'family', 8, 241, 'Expression', 'Cuando duerme mal está de mal humor.', 'When he sleeps poorly he is in a bad mood.'],

  // Shift 243 (x19)
  ['w08_p_tener_la_culpa', 'tener la culpa', 'be to blame / be at fault', 'phrase', 'family', 8, 243, 'Verb Phrase', 'Nadie tiene la culpa de este retraso.', 'Nobody is to blame for this delay.'],
  ['w08_p_llevarse_mal', 'llevarse mal', 'get along poorly', 'phrase', 'family', 8, 243, 'Verb Phrase', 'Antes se llevaban mal, pero ya dialogan.', 'They used to get along poorly, but now they talk.'],
  ['w08_p_sacar_de_quicio', 'dar igual', 'not matter / be all the same', 'phrase', 'family', 8, 243, 'Verb Phrase', 'Me da igual dónde cenemos esta noche.', 'I do not mind where we have dinner tonight.'],
  ['w08_p_echar_la_culpa', 'echar la culpa', 'pin the blame on', 'phrase', 'family', 8, 243, 'Verb Phrase', 'No conviene echar la culpa a los demás.', 'It is not wise to pin the blame on others.'],

  // Shift 244 (x20)
  ['w08_p_hacer_las_paces', 'hacer las paces', 'make peace / make up', 'phrase', 'family', 8, 244, 'Verb Phrase', 'Después de hablar, hicieron las paces.', 'After talking, they made up.'],
  ['w08_p_borron_cuenta', 'dejar atrás', 'leave behind / move past', 'phrase', 'family', 8, 244, 'Verb Phrase', 'Es sano dejar atrás los viejos rencores.', 'It is healthy to leave old grudges behind.'],
  ['w08_p_borron_y_cuenta_nueva', 'borrón y cuenta nueva', 'wipe the slate clean', 'phrase', 'family', 8, 244, 'Idiom', 'Decidimos hacer borrón y cuenta nueva.', 'We decided to wipe the slate clean.'],

  // Shift 247 (x23)
  ['w08_p_sentirse_como_en_casa', 'como en casa', 'right at home', 'phrase', 'home', 8, 247, 'Expression', 'Gracias, aquí nos sentimos como en casa.', 'Thank you, we feel right at home here.'],
  ['w08_p_dar_la_bienvenida', 'dar la bienvenida', 'welcome (someone)', 'phrase', 'greetings', 8, 247, 'Verb Phrase', 'Los vecinos nos dieron la bienvenida.', 'The neighbors welcomed us.'],
  ['w08_p_tender_la_mano', 'tender la mano', 'lend a hand / reach out', 'phrase', 'family', 8, 247, 'Idiom', 'Siempre tiende la mano a quien lo necesita.', 'She always reaches out to whoever needs it.'],

  // Shift 249 (x25)
  ['w08_p_salir_adelante', 'salir adelante', 'get ahead / pull through', 'phrase', 'family', 8, 249, 'Verb Phrase', 'Con constancia, todos saldremos adelante.', 'With perseverance, we will all pull through.'],
  ['w08_p_tomarse_con_calma', 'con calma', 'calmly / patiently', 'phrase', 'health', 8, 249, 'Expression', 'Tómate este cambio con calma.', 'Take this change calmly.'],
  ['w08_p_salir_fortalecido', 'salir fortalecido', 'emerge stronger', 'phrase', 'family', 8, 249, 'Verb Phrase', 'Tras la prueba, el vínculo salió fortalecido.', 'After the test, the bond emerged stronger.'],

  // Shift 250 (x26)
  ['w08_p_cambiar_de_opinion', 'cambiar de opinión', 'change one’s mind', 'phrase', 'family', 8, 250, 'Verb Phrase', 'A veces es sabio cambiar de opinión.', 'Sometimes it is wise to change one’s mind.'],
  ['w08_p_tomar_una_decision', 'tomar una decisión', 'make a decision', 'phrase', 'family', 8, 250, 'Verb Phrase', 'Necesito pensar antes de tomar una decisión.', 'I need to think before making a decision.'],
  ['w08_p_espada_y_pared', 'entre la espada y la pared', 'between a rock and a hard place', 'phrase', 'family', 8, 250, 'Idiom', 'Esa disyuntiva lo puso entre la espada y la pared.', 'That dilemma put him between a rock and a hard place.'],

  // Shift 252 (x28)
  ['w08_p_antes_de_que', 'antes de que', 'before (+ subj.)', 'phrase', 'connectors', 8, 252, 'Subjunctive Connector', 'Hablemos antes de que sea demasiado tarde.', 'Let us talk before it is too late.'],
  ['w08_p_a_menos_que', 'a menos que', 'unless (+ subj.)', 'phrase', 'connectors', 8, 252, 'Subjunctive Connector', 'Iremos juntos a menos que surja un imprevisto.', 'We will go together unless something comes up.'],
  ['w08_p_sin_que', 'sin que', 'without (+ subj.)', 'phrase', 'connectors', 8, 252, 'Subjunctive Connector', 'Preparó la fiesta sin que nadie lo supiera.', 'She prepared the party without anyone knowing.'],
  ['w08_p_con_tal_de_que', 'con tal de que', 'provided that (+ subj.)', 'phrase', 'connectors', 8, 252, 'Subjunctive Connector', 'Acepto con tal de que seamos sinceros.', 'I accept provided that we are honest.'],
  ['w08_p_en_caso_de_que', 'en caso de que', 'in case (+ subj.)', 'phrase', 'connectors', 8, 252, 'Subjunctive Connector', 'Avísame en caso de que necesites ayuda.', 'Let me know in case you need help.'],
  ['w08_p_con_la_condicion_de_que', 'con la condición de que', 'on the condition that (+ subj.)', 'phrase', 'connectors', 8, 252, 'Subjunctive Connector', 'Te lo presto con la condición de que lo cuides.', 'I lend it to you on the condition that you take care of it.'],
];

export const W08_PHRASES: PhraseEntry[] = buildPhrases(W08_PHRASE_TUPLES);
