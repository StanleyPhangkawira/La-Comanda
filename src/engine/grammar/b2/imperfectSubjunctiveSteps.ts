import { InputMode } from '../../../types/game';
import { pickFreshId } from '../../shiftSession';
import { pickRandom, shuffleArray } from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';

interface B2PromptItem {
  id: string;
  en: string;
  es: string;
  answer: string;
  distractors: [string, string, string];
  alternatives?: string[];
  explanation: string;
}

const STEP_62_ITEMS: B2PromptItem[] = [
  {
    id: 's62_tuviera',
    en: 'The lawyer requested that the witness have more time to testify.',
    es: 'La abogada pidió que el testigo ___ más tiempo para declarar.',
    answer: 'tuviera',
    distractors: ['tenía', 'tendrá', 'tiene'],
    alternatives: ['tuviese'],
    explanation: 'Past request ("pidió que") triggers imperfect subjunctive: "tuvieron" -> "tuviera".',
  },
  {
    id: 's62_pudiera',
    en: 'They doubted that the laboratory could verify the sample that night.',
    es: 'Dudaban de que el laboratorio ___ verificar la muestra esa noche.',
    answer: 'pudiera',
    distractors: ['podía', 'podrá', 'puede'],
    alternatives: ['pudiese'],
    explanation: 'Past doubt ("dudaban de que") requires imperfect subjunctive: "pudieron" -> "pudiera".',
  },
  {
    id: 's62_fuera',
    en: 'The panel did not believe that the new law was fair for small towns.',
    es: 'El comité no creía que la nueva ley ___ justa para los pueblos pequeños.',
    answer: 'fuera',
    distractors: ['era', 'será', 'es'],
    alternatives: ['fuese'],
    explanation: 'Negated past belief ("no creía que") takes imperfect subjunctive of "ser": "fueron" -> "fuera".',
  },
  {
    id: 's62_hiciera',
    en: 'The director insisted that the team do a second trial.',
    es: 'La directora insistió en que el equipo ___ una segunda prueba.',
    answer: 'hiciera',
    distractors: ['hacía', 'hizo', 'hará'],
    alternatives: ['hiciese'],
    explanation: 'Past insistence ("insistió en que") uses imperfect subjunctive of "hacer": "hicieron" -> "hiciera".',
  },
  {
    id: 's62_hablara',
    en: 'The moderator asked each candidate to speak for two minutes.',
    es: 'El moderador pidió que cada candidato ___ durante dos minutos.',
    answer: 'hablara',
    distractors: ['hablaba', 'habló', 'hablará'],
    alternatives: ['hablase'],
    explanation: 'Regular -ar imperfect subjunctive drops "-ron" from "hablaron" + "-ra": "hablara".',
  },
  {
    id: 's62_supiera',
    en: 'It surprised the jury that nobody knew the exact date of the contract.',
    es: 'Sorprendió al jurado que nadie ___ la fecha exacta del contrato.',
    answer: 'supiera',
    distractors: ['sabía', 'supo', 'sabe'],
    alternatives: ['supiese'],
    explanation: 'Past emotional reaction ("sorprendió que") triggers imperfect subjunctive of "saber": "supiera".',
  },
  {
    id: 's62_tuvieramos',
    en: 'The scientist recommended that we have a backup plan before launching.',
    es: 'La científica recomendó que nosotros ___ un plan de respaldo antes del lanzamiento.',
    answer: 'tuviéramos',
    distractors: ['teníamos', 'tendremos', 'tengamos'],
    alternatives: ['tuviésemos'],
    explanation: 'Nosotros imperfect subjunctive always carries an accent before "-ramos": "tuviéramos".',
  },
  {
    id: 's62_quisiera',
    en: 'I would like to raise an objection regarding the third clause.',
    es: '___ presentar una objeción sobre la tercera cláusula.',
    answer: 'Quisiera',
    distractors: ['Quería', 'Quiso', 'Querrá'],
    alternatives: ['Quisiese', 'quisiera'],
    explanation: '"Quisiera" (imperfect subjunctive of "querer") is the standard polite B2 form for "I would like".',
  },
  {
    id: 's62_vinieran',
    en: 'It was essential that independent observers come to the debate.',
    es: 'Era imprescindible que ___ observadores independientes al debate.',
    answer: 'vinieran',
    distractors: ['venían', 'vienen', 'vendrán'],
    alternatives: ['viniesen'],
    explanation: '"Era imprescindible que" triggers imperfect subjunctive of "venir": "vinieron" -> "vinieran".',
  },
];

