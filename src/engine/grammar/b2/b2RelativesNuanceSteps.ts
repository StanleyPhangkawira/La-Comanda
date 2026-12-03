import { InputMode } from '../../../types/game';
import { pickFreshId } from '../../shiftSession';
import { pickRandom, shuffleArray } from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';

interface B2NuanceItem {
  id: string;
  en: string;
  es: string;
  answer: string;
  distractors: [string, string, string];
  alternatives?: string[];
  explanation: string;
}

const STEP_70_ITEMS: B2NuanceItem[] = [
  {
    id: 's70_puso_nervioso',
    en: 'The diplomat became visibly nervous during the press conference.',
    es: 'El diplomático ___ visiblemente nervioso durante la rueda de prensa.',
    answer: 'se puso',
    distractors: ['se hizo', 'se volvió', 'se quedó'],
    explanation: 'Sudden emotional or physical states ("nervous, pale, happy") use "ponerse": "se puso".',
  },
  {
    id: 's70_hizo_arquitecta',
    en: 'After years of training, she became an urban architect.',
    es: 'Tras años de formación, ella ___ arquitecta urbana.',
    answer: 'se hizo',
    distractors: ['se puso', 'se volvió', 'se quedó'],
    explanation: 'Voluntary effort, career, or ideology shifts take "hacerse": "se hizo".',
  },
  {
    id: 's70_volvio_esceptico',
    en: 'After the scandal, the columnist became deeply skeptical.',
    es: 'Después del escándalo, el columnista ___ profundamente escéptico.',
    answer: 'se volvió',
    distractors: ['se puso', 'se hizo', 'se quedó'],
    explanation: 'Lasting or profound shifts in personality or attitude use "volverse": "se volvió".',
  },
  {
    id: 's70_quedo_sorprendido',
    en: 'The entire audience was left speechless after the announcement.',
    es: 'Todo el público ___ sin palabras tras el anuncio.',
    answer: 'se quedó',
    distractors: ['se hizo', 'se puso', 'se volvió'],
    explanation: 'A resulting state left behind after an event ("speechless, astonished") uses "quedarse": "se quedó".',
  },
  {
    id: 's70_puso_enfermo',
    en: 'The envoy suddenly fell ill right before the summit.',
    es: 'El enviado ___ enfermo de repente justo antes de la cumbre.',
    answer: 'se puso',
    distractors: ['se volvió', 'se hizo', 'se quedó'],
    explanation: 'Sudden physical changes like falling ill or turning pale use "ponerse": "se puso enfermo".',
  },
  {
    id: 's70_hizo_famoso',
    en: 'Her investigative essay gradually became famous across Europe.',
    es: 'Su ensayo de investigación ___ famoso en toda Europa.',
    answer: 'se hizo',
    distractors: ['se quedó', 'se puso', 'se volvió'],
    explanation: 'Gradual status or fame ("become famous, rich, popular") uses "hacerse": "se hizo".',
  },
  {
    id: 's70_quedo_callado',
    en: 'When asked about the leak, the spokesperson remained completely silent.',
    es: 'Cuando le preguntaron por la filtración, el portavoz ___ completamente callado.',
    answer: 'se quedó',
    distractors: ['se puso', 'se hizo', 'se volvió'],
    explanation: 'Remaining in a resulting state ("silent, still, blank") uses "quedarse": "se quedó".',
  },
  {
    id: 's70_volvio_imprescindible',
    en: 'Within a decade, clean water became an urgent global issue.',
    es: 'En una década, el agua potable ___ un asunto global urgente.',
    answer: 'se volvió',
    distractors: ['se puso', 'se quedó', 'se hizo'],
    explanation: 'A major lasting transformation uses "volverse": "se volvió".',
  },
  {
    id: 's70_hizo_voluntario',
    en: 'He chose to become a volunteer for the humanitarian mission.',
    es: 'Él decidió ___ voluntario en la misión humanitaria.',
    answer: 'hacerse',
    distractors: ['ponerse', 'volverse', 'quedarse'],
    explanation: 'Deliberately adopting a role or commitment uses "hacerse": "decidió hacerse voluntario".',
  },
];

