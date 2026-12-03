import { InputMode } from '../../../types/game';
import { pickFreshId } from '../../shiftSession';
import { pickRandom, shuffleArray } from '../../spanishHelpers';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';

interface B2CompoundItem {
  id: string;
  en: string;
  es: string;
  answer: string;
  distractors: [string, string, string];
  alternatives?: string[];
  explanation: string;
}

const STEP_66_ITEMS: B2CompoundItem[] = [
  {
    id: 's66_fut_habran_abierto',
    en: 'By October, the curators will already have opened the new wing.',
    es: 'Para octubre, los curadores ya ___ la nueva sala.',
    answer: 'habrán abierto',
    distractors: ['habrían abierto', 'han abierto', 'habían abierto'],
    explanation: 'Completed before a future deadline ("para octubre") uses future perfect: "habrán abierto".',
  },
  {
    id: 's66_fut_habra_escrito',
    en: 'The novelist must have written those letters during her exile. (probability)',
    es: 'La novelista ___ esas cartas durante su exilio.',
    answer: 'habrá escrito',
    distractors: ['habría escrito', 'ha escrito', 'había escrito'],
    explanation: 'Conjecture about a past event ("must have written") uses future perfect: "habrá escrito".',
  },
  {
    id: 's66_cond_habria_elegido',
    en: 'In her place, I would have chosen a more subtle metaphor.',
    es: 'En su lugar, yo ___ una metáfora más sutil.',
    answer: 'habría elegido',
    distractors: ['habré elegido', 'he elegido', 'había elegido'],
    explanation: 'Unreal/hypothetical "would have" takes conditional perfect: "habría elegido".',
  },
  {
    id: 's66_cond_habriamos_podido',
    en: 'Without the archive, we would not have been able to reconstruct the play.',
    es: 'Sin el archivo, no ___ reconstruir la obra.',
    answer: 'habríamos podido',
    distractors: ['habremos podido', 'hemos podido', 'habíamos podido'],
    explanation: 'Hypothetical past result ("without..., we would not have") uses conditional perfect: "habríamos podido".',
  },
  {
    id: 's66_fut_habremos_leido',
    en: 'By the end of the seminar, we will have read all five essays.',
    es: 'Al final del seminario, ya ___ los cinco ensayos.',
    answer: 'habremos leído',
    distractors: ['habríamos leído', 'hemos leído', 'habíamos leído'],
    explanation: 'Future completion ("by the end of...") uses future perfect: "habremos leído".',
  },
  {
    id: 's66_cond_habrian_apoyado',
    en: 'The readers would have supported a bilingual edition.',
    es: 'Los lectores ___ una edición bilingüe.',
    answer: 'habrían apoyado',
    distractors: ['habrán apoyado', 'han apoyado', 'habían apoyado'],
    explanation: '"Would have supported" uses conditional perfect: "habrían apoyado".',
  },
  {
    id: 's66_fut_habra_salido',
    en: 'Nobody answered the door; the poet must have left early. (conjecture)',
    es: 'Nadie abrió la puerta; el poeta ___ temprano.',
    answer: 'habrá salido',
    distractors: ['habría salido', 'ha salido', 'había salido'],
    explanation: 'Speculating about what "must have" happened uses future perfect: "habrá salido".',
  },
  {
    id: 's66_cond_habria_dicho',
    en: 'The psychologist would have said the exact opposite in that interview.',
    es: 'La psicóloga ___ exactamente lo contrario en esa entrevista.',
    answer: 'habría dicho',
    distractors: ['habrá dicho', 'ha dicho', 'había dicho'],
    explanation: 'Conditional perfect of "decir" uses irregular participle "dicho": "habría dicho".',
  },
];