const STEP_63_ITEMS: B2PromptItem[] = [
  {
    id: 's63_si_tuviera',
    en: 'If we had cleaner energy, emissions would drop rapidly.',
    es: 'Si ___ energía más limpia, las emisiones bajarían rápidamente.',
    answer: 'tuviéramos',
    distractors: ['tendríamos', 'tenemos', 'tendremos'],
    alternatives: ['tuviésemos'],
    explanation: 'Never put conditional after "si"! 2nd conditional uses "si" + imperfect subjunctive ("tuviéramos").',
  },
  {
    id: 's63_si_aprobaria',
    en: 'If the bill included clear safeguards, the senate would approve it.',
    es: 'Si el proyecto incluyera garantías claras, el senado lo ___.',
    answer: 'aprobaría',
    distractors: ['aprobara', 'aprueba', 'aprobó'],
    explanation: 'The result clause of a 2nd conditional takes the conditional (-ía): "aprobaría".',
  },
  {
    id: 's63_si_pudiera',
    en: 'If I could repeat the experiment, I would measure the temperature every minute.',
    es: 'Si ___ repetir el experimento, mediría la temperatura cada minuto.',
    answer: 'pudiera',
    distractors: ['podría', 'puedo', 'podré'],
    alternatives: ['pudiese'],
    explanation: 'After "si" in a hypothetical clause, use imperfect subjunctive ("pudiera"), never "podría".',
  },
  {
    id: 's63_si_fuera',
    en: 'The court would reopen the case if the testimony were consistent.',
    es: 'El tribunal reabriría el caso si el testimonio ___ coherente.',
    answer: 'fuera',
    distractors: ['sería', 'es', 'será'],
    alternatives: ['fuese'],
    explanation: 'Even when "si" comes second, it still requires imperfect subjunctive ("fuera").',
  },
  {
    id: 's63_si_supiera',
    en: 'If the journalist knew the source, she would protect her identity.',
    es: 'Si la periodista ___ la fuente, protegería su identidad.',
    answer: 'supiera',
    distractors: ['sabría', 'sabe', 'sabía'],
    alternatives: ['supiese'],
    explanation: '2nd conditional "si" clause uses imperfect subjunctive of "saber": "supiera".',
  },
  {
    id: 's63_si_reduciria',
    en: 'If the city funded public rail, traffic would decrease by half.',
    es: 'Si la ciudad financiara el tren público, el tráfico se ___ a la mitad.',
    answer: 'reduciría',
    distractors: ['redujera', 'reduce', 'redujo'],
    explanation: 'Paired with "si financiara", the hypothetical result uses the conditional: "reduciría".',
  },
  {
    id: 's63_si_hicieran',
    en: 'If they made the contract simpler, more citizens would understand it.',
    es: 'Si ___ el contrato más sencillo, más ciudadanos lo entenderían.',
    answer: 'hicieran',
    distractors: ['harían', 'hacen', 'hicieron'],
    alternatives: ['hiciesen'],
    explanation: '"Si" + imperfect subjunctive ("hicieran") sets up the hypothetical conditional ("entenderían").',
  },
  {
    id: 's63_si_aceptaria',
    en: 'I would accept the hypothesis if the data confirmed the pattern.',
    es: 'Yo ___ la hipótesis si los datos confirmaran el patrón.',
    answer: 'aceptaría',
    distractors: ['aceptara', 'acepto', 'acepté'],
    explanation: 'The main result clause takes conditional ("aceptaría") paired with "si confirmaran".',
  },
];

