import { PhraseEntry } from '../../../types/game';
import { buildPhrases, PhraseTuple } from '../vocabPackBuilders';

/**
 * World 11 Phrases & Literary Expressions (Lv.321–352 · Solid B2: Culture, Critique & Nominalization Glue).
 */
const W11_PHRASE_TUPLES: PhraseTuple[] = [
  // Shift 321 (2)
  ['w11_p_leer_entre_lineas', 'leer entre líneas', 'to read between the lines', 'phrase', 'hobbies', 11, 321, 'Idiom', 'En esa fábula hay que leer entre líneas.', 'In that fable you have to read between the lines.'],
  ['w11_p_obra_maestra', 'obra maestra', 'masterpiece', 'phrase', 'hobbies', 11, 321, 'Noun Phrase', 'Muchos consideran ese soneto una obra maestra.', 'Many consider that sonnet a masterpiece.'],

  // Shift 322 (2)
  ['w11_p_dar_a_conocer', 'dar a conocer', 'to make known / unveil', 'phrase', 'hobbies', 11, 322, 'Verbal Phrase', 'La imprenta dio a conocer un manuscrito inédito.', 'The press unveiled an unpublished manuscript.'],
  ['w11_p_a_simple_vista', 'a simple vista', 'with the naked eye / at a glance', 'phrase', 'connectors', 11, 322, 'Expression', 'A simple vista, el prólogo parece sencillo.', 'At a glance, the prologue seems simple.'],

  // Shift 324 (2)
  ['w11_p_llamar_la_atencion', 'llamar la atención', 'to catch one’s eye / draw attention', 'phrase', 'hobbies', 11, 324, 'Verbal Phrase', 'El autorretrato llamó la atención de los visitantes.', 'The self-portrait caught the visitors’ eye.'],
  ['w11_p_en_primer_plano', 'en primer plano', 'in the foreground', 'phrase', 'hobbies', 11, 324, 'Visual Phrase', 'La figura central aparece en primer plano.', 'The central figure appears in the foreground.'],

  // Shift 325 (2)
  ['w11_p_salir_a_escena', 'salir a escena', 'to walk onstage / enter the scene', 'phrase', 'hobbies', 11, 325, 'Stage Phrase', 'El elenco salió a escena entre ovaciones.', 'The cast walked onstage amid ovations.'],
  ['w11_p_estar_a_la_altura', 'estar a la altura', 'to live up to expectations', 'phrase', 'hobbies', 11, 325, 'Idiom', 'La actuación estuvo a la altura del estreno.', 'The performance lived up to the premiere.'],

  // Shift 327 (2)
  ['w11_p_de_padres_a_hijos', 'de padres a hijos', 'down the generations', 'phrase', 'family', 11, 327, 'Expression', 'La leyenda pasó de padres a hijos.', 'The legend passed down the generations.'],
  ['w11_p_echar_raices', 'echar raíces', 'to put down roots', 'phrase', 'family', 11, 327, 'Idiom', 'Aquella usanza echó raíces en el barrio.', 'That custom put down roots in the neighborhood.'],

  // Shift 329 (2)
  ['w11_p_libre_albedrio', 'libre albedrío', 'free will', 'phrase', 'work_school', 11, 329, 'Noun Phrase', 'El ensayista debate la noción de libre albedrío.', 'The essayist debates the notion of free will.'],
  ['w11_p_sentido_comun', 'sentido común', 'common sense', 'phrase', 'work_school', 11, 329, 'Noun Phrase', 'Más allá del dogma, hace falta sentido común.', 'Beyond dogma, common sense is needed.'],

  // Shift 330 (2)
  ['w11_p_darse_cuenta_de', 'darse cuenta de', 'to realize', 'phrase', 'health', 11, 330, 'Verbal Phrase', 'Pronto se dio cuenta de su propia intuición.', 'Soon she realized her own intuition.'],
  ['w11_p_pasar_por_alto', 'pasar por alto', 'to overlook / miss', 'phrase', 'connectors', 11, 330, 'Idiom', 'No debemos pasar por alto esa sutileza.', 'We must not overlook that subtlety.'],

  // Shift 333 (2)
  ['w11_p_ponerse_en_el_lugar_de', 'ponerse en el lugar de', 'to put oneself in someone’s shoes', 'phrase', 'health', 11, 333, 'Idiom', 'La compasión nace al ponerse en el lugar del otro.', 'Compassion begins by putting oneself in another’s shoes.'],
  ['w11_p_reponerse_de', 'reponerse de', 'to recover / bounce back from', 'phrase', 'health', 11, 333, 'Verbal Phrase', 'Con entereza, logró reponerse del trauma.', 'With fortitude, he managed to recover from the trauma.'],

  // Shift 334 (2)
  ['w11_p_encajar_en', 'encajar en', 'to fit into', 'phrase', 'family', 11, 334, 'Verbal Phrase', 'A veces cuesta encajar en una colectividad nueva.', 'Sometimes it is hard to fit into a new community.'],
  ['w11_p_a_fondo', 'a fondo', 'thoroughly / in depth', 'phrase', 'connectors', 11, 334, 'Adverbial Phrase', 'Conviene examinar ese comportamiento a fondo.', 'It is worth examining that behavior in depth.'],

  // Shift 337 (2)
  ['w11_p_formar_parte_de', 'formar parte de', 'to be part of', 'phrase', 'work_school', 11, 337, 'Verbal Phrase', 'Todos desean formar parte del gremio local.', 'Everyone wishes to be part of the local guild.'],
  ['w11_p_al_margen_de', 'al margen de', 'apart from / outside of', 'phrase', 'connectors', 11, 337, 'Prepositional Phrase', 'Al margen de las diferencias, buscan cohesión.', 'Apart from differences, they seek cohesion.'],

  // Shift 339 (2)
  ['w11_p_el_hecho_de_que', 'el hecho de que', 'the fact that', 'phrase', 'grammar_words', 11, 339, 'Nominalizer', 'El hecho de que dialoguen fortalece el tejido social.', 'The fact that they hold dialogue strengthens social fabric.'],
  ['w11_p_en_torno_a', 'en torno a', 'around / regarding', 'phrase', 'connectors', 11, 339, 'Prepositional Phrase', 'El cenáculo giró en torno a la modernidad.', 'The circle revolved around modernity.'],

  // Shift 340 (2)
  ['w11_p_alzar_la_voz', 'alzar la voz', 'to speak up / raise one’s voice', 'phrase', 'work_school', 11, 340, 'Idiom', 'La hermandad decidió alzar la voz por la equidad.', 'The fellowship decided to speak up for equity.'],
  ['w11_p_comprometerse_con', 'comprometerse con', 'to commit oneself to', 'phrase', 'work_school', 11, 340, 'Verbal Phrase', 'Se comprometieron con el voluntariado local.', 'They committed themselves to local volunteering.'],

  // Shift 343 (2)
  ['w11_p_lo_curioso_es_que', 'lo curioso es que', 'the curious thing is that', 'phrase', 'grammar_words', 11, 343, 'Nominalizer', 'Lo curioso es que la estética sigue viva.', 'The curious thing is that the aesthetic stays alive.'],
  ['w11_p_de_buen_gusto', 'de buen gusto', 'tasteful / in good taste', 'phrase', 'hobbies', 11, 343, 'Phrase', 'La escenografía resultó sobria y de buen gusto.', 'The staging turned out restrained and tasteful.'],

  // Shift 345 (2)
  ['w11_p_hacer_hincapie_en', 'hacer hincapié en', 'to emphasize / stress', 'phrase', 'connectors', 11, 345, 'Verbal Phrase', 'La reseña hizo hincapié en la profundidad del texto.', 'The review emphasized the depth of the text.'],
  ['w11_p_arrojar_luz_sobre', 'arrojar luz sobre', 'to shed light on', 'phrase', 'hobbies', 11, 345, 'Idiom', 'La hemeroteca arrojó luz sobre su biografía.', 'The archive shed light on her biography.'],

  // Shift 346 — Cultural Critique & Idioms (10)
  ['w11_p_marcar_una_epoca', 'marcar una época', 'to define an era', 'phrase', 'hobbies', 11, 346, 'Idiom', 'Aquella corriente literaria marcó una época.', 'That literary movement defined an era.'],
  ['w11_p_dejar_huella', 'dejar huella', 'to leave a lasting mark', 'phrase', 'hobbies', 11, 346, 'Idiom', 'Su dicción sobria dejó huella en sus lectores.', 'Her restrained diction left a mark on her readers.'],
  ['w11_p_romper_moldes', 'romper moldes', 'to break the mold', 'phrase', 'hobbies', 11, 346, 'Idiom', 'La dramaturga rompió moldes con su guion.', 'The playwright broke the mold with her script.'],
  ['w11_p_sin_pena_ni_gloria', 'sin pena ni gloria', 'without fanfare / unremarkably', 'phrase', 'hobbies', 11, 346, 'Idiom', 'El estreno pasó por taquilla sin pena ni gloria.', 'The premiere passed through the box office unremarkably.'],
  ['w11_p_cuyo', 'cuyo', 'whose (masc. sg.)', 'phrase', 'grammar_words', 11, 346, 'Relative Determiner', 'Leí al ensayista cuyo libro recibió el galardón.', 'I read the essayist whose book received the award.'],
  ['w11_p_lo_que', 'lo que', 'what / that which', 'phrase', 'grammar_words', 11, 346, 'Relative Pronoun', 'Lo que más conmueve del lienzo es la luz.', 'What moves you most about the canvas is the light.'],
  ['w11_p_hasta_cierto_punto', 'hasta cierto punto', 'to a certain extent', 'phrase', 'connectors', 11, 346, 'Hedging Phrase', 'Hasta cierto punto, toda traducción es una creación.', 'To a certain extent, every translation is a creation.'],
  ['w11_p_en_lo_tocante_a', 'en lo tocante a', 'with regard to / concerning', 'phrase', 'connectors', 11, 346, 'Connector', 'En lo tocante a la sátira, nadie la supera.', 'With regard to satire, nobody surpasses her.'],
  ['w11_p_mas_alla_de', 'más allá de', 'beyond', 'phrase', 'connectors', 11, 346, 'Prepositional Phrase', 'Más allá de la intriga, importa el trasfondo moral.', 'Beyond the plot intrigue, the moral background matters.'],
  ['w11_p_por_medio_de', 'por medio de', 'by means of / through', 'phrase', 'connectors', 11, 346, 'Prepositional Phrase', 'Expresa su cosmovisión por medio de metáforas.', 'He expresses his worldview by means of metaphors.'],

  // Shift 348 (2)
  ['w11_p_pasar_a_la_historia', 'pasar a la historia', 'to go down in history', 'phrase', 'hobbies', 11, 348, 'Idiom', 'Esa sinfonía pasó a la historia de la música.', 'That symphony went down in music history.'],
  ['w11_p_en_resumidas_cuentas', 'en resumidas cuentas', 'when all is said and done / in short', 'phrase', 'connectors', 11, 348, 'Connector', 'En resumidas cuentas, las humanidades enriquecen la civilidad.', 'In short, the humanities enrich civility.'],
];

export const W11_PHRASES: PhraseEntry[] = buildPhrases(W11_PHRASE_TUPLES);
