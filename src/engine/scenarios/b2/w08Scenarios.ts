import { ScenarioBlueprint } from '../types';
import { makeB2Cloze } from './b2ScenarioHelper';

export const W08_B2_SCENARIOS: ScenarioBlueprint[] = [
  makeB2Cloze(
    'b2_w8_roommate_chore',
    8,
    'Roommate Peace Note',
    'Complete the note: "I recommend that you wash the dishes before our guests arrive so that the living room is tidy."',
    [
      'Hola, te recomiendo que ',
      ' los platos hoy antes de que ',
      ' nuestros invitados, para que la sala ',
      ' bien ordenada.',
    ],
    [
      {
        correct: 'laves',
        distractors: ['lavas', 'lavaste', 'lavarás'],
        explanation: '"Recomendar que" triggers present subjunctive (-ar → -es): "laves".',
      },
      {
        correct: 'lleguen',
        distractors: ['llegan', 'llegaron', 'llegarán'],
        explanation: '"Antes de que" always triggers the subjunctive (-gar → guen): "lleguen".',
      },
      {
        correct: 'esté',
        distractors: ['está', 'es', 'sea'],
        explanation: 'Temporary tidy state after "para que" uses subjunctive of estar: "esté".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w8_sister_interview',
    8,
    'Job Interview Encouragement',
    'Complete the text: "I hope your interview goes well! Be calm so that you can explain your experience clearly."',
    [
      '¡Mucha suerte hoy! Espero que tu entrevista ',
      ' muy bien. Respira hondo para que ',
      ' explicar tu experiencia y el equipo ',
      ' tu talento.',
    ],
    [
      {
        correct: 'salga',
        distractors: ['sale', 'salió', 'saldrá'],
        explanation: '"Esperar que" expresses a wish → irregular subjunctive of salir: "salga".',
      },
      {
        correct: 'puedas',
        distractors: ['puedes', 'pudiste', 'podrás'],
        explanation: '"Para que" takes present subjunctive of poder (o → ue): "puedas".',
      },
      {
        correct: 'valore',
        distractors: ['valora', 'valoró', 'valorará'],
        explanation: 'Subjunctive continues after "para que ... y": "valore".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w8_team_deadline',
    8,
    'Project Deadline Memo',
    'Complete the memo: "It is necessary that everyone submit the budget before Friday so that we do not sign without reviewing the figures."',
    [
      'Compañeros: es necesario que todos ',
      ' el presupuesto antes del viernes. No firmemos sin que el director ',
      ' los datos finales y ',
      ' su visto bueno.',
    ],
    [
      {
        correct: 'envíen',
        distractors: ['envían', 'enviaron', 'enviarán'],
        explanation: 'Impersonal necessity ("es necesario que") triggers subjunctive: "envíen".',
      },
      {
        correct: 'revise',
        distractors: ['revisa', 'revisó', 'revisará'],
        explanation: '"Sin que" ("without") always triggers the subjunctive: "revise".',
      },
      {
        correct: 'dé',
        distractors: ['da', 'dio', 'dará'],
        explanation: 'Present subjunctive of "dar" carries a written accent: "dé".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w8_neighbor_noise',
    8,
    'Neighborhood Mediation Note',
    'Complete the note: "It bothers me that the music sounds so loud at midnight; I ask you to lower the volume so we can sleep."',
    [
      'Disculpe, me molesta mucho que la música ',
      ' tan fuerte a medianoche. Le pido que ',
      ' el volumen para que los vecinos ',
      ' descansar.',
    ],
    [
      {
        correct: 'suene',
        distractors: ['suena', 'sonó', 'sonará'],
        explanation: 'Emotional reaction ("me molesta que") triggers subjunctive (o → ue): "suene".',
      },
      {
        correct: 'baje',
        distractors: ['baja', 'bajó', 'bajará'],
        explanation: 'Polite request ("le pido que") triggers usted subjunctive: "baje".',
      },
      {
        correct: 'podamos',
        distractors: ['podemos', 'pudimos', 'podremos'],
        explanation: 'Nosotros subjunctive of "poder" keeps -o-: "podamos".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w8_friend_rumor',
    8,
    'Friendship Trust Text',
    'Complete the text: "I doubt that Clara is angry with you. I am sure she needs time, and I do not think this problem is serious."',
    [
      'Tranquilo, dudo que Clara ',
      ' enojada contigo. Estoy seguro de que ella solo ',
      ' unos días de calma, y no creo que este asunto ',
      ' grave.',
    ],
    [
      {
        correct: 'esté',
        distractors: ['está', 'estuvo', 'estará'],
        explanation: 'Doubt ("dudo que") triggers present subjunctive: "esté".',
      },
      {
        correct: 'necesita',
        distractors: ['necesite', 'necesitó', 'necesitara'],
        explanation: 'Affirmative certainty ("estoy seguro de que") stays in the indicative: "necesita".',
      },
      {
        correct: 'sea',
        distractors: ['es', 'fue', 'será'],
        explanation: 'Denial ("no creo que") triggers subjunctive of ser: "sea".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w8_clinic_follow',
    8,
    'Doctor’s Follow-Up Slip',
    'Complete the slip: "The doctor advises that you rest this week and avoid lifting weight unless the pain disappears completely."',
    [
      'La doctora aconseja que ',
      ' reposo esta semana y no cargues peso, a menos que el dolor ',
      ' por completo. Es verdad que la recuperación ',
      ' paciencia.',
    ],
    [
      {
        correct: 'guardes',
        distractors: ['guardas', 'guardaste', 'guardarás'],
        explanation: '"Aconsejar que" triggers subjunctive for tú: "guardes".',
      },
      {
        correct: 'desaparezca',
        distractors: ['desaparece', 'desapareció', 'desaparecerá'],
        explanation: '"A menos que" ("unless") always triggers subjunctive (-cer → -zca): "desaparezca".',
      },
      {
        correct: 'exige',
        distractors: ['exija', 'exigió', 'exigiera'],
        explanation: '"Es verdad que" states a known fact → indicative: "exige".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w8_family_trip',
    8,
    'Family Reunion Plan',
    'Complete the message: "It is a shame that Aunt Elena cannot travel in July; I hope our cousins come as soon as classes end."',
    [
      'Es una lástima que la tía Elena no ',
      ' viajar en julio. Ojalá nuestros primos ',
      ' a visitarnos en cuanto ',
      ' las clases de verano.',
    ],
    [
      {
        correct: 'pueda',
        distractors: ['puede', 'pudo', 'podrá'],
        explanation: 'Value judgment ("es una lástima que") takes subjunctive: "pueda".',
      },
      {
        correct: 'vengan',
        distractors: ['vienen', 'vinieron', 'vendrán'],
        explanation: '"Ojalá" triggers subjunctive ("venir" → "vengan").',
      },
      {
        correct: 'terminen',
        distractors: ['terminan', 'terminaron', 'terminarán'],
        explanation: 'Pending future time after "en cuanto" takes subjunctive: "terminen".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w8_mentorship_chat',
    8,
    'Career Mentor Email',
    'Complete the email: "It is important that you know the market before negotiating, although I think your proposal already has strong support."',
    [
      'Estimado Lucas: es importante que ',
      ' bien el mercado antes de negociar. Creo que tu propuesta ya ',
      ' mucho apoyo, pero te sugiero que ',
      ' dos cifras más.',
    ],
    [
      {
        correct: 'conozcas',
        distractors: ['conoces', 'conociste', 'conocerás'],
        explanation: '"Es importante que" triggers subjunctive (-cer → -zca): "conozcas".',
      },
      {
        correct: 'tiene',
        distractors: ['tenga', 'tuvo', 'tendrá'],
        explanation: 'Affirmative belief ("creo que") takes the indicative: "tiene".',
      },
      {
        correct: 'incluyas',
        distractors: ['incluyes', 'incluiste', 'incluirás'],
        explanation: '"Sugerir que" triggers subjunctive (-uir → -uya): "incluyas".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w8_concert_rain',
    8,
    'Outdoor Concert Backup',
    'Complete the text: "I am glad you bought tickets! Bring a raincoat in case it rains tonight, provided that the stage stays open."',
    [
      '¡Qué alegría que ',
      ' conseguido entradas! Lleva un impermeable en caso de que ',
      ' esta noche; iremos con tal de que no ',
      ' tormenta eléctrica.',
    ],
    [
      {
        correct: 'hayas',
        distractors: ['has', 'habías', 'hubiste'],
        explanation: 'Emotion about a recent past action uses present perfect subjunctive: "hayas".',
      },
      {
        correct: 'llueva',
        distractors: ['llueve', 'llovió', 'lloverá'],
        explanation: '"En caso de que" always triggers subjunctive: "llueva".',
      },
      {
        correct: 'haya',
        distractors: ['hay', 'hubo', 'habrá'],
        explanation: '"Con tal de que" ("provided that") triggers subjunctive of haber: "haya".',
      },
    ]
  ),
];