const STEP_64_ITEMS: B2PromptItem[] = [
  {
    id: 's64_pres_lleguen',
    en: 'I hope the negotiators reach an agreement tonight. (plausible)',
    es: 'Ojalá los negociadores ___ a un acuerdo esta noche.',
    answer: 'lleguen',
    distractors: ['llegaran', 'llegan', 'llegarán'],
    explanation: 'A plausible future hope after "ojalá" uses the present subjunctive ("lleguen").',
  },
  {
    id: 's64_imp_tuviera',
    en: 'I wish I had more evidence right now. (contrary to fact)',
    es: 'Ojalá ___ más pruebas en este momento.',
    answer: 'tuviera',
    distractors: ['tenga', 'tengo', 'tendría'],
    alternatives: ['tuviese'],
    explanation: 'A wish contrary to present reality uses "ojalá" + imperfect subjunctive ("tuviera").',
  },
  {
    id: 's64_pres_funcione',
    en: 'I hope the new vaccine works in the clinical trial. (realistic hope)',
    es: 'Ojalá la nueva vacuna ___ en el ensayo clínico.',
    answer: 'funcione',
    distractors: ['funcionara', 'funciona', 'funcionará'],
    explanation: 'Realistic future outcome with "ojalá" takes present subjunctive ("funcione").',
  },
  {
    id: 's64_imp_fuera',
    en: 'I wish the legal process were faster than it is. (unreal present)',
    es: 'Ojalá el proceso legal ___ más rápido de lo que es.',
    answer: 'fuera',
    distractors: ['sea', 'es', 'sería'],
    alternatives: ['fuese'],
    explanation: 'Wishing against current reality ("de lo que es") requires imperfect subjunctive ("fuera").',
  },
  {
    id: 's64_imp_pudieran',
    en: 'I wish all schools could afford a science lab today. (contrary to fact)',
    es: 'Ojalá todas las escuelas ___ costear hoy un laboratorio de ciencias.',
    answer: 'pudieran',
    distractors: ['puedan', 'pueden', 'podrían'],
    alternatives: ['pudiesen'],
    explanation: 'An unreal present wish uses "ojalá" + imperfect subjunctive ("pudieran").',
  },
  {
    id: 's64_pres_apruebe',
    en: 'I hope the assembly approves the budget tomorrow. (still possible)',
    es: 'Ojalá la asamblea ___ el presupuesto mañana.',
    answer: 'apruebe',
    distractors: ['aprobara', 'aprueba', 'aprobará'],
    explanation: 'An open, plausible event tomorrow uses "ojalá" + present subjunctive ("apruebe").',
  },
  {
    id: 's64_imp_supieramos',
    en: 'I wish we knew what actually caused the power failure. (we do not)',
    es: 'Ojalá ___ qué causó realmente el fallo eléctrico.',
    answer: 'supiéramos',
    distractors: ['sepamos', 'sabemos', 'sabríamos'],
    alternatives: ['supiésemos'],
    explanation: 'Wishing we knew something we currently do not takes imperfect subjunctive ("supiéramos").',
  },
  {
    id: 's64_pres_escuche',
    en: 'I hope the committee listens to the scientists at the hearing. (possible)',
    es: 'Ojalá el comité ___ a los científicos en la audiencia.',
    answer: 'escuche',
    distractors: ['escuchara', 'escucha', 'escuchará'],
    explanation: 'A realistic upcoming wish uses "ojalá" + present subjunctive ("escuche").',
  },
];