const STEP_67_ITEMS: B2CompoundItem[] = [
  {
    id: 's67_hubiera_sabido',
    en: 'If I had known the context, I would have interpreted the poem differently.',
    es: 'Si ___ el contexto, habría interpretado el poema de otra manera.',
    answer: 'hubiera sabido',
    distractors: ['habría sabido', 'había sabido', 'he sabido'],
    alternatives: ['hubiese sabido'],
    explanation: '3rd conditional "si" clause always takes pluperfect subjunctive ("hubiera sabido"), never "habría".',
  },
  {
    id: 's67_habria_evitado',
    en: 'If the committee had acted sooner, it would have avoided the crisis.',
    es: 'Si el comité hubiera actuado antes, ___ la crisis.',
    answer: 'habría evitado',
    distractors: ['hubiera evitado', 'había evitado', 'habrá evitado'],
    explanation: 'Paired with "si hubiera actuado", the result clause uses conditional perfect: "habría evitado".',
  },
  {
    id: 's67_hubieramos_conservado',
    en: 'If we had preserved the manuscripts, historians would have learned much more.',
    es: 'Si ___ los manuscritos, los historiadores habrían aprendido mucho más.',
    answer: 'hubiéramos conservado',
    distractors: ['habríamos conservado', 'habíamos conservado', 'hemos conservado'],
    alternatives: ['hubiésemos conservado'],
    explanation: 'Nosotros pluperfect subjunctive after "si": "hubiéramos conservado".',
  },
  {
    id: 's67_hubieran_escuchado',
    en: 'The community would have healed faster if the leaders had listened.',
    es: 'La comunidad habría sanado antes si los líderes ___.',
    answer: 'hubieran escuchado',
    distractors: ['habrían escuchado', 'habían escuchado', 'han escuchado'],
    alternatives: ['hubiesen escuchado'],
    explanation: 'Even in second position, the "si" clause of a 3rd conditional requires "hubieran + participle".',
  },
  {
    id: 's67_habrian_publicado',
    en: 'If the editor had approved the chapter, they would have published the book in May.',
    es: 'Si la editora hubiera aprobado el capítulo, ___ el libro en mayo.',
    answer: 'habrían publicado',
    distractors: ['hubieran publicado', 'habían publicado', 'habrán publicado'],
    explanation: 'Unreal past result ("would have published") takes conditional perfect: "habrían publicado".',
  },
  {
    id: 's67_hubiera_hecho',
    en: 'If she had made the same choice, the ending would have been identical.',
    es: 'Si ella ___ la misma elección, el final habría sido idéntico.',
    answer: 'hubiera hecho',
    distractors: ['habría hecho', 'había hecho', 'hizo'],
    alternatives: ['hubiese hecho'],
    explanation: 'Pluperfect subjunctive of "hacer" uses irregular participle "hecho": "hubiera hecho".',
  },
  {
    id: 's67_habriamos_visto',
    en: 'If we had arrived ten minutes earlier, we would have seen the opening scene.',
    es: 'Si hubiéramos llegado diez minutos antes, ___ la escena inicial.',
    answer: 'habríamos visto',
    distractors: ['hubiéramos visto', 'habíamos visto', 'habremos visto'],
    explanation: 'Conditional perfect of "ver" pairs "habríamos" with irregular participle "visto".',
  },
  {
    id: 's67_hubieras_preguntado',
    en: 'If you had asked the curator, she would have explained the symbol.',
    es: 'Si le ___ a la curadora, ella habría explicado el símbolo.',
    answer: 'hubieras preguntado',
    distractors: ['habrías preguntado', 'habías preguntado', 'preguntaste'],
    alternatives: ['hubieses preguntado'],
    explanation: '2nd-person singular pluperfect subjunctive in a "si" clause: "hubieras preguntado".',
  },
];

const STEP_68_ITEMS: B2CompoundItem[] = [
  {
    id: 's68_lo_que_importa',
    en: 'What matters most in this novel is the unreliable narrator.',
    es: '___ más importa en esta novela es el narrador poco fiable.',
    answer: 'Lo que',
    distractors: ['El que', 'Cuyo', 'Quien'],
    alternatives: ['lo que'],
    explanation: '"Lo que" ("what / that which") refers to an abstract idea or unstated thing, not a gendered noun.',
  },
  {
    id: 's68_la_que_gano',
    en: 'That sculpture is the one that won the biennial prize.',
    es: 'Esa escultura es ___ ganó el premio de la bienal.',
    answer: 'la que',
    distractors: ['lo que', 'el que', 'cuya'],
    explanation: 'Referring back to feminine singular "la escultura" ("the one that") uses "la que".',
  },
  {
    id: 's68_el_que_propuso',
    en: 'This essay is the one that proposed a new psychological theory.',
    es: 'Este ensayo es ___ propuso una nueva teoría psicológica.',
    answer: 'el que',
    distractors: ['lo que', 'la que', 'cuyo'],
    explanation: 'Referring back to masculine singular "el ensayo" ("the one that") uses "el que".',
  },
  {
    id: 's68_los_que_defienden',
    en: 'Those who defend censorship ignore the value of open dialogue.',
    es: '___ defienden la censura ignoran el valor del diálogo abierto.',
    answer: 'Los que',
    distractors: ['Lo que', 'Las que', 'Cuyos'],
    alternatives: ['los que'],
    explanation: '"Los que" means "those who / the ones who" for a plural group.',
  },
  {
    id: 's68_cuya_obra',
    en: 'We invited a painter whose work explores collective memory.',
    es: 'Invitamos a un pintor ___ obra explora la memoria colectiva.',
    answer: 'cuya',
    distractors: ['cuyo', 'cuyos', 'que su'],
    explanation: '"Cuya" agrees with the possessed noun right after it ("obra", fem. sg.), NOT with "pintor"!',
  },
  {
    id: 's68_cuyo_estilo',
    en: 'She is a poet whose style reshaped contemporary theater.',
    es: 'Es una poeta ___ estilo transformó el teatro contemporáneo.',
    answer: 'cuyo',
    distractors: ['cuya', 'cuyas', 'lo que'],
    explanation: '"Cuyo" agrees with masculine singular "estilo", even though the owner ("una poeta") is feminine.',
  },
  {
    id: 's68_cuyos_libros',
    en: 'They honored a sociologist whose books are read worldwide.',
    es: 'Homenajearon a una socióloga ___ libros se leen en todo el mundo.',
    answer: 'cuyos',
    distractors: ['cuya', 'cuyo', 'los que'],
    explanation: '"Cuyos" matches masculine plural "libros" right after it.',
  },
  {
    id: 's68_cuyas_ideas',
    en: 'It is a cultural movement whose ideas still inspire young artists.',
    es: 'Es un movimiento cultural ___ ideas todavía inspiran a jóvenes artistas.',
    answer: 'cuyas',
    distractors: ['cuyos', 'cuya', 'las que'],
    explanation: '"Cuyas" matches feminine plural "ideas" right after it.',
  },
  {
    id: 's68_lo_que_dijo',
    en: 'Nobody understood what the critic meant in the final paragraph.',
    es: 'Nadie entendió ___ quiso decir el crítico en el último párrafo.',
    answer: 'lo que',
    distractors: ['el que', 'cuyo', 'la que'],
    explanation: '"What [someone] meant" refers to an unstated statement/idea, so it always uses "lo que".',
  },
];

