import { ScenarioBlueprint } from '../types';
import { makeB2Cloze } from './b2ScenarioHelper';

export const W12_B2_SCENARIOS: ScenarioBlueprint[] = [
  makeB2Cloze(
    'b2_w12_trade_treaty',
    12,
    'Trade Summit Dispatch',
    'Complete the dispatch: "Both ministries have been negotiating the treaty for six months; nevertheless, the final text managed to unite every region."',
    [
      'Ambos ministerios ',
      ' seis meses negociando el tratado comercial. ',
      ', tras superar varios bloqueos, el texto final ',
      ' reunir el consenso de todas las regiones.',
    ],
    [
      {
        correct: 'llevan',
        distractors: ['siguen', 'llegan a', 'hacen'],
        explanation: '"Llevar + [duration] + gerund" expresses an action continuing up to now.',
      },
      {
        correct: 'No obstante',
        distractors: ['Por lo tanto', 'Es decir', 'En cambio'],
        explanation: '"No obstante" ("nevertheless") introduces a formal B2 concession/contrast.',
      },
      {
        correct: 'llegó a',
        distractors: ['dejó de', 'siguió', 'se puso a'],
        explanation: '"Llegar a + infinitive" expresses culmination ("managed to / came to").',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w12_press_conference',
    12,
    'Live Press Debut',
    'Complete the recap: "The spokesperson became nervous upon seeing the cameras; therefore, the room fell silent for a moment."',
    [
      'Al ver tantas cámaras en directo, el nuevo portavoz se ',
      ' muy nervioso durante unos segundos. ',
      ', todo el auditorio se ',
      ' en silencio mientras ordenaba sus apuntes.',
    ],
    [
      {
        correct: 'puso',
        distractors: ['hizo', 'volvió', 'quedó'],
        explanation: '"Ponerse + adjective" expresses a sudden emotional or physical reaction.',
      },
      {
        correct: 'Por lo tanto',
        distractors: ['En cambio', 'A pesar de que', 'No obstante'],
        explanation: '"Por lo tanto" ("therefore") links cause and consequence.',
      },
      {
        correct: 'quedó',
        distractors: ['hizo', 'volvió', 'puso'],
        explanation: '"Quedarse en silencio" describes a resulting state left behind.',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w12_career_profile',
    12,
    'Surgeon Profile Feature',
    'Complete the feature: "After ten years of training, she became a surgeon; her brother, on the other hand, continues researching public law."',
    [
      'Tras diez años de estudio y residencia, Elena se ',
      ' cirujana en el hospital central. Su hermano, ',
      ', ',
      ' investigando derecho ambiental en la universidad.',
    ],
    [
      {
        correct: 'hizo',
        distractors: ['puso', 'quedó', 'llegó'],
        explanation: '"Hacerse" expresses voluntary career/profession transformation ("became a surgeon").',
      },
      {
        correct: 'en cambio',
        distractors: ['por lo tanto', 'es decir', 'a pesar de que'],
        explanation: '"En cambio" ("on the other hand") contrasts two parallel subjects.',
      },
      {
        correct: 'sigue',
        distractors: ['lleva', 'deja de', 'llega a'],
        explanation: '"Seguir + gerund" means "to continue / keep on doing".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w12_tech_essay',
    12,
    'AI Regulation Op-Ed',
    'Complete the op-ed: "Even though the software is fast, it lacks transparency; that is to say, users became skeptical after the audit."',
    [
      '',
      ' el sistema procesa miles de datos por segundo, carece de transparencia; ',
      ', nadie sabe cómo decide. Tras la auditoría, el público se ',
      ' muy escéptico.',
    ],
    [
      {
        correct: 'A pesar de que',
        distractors: ['Por lo tanto', 'Es decir', 'En cambio'],
        explanation: '"A pesar de que" ("even though / despite the fact that") introduces a concession.',
      },
      {
        correct: 'es decir',
        distractors: ['no obstante', 'por lo tanto', 'en cambio'],
        explanation: '"Es decir" ("that is to say") clarifies or restates the preceding point.',
      },
      {
        correct: 'volvió',
        distractors: ['puso', 'hizo', 'quedó'],
        explanation: '"Volverse" expresses a deep or lasting shift in attitude/mindset.',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w12_urban_renewal',
    12,
    'Urban Renewal Report',
    'Complete the report: "The old factory stopped emitting smoke last year; therefore, that neighborhood came to transform the whole riverfront."',
    [
      'La antigua planta industrial ',
      ' emitir gases el año pasado. ',
      ', el proyecto verde ',
      ' transformar por completo la ribera del río.',
    ],
    [
      {
        correct: 'dejó de',
        distractors: ['siguió', 'llevó', 'se puso a'],
        explanation: '"Dejar de + infinitive" means "to stop / quit doing something".',
      },
      {
        correct: 'Por lo tanto',
        distractors: ['No obstante', 'A pesar de que', 'En cambio'],
        explanation: '"Por lo tanto" ("therefore") connects the closure to the transformation.',
      },
      {
        correct: 'llegó a',
        distractors: ['dejó de', 'se quedó', 'siguió'],
        explanation: '"Llegar a + infinitive" highlights culmination ("came to transform").',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w12_solar_policy',
    12,
    'Energy Transition Brief',
    'Complete the brief: "The north invests in solar power; the south, on the other hand, bets on wind. Analysts keep studying costs, yet storage improved."',
    [
      'El norte invierte en energía solar; el sur, ',
      ', apuesta por la eólica. Los analistas ',
      ' evaluando los costos de red; ',
      ', el almacenamiento ha mejorado.',
    ],
    [
      {
        correct: 'en cambio',
        distractors: ['por lo tanto', 'es decir', 'a pesar de que'],
        explanation: '"En cambio" ("on the other hand") sets up a direct regional contrast.',
      },
      {
        correct: 'siguen',
        distractors: ['llevan', 'dejan de', 'llegan a'],
        explanation: '"Seguir + gerund" ("keep evaluating") without a time duration.',
      },
      {
        correct: 'no obstante',
        distractors: ['por lo tanto', 'es decir', 'porque'],
        explanation: '"No obstante" ("nevertheless / however") marks contrast after a semicolon.',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w12_diplomatic_cable',
    12,
    'Diplomatic Mediation Cable',
    'Complete the cable: "The envoy has been mediating for three weeks; even though talks are slow, it became evident that both sides want peace."',
    [
      'La enviada especial ',
      ' tres semanas mediando entre las partes. ',
      ' las sesiones avanzan despacio, ayer se ',
      ' evidente que ambas delegaciones buscan un acuerdo.',
    ],
    [
      {
        correct: 'lleva',
        distractors: ['sigue', 'llega a', 'deja de'],
        explanation: '"Llevar + [three weeks] + gerund" measures ongoing duration.',
      },
      {
        correct: 'A pesar de que',
        distractors: ['Por lo tanto', 'Es decir', 'En cambio'],
        explanation: '"A pesar de que" ("even though") precedes a full subordinate clause.',
      },
      {
        correct: 'hizo',
        distractors: ['puso', 'quedó', 'volvió'],
        explanation: 'Set idiomatic B2 expression: "hacerse evidente" ("to become evident").',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w12_author_shift',
    12,
    'Literary Career Retrospective',
    'Complete the note: "Over the years that novelist became quite reserved; yesterday, however, the audience was left speechless, that is, deeply moved."',
    [
      'Con los años, aquel novelista se ',
      ' muy reservado ante los medios. Ayer, en la lectura final, el público se ',
      ' sin palabras, ',
      ', profundamente conmovido.',
    ],
    [
      {
        correct: 'volvió',
        distractors: ['puso', 'hizo', 'quedó'],
        explanation: 'Gradual, lasting personality change over time uses "volverse".',
      },
      {
        correct: 'quedó',
        distractors: ['hizo', 'puso', 'volvió'],
        explanation: '"Quedarse sin palabras" ("to be left speechless") is a resulting state.',
      },
      {
        correct: 'es decir',
        distractors: ['por lo tanto', 'en cambio', 'no obstante'],
        explanation: '"Es decir" clarifies the preceding phrase ("that is to say").',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w12_public_health',
    12,
    'Public Health Policy Essay',
    'Complete the essay: "Doctors have been promoting prevention for decades; nevertheless, many habits barely changed, so the clinic kept offering workshops."',
    [
      'Los centros médicos ',
      ' décadas promoviendo la prevención diaria. ',
      ', varios hábitos tardaron en cambiar; ',
      ', la clínica sigue ofreciendo talleres abiertos.',
    ],
    [
      {
        correct: 'llevan',
        distractors: ['siguen', 'llegan a', 'dejan de'],
        explanation: 'Duration ("décadas") + ongoing gerund requires "llevan ... promoviendo".',
      },
      {
        correct: 'No obstante',
        distractors: ['Por lo tanto', 'Es decir', 'En cambio'],
        explanation: '"No obstante" ("nevertheless") contrasts decades of effort with slow change.',
      },
      {
        correct: 'por lo tanto',
        distractors: ['en cambio', 'a pesar de que', 'no obstante'],
        explanation: '"Por lo tanto" ("therefore") introduces the logical consequence.',
      },
    ]
  ),
];