const STEP_65_ITEMS: B2PromptItem[] = [
  {
    id: 's65_ind_son',
    en: 'Even though the results are clear, the debate continues. (known fact)',
    es: 'Aunque los resultados ___ claros, el debate continúa.',
    answer: 'son',
    distractors: ['sean', 'fueran', 'serían'],
    explanation: 'Known fact ("even though they are clear") uses "aunque" + indicative ("son").',
  },
  {
    id: 's65_subj_sea',
    en: 'Even if the reform is unpopular, we will defend it next month. (hypothetical)',
    es: 'Aunque la reforma ___ impopular, la defenderemos el próximo mes.',
    answer: 'sea',
    distractors: ['es', 'era', 'fue'],
    explanation: 'Uncertain/hypothetical future ("even if it turns out...") takes "aunque" + subjunctive ("sea").',
  },
  {
    id: 's65_ind_cuesta',
    en: 'Even though the test actually costs a lot, the clinic already pays for it. (fact)',
    es: 'Aunque la prueba ___ mucho, la clínica ya la cubre.',
    answer: 'cuesta',
    distractors: ['cueste', 'costara', 'costaría'],
    explanation: 'Stating an acknowledged current fact uses indicative after "aunque" ("cuesta").',
  },
  {
    id: 's65_subj_llueva',
    en: 'Even if it rains during the rally, the citizens will march. (not yet known)',
    es: 'Aunque ___ durante la marcha, los ciudadanos saldrán a la calle.',
    answer: 'llueva',
    distractors: ['llueve', 'llovió', 'lloverá'],
    explanation: 'Future hypothetical weather ("even if it rains") uses "aunque" + subjunctive ("llueva").',
  },
  {
    id: 's65_ind_existe',
    en: 'Even though the regulation already exists, few companies follow it. (known fact)',
    es: 'Aunque la normativa ya ___, pocas empresas la cumplen.',
    answer: 'existe',
    distractors: ['exista', 'existiera', 'existiría'],
    explanation: '"Ya" confirms the regulation is a known reality, so "aunque" takes indicative ("existe").',
  },
  {
    id: 's65_subj_tengan',
    en: 'Even if they have doubts tomorrow, they must sign the protocol. (hypothetical)',
    es: 'Aunque ___ dudas mañana, deberán firmar el protocolo.',
    answer: 'tengan',
    distractors: ['tienen', 'tuvieron', 'tendrán'],
    explanation: 'Hypothetical future condition ("even if they have") requires subjunctive ("tengan").',
  },
  {
    id: 's65_subj_parezca',
    en: 'Even if the clause seems minor, it could change the verdict. (uncertain/concessive)',
    es: 'Aunque la cláusula ___ menor, podría cambiar el veredicto.',
    answer: 'parezca',
    distractors: ['parece', 'pareció', 'parecerá'],
    explanation: 'Hypothetical or concessive "even if it may seem" takes subjunctive ("parezca").',
  },
  {
    id: 's65_ind_falta',
    en: 'Even though funding is currently lacking, the lab keeps working. (known fact)',
    es: 'Aunque actualmente ___ presupuesto, el laboratorio sigue trabajando.',
    answer: 'falta',
    distractors: ['falte', 'faltara', 'faltaría'],
    explanation: 'Reporting a real present fact ("actualmente") uses indicative after "aunque" ("falta").',
  },
];

function buildPromptOutput(
  ctx: StepBuildContext,
  pool: B2PromptItem[],
  allowedModes: InputMode[]
): StepBuildOutput {
  const pickedId = pickFreshId(
    pool.map((item) => item.id),
    ctx.tracker
  );
  const item = pool.find((entry) => entry.id === pickedId) || pickRandom(pool);
  const mode = ctx.chooseMode(allowedModes);
  const choices =
    mode === 'BINARY_TOGGLE'
      ? shuffleArray([item.answer, item.distractors[0]])
      : uniqueFourChoices(item.answer, item.distractors);

  return {
    conceptId: item.id,
    frameId: `${item.id}_${mode}`,
    question: {
      id: ctx.qId,
      stepId: ctx.stepId,
      stepTitle: ctx.stepTitle,
      inputMode: mode,
      tableLabel: ctx.tableLabel,
      dishName: ctx.dishName,
      englishPrompt: item.en,
      spanishPrompt: item.es,
      choices,
      correctAnswer: item.answer,
      acceptedAlternatives: item.alternatives,
      explanation: item.explanation,
    },
  };
}

export function buildImperfectSubjunctiveStep(ctx: StepBuildContext): StepBuildOutput | null {
  switch (ctx.stepId) {
    case 62:
      return buildPromptOutput(ctx, STEP_62_ITEMS, ['FOUR_CHOICE', 'CLOZE', 'BINARY_TOGGLE']);
    case 63:
      return buildPromptOutput(ctx, STEP_63_ITEMS, ['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
    case 64:
      return buildPromptOutput(ctx, STEP_64_ITEMS, ['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']);
    case 65:
      return buildPromptOutput(ctx, STEP_65_ITEMS, ['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']);
    default:
      return null;
  }
}