const STEP_69_ITEMS: B2CompoundItem[] = [
  {
    id: 's69_lo_dificil',
    en: 'The hard part of writing memoirs is being completely honest.',
    es: '___ de escribir memorias es ser completamente honesto.',
    answer: 'Lo difícil',
    distractors: ['El difícil', 'La difícil', 'Lo difíciles'],
    alternatives: ['lo difícil'],
    explanation: 'Neuter "lo" + singular adjective ("Lo difícil") turns an adjective into an abstract noun ("the hard part").',
  },
  {
    id: 's69_lo_bueno',
    en: 'The good thing about this festival is that it mixes music and cinema.',
    es: '___ de este festival es que mezcla música y cine.',
    answer: 'Lo bueno',
    distractors: ['El bueno', 'La buena', 'Lo buena'],
    alternatives: ['lo bueno'],
    explanation: 'Abstract "the good thing" uses neuter "lo" + masculine singular adjective: "Lo bueno".',
  },
  {
    id: 's69_lo_importante',
    en: 'The important thing is to recognize unconscious bias before judging.',
    es: '___ es reconocer el sesgo inconsciente antes de juzgar.',
    answer: 'Lo importante',
    distractors: ['El importante', 'La importante', 'Los importantes'],
    alternatives: ['lo importante'],
    explanation: '"Lo importante" nominalizes the adjective to mean "the important thing / what matters".',
  },
  {
    id: 's69_lo_curioso',
    en: 'The curious thing is that both traditions share the same legend.',
    es: '___ es que ambas tradiciones comparten la misma leyenda.',
    answer: 'Lo curioso',
    distractors: ['Lo curiosa', 'El curioso', 'La curiosa'],
    alternatives: ['lo curioso'],
    explanation: 'Adjectives after neuter "lo" always stay masculine singular: "Lo curioso".',
  },
  {
    id: 's69_hecho_haya',
    en: 'The fact that there are more public libraries strengthens the neighborhood.',
    es: 'El hecho de que ___ más bibliotecas públicas fortalece el barrio.',
    answer: 'haya',
    distractors: ['hay', 'había', 'hubo'],
    explanation: '"El hecho de que" as a fronted subject clause evaluating a fact takes subjunctive ("haya").',
  },
  {
    id: 's69_hecho_de_que',
    en: 'We admire the fact that the museum preserves local voices.',
    es: 'Admiramos ___ el museo conserve las voces locales.',
    answer: 'el hecho de que',
    distractors: ['el hecho que', 'lo que', 'el cual'],
    explanation: 'Standard formal Spanish always includes "de": "el hecho de que" ("the fact that").',
  },
  {
    id: 's69_hecho_sea',
    en: 'The fact that a book is brief does not mean it lacks depth.',
    es: 'El hecho de que un libro ___ breve no significa que carezca de profundidad.',
    answer: 'sea',
    distractors: ['es', 'era', 'fue'],
    explanation: 'Evaluating a general premise with "El hecho de que..." triggers subjunctive ("sea").',
  },
  {
    id: 's69_hecho_cambie',
    en: 'The fact that language changes over time worries some purists.',
    es: 'El hecho de que la lengua ___ con el tiempo preocupa a algunos puristas.',
    answer: 'cambie',
    distractors: ['cambia', 'cambió', 'cambiaba'],
    explanation: 'Emotional reaction ("preocupa") to "El hecho de que" takes subjunctive ("cambie").',
  },
];

function buildCompoundOutput(
  ctx: StepBuildContext,
  pool: B2CompoundItem[],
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

export function buildB2CompoundRelativesStep(ctx: StepBuildContext): StepBuildOutput | null {
  switch (ctx.stepId) {
    case 66:
      return buildCompoundOutput(ctx, STEP_66_ITEMS, ['BINARY_TOGGLE', 'FOUR_CHOICE', 'CLOZE']);
    case 67:
      return buildCompoundOutput(ctx, STEP_67_ITEMS, ['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
    case 68:
      return buildCompoundOutput(ctx, STEP_68_ITEMS, ['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
    case 69:
      return buildCompoundOutput(ctx, STEP_69_ITEMS, ['FOUR_CHOICE', 'BINARY_TOGGLE', 'CLOZE']);
    default:
      return null;
  }
}
