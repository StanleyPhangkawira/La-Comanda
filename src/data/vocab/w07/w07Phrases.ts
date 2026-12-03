import { PhraseEntry } from '../../../types/game';
import { buildPhrases, PhraseTuple } from '../vocabPackBuilders';

/**
 * World 7 Phrases, Discourse Connectors & High-Frequency Glue (Lv.193–224 · B1 Core).
 */
const W07_PHRASE_TUPLES: PhraseTuple[] = [
  // Shift 193 (x1)
  ['w07_p_a_largo_plazo', 'a largo plazo', 'in the long run', 'phrase', 'connectors', 7, 193, 'Expression', 'A largo plazo, esta vocación nos conviene.', 'In the long run, this calling suits us.'],
  ['w07_p_de_por_vida', 'de por vida', 'for life / lifelong', 'phrase', 'work_school', 7, 193, 'Expression', 'Es un aprendizaje útil de por vida.', 'It is a learning skill useful for life.'],

  // Shift 194 (x2)
  ['w07_p_por_escrito', 'por escrito', 'in writing', 'phrase', 'work_school', 7, 194, 'Expression', 'Prefiero confirmar la junta por escrito.', 'I prefer to confirm the meeting in writing.'],
  ['w07_p_orden_del_dia', 'orden del día', 'meeting agenda / order of the day', 'phrase', 'work_school', 7, 194, 'Noun Phrase', 'Revisemos el primer punto del orden del día.', 'Let us review the first item on the agenda.'],
  ['w07_p_por_correo_electronico', 'por correo electrónico', 'by email', 'phrase', 'work_school', 7, 194, 'Expression', 'Te envié el memorando por correo electrónico.', 'I sent you the memo by email.'],

  // Shift 196 (x4)
  ['w07_p_al_contado', 'al contado', 'in cash / upfront', 'phrase', 'shopping', 7, 196, 'Expression', 'Si pagas al contado, evitas el recargo.', 'If you pay upfront, you avoid the surcharge.'],
  ['w07_p_tipo_de_interes', 'tipo de interés', 'interest rate', 'phrase', 'shopping', 7, 196, 'Noun Phrase', 'El banco bajó el tipo de interés de la hipoteca.', 'The bank lowered the mortgage interest rate.'],
  ['w07_p_cuenta_corriente', 'cuenta corriente', 'checking account', 'phrase', 'shopping', 7, 196, 'Noun Phrase', 'Puedes revisar el saldo de tu cuenta corriente.', 'You can check the balance of your checking account.'],

  // Shift 197 (x5)
  ['w07_p_a_cambio_de', 'a cambio de', 'in exchange for', 'phrase', 'connectors', 7, 197, 'Prepositional Phrase', 'Recibió dividendos a cambio de su inversión.', 'She received dividends in exchange for her investment.'],
  ['w07_p_en_total', 'en total', 'in total / altogether', 'phrase', 'numbers_time', 7, 197, 'Expression', 'En total, los ingresos superaron la cifra prevista.', 'In total, revenue exceeded the projected figure.'],
  ['w07_p_a_precio_de_costo', 'a precio de costo', 'at cost price', 'phrase', 'shopping', 7, 197, 'Expression', 'El proveedor nos vendió el material a precio de costo.', 'The supplier sold us the material at cost price.'],

  // Shift 199 (x7)
  ['w07_p_fuera_de', 'fuera de', 'outside of', 'phrase', 'grammar_words', 7, 199, 'Prepositional Phrase', 'La sucursal está fuera del centro.', 'The branch office is outside downtown.'],
  ['w07_p_a_lo_ancho', 'a lo ancho', 'across / widthwise', 'phrase', 'grammar_words', 7, 199, 'Expression', 'El almacén mide cuarenta metros a lo ancho.', 'The warehouse measures forty meters across.'],
  ['w07_p_en_las_afueras', 'en las afueras', 'on the outskirts', 'phrase', 'travel', 7, 199, 'Expression', 'Construyeron el recinto en las afueras.', 'They built the venue on the outskirts.'],
  ['w07_p_al_alcance_de', 'al alcance de', 'within reach of', 'phrase', 'grammar_words', 7, 199, 'Prepositional Phrase', 'Deja las herramientas al alcance de todos.', 'Leave the tools within reach of everyone.'],

  // Shift 201 (x9)
  ['w07_p_en_linea', 'en línea', 'online', 'phrase', 'work_school', 7, 201, 'Expression', 'Ahora trabajamos casi siempre en línea.', 'Now we work online almost always.'],
  ['w07_p_sin_bateria', 'sin batería', 'out of battery', 'phrase', 'work_school', 7, 201, 'Expression', 'Mi portátil se quedó sin batería.', 'My laptop ran out of battery.'],

  // Shift 202 (x10)
  ['w07_p_copia_de_seguridad', 'copia de seguridad', 'backup copy', 'phrase', 'work_school', 7, 202, 'Noun Phrase', 'Guarda una copia de seguridad cada viernes.', 'Save a backup copy every Friday.'],
  ['w07_p_iniciar_sesion', 'iniciar sesión', 'log in / sign in', 'phrase', 'work_school', 7, 202, 'Verb Phrase', 'Necesitas tu contraseña para iniciar sesión.', 'You need your password to log in.'],

  // Shift 205 (x13)
  ['w07_p_paso_a_paso', 'paso a paso', 'step by step', 'phrase', 'connectors', 7, 205, 'Expression', 'Vamos a revisar el cronograma paso a paso.', 'We are going to review the timeline step by step.'],
  ['w07_p_sin_contratiempos', 'sin contratiempos', 'smoothly / without hitches', 'phrase', 'work_school', 7, 205, 'Expression', 'La primera fase terminó sin contratiempos.', 'The first phase finished without hitches.'],
  ['w07_p_sobre_la_marcha', 'sobre la marcha', 'on the fly / as we go', 'phrase', 'work_school', 7, 205, 'Expression', 'Resolvimos los imprevistos sobre la marcha.', 'We solved the setbacks on the fly.'],

  // Shift 206 (x14)
  ['w07_p_por_si_acaso', 'por si acaso', 'just in case', 'phrase', 'connectors', 7, 206, 'Expression', 'Guarda el respaldo otra vez por si acaso.', 'Save the backup again just in case.'],
  ['w07_p_bajo_control', 'bajo control', 'under control', 'phrase', 'work_school', 7, 206, 'Expression', 'Por suerte, la avería está bajo control.', 'Luckily, the malfunction is under control.'],
  ['w07_p_a_salvo_de', 'a salvo de', 'safe from', 'phrase', 'work_school', 7, 206, 'Prepositional Phrase', 'El cortafuegos mantiene la red a salvo de amenazas.', 'The firewall keeps the network safe from threats.'],
  ['w07_p_por_precaucion', 'por precaución', 'as a precaution', 'phrase', 'work_school', 7, 206, 'Expression', 'Cerramos el acceso al servidor por precaución.', 'We closed access to the server as a precaution.'],

  // Shift 209 (x17)
  ['w07_p_llegar_a_un_acuerdo', 'llegar a un acuerdo', 'reach an agreement', 'phrase', 'work_school', 7, 209, 'Verb Phrase', 'Tras horas de diálogo, lograron llegar a un acuerdo.', 'After hours of dialogue, they managed to reach an agreement.'],
  ['w07_p_en_terminos_generales', 'en términos generales', 'in general terms', 'phrase', 'connectors', 7, 209, 'Connector', 'En términos generales, las cláusulas son favorables.', 'In general terms, the clauses are favorable.'],

  // Shift 211 (x19)
  ['w07_p_dar_ejemplo', 'dar ejemplo', 'set an example', 'phrase', 'work_school', 7, 211, 'Verb Phrase', 'Un buen líder debe dar ejemplo cada día.', 'A good leader must set an example every day.'],
  ['w07_p_mano_a_mano', 'mano a mano', 'side by side / closely', 'phrase', 'work_school', 7, 211, 'Expression', 'Los dos socios trabajan mano a mano.', 'The two partners work side by side.'],

  // Shift 212 (x20)
  ['w07_p_a_diario', 'a diario', 'daily / every day', 'phrase', 'numbers_time', 7, 212, 'Adverbial Phrase', 'Revisamos el rendimiento del equipo a diario.', 'We review team performance daily.'],
  ['w07_p_de_inmediato', 'de inmediato', 'immediately / right away', 'phrase', 'numbers_time', 7, 212, 'Adverbial Phrase', 'Responderé a su aviso de inmediato.', 'I will respond to your notice immediately.'],
  ['w07_p_sin_falta', 'sin falta', 'without fail', 'phrase', 'work_school', 7, 212, 'Expression', 'Te enviaré los gráficos mañana sin falta.', 'I will send you the charts tomorrow without fail.'],
  ['w07_p_sin_demora', 'sin demora', 'without delay', 'phrase', 'numbers_time', 7, 212, 'Expression', 'Debemos optimizar este proceso sin demora.', 'We must optimize this process without delay.'],
  ['w07_p_a_su_debido_tiempo', 'a su debido tiempo', 'in due time', 'phrase', 'numbers_time', 7, 212, 'Expression', 'Cada etapa llegará a su debido tiempo.', 'Each stage will arrive in due time.'],

  // Shift 215 (x23)
  ['w07_p_al_detalle', 'al detalle', 'in detail', 'phrase', 'work_school', 7, 215, 'Expression', 'Revisaron los cálculos al detalle.', 'They reviewed the calculations in detail.'],
  ['w07_p_en_promedio', 'en promedio', 'on average', 'phrase', 'numbers_time', 7, 215, 'Expression', 'En promedio, la productividad subió un diez por ciento.', 'On average, productivity rose ten percent.'],

  // Shift 217 (x25)
  ['w07_p_al_frente_de', 'al frente de', 'at the head of / leading', 'phrase', 'work_school', 7, 217, 'Prepositional Phrase', 'Lleva dos años al frente de la sucursal.', 'He has spent two years leading the branch.'],
  ['w07_p_a_gran_escala', 'a gran escala', 'on a large scale', 'phrase', 'work_school', 7, 217, 'Expression', 'Planean fabricar el prototipo a gran escala.', 'They plan to manufacture the prototype on a large scale.'],
  ['w07_p_a_la_vanguardia', 'a la vanguardia', 'at the forefront', 'phrase', 'work_school', 7, 217, 'Expression', 'Nuestra industria está a la vanguardia del diseño.', 'Our industry is at the forefront of design.'],

  // Shift 218 (x26)
  ['w07_p_en_otras_palabras', 'en otras palabras', 'in other words', 'phrase', 'connectors', 7, 218, 'Connector', 'En otras palabras, la propuesta es muy viable.', 'In other words, the proposal is very viable.'],
  ['w07_p_a_modo_de_ejemplo', 'a modo de ejemplo', 'by way of example', 'phrase', 'connectors', 7, 218, 'Connector', 'El ponente mostró dos gráficos a modo de ejemplo.', 'The speaker showed two charts by way of example.'],

  // Shift 220 (x28)
  ['w07_p_en_vez_de', 'en vez de', 'instead of', 'phrase', 'connectors', 7, 220, 'Prepositional Connector', 'Usaremos el tren en vez del avión.', 'We will use the train instead of the plane.'],
  ['w07_p_por_consiguiente', 'por consiguiente', 'consequently / therefore', 'phrase', 'connectors', 7, 220, 'Connector', 'Faltaban recursos; por consiguiente, aplazaron la obra.', 'Resources were lacking; consequently, they postponed the work.'],
  ['w07_p_en_definitiva', 'en definitiva', 'ultimately / in short', 'phrase', 'connectors', 7, 220, 'Connector', 'En definitiva, fue una decisión crucial.', 'Ultimately, it was a crucial decision.'],
  ['w07_p_de_ahora_en_adelante', 'de ahora en adelante', 'from now on', 'phrase', 'numbers_time', 7, 220, 'Time Connector', 'De ahora en adelante, seguiremos este protocolo.', 'From now on, we will follow this protocol.'],
];

export const W07_PHRASES: PhraseEntry[] = buildPhrases(W07_PHRASE_TUPLES);
