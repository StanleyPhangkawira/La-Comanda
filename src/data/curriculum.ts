import { StepDefinition, LevelConfig, WorldConfig, StarDifficulty } from '../types/game';

export const WORLDS: WorldConfig[] = [
  {
    worldNumber: 1,
    title: 'World 1: Welcome to the Café',
    subtitle: 'True Zero Start · Greetings, Drinks, Snacks & Basics',
    domainFocus: 'Greetings, Café & Numbers 1–20',
    requiredTotalStars: 0,
  },
  {
    worldNumber: 2,
    title: 'World 2: Who & Where?',
    subtitle: 'People, Family, Rooms & Neighborhood',
    domainFocus: 'Family, Home & Neighborhood',
    requiredTotalStars: 18, // 60% of World 1 (30★)
  },
  {
    worldNumber: 3,
    title: 'World 3: The Daily Clock',
    subtitle: 'Days, Months, Clock Time & Everyday Verbs',
    domainFocus: 'Calendar, Time & Routine',
    requiredTotalStars: 36, // 60% of Worlds 1–2 (60★)
  },
  {
    worldNumber: 4,
    title: 'World 4: Market & Style',
    subtitle: 'Prices, Money, Clothes, Colors & Comparisons',
    domainFocus: 'Shopping, Clothes & Preferences',
    requiredTotalStars: 54,
  },
  {
    worldNumber: 5,
    title: 'World 5: Out & About',
    subtitle: 'Transport, Directions, Weather & Future Plans',
    domainFocus: 'Travel, Directions & Weather',
    requiredTotalStars: 72,
  },
  {
    worldNumber: 6,
    title: 'World 6: Work, Study & Plans',
    subtitle: 'Office, School, Hobbies & Object Pronouns',
    domainFocus: 'Work, School & Hobbies',
    requiredTotalStars: 90,
  },
  {
    worldNumber: 7,
    title: 'World 7: Weekend Stories & Health',
    subtitle: 'Body, Health, Feelings & Talking About the Past',
    domainFocus: 'Health, Feelings & Past Events',
    requiredTotalStars: 108,
  },
  {
    worldNumber: 8,
    title: 'World 8: Life in Review',
    subtitle: 'Memories, Storytelling, Connectors & A2 Mastery',
    domainFocus: 'Memories, Cohesion & Full A2',
    requiredTotalStars: 126,
  },
];

