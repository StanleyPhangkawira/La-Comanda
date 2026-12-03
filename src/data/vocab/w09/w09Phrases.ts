import { PhraseEntry } from '../../../types/game';
import { buildPhrases, PhraseTuple } from '../vocabPackBuilders';

/**
 * World 9 Phrases, Press & Reporting Expressions, and Formal Connectors (Lv.257–288 · B1→B2 Bridge).
 */
const W09_PHRASE_TUPLES: PhraseTuple[] = [
  // Shift 257 (x1)
  ['w09_p_ultima_hora', 'última hora', 'breaking news / latest', 'phrase', 'work_school', 9, 257, 'News Phrase', 'Acaba de llegar una noticia de última hora.', 'A piece of breaking news just arrived.'],
  ['w09_p_rueda_de_prensa', 'rueda de prensa', 'press conference', 'phrase', 'work_school', 9, 257, 'Noun Phrase', 'El alcalde convocó una rueda de prensa.', 'The mayor called a press conference.'],
  ['w09_p_segun', 'según', 'according to', 'phrase', 'connectors', 9, 257, 'Preposition', 'Según la prensa, el acuerdo ya se firmó.', 'According to the press, the deal was already signed.'],

  // Shift 258 (x2)
  ['w09_p_sacar_a_la_luz', 'sacar a la luz', 'bring to light / uncover', 'phrase', 'work_school', 9, 258, 'Verb Phrase', 'El reportaje sacó a la luz nuevos datos.', 'The feature story brought new data to light.'],
  ['w09_p_de_primera_mano', 'de primera mano', 'firsthand', 'phrase', 'work_school', 9, 258, 'Expression', 'El testigo conoce los hechos de primera mano.', 'The witness knows the facts firsthand.'],

  // Shift 260 (x4)
  ['w09_p_medios_de_comunicacion', 'medios de comunicación', 'news media / mass media', 'phrase', 'work_school', 9, 260, 'Noun Phrase', 'Los medios de comunicación cubrieron la cumbre.', 'The news media covered the summit.'],
  ['w09_p_en_portada', 'en portada', 'on the front page', 'phrase', 'work_school', 9, 260, 'Expression', 'El hallazgo apareció hoy en portada.', 'The discovery appeared on the front page today.'],
  ['w09_p_en_antena', 'en antena', 'on the air (broadcast)', 'phrase', 'hobbies', 9, 260, 'Expression', 'La emisora está en antena las veinticuatro horas.', 'The station is on the air twenty-four hours a day.'],

  // Shift 261 (x5)
  ['w09_p_redes_sociales', 'redes sociales', 'social media', 'phrase', 'work_school', 9, 261, 'Noun Phrase', 'El rumor se difundió rápido en redes sociales.', 'The rumor spread fast on social media.'],
  ['w09_p_opinion_publica', 'opinión pública', 'public opinion', 'phrase', 'work_school', 9, 261, 'Noun Phrase', 'La encuesta refleja la opinión pública actual.', 'The poll reflects current public opinion.'],
  ['w09_p_hacerse_eco', 'hacerse viral', 'go viral', 'phrase', 'work_school', 9, 261, 'Verb Phrase', 'El vídeo del rescate se hizo viral en horas.', 'The rescue video went viral in hours.'],

  // Shift 263 (x7)
  ['w09_p_edad_media', 'Edad Media', 'Middle Ages', 'phrase', 'work_school', 9, 263, 'Historical Term', 'Aquella muralla fue construida en la Edad Media.', 'That city wall was built in the Middle Ages.'],
  ['w09_p_antes_de_nuestra_era', 'antes de nuestra era', 'BCE / before the Common Era', 'phrase', 'numbers_time', 9, 263, 'Historical Term', 'Ese reino floreció cinco siglos antes de nuestra era.', 'That kingdom flourished five centuries BCE.'],
  ['w09_p_edad_antigua', 'Edad Antigua', 'Ancient History / Antiquity', 'phrase', 'work_school', 9, 263, 'Historical Term', 'Los pergaminos datan de la Edad Antigua.', 'The scrolls date back to Antiquity.'],

  // Shift 265 (x9)
  ['w09_p_poner_fin', 'poner fin a', 'put an end to', 'phrase', 'work_school', 9, 265, 'Verb Phrase', 'El tratado puso fin a una larga guerra.', 'The treaty put an end to a long war.'],
  ['w09_p_marcar_un_hito', 'hacer historia', 'make history', 'phrase', 'work_school', 9, 265, 'Verb Phrase', 'Aquella reforma hizo historia en el país.', 'That reform made history in the country.'],
  ['w09_p_cambio_de_regimen', 'cambio de régimen', 'regime change', 'phrase', 'work_school', 9, 265, 'Noun Phrase', 'La transición trajo un cambio de régimen pacífico.', 'The transition brought a peaceful regime change.'],

  // Shift 266 (x10)
  ['w09_p_patrimonio_mundial', 'patrimonio mundial', 'world heritage', 'phrase', 'travel', 9, 266, 'Noun Phrase', 'El casco histórico es patrimonio mundial.', 'The historic quarter is world heritage.'],
  ['w09_p_en_memoria_de', 'en memoria de', 'in memory of', 'phrase', 'work_school', 9, 266, 'Expression', 'Levantaron un monumento en memoria de las víctimas.', 'They built a monument in memory of the victims.'],

  // Shift 269 (x13)
  ['w09_p_entrar_en_vigor', 'entrar en vigor', 'take effect / come into force', 'phrase', 'work_school', 9, 269, 'Verb Phrase', 'La nueva ley entrará en vigor en enero.', 'The new law will take effect in January.'],
  ['w09_p_de_manera_oficial', 'de forma oficial', 'officially', 'phrase', 'work_school', 9, 269, 'Adverbial Phrase', 'El ayuntamiento lo anunció de forma oficial.', 'City hall announced it officially.'],
  ['w09_p_se_dice_que', 'se dice que', 'it is said that', 'phrase', 'connectors', 9, 269, 'Passive Se Frame', 'Se dice que abrirán una nueva línea de metro.', 'It is said that they will open a new subway line.'],

  // Shift 270 (x14)
  ['w09_p_ir_a_las_urnas', 'acudir a las urnas', 'go to the polls', 'phrase', 'work_school', 9, 270, 'Verb Phrase', 'Millones de ciudadanos acudieron a las urnas.', 'Millions of citizens went to the polls.'],
  ['w09_p_mayoria_absoluta', 'mayoría absoluta', 'absolute majority', 'phrase', 'work_school', 9, 270, 'Noun Phrase', 'Ningún partido obtuvo la mayoría absoluta.', 'No party won an absolute majority.'],
  ['w09_p_en_nombre_de', 'en nombre de', 'on behalf of / in the name of', 'phrase', 'connectors', 9, 270, 'Prepositional Phrase', 'Habló en nombre de toda la coalición.', 'She spoke on behalf of the entire coalition.'],

  // Shift 273 (x17)
  ['w09_p_llevar_a_cabo', 'llevar a cabo', 'carry out / implement', 'phrase', 'work_school', 9, 273, 'Verb Phrase', 'El consejo llevó a cabo una gran reforma.', 'The council carried out a major reform.'],
  ['w09_p_servicios_publicos', 'servicios públicos', 'public services', 'phrase', 'work_school', 9, 273, 'Noun Phrase', 'Se busca mejorar los servicios públicos locales.', 'The aim is to improve local public services.'],
  ['w09_p_en_beneficio_de', 'en beneficio de', 'for the benefit of', 'phrase', 'connectors', 9, 273, 'Prepositional Phrase', 'El plan se aprobó en beneficio del barrio.', 'The plan was approved for the benefit of the neighborhood.'],

  // Shift 275 (x19)
  ['w09_p_derechos_humanos', 'derechos humanos', 'human rights', 'phrase', 'work_school', 9, 275, 'Noun Phrase', 'Defienden los derechos humanos en todo el mundo.', 'They defend human rights all over the world.'],
  ['w09_p_libertad_de_prensa', 'libertad de prensa', 'freedom of the press', 'phrase', 'work_school', 9, 275, 'Noun Phrase', 'La libertad de prensa fortalece la democracia.', 'Freedom of the press strengthens democracy.'],

  // Shift 276 (x20)
  ['w09_p_estado_de_alerta', 'estado de alerta', 'state of alert', 'phrase', 'weather', 9, 276, 'Noun Phrase', 'La región sigue en estado de alerta por lluvias.', 'The region remains in a state of alert due to rain.'],
  ['w09_p_ayuda_humanitaria', 'ayuda humanitaria', 'humanitarian aid', 'phrase', 'work_school', 9, 276, 'Noun Phrase', 'Enviaron ayuda humanitaria a la zona afectada.', 'They sent humanitarian aid to the affected area.'],

  // Shift 279 (x23)
  ['w09_p_a_nivel_mundial', 'a nivel mundial', 'worldwide / at a global level', 'phrase', 'connectors', 9, 279, 'Expression', 'El convenio tuvo gran impacto a nivel mundial.', 'The accord had a major impact worldwide.'],
  ['w09_p_relaciones_exteriores', 'relaciones exteriores', 'foreign affairs / relations', 'phrase', 'work_school', 9, 279, 'Noun Phrase', 'La ministra dirige las relaciones exteriores.', 'The minister leads foreign affairs.'],
  ['w09_p_en_el_extranjero', 'en el extranjero', 'abroad / overseas', 'phrase', 'travel', 9, 279, 'Expression', 'Trabajó cinco años como corresponsal en el extranjero.', 'He worked five years as a correspondent abroad.'],

  // Shift 281 (x25)
  ['w09_p_coste_de_vida', 'coste de vida', 'cost of living', 'phrase', 'shopping', 9, 281, 'Noun Phrase', 'La prensa analiza la subida del coste de vida.', 'The press analyzes the rise in the cost of living.'],
  ['w09_p_calidad_de_vida', 'calidad de vida', 'quality of life', 'phrase', 'work_school', 9, 281, 'Noun Phrase', 'Los parques urbanos mejoran la calidad de vida.', 'Urban parks improve the quality of life.'],
  ['w09_p_en_aumento', 'en aumento', 'on the rise', 'phrase', 'work_school', 9, 281, 'Expression', 'El uso del transporte público va en aumento.', 'Public transit use is on the rise.'],

  // Shift 282 (x26)
  ['w09_p_punto_de_vista', 'punto de vista', 'point of view', 'phrase', 'connectors', 9, 282, 'Noun Phrase', 'Cada editorial expone un punto de vista distinto.', 'Each editorial presents a different point of view.'],
  ['w09_p_a_favor_de', 'a favor de', 'in favor of', 'phrase', 'connectors', 9, 282, 'Prepositional Phrase', 'La mayoría votó a favor de la propuesta.', 'The majority voted in favor of the proposal.'],
  ['w09_p_en_contra_de', 'en contra de', 'against', 'phrase', 'connectors', 9, 282, 'Prepositional Phrase', 'Algunos vecinos se mostraron en contra del plan.', 'Some neighbors came out against the plan.'],

  // Shift 284 (x28)
  ['w09_p_dijo_que', 'dijo que', 'he/she said that', 'phrase', 'connectors', 9, 284, 'Reporting Frame', 'La portavoz dijo que el acuerdo estaba cerrado.', 'The spokesperson said that the agreement was closed.'],
  ['w09_p_por_otra_parte', 'por otra parte', 'on the other hand / moreover', 'phrase', 'connectors', 9, 284, 'Connector', 'Por otra parte, los historiadores destacan ese dato.', 'On the other hand, historians highlight that fact.'],
  ['w09_p_a_juicio_de', 'a juicio de', 'in the opinion of', 'phrase', 'connectors', 9, 284, 'Prepositional Connector', 'A juicio del jurado, el veredicto es justo.', 'In the opinion of the jury, the verdict is fair.'],
  ['w09_p_en_ultima_instancia', 'en última instancia', 'ultimately / in the final analysis', 'phrase', 'connectors', 9, 284, 'Connector', 'En última instancia, la decisión corresponde al Senado.', 'Ultimately, the decision rests with the Senate.'],
];

export const W09_PHRASES: PhraseEntry[] = buildPhrases(W09_PHRASE_TUPLES);
