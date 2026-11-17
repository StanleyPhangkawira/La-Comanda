import { StepDefinition, LevelConfig, WorldConfig, StarDifficulty } from '../types/game';
import { getDifficultySpawnIntervalMs } from '../engine/spawnPacing';

export const WORLDS: WorldConfig[] = [
  {
    worldNumber: 1,
    title: 'World 1: Opening Day at the Café',
    subtitle: 'True Zero Start · Greetings, Drinks, Numbers 1–20 & Hay',
    domainFocus: 'Greetings, Café, Numbers 1–20 & Tener Idioms',
    requiredTotalStars: 0,
  },
  {
    worldNumber: 2,
    title: 'World 2: Who, Where & Asking Questions',
    subtitle: 'Family, Staff, Neighborhood, Ser/Estar & Question Words',
    domainFocus: 'People, Home, Ser/Estar & Interrogatives',
    requiredTotalStars: 18, // 60% of World 1 (30★)
  },
  {
    worldNumber: 3,
    title: 'World 3: The Daily Clock & Action Verbs',
    subtitle: 'Days, Months, Clock Time, Regular Verbs & Obligations',
    domainFocus: 'Calendar, Clock Time & Present Verbs',
    requiredTotalStars: 36, // 60% of Worlds 1–2 (60★)
  },
  {
    worldNumber: 4,
    title: 'World 4: Out & About in the City',
    subtitle: 'Transit, Weather, Irregulars, Ir a, Continuous & Commands',
    domainFocus: 'Travel, Weather, Irregulars & Directions',
    requiredTotalStars: 54,
  },
  {
    worldNumber: 5,
    title: 'World 5: Market, Money & Style',
    subtitle: 'Numbers 0–9,999, Prices, Clothes, Stem-Changers & Contrast',
    domainFocus: 'Money, Numbers, Clothes & Comparisons',
    requiredTotalStars: 72,
  },
  {
    worldNumber: 6,
    title: 'World 6: Likes, Routine & Health',
    subtitle: 'Hobbies, Gustar/Doler, Health, Reflexives & Prepositions',
    domainFocus: 'Hobbies, Health, Routine & Prepositions',
    requiredTotalStars: 90,
  },
  {
    worldNumber: 7,
    title: 'World 7: Work, Study & Object Pronouns',
    subtitle: 'Office, Saber/Conocer, Por/Para & Object Pronouns',
    domainFocus: 'Work, School, Indefinites & Pronouns',
    requiredTotalStars: 108,
  },
  {
    worldNumber: 8,
    title: 'World 8: Yesterday’s Stories',
    subtitle: 'Regular & Irregular Preterite, Sandals & Present Perfect',
    domainFocus: 'Past Events, Milestones & Participles',
    requiredTotalStars: 126,
  },
  {
    worldNumber: 9,
    title: 'World 9: Memories & Storytelling',
    subtitle: 'Imperfect, Preterite vs. Imperfect, Connectors & e→i / u→ue',
    domainFocus: 'Memories, Storytelling & Connectors',
    requiredTotalStars: 144,
  },
  {
    worldNumber: 10,
    title: 'World 10: Future Dreams & Polite Service',
    subtitle: 'Simple Future, Polite Conditional, Muy/Mucho & Superlatives',
    domainFocus: 'Future Plans, Polite Requests & Nuance',
    requiredTotalStars: 162,
  },
  {
    worldNumber: 11,
    title: 'World 11: Pro Pronouns, Commands & Clauses',
    subtitle: 'Double Pronouns, Negative Commands, Periphrases & Cohesion',
    domainFocus: 'Double Pronouns, Commands & Clauses',
    requiredTotalStars: 180,
  },
  {
    worldNumber: 12,
    title: 'World 12: Connected A2 Mastery & Graduation',
    subtitle: 'Full Multi-Tense Capstone Gauntlet & CEFR A2 Graduation',
    domainFocus: 'Full CEFR A2 Synthesis & Graduation',
    requiredTotalStars: 198,
  },
];