const STEP_71_ITEMS: B2NuanceItem[] = [
  {
    id: 's71_llevan_negociando',
    en: 'The delegations have been negotiating the climate pact for eight months.',
    es: 'Las delegaciones ___ ocho meses negociando el pacto climático.',
    answer: 'llevan',
    distractors: ['siguen', 'dejan', 'llegan'],
    explanation: 'Ongoing duration with a time expression ("ocho meses") uses "llevar + [time] + gerund".',
  },
  {
    id: 's71_sigue_creciendo',
    en: 'Despite the slowdown, renewable capacity keeps growing every quarter.',
    es: 'A pesar de la desaceleración, la capacidad renovable ___ creciendo cada trimestre.',
    answer: 'sigue',
    distractors: ['lleva', 'deja', 'llega'],
    explanation: 'Continuation of an action ("keeps growing") uses "seguir + gerund": "sigue creciendo".',
  },
  {
    id: 's71_llego_a_ser',
    en: 'From a small local journal, it eventually became an international reference.',
    es: 'De una revista local, ___ una referencia internacional.',
    answer: 'llegó a ser',
    distractors: ['dejó de ser', 'siguió siendo', 'llevó siendo'],
    explanation: 'Culminating achievement ("eventually became / came to be") uses "llegar a + infinitive".',
  },
  {
    id: 's71_dejo_de_depender',
    en: 'Last year the island stopped depending on imported diesel.',
    es: 'El año pasado la isla ___ del diésel importado.',
    answer: 'dejó de depender',
    distractors: ['llegó a depender', 'siguió dependiendo', 'llevó dependiendo'],
    explanation: 'Cessation of an ongoing habit or state ("stopped depending") uses "dejar de + infinitive".',
  },
  {
    id: 's71_llevo_investigando',
    en: 'I have been researching urban mobility for six years.',
    es: '___ seis años investigando la movilidad urbana.',
    answer: 'Llevo',
    distractors: ['Sigo', 'Dejo', 'Llego'],
    alternatives: ['llevo'],
    explanation: '"Llevo + [duration] + gerund" expresses how long an ongoing action has lasted.',
  },
  {
    id: 's71_llegaron_a_comprender',
    en: 'Only after the debate did the rivals manage to understand each other.',
    es: 'Solo tras el debate los rivales ___ comprenderse mutuamente.',
    answer: 'llegaron a',
    distractors: ['dejaron de', 'siguieron', 'llevaron'],
    explanation: '"Llegar a + infinitive" expresses reaching a milestone ("managed to / came to").',
  },
  {
    id: 's71_siguen_defendiendo',
    en: 'Independent journalists still keep defending press freedom.',
    es: 'Los periodistas independientes ___ defendiendo la libertad de prensa.',
    answer: 'siguen',
    distractors: ['llevan', 'dejan de', 'llegan a'],
    explanation: 'Without a stated time span, "keep on doing" uses "seguir + gerund": "siguen defendiendo".',
  },
  {
    id: 's71_dejaron_de_publicar',
    en: 'Several print newspapers stopped publishing Sunday supplements.',
    es: 'Varios diarios impresos ___ publicar suplementos dominicales.',
    answer: 'dejaron de',
    distractors: ['llegaron a', 'siguieron', 'llevaron'],
    explanation: '"Dejar de + infinitive" means "to stop doing" something.',
  },
];

