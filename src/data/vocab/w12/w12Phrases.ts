import { PhraseEntry } from '../../../types/game';
import { buildPhrases, PhraseTuple } from '../vocabPackBuilders';

/**
 * World 12 Phrases, Idioms & B2 Discourse Connectors (Lv.353–384 · B2 Fluency).
 */
const W12_PHRASE_TUPLES: PhraseTuple[] = [
  // Shift 353 (2)
  ['w12_p_cadena_de_suministro', 'cadena de suministro', 'supply chain', 'phrase', 'shopping', 12, 353, 'Noun Phrase', 'La cadena de suministro se recuperó este trimestre.', 'The supply chain recovered this quarter.'],
  ['w12_p_libre_comercio', 'libre comercio', 'free trade', 'phrase', 'shopping', 12, 353, 'Noun Phrase', 'Firmaron un concordato de libre comercio regional.', 'They signed a regional free trade accord.'],

  // Shift 354 (2)
  ['w12_p_salir_a_flote', 'salir a flote', 'to stay afloat / pull through', 'phrase', 'shopping', 12, 354, 'Idiom', 'La empresa salió a flote tras ajustar sus partidas.', 'The company stayed afloat after adjusting its budget items.'],
  ['w12_p_apretarse_el_cinturon', 'apretarse el cinturón', 'to tighten one’s belt', 'phrase', 'shopping', 12, 354, 'Idiom', 'Durante la recesión hubo que apretarse el cinturón.', 'During the recession everyone had to tighten their belt.'],

  // Shift 356 (2)
  ['w12_p_tender_puentes', 'tender puentes', 'to build bridges', 'phrase', 'work_school', 12, 356, 'Idiom', 'Los emisarios buscan tender puentes entre países.', 'The envoys seek to build bridges between countries.'],
  ['w12_p_llegar_a_un_entendimiento', 'llegar a un entendimiento', 'to reach an understanding', 'phrase', 'work_school', 12, 356, 'Verbal Phrase', 'Las delegaciones llegaron a un entendimiento común.', 'The delegations reached a common understanding.'],

  // Shift 357 (2)
  ['w12_p_alto_el_fuego', 'alto el fuego', 'ceasefire', 'phrase', 'work_school', 12, 357, 'Noun Phrase', 'Anunciaron un alto el fuego tras la mediación.', 'They announced a ceasefire after mediation.'],
  ['w12_p_arrimar_el_hombro', 'arrimar el hombro', 'to pitch in / lend a hand', 'phrase', 'work_school', 12, 357, 'Idiom', 'En la rehabilitación todos arrimaron el hombro.', 'During rebuilding everyone pitched in.'],

  // Shift 359 (2)
  ['w12_p_ir_al_grano', 'ir al grano', 'to get straight to the point', 'phrase', 'connectors', 12, 359, 'Idiom', 'Conviene ir al grano en el primer párrafo.', 'It is best to get straight to the point in the first paragraph.'],
  ['w12_p_hilo_conductor', 'hilo conductor', 'common thread / guiding theme', 'phrase', 'work_school', 12, 359, 'Noun Phrase', 'La claridad es el hilo conductor del ensayo.', 'Clarity is the common thread of the essay.'],

  // Shift 361 — High-Frequency Idioms I (12)
  ['w12_p_dar_en_el_clavo', 'dar en el clavo', 'to hit the nail on the head', 'phrase', 'connectors', 12, 361, 'Idiom', 'Con ese comentario diste en el clavo.', 'With that remark you hit the nail on the head.'],
  ['w12_p_tomar_el_pelo', 'tomar el pelo', 'to pull someone’s leg / tease', 'phrase', 'hobbies', 12, 361, 'Idiom', '¿Me estás tomando el pelo o hablas en serio?', 'Are you pulling my leg or are you serious?'],
  ['w12_p_ser_pan_comido', 'ser pan comido', 'to be a piece of cake', 'phrase', 'connectors', 12, 361, 'Idiom', 'Para ella, compendiar el texto fue pan comido.', 'For her, summarizing the text was a piece of cake.'],
  ['w12_p_ponerse_las_pilas', 'ponerse las pilas', 'to get one’s act together / buckle down', 'phrase', 'work_school', 12, 361, 'Idiom', 'Tenemos que ponernos las pilas antes del cónclave.', 'We have to buckle down before the summit.'],
  ['w12_p_quedarse_en_blanco', 'quedarse en blanco', 'to draw a blank', 'phrase', 'work_school', 12, 361, 'Idiom', 'El orador se quedó en blanco por un segundo.', 'The speaker drew a blank for a second.'],
  ['w12_p_meter_la_pata', 'meter la pata', 'to put one’s foot in one’s mouth / mess up', 'phrase', 'family', 12, 361, 'Idiom', 'Perdona, metí la pata con aquel comentario.', 'Sorry, I put my foot in my mouth with that remark.'],
  ['w12_p_no_tener_ni_idea', 'no tener ni idea', 'to have no clue whatsoever', 'phrase', 'connectors', 12, 361, 'Idiom', 'No tengo ni idea de dónde salió esa patraña.', 'I have no clue where that fabrication came from.'],
  ['w12_p_costar_un_ojo', 'costar un ojo de la cara', 'to cost an arm and a leg', 'phrase', 'shopping', 12, 361, 'Idiom', 'Importar ese equipo costó un ojo de la cara.', 'Importing that equipment cost an arm and a leg.'],
  ['w12_p_vivir_en_las_nubes', 'vivir en las nubes', 'to live with one’s head in the clouds', 'phrase', 'family', 12, 361, 'Idiom', 'Hoy parece vivir en las nubes durante la reunión.', 'Today he seems to live with his head in the clouds during the meeting.'],
  ['w12_p_hablar_por_los_codos', 'hablar por los codos', 'to talk nonstop', 'phrase', 'family', 12, 361, 'Idiom', 'Cuando se entusiasma, habla por los codos.', 'When she gets excited, she talks nonstop.'],
  ['w12_p_no_pegar_ojo', 'no pegar ojo', 'not to sleep a wink', 'phrase', 'health', 12, 361, 'Idiom', 'Con tantos nervios, anoche no pegué ojo.', 'With so many nerves, I did not sleep a wink last night.'],
  ['w12_p_quedarse_de_piedra', 'quedarse de piedra', 'to be stunned / frozen in shock', 'phrase', 'family', 12, 361, 'Idiom', 'Todos se quedaron de piedra al oír la exclusiva.', 'Everyone was stunned upon hearing the scoop.'],

  // Shift 362 — High-Frequency Idioms II (12)
  ['w12_p_tirar_la_toalla', 'tirar la toalla', 'to throw in the towel', 'phrase', 'work_school', 12, 362, 'Idiom', 'Aunque costó meses, jamás tiraron la toalla.', 'Though it took months, they never threw in the towel.'],
  ['w12_p_contra_las_cuerdas', 'contra las cuerdas', 'against the ropes / cornered', 'phrase', 'work_school', 12, 362, 'Idiom', 'El recorte dejó al comité contra las cuerdas.', 'The cut left the committee against the ropes.'],
  ['w12_p_irse_por_las_ramas', 'irse por las ramas', 'to beat around the bush / digress', 'phrase', 'connectors', 12, 362, 'Idiom', 'Responde con claridad y no te vayas por las ramas.', 'Answer clearly and do not beat around the bush.'],
  ['w12_p_hacer_la_vista_gorda', 'hacer la vista gorda', 'to turn a blind eye', 'phrase', 'work_school', 12, 362, 'Idiom', 'No pueden hacer la vista gorda ante el incumplimiento.', 'They cannot turn a blind eye to non-compliance.'],
  ['w12_p_llover_sobre_mojado', 'llover sobre mojado', 'to add insult to injury / one blow after another', 'phrase', 'weather', 12, 362, 'Idiom', 'Con la nueva subida de cuotas, llueve sobre mojado.', 'With the new fee hike, it is one blow after another.'],
  ['w12_p_no_tener_desperdicio', 'no tener desperdicio', 'to be unmissable / worth every bit', 'phrase', 'hobbies', 12, 362, 'Idiom', 'Ese suplemento cultural no tiene desperdicio.', 'That cultural supplement is worth every word.'],
  ['w12_p_poner_su_granito_de_arena', 'poner su granito de arena', 'to do one’s bit / chip in', 'phrase', 'work_school', 12, 362, 'Idiom', 'Cada país puso su granito de arena en el concordato.', 'Each country did its bit in the accord.'],
  ['w12_p_la_gota_que_colmo_el_vaso', 'la gota que colmó el vaso', 'the straw that broke the camel’s back', 'phrase', 'connectors', 12, 362, 'Idiom', 'Ese último retraso fue la gota que colmó el vaso.', 'That last delay was the final straw.'],
  ['w12_p_ver_las_orejas_al_lobo', 'verle las orejas al lobo', 'to see danger approaching', 'phrase', 'work_school', 12, 362, 'Idiom', 'Actuaron rápido en cuanto le vieron las orejas al lobo.', 'They acted fast as soon as they saw danger coming.'],
  ['w12_p_buscarle_tres_pies_al_gato', 'buscar tres pies al gato', 'to overcomplicate things', 'phrase', 'connectors', 12, 362, 'Idiom', 'La solución es clara; no le busques tres pies al gato.', 'The solution is clear; do not overcomplicate it.'],
  ['w12_p_dormirse_en_los_laureles', 'dormirse en los laureles', 'to rest on one’s laurels', 'phrase', 'work_school', 12, 362, 'Idiom', 'Tras el auge inicial, no debemos dormirnos en los laureles.', 'After the initial boom, we must not rest on our laurels.'],
  ['w12_p_empezar_de_cero', 'empezar de cero', 'to start from scratch', 'phrase', 'work_school', 12, 362, 'Idiom', 'Prefirieron empezar de cero con una táctica nueva.', 'They preferred to start from scratch with a new tactic.'],

  // Shift 365 — Nuance, Irony & Register (4)
  ['w12_p_sin_rodeos', 'sin rodeos', 'bluntly / without beating around the bush', 'phrase', 'connectors', 12, 365, 'Adverbial Phrase', 'Explicó la situación sin rodeos ni eufemismos.', 'She explained the situation bluntly without euphemisms.'],
  ['w12_p_coger_con_pinzas', 'coger con pinzas', 'to take with a grain of salt', 'phrase', 'connectors', 12, 365, 'Idiom', 'Conviene coger con pinzas las habladurías no verificadas.', 'It is wise to take unverified hearsay with a grain of salt.'],
  ['w12_p_dicho_sea_de_paso', 'dicho sea de paso', 'by the way / incidentally', 'phrase', 'connectors', 12, 365, 'Discourse Marker', 'El ensayo, dicho sea de paso, es muy elocuente.', 'The essay, incidentally, is very eloquent.'],
  ['w12_p_por_asi_decirlo', 'por así decirlo', 'so to speak', 'phrase', 'connectors', 12, 365, 'Hedging Marker', 'Fue, por así decirlo, un viraje histórico.', 'It was, so to speak, a historic turnaround.'],

  // Shift 366 (2)
  ['w12_p_sacar_partido_de', 'sacar partido de', 'to make the most of / capitalize on', 'phrase', 'work_school', 12, 366, 'Verbal Phrase', 'Supieron sacar partido del auge bursátil.', 'They knew how to capitalize on the market boom.'],
  ['w12_p_salir_mal_parado', 'salir mal parado', 'to come off badly / fare poorly', 'phrase', 'work_school', 12, 366, 'Idiom', 'Las pequeñas firmas salieron mal paradas del bloqueo.', 'Small firms fared poorly from the deadlock.'],

  // Shift 369 (2)
  ['w12_p_de_buena_tinta', 'de buena tinta', 'from a reliable source', 'phrase', 'work_school', 12, 369, 'Idiom', 'Lo sé de buena tinta: el cónclave será en octubre.', 'I know from a reliable source: the summit will be in October.'],
  ['w12_p_en_primera_plana', 'en primera plana', 'on the front page', 'phrase', 'work_school', 12, 369, 'Media Phrase', 'La exclusiva apareció en primera plana hoy.', 'The scoop appeared on the front page today.'],

  // Shift 371 (2)
  ['w12_p_llegar_a_buen_puerto', 'llegar a buen puerto', 'to succeed / come to fruition', 'phrase', 'work_school', 12, 371, 'Idiom', 'Gracias a la mediación, el pacto llegó a buen puerto.', 'Thanks to mediation, the pact came to fruition.'],
  ['w12_p_seguir_adelante', 'seguir adelante', 'to keep going / press ahead', 'phrase', 'work_school', 12, 371, 'Verbal Phrase', 'Decidieron seguir adelante con la planificación.', 'They decided to press ahead with the planning.'],

  // Shift 372 — Formal Transitions & B2 Connectors (12)
  ['w12_p_con_todo_y_con_eso', 'con todo y con eso', 'even so / all the same', 'phrase', 'connectors', 12, 372, 'Adversative Connector', 'El plan es costoso; con todo y con eso, resulta certero.', 'The plan is costly; even so, it proves spot-on.'],
  ['w12_p_por_el_contrario', 'por el contrario', 'on the contrary', 'phrase', 'connectors', 12, 372, 'Contrast Connector', 'No hubo declive; por el contrario, creció la liquidez.', 'There was no decline; on the contrary, liquidity grew.'],
  ['w12_p_de_ahi_que', 'de ahí que', 'hence / that is why', 'phrase', 'connectors', 12, 372, 'Consecutive Connector', 'Hay unanimidad; de ahí que se apruebe la resolución.', 'There is unanimity; hence the resolution passes.'],
  ['w12_p_esto_es', 'esto es', 'that is to say / namely', 'phrase', 'connectors', 12, 372, 'Clarification Marker', 'Es un acuerdo vinculante, esto es, obligatorio para todos.', 'It is a binding agreement, namely mandatory for all.'],
  ['w12_p_a_pesar_de_que', 'a pesar de que', 'despite the fact that / even though', 'phrase', 'connectors', 12, 372, 'Concessive Connector', 'Avanzaron a pesar de que el clima era tirante.', 'They advanced even though the climate was tense.'],
  ['w12_p_mientras_que', 'mientras que', 'whereas / while', 'phrase', 'connectors', 12, 372, 'Contrast Connector', 'El norte creció, mientras que el sur se estancó.', 'The north grew, whereas the south stagnated.'],
  ['w12_p_ahora_bien', 'ahora bien', 'now then / that said', 'phrase', 'connectors', 12, 372, 'Transition Connector', 'La idea es sólida; ahora bien, falta liquidez.', 'The idea is solid; that said, liquidity is missing.'],
  ['w12_p_por_ende', 'por ende', 'therefore / hence', 'phrase', 'connectors', 12, 372, 'Consecutive Connector', 'Cayó la puja y, por ende, ajustaron la cuota.', 'Bidding fell and, therefore, they adjusted the fee.'],
  ['w12_p_asimismo', 'asimismo', 'likewise / furthermore', 'phrase', 'connectors', 12, 372, 'Additive Connector', 'Asimismo, el sondeo destaca la estabilidad tributaria.', 'Furthermore, the poll highlights fiscal stability.'],
  ['w12_p_a_su_vez', 'a su vez', 'in turn / likewise', 'phrase', 'connectors', 12, 372, 'Additive Connector', 'La federación, a su vez, avaló la nueva partida.', 'The federation, in turn, endorsed the new budget line.'],
  ['w12_p_dicho_de_otro_modo', 'dicho de otro modo', 'put another way / in other words', 'phrase', 'connectors', 12, 372, 'Reformulation Marker', 'Quedan dos días; dicho de otro modo, urge cerrar hoy.', 'Two days remain; put another way, we must finish today.'],
  ['w12_p_con_todo', 'con todo', 'even so / all things considered', 'phrase', 'connectors', 12, 372, 'Concessive Connector', 'Hubo reveses; con todo, el balance anual es sólido.', 'There were setbacks; even so, the annual balance is solid.'],

  // Shift 375 (2)
  ['w12_p_sin_precedentes', 'sin precedentes', 'unprecedented', 'phrase', 'work_school', 12, 375, 'Adjectival Phrase', 'Alcanzaron una sinergia multilateral sin precedentes.', 'They achieved unprecedented multilateral synergy.'],
  ['w12_p_de_primer_orden', 'de primer orden', 'first-rate / of paramount importance', 'phrase', 'work_school', 12, 375, 'Adjectival Phrase', 'La estabilidad energética es un asunto de primer orden.', 'Energy stability is a matter of paramount importance.'],

  // Shift 377 — Figurative Phrases & Fluency (12)
  ['w12_p_a_fin_de_cuentas', 'a fin de cuentas', 'at the end of the day / after all', 'phrase', 'connectors', 12, 377, 'Discourse Marker', 'A fin de cuentas, los hechos pesan más que las patrañas.', 'At the end of the day, facts weigh more than fabrications.'],
  ['w12_p_ni_mucho_menos', 'ni mucho menos', 'far from it / not by a long shot', 'phrase', 'connectors', 12, 377, 'Emphatic Marker', 'La negociación no está cerrada, ni mucho menos.', 'The negotiation is not closed—far from it.'],
  ['w12_p_sin_ir_mas_lejos', 'sin ir más lejos', 'for instance / to look no further', 'phrase', 'connectors', 12, 377, 'Exemplification Marker', 'Sin ir más lejos, ayer vimos un caso idéntico.', 'To look no further, yesterday we saw an identical case.'],
  ['w12_p_para_colmo', 'para colmo', 'to top it all off', 'phrase', 'connectors', 12, 377, 'Discourse Marker', 'Perdimos el vuelo y, para colmo, se extravió la maleta.', 'We missed the flight and, to top it all off, the suitcase was lost.'],
  ['w12_p_al_fin_y_al_cabo', 'al fin y al cabo', 'after all / when all is said and done', 'phrase', 'connectors', 12, 377, 'Discourse Marker', 'Al fin y al cabo, todos perseguimos la misma finalidad.', 'After all, we are all pursuing the same purpose.'],
  ['w12_p_de_golpe', 'de golpe', 'all of a sudden / in one stroke', 'phrase', 'connectors', 12, 377, 'Adverbial Phrase', 'El mercado cambió de golpe tras el comunicado.', 'The market shifted all of a sudden after the statement.'],
  ['w12_p_darle_vueltas', 'darle vueltas a', 'to mull over / overthink', 'phrase', 'health', 12, 377, 'Idiom', 'Lleva días dándole vueltas a la propuesta.', 'She has spent days mulling over the proposal.'],
  ['w12_p_pasar_desapercibido', 'pasar desapercibido', 'to go unnoticed', 'phrase', 'connectors', 12, 377, 'Verbal Phrase', 'Aquel matiz no pasó desapercibido para los analistas.', 'That nuance did not go unnoticed by the analysts.'],
  ['w12_p_estar_al_corriente', 'estar al corriente', 'to be up to date / informed', 'phrase', 'work_school', 12, 377, 'Idiom', 'Conviene estar al corriente de la geopolítica actual.', 'It is wise to stay up to date on current geopolitics.'],
  ['w12_p_a_duras_penas', 'a duras penas', 'barely / with great difficulty', 'phrase', 'connectors', 12, 377, 'Adverbial Phrase', 'A duras penas lograron equilibrar las cuentas.', 'They barely managed to balance the accounts.'],
  ['w12_p_en_vano', 'en vano', 'in vain', 'phrase', 'connectors', 12, 377, 'Adverbial Phrase', 'Por suerte, todo aquel empeño no fue en vano.', 'Luckily, all that endeavor was not in vain.'],
  ['w12_p_de_antemano', 'de antemano', 'beforehand / in advance', 'phrase', 'connectors', 12, 377, 'Adverbial Phrase', 'Agradecemos de antemano su valiosa deferencia.', 'We thank you in advance for your courtesy.'],

  // Shift 378 (2)
  ['w12_p_tomar_la_iniciativa', 'tomar la iniciativa', 'to take the initiative', 'phrase', 'work_school', 12, 378, 'Verbal Phrase', 'Su equipo tomó la iniciativa durante la transformación.', 'Their team took the initiative during the transformation.'],
  ['w12_p_marcar_la_diferencia', 'marcar la diferencia', 'to make the difference', 'phrase', 'work_school', 12, 378, 'Idiom', 'Una planificación ágil puede marcar la diferencia.', 'Agile planning can make the difference.'],

  // Shift 380 — Capstone B2 Fluency (3)
  ['w12_p_al_pie_de_la_letra', 'al pie de la letra', 'to the letter / word for word', 'phrase', 'work_school', 12, 380, 'Idiom', 'Cumplieron el protocolo al pie de la letra.', 'They followed the protocol to the letter.'],
  ['w12_p_en_lineas_generales', 'en líneas generales', 'broadly speaking / in general terms', 'phrase', 'connectors', 12, 380, 'Discourse Marker', 'En líneas generales, el porvenir económico mejora.', 'Broadly speaking, the economic outlook is improving.'],
  ['w12_p_con_creces', 'con creces', 'with flying colors / by far', 'phrase', 'connectors', 12, 380, 'Idiom', 'Superaste con creces el reto de la fluidez B2.', 'You surpassed the B2 fluency challenge with flying colors.'],
];

export const W12_PHRASES: PhraseEntry[] = buildPhrases(W12_PHRASE_TUPLES);