export const CURRICULUM_STEPS: StepDefinition[] = [
  {
    stepNumber: 1,
    sector: 1,
    sectorName: 'World 1: Opening Day at the Café',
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
    sectorName: 'World 1: Opening Day at the Café',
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
    sectorName: 'World 1: Opening Day at the Café',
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
    sectorName: 'World 2: Who, Where & Asking Questions',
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
    sectorName: 'World 4: Out & About in the City',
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
    sectorName: 'World 2: Who, Where & Asking Questions',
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
    sectorName: 'World 2: Who, Where & Asking Questions',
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
    sector: 1,
    sectorName: 'World 1: Opening Day at the Café',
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
    sectorName: 'World 3: The Daily Clock & Action Verbs',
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
    sectorName: 'World 3: The Daily Clock & Action Verbs',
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
    sector: 5,
    sectorName: 'World 5: Market, Money & Style',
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
    sector: 5,
    sectorName: 'World 5: Market, Money & Style',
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
    sector: 4,
    sectorName: 'World 4: Out & About in the City',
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
    sector: 6,
    sectorName: 'World 6: Likes, Routine & Health',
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
    sector: 6,
    sectorName: 'World 6: Likes, Routine & Health',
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
    sector: 6,
    sectorName: 'World 6: Likes, Routine & Health',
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
    sector: 5,
    sectorName: 'World 5: Market, Money & Style',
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
    sector: 5,
    sectorName: 'World 5: Market, Money & Style',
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
    sector: 7,
    sectorName: 'World 7: Work, Study & Object Pronouns',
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
    sector: 7,
    sectorName: 'World 7: Work, Study & Object Pronouns',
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
    sector: 7,
    sectorName: 'World 7: Work, Study & Object Pronouns',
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
    sector: 4,
    sectorName: 'World 4: Out & About in the City',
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
    sector: 4,
    sectorName: 'World 4: Out & About in the City',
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
    sector: 8,
    sectorName: 'World 8: Yesterday’s Stories',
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
    sector: 8,
    sectorName: 'World 8: Yesterday’s Stories',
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
    sector: 8,
    sectorName: 'World 8: Yesterday’s Stories',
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
    sector: 8,
    sectorName: 'World 8: Yesterday’s Stories',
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
    sector: 8,
    sectorName: 'World 8: Yesterday’s Stories',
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
    sector: 9,
    sectorName: 'World 9: Memories & Storytelling',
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
    sector: 9,
    sectorName: 'World 9: Memories & Storytelling',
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
    sector: 9,
    sectorName: 'World 9: Memories & Storytelling',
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
    sector: 11,
    sectorName: 'World 11: Pro Pronouns, Commands & Clauses',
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
    sectorName: 'World 2: Who, Where & Asking Questions',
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
    sectorName: 'World 3: The Daily Clock & Action Verbs',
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
    sector: 7,
    sectorName: 'World 7: Work, Study & Object Pronouns',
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
    sector: 4,
    sectorName: 'World 4: Out & About in the City',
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
    sector: 7,
    sectorName: 'World 7: Work, Study & Object Pronouns',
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
    sector: 7,
    sectorName: 'World 7: Work, Study & Object Pronouns',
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
    sector: 11,
    sectorName: 'World 11: Pro Pronouns, Commands & Clauses',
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
    sector: 2,
    sectorName: 'World 2: Who, Where & Asking Questions',
    title: 'Connected Everyday Mini-Notes',
    shortTag: 'A2 Short Messages',
    summary: 'Write short 2–3 sentence notes, invitations, directions, and weekend recaps.',
    grammarRule: 'Read all sentences together to keep person, tense, and object pronouns consistent from start to finish.',
    examples: [
      { es: '¡Hola! Ayer compré dos entradas. ¿Quieres ir conmigo el sábado?', en: 'Hi! Yesterday I bought two tickets. Do you want to go with me on Saturday?' },
    ],
  },
  // CEFR A2 Expansion Steps (41–52)
  {
    stepNumber: 41,
    sector: 5,
    sectorName: 'World 5: Market, Money & Style',
    title: 'Full Numbers (0–9,999) & Ordinals',
    shortTag: '0–9,999 / 1º–10º',
    summary: 'Form Spanish numbers from 0 to 9,999 and match ordinal numbers 1º–10º in gender and number.',
    grammarRule: 'Use "y" only between tens and units (31 = treinta y uno), never after hundreds (105 = ciento cinco). Ordinals (primero..décimo) drop -o before masc. sg. nouns (primer piso).',
    examples: [
      { es: 'treinta y cinco / doscientos cuarenta', en: 'thirty-five / two hundred forty' },
      { es: 'el primer piso / la segunda calle', en: 'the first floor / the second street' },
    ],
  },
  {
    stepNumber: 42,
    sector: 3,
    sectorName: 'World 3: The Daily Clock & Action Verbs',
    title: 'Clock Time & Calendar Dates',
    shortTag: 'Son las... / el 15 de...',
    summary: 'Tell exact clock times with y cuarto, y media, menos cuarto, en punto, and full calendar dates.',
    grammarRule: 'Use "Es la una" for 1:xx and "Son las..." for 2:00–12:00. Subtract minutes to the next hour with "menos" (Son las cuatro menos cuarto = 3:45). Dates use "el [number] de [month]".',
    examples: [
      { es: 'Son las tres y cuarto. / Son las cinco menos cuarto.', en: 'It is 3:15. / It is 4:45.' },
      { es: 'Hoy es el catorce de abril.', en: 'Today is April 14th.' },
    ],
  },
  {
    stepNumber: 43,
    sector: 2,
    sectorName: 'World 2: Who, Where & Asking Questions',
    title: 'Interrogatives & Tilde Contrast',
    shortTag: 'qué, quién, dónde...',
    summary: 'Ask all essential questions (qué, quién, dónde, adónde, de dónde, cuándo, cuánto, cuál, cómo, por qué).',
    grammarRule: 'Question words ALWAYS carry a written accent mark (qué, cómo, dónde, cuándo, por qué) even in indirect questions; linking words (que, como, donde, porque) do not.',
    examples: [
      { es: '¿Adónde vas? / ¿De dónde eres?', en: 'Where are you going? / Where are you from?' },
      { es: '¿Por qué estudias? Porque me gusta.', en: 'Why do you study? Because I like it.' },
    ],
  },
  {
    stepNumber: 44,
    sector: 1,
    sectorName: 'World 1: Opening Day at the Café',
    title: 'Tener Idioms & Age',
    shortTag: 'tener hambre/sed/años',
    summary: 'Use "tener" (not ser/estar) for hunger, thirst, heat, cold, sleepiness, fear, hurry, luck, and age.',
    grammarRule: 'Spanish says "I have hunger/cold/years": Tengo hambre, Tiene frío, Tenemos prisa, ¿Cuántos años tienes? Tengo veinte años.',
    examples: [
      { es: 'Tengo mucha hambre y sed.', en: 'I am very hungry and thirsty.' },
      { es: 'Ella tiene prisa, pero tiene razón.', en: 'She is in a hurry, but she is right.' },
    ],
  },
  {
    stepNumber: 45,
    sector: 6,
    sectorName: 'World 6: Likes, Routine & Health',
    title: 'Spatial & Time Prepositions',
    shortTag: 'debajo de, desde, hasta',
    summary: 'Locate objects (sobre, debajo de, delante de, detrás de, entre, al lado de, enfrente de) and frame time.',
    grammarRule: 'Compound prepositions keep "de" (+ el -> del): debajo de la mesa, delante del banco. Use desde (since/from), hasta (until), durante (during), antes de, después de.',
    examples: [
      { es: 'El gato está debajo de la silla.', en: 'The cat is under the chair.' },
      { es: 'Trabajo desde las nueve hasta las cinco.', en: 'I work from nine until five.' },
    ],
  },
  {
    stepNumber: 46,
    sector: 9,
    sectorName: 'World 9: Memories & Storytelling',
    title: 'Stem-Changing Verbs (e → i & u → ue)',
    shortTag: 'pedir, servir, jugar',
    summary: 'Conjugate e → i boot verbs (pedir, servir, repetir, seguir, elegir, vestirse) and u → ue (jugar).',
    grammarRule: 'In present tense, e → i (pido, pides, pide, pedimos, pedís, piden) and u → ue (juego, juegas, juega, jugamos, jugáis, juegan). Nosotros & vosotros keep the infinitive vowel.',
    examples: [
      { es: 'Yo pido la sopa; ellos piden café.', en: 'I order soup; they order coffee.' },
      { es: 'Nosotros jugamos al fútbol el domingo.', en: 'We play soccer on Sunday.' },
    ],
  },
  {
    stepNumber: 47,
    sector: 8,
    sectorName: 'World 8: Yesterday’s Stories',
    title: 'Preterite Spelling & Sandal Irregulars',
    shortTag: '-qué/-gué/-cé & i→y',
    summary: 'Master -car/-gar/-zar yo spelling changes, i → y (leyó, oyó, creyó), and 3rd-person sandal stem shifts.',
    grammarRule: '-car -> -qué (busqué), -gar -> -gué (llegué), -zar -> -cé (empecé) in yo preterite only. Sandal verbs (pedir/preferir/dormir) shift e→i or o→u only in 3rd sg./pl. (pidió/pidieron, durmió/durmieron).',
    examples: [
      { es: 'Ayer busqué las llaves y llegué tarde.', en: 'Yesterday I looked for the keys and arrived late.' },
      { es: 'Él pidió un té y ella leyó el menú.', en: 'He ordered a tea and she read the menu.' },
    ],
  },
  {
    stepNumber: 48,
    sector: 10,
    sectorName: 'World 10: Future Dreams & Polite Service',
    title: 'Simple Future Tense',
    shortTag: '-é, -ás, -á, -emos...',
    summary: 'Form the Simple Future by adding -é, -ás, -á, -emos, -éis, -án to the infinitive or irregular stem.',
    grammarRule: 'Attach endings directly to the full infinitive (hablaré, comerás, vivirá). Key irregular stems: tendr-, podr-, har-, pondr-, saldr-, vendr-, dir-.',
    examples: [
      { es: 'Mañana viajaré a Madrid.', en: 'Tomorrow I will travel to Madrid.' },
      { es: 'Tendremos más tiempo el sábado.', en: 'We will have more time on Saturday.' },
    ],
  },
  {
    stepNumber: 49,
    sector: 10,
    sectorName: 'World 10: Future Dreams & Polite Service',
    title: 'Polite Conditional & Wishes',
    shortTag: '-ía, me gustaría, podría',
    summary: 'Make polite requests and express hypothetical wishes using the Conditional (-ía, -ías, -ía, -íamos, -ían).',
    grammarRule: 'Use the exact same stems as the Simple Future, plus -ía endings. "Me gustaría..." (I would like) and "¿Podría...?" (Could you...?) make café requests warmly polite.',
    examples: [
      { es: 'Me gustaría una mesa junto a la ventana.', en: 'I would like a table by the window.' },
      { es: '¿Podrías ayudarme con la maleta?', en: 'Could you help me with the suitcase?' },
    ],
  },
  {
    stepNumber: 50,
    sector: 11,
    sectorName: 'World 11: Pro Pronouns, Commands & Clauses',
    title: 'Negative Commands & Pronouns',
    shortTag: 'No hables / No lo hagas',
    summary: 'Form negative tú commands by swapping the vowel (-ar -> -es, -er/-ir -> -as) and placing pronouns BEFORE the verb.',
    grammarRule: 'Formula: No + [pronoun] + [opposite-vowel verb]. Examples: No hables, No comas, No lo compres, No te preocupes.',
    examples: [
      { es: 'No olvides el pasaporte.', en: 'Do not forget the passport.' },
      { es: 'No lo compres todavía.', en: 'Do not buy it yet.' },
    ],
  },
  {
    stepNumber: 51,
    sector: 10,
    sectorName: 'World 10: Future Dreams & Polite Service',
    title: 'Muy vs. Mucho & Stressed Possessives',
    shortTag: 'muy/mucho, mío, contigo',
    summary: 'Contrast invariable "muy" + adj./adv. with "mucho/a/os/as" + noun, plus mío/tuyo/suyo and conmigo/contigo.',
    grammarRule: 'Use "muy" before adjectives/adverbs (muy rico), and "mucho/a/os/as" with nouns or after verbs (mucho trabajo, duermo mucho). Always say conmigo / contigo (never "con mí").',
    examples: [
      { es: 'Hace mucho frío, pero el café está muy caliente.', en: 'It is very cold, but the coffee is very hot.' },
      { es: '¿Vienes conmigo? Ese libro es mío.', en: 'Are you coming with me? That book is mine.' },
    ],
  },
  {
    stepNumber: 52,
    sector: 11,
    sectorName: 'World 11: Pro Pronouns, Commands & Clauses',
    title: 'Periphrases & Relative Pronouns',
    shortTag: 'acabar de, volver a, que',
    summary: 'Connect ideas with verbal periphrases (acabar de, volver a, empezar a, dejar de) and relative clauses (que, donde, quien).',
    grammarRule: '"Acabar de + inf." = just did something. "Volver a + inf." = do again. Use "que" for things/people, "donde" for places, and "quien/quienes" after prepositions for people.',
    examples: [
      { es: 'Acabo de llegar a la estación donde nos vimos.', en: 'I just arrived at the station where we met.' },
      { es: 'La persona con quien hablé volvió a llamar.', en: 'The person with whom I spoke called again.' },
    ],
  },
];