const STEP_72_ITEMS: B2NuanceItem[] = [
  {
    id: 's72_no_obstante',
    en: 'The proposal sounds promising; nevertheless, it overlooks rural schools.',
    es: 'La propuesta parece prometedora; ___, pasa por alto las escuelas rurales.',
    answer: 'no obstante',
    distractors: ['por lo tanto', 'es decir', 'además'],
    explanation: '"No obstante" ("nevertheless / however") introduces a formal contrast or objection.',
  },
  {
    id: 's72_en_cambio',
    en: 'One region expanded rail; the neighboring province, on the other hand, cut routes.',
    es: 'Una región amplió el ferrocarril; la provincia vecina, ___, recortó rutas.',
    answer: 'en cambio',
    distractors: ['es decir', 'por lo tanto', 'a pesar de que'],
    explanation: '"En cambio" ("on the other hand / by contrast") contrasts two parallel subjects.',
  },
  {
    id: 's72_a_pesar_de_que',
    en: 'Despite the fact that inflation slowed, housing remained costly.',
    es: '___ la inflación se moderó, la vivienda siguió siendo costosa.',
    answer: 'A pesar de que',
    distractors: ['Por lo tanto', 'Es decir', 'En cambio'],
    alternatives: ['a pesar de que'],
    explanation: '"A pesar de que" ("despite the fact that") introduces a full concessive clause with a verb.',
  },
  {
    id: 's72_por_lo_tanto',
    en: 'The sample size was too small; therefore, the conclusion is provisional.',
    es: 'El tamaño de la muestra era muy pequeño; ___, la conclusión es provisional.',
    answer: 'por lo tanto',
    distractors: ['no obstante', 'en cambio', 'mientras que'],
    explanation: '"Por lo tanto" ("therefore / consequently") introduces a logical result.',
  },
  {
    id: 's72_es_decir',
    en: 'The treaty is multilateral, that is to say, it involves more than two nations.',
    es: 'El tratado es multilateral, ___, involucra a más de dos naciones.',
    answer: 'es decir',
    distractors: ['en cambio', 'no obstante', 'por lo tanto'],
    explanation: '"Es decir" ("that is to say / in other words") clarifies or defines the preceding term.',
  },
  {
    id: 's72_mientras_que',
    en: 'Exports rose by six percent, whereas domestic demand stayed flat.',
    es: 'Las exportaciones subieron un seis por ciento, ___ la demanda interna se mantuvo estable.',
    answer: 'mientras que',
    distractors: ['por lo tanto', 'es decir', 'no obstante'],
    explanation: '"Mientras que" ("whereas") links two directly contrasting clauses inside one sentence.',
  },
  {
    id: 's72_por_lo_tanto_2',
    en: 'Every member ratified the accord; therefore, it takes effect in January.',
    es: 'Todos los miembros ratificaron el acuerdo; ___, entra en vigor en enero.',
    answer: 'por lo tanto',
    distractors: ['a pesar de que', 'en cambio', 'es decir'],
    explanation: 'Cause -> logical consequence takes "por lo tanto" ("therefore").',
  },
  {
    id: 's72_no_obstante_2',
    en: 'The initial critique was harsh; nevertheless, the essay sparked vital debate.',
    es: 'La crítica inicial fue dura; ___, el ensayo impulsó un debate imprescindible.',
    answer: 'no obstante',
    distractors: ['es decir', 'por lo tanto', 'mientras que'],
    explanation: '"No obstante" marks a nuanced counter-point in formal reading and essays.',
  },
  {
    id: 's72_es_decir_2',
    en: 'The initiative is self-funded, that is to say, it relies on no public subsidy.',
    es: 'La iniciativa se autofinancia, ___, no depende de ningún subsidio público.',
    answer: 'es decir',
    distractors: ['no obstante', 'por lo tanto', 'mientras que'],
    explanation: '"Es decir" rephrases and explains an idea ("that is to say").',
  },
];

function buildNuanceOutput(
  ctx: StepBuildContext,
  pool: B2NuanceItem[],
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

export function buildB2RelativesNuanceStep(ctx: StepBuildContext): StepBuildOutput | null {
  switch (ctx.stepId) {
    case 70:
      return buildNuanceOutput(ctx, STEP_70_ITEMS, ['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
    case 71:
      return buildNuanceOutput(ctx, STEP_71_ITEMS, ['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
    case 72:
      return buildNuanceOutput(ctx, STEP_72_ITEMS, ['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
    default:
      return null;
  }
}
