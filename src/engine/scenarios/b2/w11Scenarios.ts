import { ScenarioBlueprint } from '../types';
import { makeB2Cloze } from './b2ScenarioHelper';

export const W11_B2_SCENARIOS: ScenarioBlueprint[] = [
  makeB2Cloze(
    'b2_w11_film_review',
    11,
    'Film Festival Review',
    'Complete the review: "We met the director whose film opened the festival. What impresses most is the photography; I would have chosen another ending."',
    [
      'Anoche conocimos a la directora ',
      ' película inauguró el festival de otoño. ',
      ' más impresiona de la cinta es la fotografía, aunque yo ',
      ' elegido un final distinto.',
    ],
    [
      {
        correct: 'cuya',
        distractors: ['cuyo', 'quien', 'que'],
        explanation: '"Cuyo/cuya" ("whose") agrees with the possessed noun "película" (fem. sg.) → "cuya".',
      },
      {
        correct: 'Lo que',
        distractors: ['El que', 'La que', 'Quien'],
        explanation: '"Lo que" introduces an abstract idea ("what impresses most").',
      },
      {
        correct: 'habría',
        distractors: ['habrá', 'hubiera', 'he'],
        explanation: 'Conditional perfect ("I would have chosen") uses "habría elegido".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w11_book_club',
    11,
    'Literary Club Message',
    'Complete the message: "If I had read the biography earlier, I would have understood the reference. This edition is the one that includes notes."',
    [
      'Si yo ',
      ' leído la biografía antes de la charla, ',
      ' entendido la alusión histórica. Por cierto, esta edición es ',
      ' incluye cartas inéditas.',
    ],
    [
      {
        correct: 'hubiera',
        distractors: ['habría', 'había', 'he'],
        explanation: '3rd conditional "si" clause requires pluperfect subjunctive: "hubiera leído".',
      },
      {
        correct: 'habría',
        distractors: ['hubiera', 'habrá', 'había'],
        explanation: '3rd conditional result clause uses conditional perfect: "habría entendido".',
      },
      {
        correct: 'la que',
        distractors: ['lo que', 'el que', 'cuya'],
        explanation: 'Refers back to feminine singular "esta edición" → "la que" ("the one that").',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w11_therapy_journal',
    11,
    'Psychology Workshop Note',
    'Complete the note: "The hardest part of change is admitting doubt. The fact that so many neighbors participate shows real trust."',
    [
      '',
      ' de cualquier cambio personal es aceptar las dudas. Por eso valoramos mucho ',
      ' tanta gente ',
      ' en los talleres comunitarios.',
    ],
    [
      {
        correct: 'Lo difícil',
        distractors: ['El difícil', 'La difícil', 'Lo que difícil'],
        explanation: 'Neuter "lo" + masculine singular adjective nominalizes "the hard part": "Lo difícil".',
      },
      {
        correct: 'el hecho de que',
        distractors: ['lo bueno de que', 'por lo tanto', 'cuyo hecho'],
        explanation: '"El hecho de que" ("the fact that") packages a full clause as a noun phrase.',
      },
      {
        correct: 'participe',
        distractors: ['participa', 'participó', 'participará'],
        explanation: 'Evaluative reaction ("valoramos el hecho de que") triggers subjunctive: "participe".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w11_architecture_tour',
    11,
    'Heritage Restoration Brochure',
    'Complete the brochure: "By November they will already have finished the dome, whose frescoes date from 1780; this wing is the one that opens first."',
    [
      'Para noviembre los restauradores ya ',
      ' terminado la cúpula central, ',
      ' frescos datan de 1780. Esta galería norte es ',
      ' abrirá primero al público.',
    ],
    [
      {
        correct: 'habrán',
        distractors: ['habrían', 'hubieran', 'han'],
        explanation: 'Completed action before a future deadline ("para noviembre") uses future perfect: "habrán".',
      },
      {
        correct: 'cuyos',
        distractors: ['cuya', 'cuyo', 'quienes'],
        explanation: '"Cuyos" agrees with masculine plural "frescos" ("whose frescoes").',
      },
      {
        correct: 'la que',
        distractors: ['el que', 'lo que', 'los que'],
        explanation: 'Agrees with feminine singular "esta galería" → "la que".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w11_historical_regret',
    11,
    'Diplomatic Memoir Excerpt',
    'Complete the excerpt: "The conflict would have ended sooner if both delegations had spoken openly. The strange thing is that nobody kept minutes."',
    [
      'El conflicto ',
      ' terminado meses antes si ambas delegaciones ',
      ' dialogado sin reservas. ',
      ' es que nadie conservó las actas.',
    ],
    [
      {
        correct: 'habría',
        distractors: ['hubiera', 'habrá', 'había'],
        explanation: '3rd conditional result clause ("would have ended") uses "habría terminado".',
      },
      {
        correct: 'hubieran',
        distractors: ['habrían', 'han', 'habían'],
        explanation: '3rd conditional "si" clause with plural subject uses "hubieran dialogado".',
      },
      {
        correct: 'Lo curioso',
        distractors: ['El curioso', 'La curiosa', 'Cuyo curioso'],
        explanation: 'Abstract nominalization ("the strange/curious thing") uses "Lo curioso".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w11_art_exhibit',
    11,
    'Gallery Curator Note',
    'Complete the note: "The artist must have painted this canvas during her youth; what surprises critics is the bold color of her sketches."',
    [
      'Según los expertos, la pintora ',
      ' creado este lienzo en su juventud. ',
      ' más sorprende a la crítica es la fuerza de ',
      ' bocetos preliminares.',
    ],
    [
      {
        correct: 'habrá',
        distractors: ['habría', 'hubiera', 'ha'],
        explanation: 'Conjecture about a past action ("must have created") uses future perfect: "habrá".',
      },
      {
        correct: 'Lo que',
        distractors: ['El que', 'Cuyo', 'La que'],
        explanation: '"What surprises critics most" (whole concept) uses "Lo que".',
      },
      {
        correct: 'sus',
        distractors: ['cuyas', 'cuyo', 'los que'],
        explanation: 'Possessive before plural "bocetos" is "sus" ("her sketches").',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w11_sociology_poll',
    11,
    'Urban Sociology Abstract',
    'Complete the abstract: "Without that grant, we would not have finished the survey. Those who live downtown prioritize green spaces."',
    [
      'Sin esa beca pública, no ',
      ' podido completar la encuesta vecinal. Según los datos, ',
      ' viven en el centro priorizan los parques, y ',
      ' más preocupa es la vivienda.',
    ],
    [
      {
        correct: 'habríamos',
        distractors: ['hubiéramos', 'habremos', 'hemos'],
        explanation: '"Without that grant, we would not have..." uses conditional perfect: "habríamos".',
      },
      {
        correct: 'los que',
        distractors: ['lo que', 'la que', 'cuyos'],
        explanation: 'Plural people ("those who live") uses "los que".',
      },
      {
        correct: 'lo que',
        distractors: ['el que', 'los que', 'cuyo'],
        explanation: 'Abstract concept ("what worries most") uses neuter "lo que".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w11_symphony_post',
    11,
    'Concert Hall Postcard',
    'Complete the post: "If we had booked earlier, we would have gotten front seats! The best part was the cello solo."',
    [
      '¡Qué concierto tan brillante! Si ',
      ' reservado las entradas en marzo, ',
      ' conseguido mejores asientos. Aun así, ',
      ' de la noche fue el solo de violonchelo.',
    ],
    [
      {
        correct: 'hubiéramos',
        distractors: ['habríamos', 'habemos', 'habíamos'],
        explanation: '3rd conditional "si" clause for nosotros uses "hubiéramos reservado".',
      },
      {
        correct: 'habríamos',
        distractors: ['hubiéramos', 'habremos', 'hemos'],
        explanation: '3rd conditional result for nosotros uses "habríamos conseguido".',
      },
      {
        correct: 'lo mejor',
        distractors: ['el mejor', 'la mejor', 'los mejores'],
        explanation: 'Abstract superlative ("the best part") uses neuter "lo mejor".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w11_biography_note',
    11,
    'Author Biography Blurb',
    'Complete the blurb: "By next spring she will have published eight essays; she is a thinker whose arguments have shaped modern debate."',
    [
      'Para la próxima primavera la autora ',
      ' publicado ocho ensayos fundamentales. Es una pensadora ',
      ' argumentos siguen vigentes y ',
      ' obra inspira a nuevas generaciones.',
    ],
    [
      {
        correct: 'habrá',
        distractors: ['habría', 'hubiera', 'ha'],
        explanation: 'Future completion ("by next spring she will have published") uses "habrá".',
      },
      {
        correct: 'cuyos',
        distractors: ['cuya', 'cuyo', 'quienes'],
        explanation: '"Cuyos" agrees with masculine plural "argumentos".',
      },
      {
        correct: 'cuya',
        distractors: ['cuyo', 'cuyos', 'lo que'],
        explanation: '"Cuya" agrees with feminine singular "obra" ("whose work").',
      },
    ]
  ),
];