export const CAMPAIGN_LEVELS: LevelConfig[] = [
  // WORLD 1: OPENING DAY AT THE CAFÉ (Shifts 1–10)
  { levelNumber: 1, sector: 1, type: 'Vocab', title: 'Shift 01 · First Hellos & Drinks', subtitle: 'Word Shift: Greetings, Coffee, Tea, Water, Bread + querer & tener', primaryStep: null, legacySteps: [], vocabFocusShift: 1, targetOrders: 6, baseSpawnIntervalMs: 7800 },
  { levelNumber: 2, sector: 1, type: 'Grammar', title: 'Shift 02 · "The" on the Menu', subtitle: 'Step 1: Gender & Definite Articles (el / la)', primaryStep: 1, legacySteps: [], vocabFocusShift: null, targetOrders: 7, baseSpawnIntervalMs: 7400 },
  { levelNumber: 3, sector: 1, type: 'Vocab', title: 'Shift 03 · Morning Bakery & Counts', subtitle: 'Word Shift: Soup, Cheese, Apple, Table, Numbers 1–20 & Tableware', primaryStep: null, legacySteps: [1], vocabFocusShift: 3, targetOrders: 8, baseSpawnIntervalMs: 7100 },
  { levelNumber: 4, sector: 1, type: 'Grammar', title: 'Shift 04 · "A" & Plurals', subtitle: 'Step 2: un, una, unos, unas & -s / -es', primaryStep: 2, legacySteps: [1], vocabFocusShift: null, targetOrders: 8, baseSpawnIntervalMs: 6900 },
  { levelNumber: 5, sector: 1, type: 'Grammar', title: 'Shift 05 · What’s Available? (Hay)', subtitle: 'Step 8: Existence with hay ("there is / there are")', primaryStep: 8, legacySteps: [1, 2], vocabFocusShift: 5, targetOrders: 8, baseSpawnIntervalMs: 6700 },
  { levelNumber: 6, sector: 1, type: 'Vocab', title: 'Shift 06 · Hot, Cold & Sweet', subtitle: 'Word Shift: Good, Hot, Cold, Sweet, Large & Café Adjectives', primaryStep: null, legacySteps: [1, 2, 8], vocabFocusShift: 6, targetOrders: 8, baseSpawnIntervalMs: 6500 },
  { levelNumber: 7, sector: 1, type: 'Grammar', title: 'Shift 07 · Matching Adjectives', subtitle: 'Step 3: Noun + Adjective Order & Endings', primaryStep: 3, legacySteps: [1, 2], vocabFocusShift: null, targetOrders: 9, baseSpawnIntervalMs: 6400 },
  { levelNumber: 8, sector: 1, type: 'Vocab', title: 'Shift 08 · Hungry, Thirsty & Hurried', subtitle: 'Step 44: tener Idioms (hambre, sed, calor, frío, prisa, años)', primaryStep: 44, legacySteps: [2, 8], vocabFocusShift: 8, targetOrders: 9, baseSpawnIntervalMs: 6300 },
  { levelNumber: 9, sector: 1, type: 'Rush', title: 'Shift 09 · Week 1 Service Rush', subtitle: 'Review Rush: World 1 Words, Articles, Adjectives, Hay & Idioms', primaryStep: null, legacySteps: [1, 2, 3, 8, 44], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 10, sector: 1, type: 'Boss', title: 'Shift 10 · Café Grand Opening', subtitle: 'World 1 Finale: Opening Day Service Synthesis', primaryStep: null, legacySteps: [1, 2, 3, 8, 44], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5600 },

  // WORLD 2: WHO, WHERE & ASKING QUESTIONS (Shifts 11–20)
  { levelNumber: 11, sector: 2, type: 'Vocab', title: 'Shift 11 · Staff, Family & Guests', subtitle: 'Word Shift: Family, Waiter, Chef, Guest + trabajar, hablar, cocinar', primaryStep: null, legacySteps: [1, 3, 44], vocabFocusShift: 11, targetOrders: 8, baseSpawnIntervalMs: 6400 },
  { levelNumber: 12, sector: 2, type: 'Grammar', title: 'Shift 12 · Who’s Talking?', subtitle: 'Step 4: Subject Pronouns (yo, tú, él, ella, nosotros, ellos)', primaryStep: 4, legacySteps: [1, 2], vocabFocusShift: 12, targetOrders: 9, baseSpawnIntervalMs: 6200 },
  { levelNumber: 13, sector: 2, type: 'Grammar', title: 'Shift 13 · Who We Are (Ser)', subtitle: 'Step 6: Ser for Identity, Origin & Professions', primaryStep: 6, legacySteps: [4], vocabFocusShift: 13, targetOrders: 9, baseSpawnIntervalMs: 6100 },
  { levelNumber: 14, sector: 2, type: 'Grammar', title: 'Shift 14 · My, Your & Our', subtitle: 'Step 33: Possessive Adjectives (mi, tu, su, nuestro)', primaryStep: 33, legacySteps: [4, 6], vocabFocusShift: 14, targetOrders: 10, baseSpawnIntervalMs: 6000 },
  { levelNumber: 15, sector: 2, type: 'Vocab', title: 'Shift 15 · Rooms & Neighborhood', subtitle: 'Word Shift: House, Rooms, Keys, Street + limpiar, comprar, tomar', primaryStep: null, legacySteps: [6, 8, 33], vocabFocusShift: 15, targetOrders: 9, baseSpawnIntervalMs: 6000 },
  { levelNumber: 16, sector: 2, type: 'Grammar', title: 'Shift 16 · Where & How (Estar)', subtitle: 'Step 7: Estar for Locations, Moods & Temporary States', primaryStep: 7, legacySteps: [6, 8], vocabFocusShift: 16, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 17, sector: 2, type: 'Vocab', title: 'Shift 17 · Asking Everything!', subtitle: 'Step 43: All Question Words (qué, quién, dónde, cuándo, cuánto, por qué)', primaryStep: 43, legacySteps: [6, 7], vocabFocusShift: 17, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 18, sector: 2, type: 'Message', title: 'Shift 18 · Napkin Note: Welcome to Town', subtitle: 'Mini-Note #1: 2-Sentence Family, Home & Town Intro', primaryStep: 40, legacySteps: [6, 7, 8, 43], vocabFocusShift: null, targetOrders: 8, baseSpawnIntervalMs: 6200 },
  { levelNumber: 19, sector: 2, type: 'Rush', title: 'Shift 19 · Lunch Counter Rush', subtitle: 'Review Rush: Pronouns, Ser vs. Estar, Possessives & Questions', primaryStep: null, legacySteps: [4, 6, 7, 33, 43], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5400 },
  { levelNumber: 20, sector: 2, type: 'Boss', title: 'Shift 20 · Neighborhood Host', subtitle: 'World 2 Finale: Worlds 1–2 Full Synthesis + Mini-Notes', primaryStep: null, legacySteps: [1, 2, 3, 4, 6, 7, 8, 33, 43, 44], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5200 },

  // WORLD 3: THE DAILY CLOCK & ACTION VERBS (Shifts 21–30)
  { levelNumber: 21, sector: 3, type: 'Vocab', title: 'Shift 21 · Days, Months & Time Words', subtitle: 'Word Shift: Monday–Sunday, Today, Tomorrow, Yesterday & All 12 Months', primaryStep: null, legacySteps: [6, 7, 43], vocabFocusShift: 21, targetOrders: 9, baseSpawnIntervalMs: 6200 },
  { levelNumber: 22, sector: 3, type: 'Grammar', title: 'Shift 22 · Exact Clock & Dates', subtitle: 'Step 42: Son las..., y cuarto, y media, menos cuarto & Dates', primaryStep: 42, legacySteps: [6, 43], vocabFocusShift: 22, targetOrders: 9, baseSpawnIntervalMs: 6100 },
  { levelNumber: 23, sector: 3, type: 'Vocab', title: 'Shift 23 · Everyday Actions (-ar)', subtitle: 'Word Shift: Walk, Listen, Prepare, Carry, Study & Routine Nouns', primaryStep: null, legacySteps: [8, 42], vocabFocusShift: 23, targetOrders: 10, baseSpawnIntervalMs: 6000 },
  { levelNumber: 24, sector: 3, type: 'Grammar', title: 'Shift 24 · Present Tense (-ar)', subtitle: 'Step 9: Regular -ar Endings (-o, -as, -a...)', primaryStep: 9, legacySteps: [4, 33], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 25, sector: 3, type: 'Vocab', title: 'Shift 25 · Eating & Living (-er/-ir)', subtitle: 'Word Shift: Eat, Drink, Read, Learn, Sell, Live, Write, Open, Share', primaryStep: null, legacySteps: [9], vocabFocusShift: 25, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 26, sector: 3, type: 'Grammar', title: 'Shift 26 · Present Tense (-er / -ir)', subtitle: 'Step 10: Regular -er & -ir Endings (-o, -es, -e...)', primaryStep: 10, legacySteps: [9], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5800 },
  { levelNumber: 27, sector: 3, type: 'Grammar', title: 'Shift 27 · Have To & House Rules', subtitle: 'Step 34: tener que + inf. & hay que + inf.', primaryStep: 34, legacySteps: [9, 10], vocabFocusShift: 27, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 28, sector: 3, type: 'Message', title: 'Shift 28 · Weekly Shift Schedule', subtitle: 'Mini-Note #2: Daily Clock, Verbs & House Rules', primaryStep: 40, legacySteps: [9, 10, 34, 42], vocabFocusShift: null, targetOrders: 9, baseSpawnIntervalMs: 6000 },
  { levelNumber: 29, sector: 3, type: 'Rush', title: 'Shift 29 · Clockwork Kitchen Rush', subtitle: 'Review Rush: Clock Time, Regular Verbs & Obligations', primaryStep: null, legacySteps: [9, 10, 34, 42], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5500 },
  { levelNumber: 30, sector: 3, type: 'Boss', title: 'Shift 30 · Master Scheduler Boss', subtitle: 'World 3 Finale: Time, Dates & Present Tense Mastery', primaryStep: null, legacySteps: [6, 7, 9, 10, 34, 42], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5200 },

  // WORLD 4: OUT & ABOUT IN THE CITY (Shifts 31–40)
  { levelNumber: 31, sector: 4, type: 'Vocab', title: 'Shift 31 · Transit & Landmarks', subtitle: 'Word Shift: Train, Bus, Subway, Ticket, Hotel, Museum, Left & Right', primaryStep: null, legacySteps: [7, 8, 43], vocabFocusShift: 31, targetOrders: 10, baseSpawnIntervalMs: 6000 },
  { levelNumber: 32, sector: 4, type: 'Grammar', title: 'Shift 32 · Go, Do & Come (Irregulars)', subtitle: 'Step 13: ir, hacer, poner, salir, venir, decir, ver', primaryStep: 13, legacySteps: [9, 10], vocabFocusShift: 32, targetOrders: 11, baseSpawnIntervalMs: 5800 },
  { levelNumber: 33, sector: 4, type: 'Grammar', title: 'Shift 33 · Contractions (al / del)', subtitle: 'Step 5: Mandatory al (a + el) & del (de + el) with Places', primaryStep: 5, legacySteps: [13, 43], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 34, sector: 4, type: 'Grammar', title: 'Shift 34 · Weekend & Trip Plans', subtitle: 'Step 23: Immediate Future (ir a + infinitive)', primaryStep: 23, legacySteps: [5, 13], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5700 },
  { levelNumber: 35, sector: 4, type: 'Grammar', title: 'Shift 35 · Happening Right Now', subtitle: 'Step 22: Present Continuous (estar + -ando/-iendo)', primaryStep: 22, legacySteps: [7, 13], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5700 },
  { levelNumber: 36, sector: 4, type: 'Vocab', title: 'Shift 36 · Weather, Seasons & Nature', subtitle: 'Word Shift: Sun, Rain, Snow, Seasons, Beach, Mountain & Passport', primaryStep: null, legacySteps: [8, 22, 23], vocabFocusShift: 36, targetOrders: 10, baseSpawnIntervalMs: 5700 },
  { levelNumber: 37, sector: 4, type: 'Grammar', title: 'Shift 37 · Polite Directions & Commands', subtitle: 'Step 36: Affirmative tú & usted Commands (gira, sigue, pase)', primaryStep: 36, legacySteps: [5, 13], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 38, sector: 4, type: 'Message', title: 'Shift 38 · City Guide & Meetup Text', subtitle: 'Mini-Note #3: Directions, Weather & Weekend Plans', primaryStep: 40, legacySteps: [5, 13, 22, 23, 36], vocabFocusShift: null, targetOrders: 9, baseSpawnIntervalMs: 5900 },
  { levelNumber: 39, sector: 4, type: 'Rush', title: 'Shift 39 · Metro & Patio Rush', subtitle: 'Review Rush: Irregulars, Contractions, Ir a, Continuous & Commands', primaryStep: null, legacySteps: [5, 13, 22, 23, 36], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5200 },
  { levelNumber: 40, sector: 4, type: 'Boss', title: 'Shift 40 · City Explorer Boss', subtitle: 'World 4 Finale: Navigating Town, Weather & Plans', primaryStep: null, legacySteps: [5, 13, 22, 23, 36], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 5100 },

  // WORLD 5: MARKET, MONEY & STYLE (Shifts 41–50)
  { levelNumber: 41, sector: 5, type: 'Vocab', title: 'Shift 41 · Money, Prices & Big Numbers', subtitle: 'Word Shift: pagar, Euros, Card, Cash & Numbers 30–1,000+', primaryStep: null, legacySteps: [9, 10], vocabFocusShift: 41, targetOrders: 10, baseSpawnIntervalMs: 5900 },
  { levelNumber: 42, sector: 5, type: 'Grammar', title: 'Shift 42 · Counting to 9,999 & Ordinals', subtitle: 'Step 41: Compound Numbers 0–9,999 & Ordinals 1º–10º', primaryStep: 41, legacySteps: [2, 3], vocabFocusShift: 42, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 43, sector: 5, type: 'Vocab', title: 'Shift 43 · Clothes, Colors & Fabrics', subtitle: 'Word Shift: Shirt, Jacket, Shoes, Coat, Skirt, Wool, Cotton & Colors', primaryStep: null, legacySteps: [3], vocabFocusShift: 43, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 44, sector: 5, type: 'Grammar', title: 'Shift 44 · Wanting & Preferring (e→ie)', subtitle: 'Step 11: querer, pensar, entender, preferir, cerrar', primaryStep: 11, legacySteps: [9, 10], vocabFocusShift: 44, targetOrders: 12, baseSpawnIntervalMs: 5600 },
  { levelNumber: 45, sector: 5, type: 'Grammar', title: 'Shift 45 · Can, Return & Try (o→ue)', subtitle: 'Step 12: poder, volver, dormir, probar, costar', primaryStep: 12, legacySteps: [11], vocabFocusShift: 45, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 46, sector: 5, type: 'Grammar', title: 'Shift 46 · Pointing This & That', subtitle: 'Step 17: Demonstratives (este, ese, aquel) & Quantifiers (mucho, poco)', primaryStep: 17, legacySteps: [5, 11], vocabFocusShift: 46, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 47, sector: 5, type: 'Grammar', title: 'Shift 47 · Better, Worse & More', subtitle: 'Step 18: Comparatives (más... que, tan... como, mejor, peor)', primaryStep: 18, legacySteps: [3, 12], vocabFocusShift: 47, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 48, sector: 5, type: 'Message', title: 'Shift 48 · Receipt & Gift Exchange Note', subtitle: 'Mini-Note #4: Prices, Sizes, Stem-Changers & Comparisons', primaryStep: 40, legacySteps: [11, 12, 17, 18, 41], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 49, sector: 5, type: 'Rush', title: 'Shift 49 · Market Square Rush', subtitle: 'Review Rush: Numbers, Stem-Changers, Demonstratives & Contrast', primaryStep: null, legacySteps: [11, 12, 17, 18, 41], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5100 },
  { levelNumber: 50, sector: 5, type: 'Boss', title: 'Shift 50 · Boutique & Market Boss', subtitle: 'World 5 Finale: Shopping, Money, Numbers & Style', primaryStep: null, legacySteps: [11, 12, 17, 18, 41], vocabFocusShift: null, targetOrders: 15, baseSpawnIntervalMs: 5000 },

  // WORLD 6: LIKES, ROUTINE & HEALTH (Shifts 51–60)
  { levelNumber: 51, sector: 6, type: 'Vocab', title: 'Shift 51 · Hobbies, Music & Sports', subtitle: 'Word Shift: gustar, encantar, viajar, bailar, Cinema, Guitar & Sports', primaryStep: null, legacySteps: [11, 23], vocabFocusShift: 51, targetOrders: 10, baseSpawnIntervalMs: 5800 },
  { levelNumber: 52, sector: 6, type: 'Grammar', title: 'Shift 52 · Likes & Loves (Gustar)', subtitle: 'Step 14: me / te / le / nos / les + gusta / gustan', primaryStep: 14, legacySteps: [17], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5700 },
  { levelNumber: 53, sector: 6, type: 'Vocab', title: 'Shift 53 · Body, Clinic & Feelings', subtitle: 'Word Shift: doler, descansar, Head, Stomach, Fever, Happy & Tired', primaryStep: null, legacySteps: [7, 14], vocabFocusShift: 53, targetOrders: 10, baseSpawnIntervalMs: 5700 },
  { levelNumber: 54, sector: 6, type: 'Grammar', title: 'Shift 54 · Aches & Passions', subtitle: 'Step 15: Verbs Like Gustar (encantar, doler, interesar)', primaryStep: 15, legacySteps: [14, 44], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 55, sector: 6, type: 'Vocab', title: 'Shift 55 · Home Furnishings & Habits', subtitle: 'Word Shift: levantarse, ducharse, vestirse, Sofa, Always, Never', primaryStep: null, legacySteps: [8, 15], vocabFocusShift: 55, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 56, sector: 6, type: 'Grammar', title: 'Shift 56 · Morning & Night Reflexives', subtitle: 'Step 16: Reflexive Pronouns & Daily Routine Verbs', primaryStep: 16, legacySteps: [9, 10, 34], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 57, sector: 6, type: 'Vocab', title: 'Shift 57 · Where Things Are & Time Bounds', subtitle: 'Step 45: Spatial & Time Prepositions (debajo de, desde, hasta)', primaryStep: 45, legacySteps: [5, 7, 8], vocabFocusShift: 57, targetOrders: 11, baseSpawnIntervalMs: 5500 },
  { levelNumber: 58, sector: 6, type: 'Message', title: 'Shift 58 · Clinic & Self-Care Note', subtitle: 'Mini-Note #5: Hobbies, Aches, Routine & Locations', primaryStep: 40, legacySteps: [14, 15, 16, 45], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5700 },
  { levelNumber: 59, sector: 6, type: 'Rush', title: 'Shift 59 · Wellness & Bistro Rush', subtitle: 'Review Rush: Gustar, Doler, Reflexives & Prepositions', primaryStep: null, legacySteps: [14, 15, 16, 45], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 5000 },
  { levelNumber: 60, sector: 6, type: 'Boss', title: 'Shift 60 · House & Health Boss', subtitle: 'World 6 Finale: Likes, Routine, Health & Space', primaryStep: null, legacySteps: [14, 15, 16, 45], vocabFocusShift: null, targetOrders: 15, baseSpawnIntervalMs: 4900 },

  // WORLD 7: WORK, STUDY & OBJECT PRONOUNS (Shifts 61–70)
  { levelNumber: 61, sector: 7, type: 'Vocab', title: 'Shift 61 · Office, School & Career', subtitle: 'Word Shift: saber, conocer, explicar, preguntar, responder & Work/Study', primaryStep: null, legacySteps: [9, 10, 34], vocabFocusShift: 61, targetOrders: 10, baseSpawnIntervalMs: 5700 },
  { levelNumber: 62, sector: 7, type: 'Grammar', title: 'Shift 62 · Saber vs. Conocer', subtitle: 'Step 37: sé / conozco — Facts & Skills vs. People & Places', primaryStep: 37, legacySteps: [13], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 63, sector: 7, type: 'Grammar', title: 'Shift 63 · Something, Nothing & Nobody', subtitle: 'Step 38: algo/nada, alguien/nadie, también/tampoco', primaryStep: 38, legacySteps: [11, 37], vocabFocusShift: 63, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 64, sector: 7, type: 'Grammar', title: 'Shift 64 · Por vs. Para', subtitle: 'Step 35: Deadlines, Recipients & Purposes vs. Exchanges & Reasons', primaryStep: 35, legacySteps: [5, 18], vocabFocusShift: 64, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 65, sector: 7, type: 'Grammar', title: 'Shift 65 · "It" & "Them" (DOP)', subtitle: 'Step 19: Direct Object Pronouns (lo, la, los, las)', primaryStep: 19, legacySteps: [9, 10, 13], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 66, sector: 7, type: 'Grammar', title: 'Shift 66 · "To Him / To Us" (IOP)', subtitle: 'Step 20: Indirect Object Pronouns (me, te, le, nos, les)', primaryStep: 20, legacySteps: [14, 19], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5400 },
  { levelNumber: 67, sector: 7, type: 'Grammar', title: 'Shift 67 · Attaching Pronouns', subtitle: 'Step 21: comprarlo, llamarte, dándonos', primaryStep: 21, legacySteps: [19, 20, 23], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5400 },
  { levelNumber: 68, sector: 7, type: 'Message', title: 'Shift 68 · Coworker & Party Invite', subtitle: 'Mini-Note #6: Work Plans, Por/Para & Object Pronouns', primaryStep: 40, legacySteps: [19, 20, 21, 35, 37], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5600 },
  { levelNumber: 69, sector: 7, type: 'Rush', title: 'Shift 69 · Friday Office Rush', subtitle: 'Review Rush: Object Pronouns, Por/Para, Saber/Conocer & Indefinites', primaryStep: null, legacySteps: [19, 20, 21, 35, 37, 38], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 4900 },
  { levelNumber: 70, sector: 7, type: 'Boss', title: 'Shift 70 · Social & Career Boss', subtitle: 'World 7 Finale: Work, Study & Pronoun Mastery', primaryStep: null, legacySteps: [19, 20, 21, 35, 37, 38], vocabFocusShift: null, targetOrders: 16, baseSpawnIntervalMs: 4800 },

  // WORLD 8: YESTERDAY’S STORIES (Shifts 71–80)
  { levelNumber: 71, sector: 8, type: 'Vocab', title: 'Shift 71 · Past Markers & Milestones', subtitle: 'Word Shift: celebrar, buscar, llegar, empezar, oír, creer & Last Night', primaryStep: null, legacySteps: [13, 42], vocabFocusShift: 71, targetOrders: 11, baseSpawnIntervalMs: 5600 },
  { levelNumber: 72, sector: 8, type: 'Grammar', title: 'Shift 72 · Yesterday’s -ar Actions', subtitle: 'Step 24: Regular -ar Preterite (-é, -aste, -ó...)', primaryStep: 24, legacySteps: [9, 19], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5500 },
  { levelNumber: 73, sector: 8, type: 'Grammar', title: 'Shift 73 · Yesterday’s -er / -ir Actions', subtitle: 'Step 25: Regular -er & -ir Preterite (-í, -iste, -ió...)', primaryStep: 25, legacySteps: [10, 24], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5400 },
  { levelNumber: 74, sector: 8, type: 'Grammar', title: 'Shift 74 · Big Past Irregulars', subtitle: 'Step 26: fui, tuve, estuve, hice, pude, puse, vine, dije', primaryStep: 26, legacySteps: [24, 25], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5300 },
  { levelNumber: 75, sector: 8, type: 'Grammar', title: 'Shift 75 · Preterite Spelling & Sandal Shifts', subtitle: 'Step 47: -qué/-gué/-cé, i→y & durmió/pidió', primaryStep: 47, legacySteps: [24, 25, 26], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 76, sector: 8, type: 'Grammar', title: 'Shift 76 · "Have Done" (Present Perfect)', subtitle: 'Step 27: he, has, ha + -ado / -ido (ya / todavía no)', primaryStep: 27, legacySteps: [24, 25, 26], vocabFocusShift: 76, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 77, sector: 8, type: 'Grammar', title: 'Shift 77 · Broken & Written (Participles)', subtitle: 'Step 28: Irregular Participles (hecho, visto, puesto, abierto)', primaryStep: 28, legacySteps: [26, 27], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5200 },
  { levelNumber: 78, sector: 8, type: 'Message', title: 'Shift 78 · Weekend Recap Text', subtitle: 'Mini-Note #7: Retelling Yesterday & Recent Events', primaryStep: 40, legacySteps: [24, 25, 26, 27, 47], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5500 },
  { levelNumber: 79, sector: 8, type: 'Rush', title: 'Shift 79 · Monday Catch-Up Rush', subtitle: 'Review Rush: Preterite, Sandal Shifts & Present Perfect', primaryStep: null, legacySteps: [24, 25, 26, 27, 28, 47], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 4800 },
  { levelNumber: 80, sector: 8, type: 'Boss', title: 'Shift 80 · Past Master Chef Boss', subtitle: 'Mid-Game Finale: Worlds 1–8 Comprehensive Synthesis', primaryStep: null, legacySteps: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 33, 34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 47], vocabFocusShift: null, targetOrders: 18, baseSpawnIntervalMs: 4700 },

  // WORLD 9: MEMORIES & STORYTELLING (Shifts 81–90)
  { levelNumber: 81, sector: 9, type: 'Vocab', title: 'Shift 81 · Childhood & Extended Family', subtitle: 'Word Shift: llamarse, Uncle, Aunt, Cousin, Neighbor, Childhood & Proud', primaryStep: null, legacySteps: [24, 26, 33], vocabFocusShift: 81, targetOrders: 11, baseSpawnIntervalMs: 5500 },
  { levelNumber: 82, sector: 9, type: 'Grammar', title: 'Shift 82 · Used To & Background', subtitle: 'Step 29: Imperfect Tense (-aba, -ía, era, iba, veía)', primaryStep: 29, legacySteps: [6, 7], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5400 },
  { levelNumber: 83, sector: 9, type: 'Grammar', title: 'Shift 83 · Scene vs. Sudden Event', subtitle: 'Step 30: Preterite vs. Imperfect Contrast', primaryStep: 30, legacySteps: [24, 25, 26, 29], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 84, sector: 9, type: 'Vocab', title: 'Shift 84 · Linking Ideas & Reasons', subtitle: 'Word Shift: porque, por eso, sin embargo, además, aunque, mientras', primaryStep: null, legacySteps: [29, 30], vocabFocusShift: 84, targetOrders: 11, baseSpawnIntervalMs: 5400 },
  { levelNumber: 85, sector: 9, type: 'Grammar', title: 'Shift 85 · Complex Sentences', subtitle: 'Step 31: Discourse Connectors in Action', primaryStep: 31, legacySteps: [29, 30], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 86, sector: 9, type: 'Grammar', title: 'Shift 86 · Ordering & Playing (e→i / u→ue)', subtitle: 'Step 46: pedir, servir, repetir, seguir, elegir & jugar', primaryStep: 46, legacySteps: [11, 12, 47], vocabFocusShift: 86, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 87, sector: 9, type: 'Message', title: 'Shift 87 · Childhood & Travel Story Note', subtitle: 'Mini-Note #8: Memories, Background & Connectors', primaryStep: 40, legacySteps: [29, 30, 31, 46], vocabFocusShift: null, targetOrders: 10, baseSpawnIntervalMs: 5500 },
  { levelNumber: 88, sector: 9, type: 'Message', title: 'Shift 88 · Postcard from Abroad', subtitle: 'Mini-Note #9: Mixing Past Story, Background & Reasons', primaryStep: 40, legacySteps: [26, 29, 30, 31], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5400 },
  { levelNumber: 89, sector: 9, type: 'Rush', title: 'Shift 89 · Storyteller’s Rush Hour', subtitle: 'Review Rush: Imperfect, Contrast, Connectors & e→i/u→ue', primaryStep: null, legacySteps: [29, 30, 31, 46], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 4900 },
  { levelNumber: 90, sector: 9, type: 'Boss', title: 'Shift 90 · Grand Storyteller Boss', subtitle: 'World 9 Finale: Storytelling, Memories & Connectors', primaryStep: null, legacySteps: [26, 29, 30, 31, 46], vocabFocusShift: null, targetOrders: 15, baseSpawnIntervalMs: 4800 },

  // WORLD 10: FUTURE DREAMS & POLITE SERVICE (Shifts 91–100)
  { levelNumber: 91, sector: 10, type: 'Vocab', title: 'Shift 91 · Everyday Action & Service Verbs', subtitle: 'Word Shift: encontrar, dar, esperar, ayudar, olvidar, recordar, perder, ganar', primaryStep: null, legacySteps: [19, 23], vocabFocusShift: 91, targetOrders: 11, baseSpawnIntervalMs: 5400 },
  { levelNumber: 92, sector: 10, type: 'Grammar', title: 'Shift 92 · Tomorrow & Next Year (Future)', subtitle: 'Step 48: Simple Future (-é, -ás, -á + tendré, podré, haré)', primaryStep: 48, legacySteps: [23, 42], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 93, sector: 10, type: 'Grammar', title: 'Shift 93 · Polite Requests (Conditional)', subtitle: 'Step 49: Me gustaría, ¿Podría...? & -ía Endings', primaryStep: 49, legacySteps: [36, 48], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 94, sector: 10, type: 'Vocab', title: 'Shift 94 · Qualities, Comfort & Projects', subtitle: 'Word Shift: Project, Salary, Interview, Comfortable, Easy, Difficult & Useful', primaryStep: null, legacySteps: [6, 18], vocabFocusShift: 94, targetOrders: 11, baseSpawnIntervalMs: 5300 },
  { levelNumber: 95, sector: 10, type: 'Grammar', title: 'Shift 95 · Muy vs. Mucho & Mine/With Me', subtitle: 'Step 51: muy vs. mucho, mío/tuyo/suyo & conmigo/contigo', primaryStep: 51, legacySteps: [17, 33], vocabFocusShift: 95, targetOrders: 12, baseSpawnIntervalMs: 5200 },
  { levelNumber: 96, sector: 10, type: 'Grammar', title: 'Shift 96 · Superlatives & Nuanced Contrast', subtitle: 'Step 18 Deepening: el más..., mejor/peor & -ísimo', primaryStep: 18, legacySteps: [3, 51], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5200 },
  { levelNumber: 97, sector: 10, type: 'Message', title: 'Shift 97 · Polite Hotel & Booking Email', subtitle: 'Mini-Note #10: Future Plans, Conditional & Nuanced Qualities', primaryStep: 40, legacySteps: [18, 48, 49, 51], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5400 },
  { levelNumber: 98, sector: 10, type: 'Message', title: 'Shift 98 · Future Plans & Advice Note', subtitle: 'Mini-Note #11: Goals, Courteous Suggestions & Emphasis', primaryStep: 40, legacySteps: [48, 49, 51], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5400 },
  { levelNumber: 99, sector: 10, type: 'Rush', title: 'Shift 99 · Diplomat’s Patio Rush', subtitle: 'Review Rush: Future, Conditional, Superlatives & Nuance', primaryStep: null, legacySteps: [18, 48, 49, 51], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 4800 },
  { levelNumber: 100, sector: 10, type: 'Boss', title: 'Shift 100 · Centennial Bistro Boss', subtitle: 'World 10 Finale: Future Dreams & Polite Service', primaryStep: null, legacySteps: [18, 35, 36, 48, 49, 51], vocabFocusShift: null, targetOrders: 16, baseSpawnIntervalMs: 4700 },

  // WORLD 11: PRO PRONOUNS, COMMANDS & CLAUSES (Shifts 101–110)
  { levelNumber: 101, sector: 11, type: 'Grammar', title: 'Shift 101 · Double Pronouns (se lo/la)', subtitle: 'Step 39: Combine IOP + DOP cleanly (se lo / se las)', primaryStep: 39, legacySteps: [19, 20, 26], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5300 },
  { levelNumber: 102, sector: 11, type: 'Grammar', title: 'Shift 102 · Don’t Do It! (Neg. Commands)', subtitle: 'Step 50: No hables, No comas, No lo hagas', primaryStep: 50, legacySteps: [19, 20, 36], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5200 },
  { levelNumber: 103, sector: 11, type: 'Grammar', title: 'Shift 103 · Just Did & Relative Clauses', subtitle: 'Step 52: acabar de, volver a, empezar a, dejar de + que/donde/quien', primaryStep: 52, legacySteps: [31, 43], vocabFocusShift: 103, targetOrders: 12, baseSpawnIntervalMs: 5200 },
  { levelNumber: 104, sector: 11, type: 'Grammar', title: 'Shift 104 · Pronouns & Commands Combo', subtitle: 'Mixed Synthesis: Reflexives, DOP, IOP, Double Pronouns & Neg. Commands', primaryStep: null, legacySteps: [16, 19, 20, 21, 39, 50], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5100 },
  { levelNumber: 105, sector: 11, type: 'Grammar', title: 'Shift 105 · Clauses & Connectors Combo', subtitle: 'Mixed Synthesis: Connectors, Por/Para, Prepositions & Relative Clauses', primaryStep: null, legacySteps: [31, 35, 45, 52], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5100 },
  { levelNumber: 106, sector: 11, type: 'Message', title: 'Shift 106 · Kitchen Crisis & Quick Fix Note', subtitle: 'Mini-Note #12: Urgent Double Pronouns, Advice & Periphrases', primaryStep: 40, legacySteps: [39, 50, 52], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5300 },
  { levelNumber: 107, sector: 11, type: 'Message', title: 'Shift 107 · Multi-Clause Story & Opinion', subtitle: 'Step 32 + Mini-Note #13: Connecting Stories, Opinions & Clauses', primaryStep: 40, legacySteps: [30, 31, 32, 52], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5300 },
  { levelNumber: 108, sector: 11, type: 'Message', title: 'Shift 108 · Problem, Advice & Follow-Up', subtitle: 'Mini-Note #14: Multi-Clause Reasoning, Pronouns & Commands', primaryStep: 40, legacySteps: [32, 39, 50, 52], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5300 },
  { levelNumber: 109, sector: 11, type: 'Rush', title: 'Shift 109 · Master Chef Command Rush', subtitle: 'Review Rush: Multi-Clause Mastery, Double Pronouns & Neg. Commands', primaryStep: null, legacySteps: [32, 39, 50, 52], vocabFocusShift: null, targetOrders: 14, baseSpawnIntervalMs: 4800 },
  { levelNumber: 110, sector: 11, type: 'Boss', title: 'Shift 110 · Harbor Terrace Boss', subtitle: 'World 11 Finale: Pro Pronouns, Commands & Clauses', primaryStep: null, legacySteps: [32, 39, 50, 52], vocabFocusShift: null, targetOrders: 16, baseSpawnIntervalMs: 4700 },

  // WORLD 12: CONNECTED A2 MASTERY & GRADUATION (Shifts 111–120)
  { levelNumber: 111, sector: 12, type: 'Grammar', title: 'Shift 111 · Present & Future Synthesis', subtitle: 'Mixed Synthesis: Ser/Estar, Regulars, Stem-Changers, Continuous & Future', primaryStep: null, legacySteps: [6, 7, 9, 10, 11, 12, 13, 22, 23, 48, 49], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5100 },
  { levelNumber: 112, sector: 12, type: 'Grammar', title: 'Shift 112 · Complete Past Tense Gauntlet', subtitle: 'Mixed Synthesis: Preterite, Sandal Shifts, Participles, Perfect & Imperfect', primaryStep: null, legacySteps: [24, 25, 26, 27, 28, 29, 30, 47], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5100 },
  { levelNumber: 113, sector: 12, type: 'Grammar', title: 'Shift 113 · Pronouns, Gustar & Commands', subtitle: 'Mixed Synthesis: Gustar, Reflexives, DOP/IOP, Double Pronouns & Commands', primaryStep: null, legacySteps: [14, 15, 16, 19, 20, 21, 36, 39, 50], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5100 },
  { levelNumber: 114, sector: 12, type: 'Grammar', title: 'Shift 114 · Prepositions, Idioms & Clauses', subtitle: 'Mixed Synthesis: Contractions, Por/Para, Idioms, Prepositions & Clauses', primaryStep: null, legacySteps: [5, 18, 31, 34, 35, 43, 44, 45, 51, 52], vocabFocusShift: null, targetOrders: 13, baseSpawnIntervalMs: 5100 },
  { levelNumber: 115, sector: 12, type: 'Message', title: 'Shift 115 · All Timeframes I: Past → Present', subtitle: 'Mini-Note #15: Bridging Past Events to Present Outcomes', primaryStep: 40, legacySteps: [26, 29, 30, 32], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5300 },
  { levelNumber: 116, sector: 12, type: 'Message', title: 'Shift 116 · All Timeframes II: Present → Future', subtitle: 'Mini-Note #16: Linking Present Plans, Clauses & Polite Future', primaryStep: 40, legacySteps: [32, 48, 49, 52], vocabFocusShift: null, targetOrders: 11, baseSpawnIntervalMs: 5300 },
  { levelNumber: 117, sector: 12, type: 'Message', title: 'Shift 117 · Full Bistro Evening Dialogue', subtitle: 'Mini-Note #17: Complete A2 Conversation Across Service', primaryStep: 40, legacySteps: [32, 39, 49, 50, 52], vocabFocusShift: null, targetOrders: 12, baseSpawnIntervalMs: 5200 },
  { levelNumber: 118, sector: 12, type: 'Rush', title: 'Shift 118 · All-City Speed Gauntlet', subtitle: 'Timed Rush: Core Irregulars, Past Contrast, Pronouns, Future & Clauses', primaryStep: null, legacySteps: [13, 26, 30, 39, 48, 49, 50, 51, 52], vocabFocusShift: null, targetOrders: 15, baseSpawnIntervalMs: 4800 },
  { levelNumber: 119, sector: 12, type: 'Rush', title: 'Shift 119 · Grand A2 Final Rush Hour', subtitle: 'Final Rush: All 52 Grammar Recipes & Full Vocabulary', primaryStep: null, legacySteps: Array.from({ length: 52 }, (_, i) => i + 1), vocabFocusShift: null, targetOrders: 16, baseSpawnIntervalMs: 4700 },
  { levelNumber: 120, sector: 12, type: 'Boss', title: 'Shift 120 · CEFR A2 Graduation Gala', subtitle: 'Grand Finale: All 52 Steps & Complete A2 Mastery', primaryStep: null, legacySteps: Array.from({ length: 52 }, (_, i) => i + 1), vocabFocusShift: null, targetOrders: 18, baseSpawnIntervalMs: 4600 },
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
  const maxShifts = Math.max(1, CAMPAIGN_LEVELS.length - 1);
  const worldProgress = (n - 1) / maxShifts; // 0..1
  let base = Math.round(18 + worldProgress * 26); // 18..44 across full campaign

  if (level.type === 'Message') {
    base = Math.max(base, 22 + Math.round(worldProgress * 18));
  } else if (level.type === 'Rush') {
    base += 5;
  } else if (level.type === 'Boss') {
    base += 8;
  }

  return Math.max(18, Math.min(54, base));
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

  const goalScore = Math.floor(Math.round(approxTables * 260) / 6);
  const expertScore = Math.floor(Math.round(approxTables * 430) / 6);

  const spawnIntervalMs = getDifficultySpawnIntervalMs(level, difficulty);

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
      spawnIntervalMs,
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
      spawnIntervalMs,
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
    spawnIntervalMs,
    heartLossSeconds: isMessageHeavy ? 16 : 12,
  };
}