export const CURRICULUM_STEPS: StepDefinition[] = [
  {
    stepNumber: 1,
    sector: 1,
    sectorName: 'World 1: Welcome to the Café',
    title: 'Gender & Definite Articles',
    shortTag: 'el / la',
    summary: 'Match singular nouns with masculine (el) or feminine (la) definite articles.',
    grammarRule: 'Masculine singular nouns take "el" (often ending in -o, -or, -ón); feminine singular nouns take "la" (often ending in -a, -ción, -dad).',
    examples: [
      { es: 'el café / el plato', en: 'the coffee / the plate' },
      { es: 'la mesa / la manzana', en: 'the table / the apple' },
    ],
  },
  {
    stepNumber: 2,
    sector: 1,
    sectorName: 'World 1: Welcome to the Café',
    title: 'Indefinite Articles & Plurals',
    shortTag: 'un / una / -s / -es',
    summary: 'Form plurals (-s after vowels, -es after consonants) and match un, una, unos, unas.',
    grammarRule: 'Vowels add -s (mesa -> mesas); consonants add -es (pan -> panes). Indefinite articles agree in gender and number: un, una, unos, unas.',
    examples: [
      { es: 'una taza -> unas tazas', en: 'a cup -> some cups' },
      { es: 'un pastel -> unos pasteles', en: 'a cake -> some cakes' },
    ],
  },
  {
    stepNumber: 3,
    sector: 1,
    sectorName: 'World 1: Welcome to the Café',
    title: 'Adjective Agreement & Position',
    shortTag: 'Noun + Adj.',
    summary: 'Place descriptive adjectives after the noun and match both gender and number.',
    grammarRule: 'Adjectives ending in -o change to -a, -os, -as. Adjectives ending in -e or a consonant stay the same in singular and add -s/-es in plural.',
    examples: [
      { es: 'la sopa fría / las sopas frías', en: 'the cold soup / the cold soups' },
      { es: 'los cafés calientes', en: 'the hot coffees' },
    ],
  },
  {
    stepNumber: 4,
    sector: 2,
    sectorName: 'World 2: Who & Where?',
    title: 'Subject Pronouns',
    shortTag: 'yo, tú, él...',
    summary: 'Identify and select the correct Spanish subject pronoun for any person or group.',
    grammarRule: 'Use tú for informal singular, usted for formal singular, nosotros/as for "we", vosotros/as for informal plural (Spain), and ellos/ellas/ustedes for 3rd person plural.',
    examples: [
      { es: 'nosotros / nosotras', en: 'we (masc. / fem.)' },
      { es: 'usted vs. tú', en: 'you (formal) vs. you (informal)' },
    ],
  },
  {
    stepNumber: 5,
    sector: 4,
    sectorName: 'World 4: Market & Style',
    title: 'Prepositions & Contractions',
    shortTag: 'al / del / con',
    summary: 'Master a, de, con, sin and the mandatory contractions al (a + el) and del (de + el).',
    grammarRule: 'Whenever "a" + "el" meet, contract to "al". Whenever "de" + "el" meet, contract to "del". Never contract with "la", "los", or "las".',
    examples: [
      { es: 'Voy al mercado (a + el)', en: 'I go to the market' },
      { es: 'La llave del piso (de + el)', en: 'The apartment key' },
    ],
  },
  {
    stepNumber: 6,
    sector: 2,
    sectorName: 'World 2: Who & Where?',
    title: 'The Verb Ser',
    shortTag: 'soy, eres, es...',
    summary: 'Conjugate "ser" for permanent identity, profession, origin, and inherent traits.',
    grammarRule: 'Ser: yo soy, tú eres, él/ella/ud. es, nosotros somos, vosotros sois, ellos/ellas/uds. son.',
    examples: [
      { es: 'Nosotros somos estudiantes.', en: 'We are students.' },
      { es: 'Mi hermana es médica.', en: 'My sister is a doctor.' },
    ],
  },
  {
    stepNumber: 7,
    sector: 2,
    sectorName: 'World 2: Who & Where?',
    title: 'The Verb Estar',
    shortTag: 'estoy, está...',
    summary: 'Conjugate "estar" for physical locations, temporary states, temperatures, and moods.',
    grammarRule: 'Estar: yo estoy, tú estás, él/ella/ud. está, nosotros estamos, vosotros estáis, ellos/ellas/uds. están.',
    examples: [
      { es: 'La sopa está caliente.', en: 'The soup is hot right now.' },
      { es: 'Mi familia está en casa.', en: 'My family is at home.' },
    ],
  },
  {
    stepNumber: 8,
    sector: 2,
    sectorName: 'World 2: Who & Where?',
    title: 'Existence with Hay',
    shortTag: 'hay + noun',
    summary: 'Use invariable "hay" for both "there is" and "there are" with indefinite nouns.',
    grammarRule: '"Hay" never changes for singular vs. plural. Use "hay" with un/una/numbers ("Hay dos parques"), and "está/están" with specific places ("El parque está cerca").',
    examples: [
      { es: 'Hay un parque cerca.', en: 'There is a park nearby.' },
      { es: 'Hay muchas tiendas aquí.', en: 'There are many shops here.' },
    ],
  },
  {
    stepNumber: 9,
    sector: 3,
    sectorName: 'World 3: The Daily Clock',
    title: 'Regular -ar Verbs (Present)',
    shortTag: '-o, -as, -a...',
    summary: 'Conjugate regular -ar verbs in the present indicative for daily actions.',
    grammarRule: 'Drop -ar and add: -o (yo), -as (tú), -a (él/ella/ud.), -amos (nosotros), -áis (vosotros), -an (ellos/uds.).',
    examples: [
      { es: 'Yo trabajo los lunes.', en: 'I work on Mondays.' },
      { es: 'Ellos estudian español.', en: 'They study Spanish.' },
    ],
  },
  {
    stepNumber: 10,
    sector: 3,
    sectorName: 'World 3: The Daily Clock',
    title: 'Regular -er & -ir Verbs (Present)',
    shortTag: '-o, -es, -e...',
    summary: 'Conjugate regular -er and -ir verbs in the present indicative.',
    grammarRule: '-er endings: -o, -es, -e, -emos, -éis, -en. -ir endings: -o, -es, -e, -imos, -ís, -en.',
    examples: [
      { es: 'Tú lees un libro.', en: 'You read a book.' },
      { es: 'Nosotros vivimos en la ciudad.', en: 'We live in the city.' },
    ],
  },
  {
    stepNumber: 11,
    sector: 4,
    sectorName: 'World 4: Market & Style',
    title: 'Stem-Changing Verbs (e → ie)',
    shortTag: 'querer, preferir',
    summary: 'Apply the e → ie boot stem change in querer, pensar, entender, preferir, cerrar.',
    grammarRule: 'Stressed stem vowel "e" becomes "ie" in all forms EXCEPT nosotros and vosotros (quiero, quieres, quiere, queremos, queréis, quieren).',
    examples: [
      { es: 'Yo quiero esa camisa.', en: 'I want that shirt.' },
      { es: 'Nosotros preferimos el té.', en: 'We prefer tea.' },
    ],
  },
  {
    stepNumber: 12,
    sector: 4,
    sectorName: 'World 4: Market & Style',
    title: 'Stem-Changing Verbs (o → ue)',
    shortTag: 'poder, volver',
    summary: 'Apply the o → ue boot stem change in poder, volver, dormir, probar.',
    grammarRule: 'Stressed stem vowel "o" becomes "ue" in all forms EXCEPT nosotros and vosotros (puedo, puedes, puede, podemos, podéis, pueden).',
    examples: [
      { es: '¿Puedes pagar con tarjeta?', en: 'Can you pay by card?' },
      { es: 'Vuelvo a casa a las seis.', en: 'I return home at six.' },
    ],
  },
  {
    stepNumber: 13,
    sector: 5,
    sectorName: 'World 5: Out & About',
    title: 'Essential Irregulars (Present)',
    shortTag: 'tengo, hago, voy',
    summary: 'Master high-frequency irregulars: tener, hacer, ir, poner, salir, venir, decir, ver.',
    grammarRule: '"Yo-go" verbs add -go in yo (tengo, hago, pongo, salgo, vengo, digo). "Ir" is voy, vas, va, vamos, vais, van.',
    examples: [
      { es: 'Salgo de casa temprano.', en: 'I leave home early.' },
      { es: 'Vamos a la estación.', en: 'We go to the station.' },
    ],
  },
  {
    stepNumber: 14,
    sector: 4,
    sectorName: 'World 4: Market & Style',
    title: 'The Verb Gustar',
    shortTag: 'me gusta / gustan',
    summary: 'Match indirect object pronouns (me, te, le, nos, les) with gusta (sg./inf.) or gustan (pl.).',
    grammarRule: 'Use "gusta" before singular nouns or infinitives, and "gustan" before plural nouns.',
    examples: [
      { es: 'Me gusta este bolso.', en: 'I like this bag.' },
      { es: 'Nos gustan los zapatos rojos.', en: 'We like the red shoes.' },
    ],
  },
  {
    stepNumber: 15,
    sector: 4,
    sectorName: 'World 4: Market & Style',
    title: 'Verbs Like Gustar',
    shortTag: 'encantar, doler',
    summary: 'Apply the indirect receiver structure to encantar (love), interesar (interest), and doler (hurt).',
    grammarRule: 'Like gustar, these agree with the thing: me encanta / me encantan, me duele la cabeza / me duelen los pies.',
    examples: [
      { es: 'A ella le encantan las flores.', en: 'She loves flowers.' },
      { es: 'Me duele la garganta.', en: 'My throat hurts.' },
    ],
  },
  {
    stepNumber: 16,
    sector: 3,
    sectorName: 'World 3: The Daily Clock',
    title: 'Reflexive Verbs & Routine',
    shortTag: 'me levanto, se lava',
    summary: 'Place reflexive pronouns (me, te, se, nos, os, se) before conjugated daily routine verbs.',
    grammarRule: 'Match pronoun to subject: yo me levanto, tú te lavas, él se sienta, nosotros nos levantamos.',
    examples: [
      { es: 'Me levanto a las siete.', en: 'I get up at seven.' },
      { es: 'Nos lavamos las manos.', en: 'We wash our hands.' },
    ],
  },
  {
    stepNumber: 17,
    sector: 4,
    sectorName: 'World 4: Market & Style',
    title: 'Demonstratives & Quantifiers',
    shortTag: 'este, ese, aquel',
    summary: 'Match este/esta (this), ese/esa (that), aquel/aquella (that over there) and mucho/poco.',
    grammarRule: 'Masculine singular uses este/ese/aquel; plural is estos/esos/aquellos. Feminine uses esta/esa/aquella, estas/esas/aquellas.',
    examples: [
      { es: 'Este vestido y esa chaqueta.', en: 'This dress and that jacket.' },
      { es: 'Hay mucha gente en la tienda.', en: 'There are many people in the shop.' },
    ],
  },
  {
    stepNumber: 18,
    sector: 4,
    sectorName: 'World 4: Market & Style',
    title: 'Comparatives & Superlatives',
    shortTag: 'más... que / mejor',
    summary: 'Compare items with más/menos... que, tan... como, and irregulars mejor/peor.',
    grammarRule: 'Inequality uses más/menos + adj + que. Equality uses tan + adj + como. bueno -> mejor, malo -> peor.',
    examples: [
      { es: 'Esta camisa es más barata que aquella.', en: 'This shirt is cheaper than that one.' },
      { es: 'El tren es mejor que el autobús.', en: 'The train is better than the bus.' },
    ],
  },
  {
    stepNumber: 19,
    sector: 6,
    sectorName: 'World 6: Work, Study & Plans',
    title: 'Direct Object Pronouns (DOP)',
    shortTag: 'lo, la, los, las',
    summary: 'Replace direct object nouns with lo, la, los, las before the conjugated verb.',
    grammarRule: 'Masc. sg = lo, Fem. sg = la, Masc. pl = los, Fem. pl = las. Place BEFORE conjugated verbs ("Lo leo").',
    examples: [
      { es: '¿El correo? Yo lo escribo ahora.', en: 'The email? I write it now.' },
      { es: '¿Las fotos? Las veo luego.', en: 'The photos? I see them later.' },
    ],
  },
  {
    stepNumber: 20,
    sector: 6,
    sectorName: 'World 6: Work, Study & Plans',
    title: 'Indirect Object Pronouns (IOP)',
    shortTag: 'me, te, le, nos, les',
    summary: 'Indicate to/for whom an action is done using me, te, le, nos, os, les.',
    grammarRule: 'Use le (singular) and les (plural) for 3rd-person recipients ("Le escribo a mi jefe" / "Les envío el horario").',
    examples: [
      { es: 'Le escribo un correo a mi profesora.', en: 'I write an email to my teacher.' },
      { es: 'El amigo nos invita a la fiesta.', en: 'Our friend invites us to the party.' },
    ],
  },
  {
    stepNumber: 21,
    sector: 6,
    sectorName: 'World 6: Work, Study & Plans',
    title: 'Pronoun Attachment (Infinitives)',
    shortTag: 'comprarlo, llamarte',
    summary: 'Attach object or reflexive pronouns directly to the end of infinitives.',
    grammarRule: 'With two verbs (querer, poder, ir a + infinitive), pronouns attach directly to the infinitive: comprarlo, visitarte.',
    examples: [
      { es: 'Voy a comprarlo mañana.', en: 'I am going to buy it tomorrow.' },
      { es: '¿Puedes abrirla?', en: 'Can you open it?' },
    ],
  },
  {
    stepNumber: 22,
    sector: 5,
    sectorName: 'World 5: Out & About',
    title: 'Present Continuous',
    shortTag: 'estar + -ando/-iendo',
    summary: 'Express actions happening right now using conjugated estar + gerund (-ando / -iendo).',
    grammarRule: '-ar verbs take -ando (caminando); -er/-ir verbs take -iendo (comiendo, escribiendo).',
    examples: [
      { es: 'Estoy esperando el tren.', en: 'I am waiting for the train.' },
      { es: 'Ellos están viajando ahora.', en: 'They are traveling right now.' },
    ],
  },
  {
    stepNumber: 23,
    sector: 5,
    sectorName: 'World 5: Out & About',
    title: 'Immediate Future',
    shortTag: 'ir a + infinitive',
    summary: 'Express near-future plans using conjugated ir (voy, vas, va...) + a + infinitive.',
    grammarRule: 'Formula: [Ir in present] + a + [Infinitive]. Always keep the connecting "a"!',
    examples: [
      { es: 'Voy a visitar el museo.', en: 'I am going to visit the museum.' },
      { es: 'Vamos a salir en bicicleta.', en: 'We are going to go out by bike.' },
    ],
  },
  {
    stepNumber: 24,
    sector: 7,
    sectorName: 'World 7: Weekend Stories & Health',
    title: 'Preterite Regulars (-ar)',
    shortTag: '-é, -aste, -ó...',
    summary: 'Conjugate regular -ar verbs in the preterite tense for completed past actions.',
    grammarRule: '-ar preterite endings: -é (yo), -aste (tú), -ó (él/ella/ud.), -amos (nosotros), -asteis (vosotros), -aron (ellos/uds.).',
    examples: [
      { es: 'Ayer trabajé en la oficina.', en: 'Yesterday I worked at the office.' },
      { es: 'Ella compró un billete.', en: 'She bought a ticket.' },
    ],
  },
  {
    stepNumber: 25,
    sector: 7,
    sectorName: 'World 7: Weekend Stories & Health',
    title: 'Preterite Regulars (-er / -ir)',
    shortTag: '-í, -iste, -ió...',
    summary: 'Conjugate regular -er and -ir verbs in the preterite tense.',
    grammarRule: '-er/-ir preterite endings: -í (yo), -iste (tú), -ió (él/ella/ud.), -imos (nosotros), -isteis (vosotros), -ieron (ellos/uds.).',
    examples: [
      { es: 'Ayer comimos en casa.', en: 'Yesterday we ate at home.' },
      { es: 'Él escribió un correo.', en: 'He wrote an email.' },
    ],
  },
  {
    stepNumber: 26,
    sector: 7,
    sectorName: 'World 7: Weekend Stories & Health',
    title: 'Preterite Key Irregulars',
    shortTag: 'fui, tuve, hice...',
    summary: 'Master irregular preterite stems: ir/ser (fui), tener (tuve), hacer (hice/hizo), poder (pude), poner (puse), venir (vine), decir (dije).',
    grammarRule: 'Strong-stem preterites take unaccented endings (-e, -iste, -o, -imos, -isteis, -ieron). Ir and Ser share: fui, fuiste, fue, fuimos, fueron.',
    examples: [
      { es: 'Anoche fui al cine.', en: 'Last night I went to the cinema.' },
      { es: 'Tuve fiebre el domingo.', en: 'I had a fever on Sunday.' },
    ],
  },
  {
    stepNumber: 27,
    sector: 7,
    sectorName: 'World 7: Weekend Stories & Health',
    title: 'Present Perfect',
    shortTag: 'he, has, ha + -ado/-ido',
    summary: 'Combine auxiliary haber (he, has, ha, hemos, habéis, han) with regular past participles.',
    grammarRule: 'Auxiliary haber + invariable participle (-ado for -ar, -ido for -er/-ir). Use for recent past ("today", "this week", "already").',
    examples: [
      { es: 'Hoy he descansado mucho.', en: 'Today I have rested a lot.' },
      { es: '¿Ya has tomado la medicina?', en: 'Have you taken the medicine yet?' },
    ],
  },
  {
    stepNumber: 28,
    sector: 7,
    sectorName: 'World 7: Weekend Stories & Health',
    title: 'Irregular Participles',
    shortTag: 'hecho, visto, puesto',
    summary: 'Master irregular participles: hecho, visto, dicho, escrito, puesto, abierto, vuelto.',
    grammarRule: 'hacer -> hecho, ver -> visto, decir -> dicho, escribir -> escrito, poner -> puesto, abrir -> abierto, volver -> vuelto.',
    examples: [
      { es: 'Ya he escrito la respuesta.', en: 'I have already written the answer.' },
      { es: '¿Has visto esa película?', en: 'Have you seen that movie?' },
    ],
  },
  {
    stepNumber: 29,
    sector: 8,
    sectorName: 'World 8: Life in Review',
    title: 'The Imperfect Tense',
    shortTag: '-aba / -ía / era / iba',
    summary: 'Describe childhood habits ("used to") and ongoing background states.',
    grammarRule: '-ar verbs take -aba, -abas, -aba, -ábamos, -aban. -er/-ir take -ía, -ías, -ía, -íamos, -ían. Irregulars: era (ser), iba (ir), veía (ver).',
    examples: [
      { es: 'De niño vivía en otro barrio.', en: 'As a child I lived in another neighborhood.' },
      { es: 'En verano íbamos a la plaza.', en: 'In summer we used to go to the square.' },
    ],
  },
  {
    stepNumber: 30,
    sector: 8,
    sectorName: 'World 8: Life in Review',
    title: 'Preterite vs. Imperfect',
    shortTag: 'Ongoing vs. Event',
    summary: 'Distinguish background ongoing actions (Imperfect) from sudden interrupting events (Preterite).',
    grammarRule: 'Use Imperfect for the background ("Mientras caminaba...") and Preterite for the completed event ("...empezó a llover").',
    examples: [
      { es: 'Mientras cocinaba, llegó mi hermano.', en: 'While I was cooking, my brother arrived.' },
      { es: 'Hacía frío cuando salimos.', en: 'It was cold when we left.' },
    ],
  },
  {
    stepNumber: 31,
    sector: 8,
    sectorName: 'World 8: Life in Review',
    title: 'Discourse Connectors',
    shortTag: 'porque, por eso, aunque',
    summary: 'Link clauses logically with porque, por eso, pero, sin embargo, además, aunque, mientras.',
    grammarRule: 'porque = because, por eso = therefore/so, sin embargo = however, además = besides, aunque = although.',
    examples: [
      { es: 'Llueve mucho; por eso voy en metro.', en: 'It is raining hard; so I take the subway.' },
      { es: 'Es pequeño, pero cómodo.', en: 'It is small, but comfortable.' },
    ],
  },
  {
    stepNumber: 32,
    sector: 8,
    sectorName: 'World 8: Life in Review',
    title: 'A2 Narrative Cohesion',
    shortTag: 'Multi-Clause Mastery',
    summary: 'Track subjects, time markers, and pronouns across connected A2 notes.',
    grammarRule: 'Combine past, present, and future markers accurately across 2–3 connected sentences.',
    examples: [
      { es: 'Ayer compré un regalo y mañana se lo doy a mi madre.', en: 'Yesterday I bought a gift and tomorrow I give it to my mother.' },
    ],
  },
  // Additional CEFR A2 Steps (33–40)
  {
    stepNumber: 33,
    sector: 2,
    sectorName: 'World 2: Who & Where?',
    title: 'Possessive Adjectives',
    shortTag: 'mi, tu, su, nuestro',
    summary: 'Match mi/mis, tu/tus, su/sus, and nuestro/a/os/as to the possessed noun.',
    grammarRule: 'mi/tu/su add -s before plural nouns (mi hermano, mis hermanos). Nuestro/a agrees in both gender and number (nuestra casa, nuestros amigos).',
    examples: [
      { es: 'mi hermana / mis hermanos', en: 'my sister / my brothers' },
      { es: 'nuestra casa nueva', en: 'our new house' },
    ],
  },
  {
    stepNumber: 34,
    sector: 3,
    sectorName: 'World 3: The Daily Clock',
    title: 'Obligation (Tener que & Hay que)',
    shortTag: 'tener que + inf.',
    summary: 'Express personal duties with "tener que + infinitive" and general necessity with "hay que".',
    grammarRule: 'Conjugate "tener" + que + infinitive for a specific person (Tengo que estudiar). Use invariable "Hay que + infinitive" for general rules.',
    examples: [
      { es: 'Tengo que trabajar hoy.', en: 'I have to work today.' },
      { es: 'Hay que limpiar la mesa.', en: 'We need to clean the table.' },
    ],
  },
  {
    stepNumber: 35,
    sector: 4,
    sectorName: 'World 4: Market & Style',
    title: 'Por vs. Para',
    shortTag: 'por / para',
    summary: 'Distinguish "para" (recipient, purpose, deadline) from "por" (price/exchange, cause, route).',
    grammarRule: 'Use "para" for recipients and goals ("Es para mi padre"); use "por" for prices, exchanges, and causes ("Pagué diez euros por el libro").',
    examples: [
      { es: 'Este regalo es para ti.', en: 'This gift is for you.' },
      { es: 'Pagué veinte euros por la camisa.', en: 'I paid twenty euros for the shirt.' },
    ],
  },
  {
    stepNumber: 36,
    sector: 5,
    sectorName: 'World 5: Out & About',
    title: 'Polite Requests & Commands',
    shortTag: 'gira, sigue, pase',
    summary: 'Give simple directions and polite requests using tú and usted imperatives.',
    grammarRule: 'Affirmative tú commands usually match the 3rd-person present (gira, sigue, cruza). Formal usted commands swap the vowel (-ar -> -e, -er/-ir -> -a: pase, abra).',
    examples: [
      { es: 'Gira a la izquierda.', en: 'Turn left.' },
      { es: 'Pase por favor.', en: 'Come in, please (formal).' },
    ],
  },
  {
    stepNumber: 37,
    sector: 6,
    sectorName: 'World 6: Work, Study & Plans',
    title: 'Saber vs. Conocer',
    shortTag: 'sé / conozco',
    summary: 'Use "saber" for facts and skills ("how to") and "conocer" for familiarity with people or places.',
    grammarRule: 'Saber (yo sé) = facts or knowing how to do something. Conocer (yo conozco) = knowing a person, city, or place.',
    examples: [
      { es: 'Sé hablar un poco de español.', en: 'I know how to speak a little Spanish.' },
      { es: 'Conozco bien esta ciudad.', en: 'I know this city well.' },
    ],
  },
  {
    stepNumber: 38,
    sector: 6,
    sectorName: 'World 6: Work, Study & Plans',
    title: 'Indefinites & Negatives',
    shortTag: 'algo/nada, alguien/nadie',
    summary: 'Use algo/nada, alguien/nadie, también/tampoco and Spanish double negatives.',
    grammarRule: 'Negative words after a verb require "no" before the verb: "No tengo nada" (I have nothing), "No viene nadie" (Nobody is coming).',
    examples: [
      { es: 'No quiero nada, gracias.', en: 'I do not want anything, thank you.' },
      { es: '¿Hay alguien en la oficina?', en: 'Is someone in the office?' },
    ],
  },
  {
    stepNumber: 39,
    sector: 8,
    sectorName: 'World 8: Life in Review',
    title: 'Double Object Pronouns',
    shortTag: 'se lo, se la',
    summary: 'Combine indirect + direct pronouns (changing le/les to "se" before lo/la/los/las).',
    grammarRule: 'Never say "le lo" or "les la"! Whenever "le" or "les" comes before lo/la/los/las, it becomes "se": "Se lo doy" (I give it to him/her).',
    examples: [
      { es: '¿El menú? Se lo traigo ahora.', en: 'The menu? I bring it to you right now.' },
      { es: 'Se las envié ayer.', en: 'I sent them to them yesterday.' },
    ],
  },
  {
    stepNumber: 40,
    sector: 8,
    sectorName: 'World 8: Life in Review',
    title: 'Connected Everyday Mini-Notes',
    shortTag: 'A2 Short Messages',
    summary: 'Write short 2–3 sentence notes, invitations, directions, and weekend recaps.',
    grammarRule: 'Read all sentences together to keep person, tense, and object pronouns consistent from start to finish.',
    examples: [
      { es: '¡Hola! Ayer compré dos entradas. ¿Quieres ir conmigo el sábado?', en: 'Hi! Yesterday I bought two tickets. Do you want to go with me on Saturday?' },
    ],
  },
];

