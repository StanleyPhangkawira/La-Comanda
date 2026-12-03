import { PhraseEntry } from '../../../types/game';
import { buildPhrases, PhraseTuple } from '../vocabPackBuilders';

/**
 * World 10 Phrases & Connectors (Lv.289–320 · Early B2: Legal, Debate, Hypothetical & Concession Glue).
 */
const W10_PHRASE_TUPLES: PhraseTuple[] = [
  // Shift 289 (2)
  ['w10_p_en_vigor', 'en vigor', 'in force / in effect', 'phrase', 'work_school', 10, 289, 'Legal Phrase', 'El nuevo reglamento entra en vigor mañana.', 'The new bylaw enters into force tomorrow.'],
  ['w10_p_con_arreglo_a', 'con arreglo a', 'in accordance with', 'phrase', 'connectors', 10, 289, 'Connector', 'Actuaron con arreglo al estatuto vigente.', 'They acted in accordance with the current statute.'],

  // Shift 290 (2)
  ['w10_p_bajo_juramento', 'bajo juramento', 'under oath', 'phrase', 'work_school', 10, 290, 'Legal Phrase', 'El declarante respondió bajo juramento.', 'The deponent answered under oath.'],
  ['w10_p_sin_lugar_a_dudas', 'sin lugar a dudas', 'beyond a shadow of a doubt', 'phrase', 'connectors', 10, 290, 'Expression', 'Es, sin lugar a dudas, la prueba clave.', 'It is, without a doubt, the key proof.'],

  // Shift 292 (2)
  ['w10_p_sacar_adelante', 'sacar adelante', 'to push through / get done', 'phrase', 'work_school', 10, 292, 'Verbal Phrase', 'Van a sacar adelante la auditoría pendiente.', 'They are going to push through the pending audit.'],
  ['w10_p_tomar_en_consideracion', 'tomar en consideración', 'to take into consideration', 'phrase', 'connectors', 10, 292, 'Verbal Phrase', 'Debemos tomar en consideración todos los factores.', 'We must take all factors into consideration.'],

  // Shift 293 (2)
  ['w10_p_poner_a_prueba', 'poner a prueba', 'to put to the test', 'phrase', 'work_school', 10, 293, 'Verbal Phrase', 'El experimento puso a prueba la teoría.', 'The experiment put the theory to the test.'],
  ['w10_p_en_virtud_de', 'en virtud de', 'by virtue of / pursuant to', 'phrase', 'connectors', 10, 293, 'Connector', 'Actuaron en virtud del protocolo científico.', 'They acted pursuant to the scientific protocol.'],

  // Shift 295 (2)
  ['w10_p_por_termino_medio', 'por término medio', 'on average', 'phrase', 'work_school', 10, 295, 'Phrase', 'Por término medio, la prueba dura tres días.', 'On average, the test lasts three days.'],
  ['w10_p_a_escala_global', 'a escala global', 'on a global scale', 'phrase', 'work_school', 10, 295, 'Phrase', 'El protocolo se aplica a escala global.', 'The protocol is applied on a global scale.'],

  // Shift 297 (2)
  ['w10_p_en_peligro_de_extincion', 'en peligro de extinción', 'endangered', 'phrase', 'weather', 10, 297, 'Phrase', 'Varias especies están en peligro de extinción.', 'Several species are endangered.'],
  ['w10_p_calentamiento_global', 'calentamiento global', 'global warming', 'phrase', 'weather', 10, 297, 'Noun Phrase', 'El calentamiento global acelera el deshielo.', 'Global warming accelerates ice melt.'],

  // Shift 298 (2)
  ['w10_p_huella_de_carbono', 'huella de carbono', 'carbon footprint', 'phrase', 'weather', 10, 298, 'Noun Phrase', 'Buscan disminuir su huella de carbono.', 'They seek to reduce their carbon footprint.'],
  ['w10_p_de_cara_al_futuro', 'de cara al futuro', 'looking ahead / for the future', 'phrase', 'connectors', 10, 298, 'Time Phrase', 'De cara al futuro, la energía eólica es clave.', 'Looking ahead, wind energy is key.'],

  // Shift 301 (3)
  ['w10_p_al_amparo_de', 'al amparo de', 'under the protection of', 'phrase', 'connectors', 10, 301, 'Prepositional Phrase', 'El santuario quedó al amparo del estatuto.', 'The sanctuary came under the protection of the statute.'],
  ['w10_p_en_pro_de', 'en pro de', 'for the sake of / in support of', 'phrase', 'connectors', 10, 301, 'Prepositional Phrase', 'El comité intervino en pro de la transparencia.', 'The committee intervened for the sake of transparency.'],
  ['w10_p_dar_por_sentado', 'dar por sentado', 'to take for granted', 'phrase', 'connectors', 10, 301, 'Idiom', 'No podemos dar por sentada la avenencia.', 'We cannot take agreement for granted.'],

  // Shift 302 (3)
  ['w10_p_a_raiz_de', 'a raíz de', 'as a result of / following', 'phrase', 'connectors', 10, 302, 'Connector', 'A raíz del fallo, cambiaron el protocolo.', 'Following the ruling, they changed the protocol.'],
  ['w10_p_debido_a', 'debido a', 'due to / because of', 'phrase', 'connectors', 10, 302, 'Connector', 'El estudio se retrasó debido a la falta de insumos.', 'The study was delayed due to lack of supplies.'],
  ['w10_p_por_lo_cual', 'por lo cual', 'for which reason / therefore', 'phrase', 'connectors', 10, 302, 'Connector', 'Faltan constancias, por lo cual se cierra el pleito.', 'Proof is lacking, therefore the lawsuit closes.'],

  // Shift 305 (2)
  ['w10_p_con_exactitud', 'con exactitud', 'with accuracy / precisely', 'phrase', 'work_school', 10, 305, 'Adverbial Phrase', 'No sabemos con exactitud cuándo empezó.', 'We do not know precisely when it began.'],
  ['w10_p_en_rigor', 'en rigor', 'strictly speaking', 'phrase', 'connectors', 10, 305, 'Connector', 'En rigor, la hipótesis aún no está probada.', 'Strictly speaking, the hypothesis is not yet proven.'],

  // Shift 307 (2)
  ['w10_p_paulatinamente', 'paulatinamente', 'gradually / step by step', 'phrase', 'connectors', 10, 307, 'Adverb', 'Paulatinamente, el ecosistema se recupera.', 'Gradually, the ecosystem recovers.'],
  ['w10_p_a_medida_que', 'a medida que', 'as / in proportion as', 'phrase', 'connectors', 10, 307, 'Connector', 'A medida que sube el calor, crece la aridez.', 'As heat rises, aridity grows.'],

  // Shift 308 (2)
  ['w10_p_rendir_cuentas', 'rendir cuentas', 'to be held accountable', 'phrase', 'work_school', 10, 308, 'Verbal Phrase', 'Las instituciones deben rendir cuentas.', 'Institutions must be held accountable.'],
  ['w10_p_de_oficio', 'de oficio', 'ex officio / by legal mandate', 'phrase', 'work_school', 10, 308, 'Legal Phrase', 'El tribunal actuó de oficio ante el fraude.', 'The court acted ex officio regarding the fraud.'],

  // Shift 311 (2)
  ['w10_p_poner_en_duda', 'poner en duda', 'to cast doubt on', 'phrase', 'connectors', 10, 311, 'Verbal Phrase', 'El dictamen puso en duda la versión oficial.', 'The report cast doubt on the official version.'],
  ['w10_p_dejar_claro', 'dejar claro', 'to make clear', 'phrase', 'connectors', 10, 311, 'Verbal Phrase', 'El juez dejó claro el tope legal.', 'The judge made the legal cap clear.'],

  // Shift 313 — Debate & Concession Connectors (10)
  ['w10_p_pese_a', 'pese a', 'despite / in spite of', 'phrase', 'connectors', 10, 313, 'Concessive Connector', 'Avanzaron pese a los escollos iniciales.', 'They moved forward despite the initial snags.'],
  ['w10_p_si_bien', 'si bien', 'although / albeit', 'phrase', 'connectors', 10, 313, 'Concessive Connector', 'Si bien el coste es alto, el provecho es mayor.', 'Albeit the cost is high, the gain is greater.'],
  ['w10_p_a_condicion_de_que', 'a condición de que', 'on condition that', 'phrase', 'connectors', 10, 313, 'Conditional Connector', 'Firmarán a condición de que haya transparencia.', 'They will sign on condition that there is transparency.'],
  ['w10_p_en_la_medida_en_que', 'en la medida en que', 'insofar as / to the extent that', 'phrase', 'connectors', 10, 313, 'Conditional Connector', 'Es viable en la medida en que respetemos el plazo.', 'It is viable insofar as we respect the deadline.'],
  ['w10_p_a_no_ser_que', 'a no ser que', 'unless', 'phrase', 'connectors', 10, 313, 'Conditional Connector', 'No cambiará a no ser que deroguen el edicto.', 'It will not change unless they repeal the edict.'],
  ['w10_p_en_el_supuesto_de_que', 'en el supuesto de que', 'in the event that / supposing that', 'phrase', 'connectors', 10, 313, 'Conditional Connector', 'En el supuesto de que haya una riada, avisen.', 'In the event that there is a flash flood, alert everyone.'],
  ['w10_p_por_mas_que', 'por más que', 'no matter how much', 'phrase', 'connectors', 10, 313, 'Concessive Connector', 'Por más que insistan, la estipulación no cambia.', 'No matter how much they insist, the stipulation stays.'],
  ['w10_p_habida_cuenta_de_que', 'habida cuenta de que', 'bearing in mind that', 'phrase', 'connectors', 10, 313, 'Causal Connector', 'Habida cuenta de que hay pruebas, reabren el sumario.', 'Bearing in mind that there is proof, they reopen the docket.'],
  ['w10_p_dado_que', 'dado que', 'given that', 'phrase', 'connectors', 10, 313, 'Causal Connector', 'Dado que el insumo es exiguo, debemos racionar.', 'Given that supply is scant, we must ration.'],
  ['w10_p_salvo_que', 'salvo que', 'unless / except if', 'phrase', 'connectors', 10, 313, 'Conditional Connector', 'Seguiremos igual salvo que aparezcan vestigios.', 'We will stay the same unless traces appear.'],

  // Shift 314 (2)
  ['w10_p_correr_el_riesgo', 'correr el riesgo', 'to run the risk', 'phrase', 'work_school', 10, 314, 'Verbal Phrase', 'Si ignoran la alerta, corren el riesgo de fracasar.', 'If they ignore the alert, they run the risk of failing.'],
  ['w10_p_en_todo_caso', 'en todo caso', 'in any case / at any rate', 'phrase', 'connectors', 10, 314, 'Expression', 'En todo caso, guardaron un resguardo oficial.', 'In any case, they kept an official safeguard.'],

  // Shift 316 (2)
  ['w10_p_en_suma', 'en suma', 'in sum / all in all', 'phrase', 'connectors', 10, 316, 'Connector', 'En suma, la legislación cumple su objetivo.', 'In sum, the legislation fulfills its goal.'],
  ['w10_p_ojala_fuera_asi', 'ojalá fuera así', 'if only it were so', 'phrase', 'grammar_words', 10, 316, 'Expression', 'Ojalá fuera así de sencillo resolver el litigio.', 'If only it were that simple to resolve the dispute.'],
];

export const W10_PHRASES: PhraseEntry[] = buildPhrases(W10_PHRASE_TUPLES);
