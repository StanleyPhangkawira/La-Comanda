import { ScenarioBlueprint } from '../types';
import { makeB2Cloze } from './b2ScenarioHelper';

export const W09_B2_SCENARIOS: ScenarioBlueprint[] = [
  makeB2Cloze(
    'b2_w9_museum_opening',
    9,
    'Museum Restoration Brief',
    'Complete the brief: "The historic station was restored by local architects after it had remained closed for ten years."',
    [
      'La antigua estación ',
      ' restaurada por arquitectas locales en 2024. Antes de las obras, el edificio ',
      ' permanecido cerrado diez años; hoy en la entrada se ',
      ' guías ilustradas.',
    ],
    [
      {
        correct: 'fue',
        distractors: ['era', 'estuvo', 'ha'],
        explanation: 'Completed passive event in the past uses preterite of ser: "fue restaurada por".',
      },
      {
        correct: 'había',
        distractors: ['ha', 'habrá', 'hubo'],
        explanation: 'Action completed prior to another past moment uses pluperfect: "había permanecido".',
      },
      {
        correct: 'venden',
        distractors: ['vende', 'vendió', 'vendieron'],
        explanation: 'Passive "se" agrees with plural subject "guías ilustradas" → "se venden".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w9_mayor_speech',
    9,
    'City Hall Press Briefing',
    'Complete the dispatch: "The mayor said that the transit plan was solid, had received funding, and would begin next autumn."',
    [
      'En la rueda de prensa, la alcaldesa dijo que el plan de transporte ',
      ' sólido. También explicó que el consejo ya ',
      ' aprobado los fondos y que las obras ',
      ' en otoño.',
    ],
    [
      {
        correct: 'era',
        distractors: ['es', 'fue', 'será'],
        explanation: 'Reported speech after "dijo que" shifts present "es" to imperfect "era".',
      },
      {
        correct: 'había',
        distractors: ['ha', 'habría', 'habrá'],
        explanation: 'Preterite/present perfect shifts to pluperfect ("había aprobado") in reported speech.',
      },
      {
        correct: 'empezarían',
        distractors: ['empiezan', 'empezarán', 'empezaron'],
        explanation: 'Future "empezarán" shifts to conditional ("empezarían") after a past reporting verb.',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w9_housing_ad',
    9,
    'Municipal Bulletin Board',
    'Complete the notice: "Renovated apartments are rented in the center, smoking is prohibited inside, and two volunteers are sought."',
    [
      'Aviso municipal: en este edificio se ',
      ' dos pisos reformados para estudiantes. En todas las zonas comunes se ',
      ' fumar, y además se ',
      ' voluntarios para el archivo.',
    ],
    [
      {
        correct: 'alquilan',
        distractors: ['alquila', 'alquiló', 'alquilar'],
        explanation: 'Plural noun ("dos pisos") requires plural passive "se": "se alquilan".',
      },
      {
        correct: 'prohíbe',
        distractors: ['prohíben', 'prohibió', 'prohibieron'],
        explanation: 'Before an infinitive ("fumar"), impersonal "se" stays singular: "se prohíbe".',
      },
      {
        correct: 'buscan',
        distractors: ['busca', 'buscó', 'buscar'],
        explanation: 'Plural noun ("voluntarios") requires plural verb: "se buscan".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w9_archive_discovery',
    9,
    'Historical Archive Report',
    'Complete the report: "The letters were found by researchers; nobody knew that the poet had written them before her exile."',
    [
      'Estas cartas inéditas ',
      ' encontradas por investigadores de la universidad. Nadie sospechaba que la autora las ',
      ' escrito antes de 1940, pero hoy se ',
      ' que pertenecieron a su diario.',
    ],
    [
      {
        correct: 'fueron',
        distractors: ['eran', 'estuvieron', 'han'],
        explanation: 'True passive with plural feminine subject ("cartas") uses "fueron encontradas".',
      },
      {
        correct: 'había',
        distractors: ['ha', 'habría', 'habrá'],
        explanation: 'Pluperfect ("had written" before 1940) uses "había escrito".',
      },
      {
        correct: 'sabe',
        distractors: ['saben', 'supo', 'sabía'],
        explanation: 'Impersonal statement with a "que" clause takes singular "se sabe".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w9_transit_alert',
    9,
    'Subway Line Press Release',
    'Complete the release: "The spokesperson announced that the technicians had fixed the signal and the line would reopen at noon."',
    [
      'El portavoz anunció que los técnicos ya ',
      ' reparado la señal eléctrica. Aseguró que el servicio ',
      ' normal al mediodía y preguntó ',
      ' los pasajeros necesitaban autobuses.',
    ],
    [
      {
        correct: 'habían',
        distractors: ['han', 'habrán', 'habrían'],
        explanation: 'Plural pluperfect ("los técnicos ... habían reparado") marks an earlier past event.',
      },
      {
        correct: 'sería',
        distractors: ['es', 'será', 'fue'],
        explanation: 'Future ("será") shifts to conditional ("sería") in past reported speech.',
      },
      {
        correct: 'si',
        distractors: ['que', 'cuando', 'como'],
        explanation: 'Reported yes/no questions use "preguntó si" ("asked whether/if").',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w9_library_laws',
    9,
    'Public Library Notice',
    'Complete the notice: "Quiet study is requested in the reading room; rare volumes were donated by families and are consulted online."',
    [
      'En la sala de lectura se ',
      ' silencio absoluto. Los mapas antiguos ',
      ' donados por familias del barrio en 1998, y hoy se ',
      ' libremente en línea.',
    ],
    [
      {
        correct: 'ruega',
        distractors: ['ruegan', 'rogó', 'rogaron'],
        explanation: 'Singular noun ("silencio") takes singular passive "se": "se ruega".',
      },
      {
        correct: 'fueron',
        distractors: ['son', 'estuvieron', 'habían'],
        explanation: 'Specific past date ("en 1998") + plural subject uses "fueron donados".',
      },
      {
        correct: 'consultan',
        distractors: ['consulta', 'consultó', 'consultar'],
        explanation: 'Refers back to plural "los mapas antiguos" → "se consultan".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w9_journalist_interview',
    9,
    'Investigative Podcast Note',
    'Complete the note: "The reporter asked whether the witnesses had seen the document and noted that the law was unclear."',
    [
      'La periodista preguntó ',
      ' los testigos habían visto el documento original. Uno de ellos respondió que nunca lo ',
      ' visto y que la norma ',
      ' bastante confusa.',
    ],
    [
      {
        correct: 'si',
        distractors: ['que', 'qué', 'quién'],
        explanation: 'Indirect yes/no question ("asked whether") uses "preguntó si".',
      },
      {
        correct: 'había',
        distractors: ['ha', 'habrá', 'habría'],
        explanation: '"Uno de ellos" is singular → pluperfect "había visto".',
      },
      {
        correct: 'era',
        distractors: ['es', 'fue', 'será'],
        explanation: 'Reported description after "respondió que" uses imperfect "era".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w9_science_prize',
    9,
    'Academic Award Dispatch',
    'Complete the dispatch: "The solar battery was designed by a team from Seville that had worked on the project for five years."',
    [
      'La nueva batería solar fue ',
      ' por un equipo joven de Sevilla. Antes del premio, el grupo ',
      ' trabajado cinco años en el diseño, que hoy se ',
      ' un avance clave.',
    ],
    [
      {
        correct: 'diseñada',
        distractors: ['diseñado', 'diseñadas', 'diseñados'],
        explanation: 'True passive participle agrees in gender/number with "la batería" → "diseñada".',
      },
      {
        correct: 'había',
        distractors: ['ha', 'habrá', 'hubo'],
        explanation: 'Before the award ("antes del premio"), pluperfect uses "había trabajado".',
      },
      {
        correct: 'considera',
        distractors: ['consideran', 'consideró', 'considerando'],
        explanation: 'Singular subject ("el diseño") with passive "se" takes "se considera".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w9_election_recap',
    9,
    'Civic Election Summary',
    'Complete the summary: "The official results were published at midnight; many citizens had already voted early and said the process was smooth."',
    [
      'Los resultados oficiales ',
      ' publicados a medianoche. Muchos ciudadanos ya ',
      ' votado por la mañana y comentaron que la jornada ',
      ' muy tranquila.',
    ],
    [
      {
        correct: 'fueron',
        distractors: ['eran', 'han', 'estuvieron'],
        explanation: 'True passive preterite for plural "resultados" is "fueron publicados".',
      },
      {
        correct: 'habían',
        distractors: ['han', 'habrán', 'habrían'],
        explanation: 'Plural "muchos ciudadanos" + earlier past action → "habían votado".',
      },
      {
        correct: 'había sido',
        distractors: ['es', 'será', 'sea'],
        explanation: 'Past event reported after "comentaron que" shifts back to pluperfect "había sido".',
      },
    ]
  ),
];