export const CAMPAIGN_LEVELS: LevelConfig[] = [
  // WORLD 1: WELCOME TO THE CAFÉ (Shifts 1–10)
  { levelNumber: 1, sector: 1, type: 'Vocab', title: 'Shift 01 · First Hellos', subtitle: 'Word Shift: Greetings & Polite Basics (8 words)', primaryStep: null, legacySteps: [], vocabFocusShift: 1, targetOrders: 6, baseSpawnIntervalMs: 7000 },
  { levelNumber: 2, sector: 1, type: 'Vocab', title: 'Shift 02 · Drinks on the Menu', subtitle: 'Word Shift: Coffee, Tea, Water & Bread (10 words)', primaryStep: null, legacySteps: [], vocabFocusShift: 2, targetOrders: 7, baseSpawnIntervalMs: 6800 },
  { levelNumber: 3, sector: 1, type: 'Grammar', title: 'Shift 03 · "The" in Spanish (el / la)', subtitle: 'Step 1: Gender & Definite Articles with Café Words', primaryStep: 1, legacySteps: [], vocabFocusShift: null, targetOrders: 8, baseSpawnIntervalMs: 6600 },
  { levelNumber: 4, sector: 1, type: 'Vocab', title: 'Shift 04 · Morning Snacks', subtitle: 'Word Shift: Soup, Cheese, Apple & Table (10 words)', primaryStep: null, legacySteps: [1], vocabFocusShift: 4, targetOrders: 8, baseSpawnIntervalMs: 6500 },
  { levelNumber: 5, sector: 1, type: 'Grammar', title: 'Shift 05 · "A" & Plurals', subtitle: 'Step 2: un, una, unos, unas & -s / -es', primaryStep: 2, legacySteps: [1], vocabFocusShift: null, targetOrders: 8, baseSpawnIntervalMs: 6400 },
  { levelNumber: 6, sector: 1, type: 'Vocab', title: 'Shift 06 · Describing Things', subtitle: 'Word Shift: Good, Hot, Cold, Sweet, Large (10 words)', primaryStep: null, legacySteps: [1, 2], vocabFocusShift: 6, targetOrders: 8, baseSpawnIntervalMs: 6300 },
  { levelNumber: 7, sector: 1, type: 'Grammar', title: 'Shift 07 · Matching Adjectives', subtitle: 'Step 3: Noun + Adjective Order & Endings', primaryStep: 3, legacySteps: [1, 2], vocabFocusShift: null, targetOrders: 9, baseSpawnIntervalMs: 6200 },
  { levelNumber: 8, sector: 1, type: 'Vocab', title: 'Shift 08 · Numbers 1–20 & Tableware', subtitle: 'Word Shift: Counting & Table Items', primaryStep: null, legacySteps: [2, 3], vocabFocusShift: 8, targetOrders: 9, baseSpawnIntervalMs: 6100 },
  { levelNumber: 9, sector: 1, type: 'Rush', title: 'Shift 09 · Week 1 Service Rush', subtitle: 'Review Rush: World 1 Words + Articles & Adjectives', primaryStep: null, legacySteps: [1, 2, 3], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5600 },
  { levelNumber: 10, sector: 1, type: 'Boss', title: 'Shift 10 · Café Grand Opening', subtitle: 'World 1 Boss: Polite Orders with y / con / sin', primaryStep: null, legacySteps: [1, 2, 3], vocabFocusShift: 10, targetOrders: 12, baseSpawnIntervalMs: 5400 },

  // WORLD 2: WHO & WHERE? (Shifts 11–20)
  { levelNumber: 11, sector: 2, type: 'Vocab', title: 'Shift 11 · Who’s at the Table?', subtitle: 'Word Shift: Subject Pronouns & People', primaryStep: 4, legacySteps: [], vocabFocusShift: 11, targetOrders: 8, baseSpawnIntervalMs: 6400 },
  { levelNumber: 12, sector: 2, type: 'Vocab', title: 'Shift 12 · Meet the Family', subtitle: 'Word Shift: Mother, Brother, Partner & Pets', primaryStep: null, legacySteps: [1, 4], vocabFocusShift: 12, targetOrders: 9, baseSpawnIntervalMs: 6200 },
  { levelNumber: 13, sector: 2, type: 'Grammar', title: 'Shift 13 · My, Your & Our', subtitle: 'Step 33: Possessives (mi, tu, su, nuestro)', primaryStep: 33, legacySteps: [2, 4], vocabFocusShift: 13, targetOrders: 9, baseSpawnIntervalMs: 6100 },
  { levelNumber: 14, sector: 2, type: 'Grammar', title: 'Shift 14 · Who We Are (Ser)', subtitle: 'Step 6: Ser for Jobs, Family & Origin', primaryStep: 6, legacySteps: [4, 33], vocabFocusShift: 14, targetOrders: 10, baseSpawnIntervalMs: 6000 },
  { levelNumber: 15, sector: 2, type: 'Vocab', title: 'Shift 15 · Around the House', subtitle: 'Word Shift: House, Apartment, Rooms & Keys', primaryStep: null, legacySteps: [1, 3], vocabFocusShift: 15, targetOrders: 9, baseSpawnIntervalMs: 6000 },
  { levelNumber: 16, sector: 2, type: 'Grammar', title: 'Shift 16 · Where & How (Estar)', subtitle: 'Step 7: Estar for Locations, Moods & States', primaryStep: 7, legacySteps: [6], vocabFocusShift: 16, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 17, sector: 2, type: 'Grammar', title: 'Shift 17 · Around Town (Hay)', subtitle: 'Step 8: Hay vs. Estar + Neighborhood Places', primaryStep: 8, legacySteps: [6, 7], vocabFocusShift: 17, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 18, sector: 2, type: 'Message', title: 'Shift 18 · Napkin Note: My Home', subtitle: 'Mini-Note #1: 2-Sentence Family & Home Intro', primaryStep: 40, legacySteps: [6, 7, 8], vocabFocusShift: null, targetOrders: 8, baseSpawnIntervalMs: 6200 },
  { levelNumber: 19, sector: 2, type: 'Rush', title: 'Shift 19 · Family Brunch Rush', subtitle: 'Review Rush: Ser vs. Estar vs. Hay + Family', primaryStep: null, legacySteps: [4, 6, 7, 8, 33], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5400 },
  { levelNumber: 20, sector: 2, type: 'Boss', title: 'Shift 20 · Neighborhood Host', subtitle: 'World 2 Boss: Worlds 1–2 Full Synthesis', primaryStep: null, legacySteps: [1, 2, 3, 4, 6, 7, 8, 33], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5200 },

  // WORLD 3: THE DAILY CLOCK (Shifts 21–30)
  { levelNumber: 21, sector: 3, type: 'Vocab', title: 'Shift 21 · Days & Time Words', subtitle: 'Word Shift: Monday–Sunday, Today & Tomorrow', primaryStep: null, legacySteps: [6, 7], vocabFocusShift: 21, targetOrders: 9, baseSpawnIntervalMs: 6200 },
  { levelNumber: 22, sector: 3, type: 'Vocab', title: 'Shift 22 · Telling Time & Months', subtitle: 'Word Shift: Clock Hours, Months & Parts of Day', primaryStep: null, legacySteps: [6], vocabFocusShift: 22, targetOrders: 9, baseSpawnIntervalMs: 6100 },
  { levelNumber: 23, sector: 3, type: 'Vocab', title: 'Shift 23 · Everyday Actions (-ar)', subtitle: 'Word Shift: Work, Study, Cook, Buy, Walk (11 verbs)', primaryStep: null, legacySteps: [8], vocabFocusShift: 23, targetOrders: 10, baseSpawnIntervalMs: 6000 },
  { levelNumber: 24, sector: 3, type: 'Grammar', title: 'Shift 24 · Present Tense (-ar)', subtitle: 'Step 9: Regular -ar Endings (-o, -as, -a...)', primaryStep: 9, legacySteps: [4, 33], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 25, sector: 3, type: 'Vocab', title: 'Shift 25 · Eating & Living (-er/-ir)', subtitle: 'Word Shift: Eat, Read, Live, Open, Write (10 verbs)', primaryStep: null, legacySteps: [9], vocabFocusShift: 25, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 26, sector: 3, type: 'Grammar', title: 'Shift 26 · Present Tense (-er / -ir)', subtitle: 'Step 10: Regular -er & -ir Endings', primaryStep: 10, legacySteps: [9], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5800 },
  { levelNumber: 27, sector: 3, type: 'Vocab', title: 'Shift 27 · Morning Routine', subtitle: 'Word Shift: Get Up, Always, Never & Early', primaryStep: null, legacySteps: [9, 10], vocabFocusShift: 27, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 28, sector: 3, type: 'Grammar', title: 'Shift 28 · Reflexives & "Have To"', subtitle: 'Steps 16 & 34: me/te/se + tener que / hay que', primaryStep: 16, legacySteps: [34, 9, 10], vocabFocusShift: 28, targetOrders: 11, baseSpawnIntervalMs: 5700 },
  { levelNumber: 29, sector: 3, type: 'Message', title: 'Shift 29 · Weekly Schedule Text', subtitle: 'Mini-Note #2: Daily Routine & Work Hours Note', primaryStep: 40, legacySteps: [9, 10, 16, 34], vocabFocusShift: null, targetOrders: 9, baseSpawnIntervalMs: 6000 },
  { levelNumber: 30, sector: 3, type: 'Boss', title: 'Shift 30 · Clockwork Service', subtitle: 'World 3 Boss: Days, Time, Verbs & Reflexives', primaryStep: null, legacySteps: [9, 10, 16, 34, 6, 7], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5200 },

  // WORLD 4: MARKET & STYLE (Shifts 31–40)
  { levelNumber: 31, sector: 4, type: 'Vocab', title: 'Shift 31 · Money & Prices', subtitle: 'Word Shift: Numbers 30–100, Euros, Card & Cash', primaryStep: null, legacySteps: [9, 10], vocabFocusShift: 31, targetOrders: 10, baseSpawnIntervalMs: 6000 },
  { levelNumber: 32, sector: 4, type: 'Vocab', title: 'Shift 32 · Clothes & Colors', subtitle: 'Word Shift: Shirt, Jacket, Shoes, Size & Colors', primaryStep: null, legacySteps: [3], vocabFocusShift: 32, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 33, sector: 4, type: 'Grammar', title: 'Shift 33 · Wanting & Preferring (e→ie)', subtitle: 'Step 11: querer, pensar, preferir, cerrar', primaryStep: 11, legacySteps: [9, 10], vocabFocusShift: 33, targetOrders: 11, baseSpawnIntervalMs: 5800 },
  { levelNumber: 34, sector: 4, type: 'Grammar', title: 'Shift 34 · Can, Return & Try (o→ue)', subtitle: 'Step 12: poder, volver, dormir, probar', primaryStep: 12, legacySteps: [11], vocabFocusShift: 34, targetOrders: 11, baseSpawnIntervalMs: 5700 },
  { levelNumber: 35, sector: 4, type: 'Grammar', title: 'Shift 35 · Pointing & Contractions', subtitle: 'Steps 5 & 17: al, del & este / ese / aquel', primaryStep: 17, legacySteps: [5, 11], vocabFocusShift: 35, targetOrders: 11, baseSpawnIntervalMs: 5700 },
  { levelNumber: 36, sector: 4, type: 'Grammar', title: 'Shift 36 · Likes & Loves (Gustar)', subtitle: 'Steps 14 & 15: gusta/gustan & encanta/encantan', primaryStep: 14, legacySteps: [15, 17], vocabFocusShift: 36, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 37, sector: 4, type: 'Grammar', title: 'Shift 37 · Better, Worse & More', subtitle: 'Step 18: Comparatives (más... que, tan... como, mejor)', primaryStep: 18, legacySteps: [3, 14], vocabFocusShift: 37, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 38, sector: 4, type: 'Grammar', title: 'Shift 38 · Por vs. Para', subtitle: 'Step 35: Gifts (para) vs. Prices & Reasons (por)', primaryStep: 35, legacySteps: [5, 11, 18], vocabFocusShift: 38, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 39, sector: 4, type: 'Message', title: 'Shift 39 · Gift & Receipt Note', subtitle: 'Mini-Note #3: Buying a Gift & Asking About Size', primaryStep: 40, legacySteps: [11, 12, 14, 35], vocabFocusShift: null, targetOrders: 9, baseSpawnIntervalMs: 5900 },
  { levelNumber: 40, sector: 4, type: 'Boss', title: 'Shift 40 · Market Square Boss', subtitle: 'World 4 Boss: Shopping, Gustar, Comparisons & Stem-Changers', primaryStep: null, legacySteps: [5, 11, 12, 14, 15, 17, 18, 35], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 5100 },

  // WORLD 5: OUT & ABOUT (Shifts 41–50)
  { levelNumber: 41, sector: 5, type: 'Vocab', title: 'Shift 41 · Getting Around Town', subtitle: 'Word Shift: Train, Bus, Subway, Ticket & Suitcase', primaryStep: null, legacySteps: [5, 11], vocabFocusShift: 41, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 42, sector: 5, type: 'Vocab', title: 'Shift 42 · Left, Right & Landmarks', subtitle: 'Word Shift: Directions, Museum, Hotel & Map', primaryStep: null, legacySteps: [7, 8], vocabFocusShift: 42, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 43, sector: 5, type: 'Vocab', title: 'Shift 43 · Weather & Seasons', subtitle: 'Word Shift: Sun, Rain, Snow & Four Seasons', primaryStep: null, legacySteps: [8], vocabFocusShift: 43, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 44, sector: 5, type: 'Grammar', title: 'Shift 44 · Essential Irregulars', subtitle: 'Step 13: ir, venir, salir, hacer, poner, tener, decir, ver', primaryStep: 13, legacySteps: [5, 11, 12], vocabFocusShift: 44, targetOrders: 12, baseSpawnIntervalMs: 5600 },
  { levelNumber: 45, sector: 5, type: 'Grammar', title: 'Shift 45 · Polite Commands', subtitle: 'Step 36: Directions & Polite Requests (gira, sigue, pase)', primaryStep: 36, legacySteps: [13], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 46, sector: 5, type: 'Grammar', title: 'Shift 46 · Happening Right Now', subtitle: 'Step 22: Present Continuous (estar + -ando/-iendo)', primaryStep: 22, legacySteps: [7, 13], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 47, sector: 5, type: 'Grammar', title: 'Shift 47 · Weekend & Trip Plans', subtitle: 'Step 23: Immediate Future (ir a + infinitive)', primaryStep: 23, legacySteps: [13, 22], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 48, sector: 5, type: 'Message', title: 'Shift 48 · Travel & Weather Text', subtitle: 'Mini-Note #4: Directions to the Station + Forecast', primaryStep: 40, legacySteps: [13, 23, 36], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 49, sector: 5, type: 'Rush', title: 'Shift 49 · Train Station Rush', subtitle: 'Review Rush: Directions, Weather, Commands & Ir a', primaryStep: null, legacySteps: [13, 22, 23, 36], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5100 },
  { levelNumber: 50, sector: 5, type: 'Boss', title: 'Shift 50 · City Explorer Boss', subtitle: 'World 5 Boss: Navigating Town, Plans & Irregulars', primaryStep: null, legacySteps: [5, 13, 22, 23, 36], vocabFocusShift: null, targetOrders: 15, baseSpawnIntervalMs: 5000 },

  // WORLD 6: WORK, STUDY & SOCIAL PLANS (Shifts 51–60)
  { levelNumber: 51, sector: 6, type: 'Vocab', title: 'Shift 51 · Office & School', subtitle: 'Word Shift: Meeting, Email, Exam, Homework & Schedule', primaryStep: null, legacySteps: [9, 10, 34], vocabFocusShift: 51, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 52, sector: 6, type: 'Vocab', title: 'Shift 52 · Hobbies & Free Time', subtitle: 'Word Shift: Cinema, Music, Sports, Party & Travel', primaryStep: null, legacySteps: [14, 23], vocabFocusShift: 52, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 53, sector: 6, type: 'Grammar', title: 'Shift 53 · Saber vs. Conocer', subtitle: 'Step 37: Facts & Skills (saber) vs. People & Places (conocer)', primaryStep: 37, legacySteps: [13], vocabFocusShift: 53, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 54, sector: 6, type: 'Grammar', title: 'Shift 54 · Something, Nothing & Nobody', subtitle: 'Step 38: algo, nada, alguien, nadie, también, tampoco', primaryStep: 38, legacySteps: [11, 37], vocabFocusShift: 54, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 55, sector: 6, type: 'Grammar', title: 'Shift 55 · "It" & "Them" (DOP)', subtitle: 'Step 19: Direct Object Pronouns (lo, la, los, las)', primaryStep: 19, legacySteps: [9, 10, 13], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 56, sector: 6, type: 'Grammar', title: 'Shift 56 · "To Him / To Us" (IOP)', subtitle: 'Step 20: Indirect Object Pronouns (me, te, le, nos, les)', primaryStep: 20, legacySteps: [14, 19], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 57, sector: 6, type: 'Grammar', title: 'Shift 57 · Attaching Pronouns', subtitle: 'Step 21: Attach Pronouns to Infinitives (comprarlo)', primaryStep: 21, legacySteps: [19, 20, 23], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5400 },
  { levelNumber: 58, sector: 6, type: 'Message', title: 'Shift 58 · Party & Coffee Invite', subtitle: 'Mini-Note #5: Inviting a Friend & Setting Plans', primaryStep: 40, legacySteps: [19, 20, 21, 23], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5700 },
  { levelNumber: 59, sector: 6, type: 'Rush', title: 'Shift 59 · Friday After-Work Rush', subtitle: 'Review Rush: Pronouns, Saber/Conocer & Indefinites', primaryStep: null, legacySteps: [19, 20, 21, 37, 38], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 5000 },
  { levelNumber: 60, sector: 6, type: 'Boss', title: 'Shift 60 · Social Planner Boss', subtitle: 'World 6 Boss: Office, Hobbies, Pronouns & Invitations', primaryStep: null, legacySteps: [19, 20, 21, 23, 37, 38], vocabFocusShift: null, targetOrders: 15, baseSpawnIntervalMs: 4900 },

  // WORLD 7: WEEKEND STORIES & HEALTH (Shifts 61–70)
  { levelNumber: 61, sector: 7, type: 'Vocab', title: 'Shift 61 · Health & Body', subtitle: 'Word Shift: Head, Stomach, Fever, Pharmacy & Pain', primaryStep: 15, legacySteps: [7], vocabFocusShift: 61, targetOrders: 10, baseSpawnIntervalMs: 5700 },
  { levelNumber: 62, sector: 7, type: 'Vocab', title: 'Shift 62 · Past Markers & Feelings', subtitle: 'Word Shift: Last Night, Happy, Worried & Rest', primaryStep: null, legacySteps: [7, 15], vocabFocusShift: 62, targetOrders: 10, baseSpawnIntervalMs: 5700 },
  { levelNumber: 63, sector: 7, type: 'Grammar', title: 'Shift 63 · Yesterday’s Actions (-ar)', subtitle: 'Step 24: Regular -ar Preterite (-é, -aste, -ó...)', primaryStep: 24, legacySteps: [9, 19], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 64, sector: 7, type: 'Grammar', title: 'Shift 64 · Yesterday’s Actions (-er/-ir)', subtitle: 'Step 25: Regular -er & -ir Preterite (-í, -iste, -ió...)', primaryStep: 25, legacySteps: [10, 24], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 65, sector: 7, type: 'Grammar', title: 'Shift 65 · Big Past Irregulars', subtitle: 'Step 26: fui, tuve, estuve, hice, pude, puse, vine, dije', primaryStep: 26, legacySteps: [24, 25], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5400 },
  { levelNumber: 66, sector: 7, type: 'Grammar', title: 'Shift 66 · "Have Done" (Present Perfect)', subtitle: 'Step 27: he, has, ha + -ado / -ido (ya / todavía)', primaryStep: 27, legacySteps: [24, 25, 26], vocabFocusShift: 66, targetOrders: 12, baseSpawnIntervalMs: 5400 },
  { levelNumber: 67, sector: 7, type: 'Grammar', title: 'Shift 67 · Broken & Written (Participles)', subtitle: 'Step 28: Irregular Participles (hecho, visto, puesto, abierto)', primaryStep: 28, legacySteps: [26, 27], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 68, sector: 7, type: 'Message', title: 'Shift 68 · Weekend Recap & Sick Note', subtitle: 'Mini-Note #6: Explaining Yesterday & Feeling Unwell', primaryStep: 40, legacySteps: [24, 25, 26, 27], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5600 },
  { levelNumber: 69, sector: 7, type: 'Rush', title: 'Shift 69 · Monday Catch-Up Rush', subtitle: 'Review Rush: Preterite vs. Present Perfect + Health', primaryStep: null, legacySteps: [24, 25, 26, 27, 28], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 4900 },
  { levelNumber: 70, sector: 7, type: 'Boss', title: 'Shift 70 · Storyteller’s Table', subtitle: 'World 7 Boss: Past Stories, Health & Recent Events', primaryStep: null, legacySteps: [15, 24, 25, 26, 27, 28], vocabFocusShift: null, targetOrders: 16, baseSpawnIntervalMs: 4800 },

  // WORLD 8: LIFE IN REVIEW (Shifts 71–80)
  { levelNumber: 71, sector: 8, type: 'Vocab', title: 'Shift 71 · Memories & Milestones', subtitle: 'Word Shift: Childhood, Neighborhood, Birthday & Gift', primaryStep: null, legacySteps: [24, 26], vocabFocusShift: 71, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 72, sector: 8, type: 'Grammar', title: 'Shift 72 · Used To & Background', subtitle: 'Step 29: Imperfect Tense (-aba, -ía, era, iba, veía)', primaryStep: 29, legacySteps: [6, 7], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5400 },
  { levelNumber: 73, sector: 8, type: 'Grammar', title: 'Shift 73 · Scene vs. Sudden Event', subtitle: 'Step 30: Preterite vs. Imperfect Contrast', primaryStep: 30, legacySteps: [24, 25, 26, 29], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 74, sector: 8, type: 'Vocab', title: 'Shift 74 · Linking Your Ideas', subtitle: 'Word Shift: porque, por eso, sin embargo, además, aunque', primaryStep: null, legacySteps: [29, 30], vocabFocusShift: 74, targetOrders: 11, baseSpawnIntervalMs: 5400 },
  { levelNumber: 75, sector: 8, type: 'Grammar', title: 'Shift 75 · Complex Sentences', subtitle: 'Step 31: Discourse Connectors in Action', primaryStep: 31, legacySteps: [29, 30], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 76, sector: 8, type: 'Grammar', title: 'Shift 76 · Double Pronouns (se lo/la)', subtitle: 'Step 39: Combine IOP + DOP cleanly (se lo / se las)', primaryStep: 39, legacySteps: [19, 20, 26], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 77, sector: 8, type: 'Message', title: 'Shift 77 · Problem & Solution Note', subtitle: 'Mini-Note #7: Explaining an Issue & Asking for Help', primaryStep: 40, legacySteps: [30, 31, 35, 39], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5600 },
  { levelNumber: 78, sector: 8, type: 'Message', title: 'Shift 78 · Postcard & Weekend Email', subtitle: 'Mini-Note #8: Mixing Past Story, Present & Future Plans', primaryStep: 32, legacySteps: [23, 30, 31, 40], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5500 },
  { levelNumber: 79, sector: 8, type: 'Rush', title: 'Shift 79 · All-City Rush Hour', subtitle: 'Final Rush: All 8 Worlds & Everyday A2 Topics', primaryStep: null, legacySteps: [6, 7, 11, 13, 19, 23, 26, 29, 30, 31, 35, 39], vocabFocusShift: null, targetOrders: 15, baseSpawnIntervalMs: 4800 },
  { levelNumber: 80, sector: 8, type: 'Boss', title: 'Shift 80 · CEFR A2 Graduation', subtitle: 'Grand Finale: All 40 Steps & 9 Everyday Domains', primaryStep: null, legacySteps: Array.from({ length: 40 }, (_, i) => i + 1), vocabFocusShift: null, targetOrders: 18, baseSpawnIntervalMs: 4700 },
];

