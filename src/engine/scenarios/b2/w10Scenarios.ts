import { ScenarioBlueprint } from '../types';
import { makeB2Cloze } from './b2ScenarioHelper';

export const W10_B2_SCENARIOS: ScenarioBlueprint[] = [
  makeB2Cloze(
    'b2_w10_lab_grant',
    10,
    'Research Lab Grant Memo',
    'Complete the memo: "If the laboratory had more funding, it would expand the study, even if the deadline were tight."',
    [
      'Si nuestro laboratorio ',
      ' más fondos públicos, ',
      ' el estudio clínico este trimestre, aunque el plazo ',
      ' bastante ajustado.',
    ],
    [
      {
        correct: 'tuviera',
        distractors: ['tiene', 'tendría', 'tuvo'],
        explanation: '2nd conditional "si" clause requires imperfect subjunctive: "tuviera".',
      },
      {
        correct: 'ampliaría',
        distractors: ['amplía', 'amplió', 'ampliara'],
        explanation: 'Result clause of a 2nd conditional uses conditional: "ampliaría".',
      },
      {
        correct: 'fuera',
        distractors: ['es', 'fue', 'será'],
        explanation: 'Hypothetical concession ("even if") uses "aunque" + imperfect subjunctive: "fuera".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w10_court_testimony',
    10,
    'Legal Hearing Transcript',
    'Complete the transcript: "The judge asked the witness to speak clearly; I wish we knew the whole truth today."',
    [
      'Ayer la jueza pidió que el testigo ',
      ' con claridad ante el tribunal. Ojalá nosotros ',
      ' toda la verdad hoy, porque sin pruebas no ',
      ' cerrar el caso.',
    ],
    [
      {
        correct: 'hablara',
        distractors: ['habla', 'habló', 'hablaría'],
        explanation: 'Past command/request ("pidió que") triggers imperfect subjunctive: "hablara".',
      },
      {
        correct: 'supiéramos',
        distractors: ['sabemos', 'sabremos', 'sabríamos'],
        explanation: 'Unreal present wish with "ojalá" uses nosotros imperfect subjunctive: "supiéramos".',
      },
      {
        correct: 'podríamos',
        distractors: ['podemos', 'pudimos', 'podamos'],
        explanation: 'Hypothetical consequence ("we would not be able") uses conditional: "podríamos".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w10_climate_debate',
    10,
    'Town Hall Energy Debate',
    'Complete the debate note: "If we reduced traffic noise, the neighborhood would be calmer, even though some drivers already complain."',
    [
      'Si nosotros ',
      ' el ruido del tráfico, el distrito ',
      ' mucho más habitable, aunque algunos conductores ya ',
      ' por los desvíos actuales.',
    ],
    [
      {
        correct: 'redujéramos',
        distractors: ['reducimos', 'reduciríamos', 'redujimos'],
        explanation: 'Imperfect subjunctive of "reducir" comes from preterite "redujeron": "redujéramos".',
      },
      {
        correct: 'sería',
        distractors: ['es', 'fue', 'fuera'],
        explanation: 'Hypothetical outcome in 2nd conditional uses conditional: "sería".',
      },
      {
        correct: 'protestan',
        distractors: ['protesten', 'protestaran', 'protestarían'],
        explanation: '"Aunque" + known current fact ("even though they already complain") uses indicative: "protestan".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w10_patent_review',
    10,
    'Patent Attorney Email',
    'Complete the email: "I would like to review the clause before signing; if the partners could meet tomorrow, we would resolve it."',
    [
      'Estimada Sofía: ',
      ' revisar la cláusula tercera antes de firmar. Si los socios ',
      ' reunirse mañana, nosotros ',
      ' el acuerdo sin demora.',
    ],
    [
      {
        correct: 'Quisiera',
        distractors: ['Quiero', 'Quise', 'Querría'],
        explanation: 'Polite softened request ("I would like") uses imperfect subjunctive: "Quisiera".',
      },
      {
        correct: 'pudieran',
        distractors: ['pueden', 'podrían', 'puedan'],
        explanation: '"Si" + hypothetical condition takes imperfect subjunctive: "pudieran".',
      },
      {
        correct: 'cerraríamos',
        distractors: ['cerramos', 'cerraremos', 'cerráramos'],
        explanation: 'Result clause of 2nd conditional takes conditional: "cerraríamos".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w10_astronomy_note',
    10,
    'Observatory Field Log',
    'Complete the log: "I wish we had a clearer sky tonight! Even if a light fog appears later, we will keep calibrating the telescope."',
    [
      '¡Ojalá ',
      ' un cielo más despejado esta noche! De todos modos, aunque ',
      ' algo de niebla más tarde, nosotros ',
      ' calibrando el telescopio.',
    ],
    [
      {
        correct: 'tuviéramos',
        distractors: ['tenemos', 'tendremos', 'tendríamos'],
        explanation: 'Contrary-to-fact wish right now uses "ojalá" + imperfect subjunctive: "tuviéramos".',
      },
      {
        correct: 'salga',
        distractors: ['sale', 'salió', 'saldría'],
        explanation: 'Future uncertain concession ("even if it appears") uses "aunque" + subjunctive: "salga".',
      },
      {
        correct: 'seguiremos',
        distractors: ['sigamos', 'seguimos', 'seguiríamos'],
        explanation: 'Real future commitment after "aunque + subjunctive" uses future: "seguiremos".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w10_ethics_panel',
    10,
    'Bioethics Committee Brief',
    'Complete the brief: "The panel doubted that the trial was safe; they asked that the lab publish raw data if it wanted renewal."',
    [
      'El comité dudaba de que el ensayo ',
      ' completamente seguro. Exigieron que el equipo ',
      ' los datos brutos si ',
      ' renovar el permiso.',
    ],
    [
      {
        correct: 'fuera',
        distractors: ['es', 'sería', 'sea'],
        explanation: 'Past doubt ("dudaba de que") triggers imperfect subjunctive: "fuera".',
      },
      {
        correct: 'publicara',
        distractors: ['publica', 'publicó', 'publicaría'],
        explanation: 'Past demand ("exigieron que") triggers imperfect subjunctive: "publicara".',
      },
      {
        correct: 'quería',
        distractors: ['querría', 'quiere', 'quiso'],
        explanation: 'In past reported conditions ("if it wanted"), imperfect indicative "quería" fits.',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w10_civic_budget',
    10,
    'City Budget Forum',
    'Complete the forum note: "If the council invested in bike lanes, daily traffic would drop; I hope they listen to residents tomorrow."',
    [
      'Si el ayuntamiento ',
      ' en carriles bici, el tráfico diario ',
      ' bastante. Ojalá los concejales ',
      ' mañana nuestras propuestas.',
    ],
    [
      {
        correct: 'invirtiera',
        distractors: ['invierte', 'invertiría', 'invirtió'],
        explanation: '2nd conditional "si" clause uses imperfect subjunctive (e → i): "invirtiera".',
      },
      {
        correct: 'bajaría',
        distractors: ['baja', 'bajó', 'bajara'],
        explanation: 'Conditional result clause uses "bajaría".',
      },
      {
        correct: 'escuchen',
        distractors: ['escuchan', 'escucharon', 'escucharían'],
        explanation: 'Plausible future hope ("ojalá ... mañana") uses present subjunctive: "escuchen".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w10_mediation_offer',
    10,
    'Contract Negotiation Draft',
    'Complete the draft: "Our union would sign the contract if management guaranteed fair schedules, even though the raise seems modest."',
    [
      'Nuestro sindicato ',
      ' el convenio si la empresa ',
      ' turnos estables, aunque el aumento actual ',
      ' bastante modesto.',
    ],
    [
      {
        correct: 'firmaría',
        distractors: ['firma', 'firmó', 'firmara'],
        explanation: 'Hypothetical agreement ("would sign") uses conditional: "firmaría".',
      },
      {
        correct: 'garantizara',
        distractors: ['garantiza', 'garantizaría', 'garantizó'],
        explanation: 'Condition after "si" requires imperfect subjunctive: "garantizara".',
      },
      {
        correct: 'parece',
        distractors: ['parezca', 'pareciera', 'parecería'],
        explanation: 'Known present fact ("even though the current raise seems") uses indicative: "parece".',
      },
    ]
  ),
  makeB2Cloze(
    'b2_w10_marine_survey',
    10,
    'Ocean Conservation Note',
    'Complete the note: "If we protected this reef, rare species would recover quickly, even if funding remains limited."',
    [
      'Si ',
      ' este arrecife hoy mismo, muchas especies ',
      ' en pocos años. Defenderemos la reserva aunque el apoyo inicial ',
      ' escaso.',
    ],
    [
      {
        correct: 'protegiéramos',
        distractors: ['protegemos', 'protegeríamos', 'protegimos'],
        explanation: '2nd conditional "si" clause uses nosotros imperfect subjunctive: "protegiéramos".',
      },
      {
        correct: 'se recuperarían',
        distractors: ['se recuperan', 'se recuperaron', 'se recuperaran'],
        explanation: 'Result clause of 2nd conditional takes conditional: "se recuperarían".',
      },
      {
        correct: 'sea',
        distractors: ['es', 'fue', 'será'],
        explanation: 'Uncertain/hypothetical future concession uses "aunque" + present subjunctive: "sea".',
      },
    ]
  ),
];