export interface DifficultyProfile {
  difficulty: StarDifficulty;
  label: string;
  description: string;
  targetOrders: number;
  targetWeight: number;
  estimatedMinGuests: number;
  estimatedMaxGuests: number;
  goalScore: number;
  expertScore: number;
  spawnIntervalMs: number;
  heartLossSeconds: number;
}

/**
 * Hidden 1★ weight budget scaling cleanly from 18-24 in World 1 up to 36-50 in late Worlds/Bosses.
 */
export function getBaseShiftWeight(level: LevelConfig): number {
  const n = level.levelNumber;
  const worldProgress = (n - 1) / 79; // 0..1
  let base = Math.round(18 + worldProgress * 22); // 18..40 across shifts 1..80

  if (level.type === 'Message') {
    base = Math.max(base, 22 + Math.round(worldProgress * 16));
  } else if (level.type === 'Rush') {
    base += 5;
  } else if (level.type === 'Boss') {
    base += 8;
  }

  return Math.max(18, Math.min(50, base));
}

/**
 * Computes playable, balanced pacing for 1★ (Relaxed), 2★ (Busy), and 3★ (Peak Rush).
 */
export function getDifficultyProfile(
  level: LevelConfig,
  difficulty: StarDifficulty
): DifficultyProfile {
  const isMessageHeavy = level.type === 'Message';
  const baseWeight = getBaseShiftWeight(level);
  const weightMultiplier = difficulty === 1 ? 1 : difficulty === 2 ? 1.35 : 1.7;
  const targetWeight = Math.round(baseWeight * weightMultiplier);

  // Average weight per table-question is ~2.1 - 2.6 depending on 1-word (30%), sentence (3), note (5)
  const avgDivisor = isMessageHeavy ? 2.55 : 2.2;
  const approxTables = Math.max(5, Math.round(targetWeight / avgDivisor));
  const estimatedMinGuests = Math.max(4, Math.floor(approxTables * 0.85));
  const estimatedMaxGuests = Math.max(estimatedMinGuests + 2, Math.ceil(approxTables * 1.18));

  const goalScore = Math.round(approxTables * 260);
  const expertScore = Math.round(approxTables * 430);

  if (difficulty === 1) {
    return {
      difficulty: 1,
      label: '1★ Relaxed',
      description: 'Comfortable pace · Ideal for new words',
      targetOrders: approxTables,
      targetWeight,
      estimatedMinGuests,
      estimatedMaxGuests,
      goalScore,
      expertScore,
      spawnIntervalMs: level.baseSpawnIntervalMs,
      heartLossSeconds: isMessageHeavy ? 22 : 18,
    };
  }
  if (difficulty === 2) {
    return {
      difficulty: 2,
      label: '2★ Busy',
      description: 'More tables · Brisk café rhythm',
      targetOrders: approxTables,
      targetWeight,
      estimatedMinGuests,
      estimatedMaxGuests,
      goalScore,
      expertScore,
      spawnIntervalMs: Math.max(4300, Math.round(level.baseSpawnIntervalMs * 0.86)),
      heartLossSeconds: isMessageHeavy ? 19 : 15,
    };
  }
  return {
    difficulty: 3,
    label: '3★ Peak Rush',
    description: 'Full house · Fast service challenge',
    targetOrders: approxTables,
    targetWeight,
    estimatedMinGuests,
    estimatedMaxGuests,
    goalScore,
    expertScore,
    spawnIntervalMs: Math.max(3800, Math.round(level.baseSpawnIntervalMs * 0.76)),
    heartLossSeconds: isMessageHeavy ? 16 : 12,
  };
}
