import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_PHRASES,
  ALL_VERBS,
  ALMANAC_CATALOG,
  VOCAB_BY_ID,
  areVocabItemsEquivalent,
  getEnglishMeaningVariants,
  getSpanishSynonyms,
  getTolerantSpanishAnswersForItem,
  getUnlockedAdjectivesUpToShift,
  getUnlockedNounsUpToShift,
  getUnlockedVerbsUpToShift,
  getVocabItemsForShift,
} from '../data/vocabCatalog';
import { DINER_DISH_LABELS, SUBJECT_PRONOUNS, SER_CONJUGATION } from '../data/lexicon';
import {
  AdjectiveEntry,
  AlmanacDrillInputMode,
  InputMode,
  NounEntry,
  PracticeFilterMode,
  TicketQuestion,
  TopicDefinition,
  VerbEntry,
  VocabItem,
} from '../types/game';
import {
  chooseWeightedInputMode,
  drawNextShiftVocabId,
  ShiftSessionTracker,
  TableGenerationContext,
} from './shiftSession';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cap(str: string): string {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

function defArt(noun: NounEntry, pl = false): string {
  if (pl) return noun.gender === 'm' ? 'los' : 'las';
  if (noun.id === 'n_agua') return 'el';
  return noun.gender === 'm' ? 'el' : 'la';
}

function indefArt(noun: NounEntry, pl = false): string {
  if (pl) return noun.gender === 'm' ? 'unos' : 'unas';
  if (noun.id === 'n_agua') return 'un';
  return noun.gender === 'm' ? 'un' : 'una';
}

function withEnArt(phrase: string): string {
  return `${/^[aeiou]/i.test(phrase.trim()) ? 'an' : 'a'} ${phrase.trim()}`;
}

function makeTableLabel(): string {
  const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
  return `${pick(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;
}

interface ContextualFrame {
  frameId: string;
  mode: 'CLOZE' | 'FOUR_CHOICE' | 'SCRAMBLE';
  englishPrompt: string;
  spanishPrompt: string;
  correctAnswer: string;
  acceptedAlternatives?: string[];
  choices?: string[];
  scrambleTokens?: string[];
  strictAccent?: boolean;
  explanation: string;
}

const SPECIAL_NOUN_FRAMES: Record<string, Array<() => Omit<ContextualFrame, 'mode' | 'choices' | 'scrambleTokens'>>> = {
  nx_semana: [
    () => ({
      frameId: 'sp_nx_semana_1',
      englishPrompt: 'I work five days every week. (week)',
      spanishPrompt: 'Trabajo cinco días cada ___.',
      correctAnswer: 'semana',
      explanation: '"Semana" means "week".',
    }),
    () => ({
      frameId: 'sp_nx_semana_2',
      englishPrompt: 'This week I have a lot of work. (week)',
      spanishPrompt: 'Esta ___ tengo mucho trabajo.',
      correctAnswer: 'semana',
      explanation: '"Esta semana" means "this week".',
    }),
  ],
  nx_dia: [
    () => ({
      frameId: 'sp_nx_dia_1',
      englishPrompt: 'Today is a very nice day! (day)',
      spanishPrompt: '¡Hoy es un ___ muy bonito!',
      correctAnswer: 'día',
      strictAccent: true,
      explanation: '"Día" means "day" (masculine despite ending in -a!).',
    }),
    () => ({
      frameId: 'sp_nx_dia_2',
      englishPrompt: 'I drink coffee every day. (day)',
      spanishPrompt: 'Tomo café cada ___.',
      correctAnswer: 'día',
      strictAccent: true,
      explanation: '"Cada día" means "every day".',
    }),
  ],
  nx_hora: [
    () => ({
      frameId: 'sp_nx_hora_1',
      englishPrompt: 'What time is it right now? (time / hour)',
      spanishPrompt: '¿Qué ___ es ahora?',
      correctAnswer: 'hora',
      explanation: '"¿Qué hora es?" asks "What time is it?"',
    }),
  ],
  nx_minuto: [
    () => ({
      frameId: 'sp_nx_minuto_1',
      englishPrompt: 'Just one minute, please. (minute)',
      spanishPrompt: 'Un ___, por favor.',
      correctAnswer: 'minuto',
      explanation: '"Minuto" means "minute".',
    }),
  ],
  nx_tarde: [
    () => ({
      frameId: 'sp_nx_tarde_1',
      englishPrompt: 'We study Spanish in the afternoon. (afternoon)',
      spanishPrompt: 'Estudiamos español por la ___.',
      correctAnswer: 'tarde',
      explanation: '"Por la tarde" means "in the afternoon".',
    }),
  ],
  nx_noche: [
    () => ({
      frameId: 'sp_nx_noche_1',
      englishPrompt: 'My family eats dinner at night. (night)',
      spanishPrompt: 'Mi familia cena por la ___.',
      correctAnswer: 'noche',
      explanation: '"Por la noche" means "at night".',
    }),
  ],
  nx_euro: [
    () => ({
      frameId: 'sp_nx_euro_1',
      englishPrompt: 'The cake costs five euros. (euros)',
      spanishPrompt: 'El pastel cuesta cinco ___.',
      correctAnswer: 'euros',
      acceptedAlternatives: ['euro'],
      explanation: '"Euro / euros" is the currency unit.',
    }),
  ],
  nx_dinero: [
    () => ({
      frameId: 'sp_nx_dinero_1',
      englishPrompt: 'I do not have much money today. (money)',
      spanishPrompt: 'Hoy no tengo mucho ___.',
      correctAnswer: 'dinero',
      explanation: '"Dinero" means "money".',
    }),
  ],
  nx_precio: [
    () => ({
      frameId: 'sp_nx_precio_1',
      englishPrompt: 'What is the price of this shirt? (price)',
      spanishPrompt: '¿Cuál es el ___ de esta camisa?',
      correctAnswer: 'precio',
      explanation: '"Precio" means "price".',
    }),
  ],
  nx_talla: [
    () => ({
      frameId: 'sp_nx_talla_1',
      englishPrompt: 'What size do you need? (size)',
      spanishPrompt: '¿Qué ___ necesitas?',
      correctAnswer: 'talla',
      explanation: '"Talla" means clothing "size".',
    }),
  ],
  nx_sol: [
    () => ({
      frameId: 'sp_nx_sol_1',
      englishPrompt: 'Today it is very sunny! (sun)',
      spanishPrompt: '¡Hoy hace mucho ___!',
      correctAnswer: 'sol',
      explanation: '"Hace sol" means "it is sunny".',
    }),
  ],
  nx_lluvia: [
    () => ({
      frameId: 'sp_nx_lluvia_1',
      englishPrompt: 'With this rain, I take the subway. (rain)',
      spanishPrompt: 'Con esta ___, tomo el metro.',
      correctAnswer: 'lluvia',
      explanation: '"Lluvia" means "rain".',
    }),
  ],
  nx_viento: [
    () => ({
      frameId: 'sp_nx_viento_1',
      englishPrompt: 'It is windy in the square today. (wind)',
      spanishPrompt: 'Hoy hace mucho ___ en la plaza.',
      correctAnswer: 'viento',
      explanation: '"Hace viento" means "it is windy".',
    }),
  ],
  nx_nieve: [
    () => ({
      frameId: 'sp_nx_nieve_1',
      englishPrompt: 'In winter there is snow in the street. (snow)',
      spanishPrompt: 'En invierno hay ___ en la calle.',
      correctAnswer: 'nieve',
      explanation: '"Nieve" means "snow".',
    }),
  ],
  nx_nube: [
    () => ({
      frameId: 'sp_nx_nube_1',
      englishPrompt: 'There is a big cloud in the sky. (cloud)',
      spanishPrompt: 'Hay una ___ grande en el cielo.',
      correctAnswer: 'nube',
      explanation: '"Nube" means "cloud".',
    }),
  ],
  nx_primavera: [
    () => ({
      frameId: 'sp_nx_primavera_1',
      englishPrompt: 'In spring the weather is nice. (spring)',
      spanishPrompt: 'En ___ hace buen tiempo.',
      correctAnswer: 'primavera',
      explanation: '"Primavera" means "spring".',
    }),
  ],
  nx_verano: [
    () => ({
      frameId: 'sp_nx_verano_1',
      englishPrompt: 'In summer it is very hot. (summer)',
      spanishPrompt: 'En ___ hace mucho calor.',
      correctAnswer: 'verano',
      explanation: '"Verano" means "summer".',
    }),
  ],
  nx_otono: [
    () => ({
      frameId: 'sp_nx_otono_1',
      englishPrompt: 'In autumn it rains often. (autumn)',
      spanishPrompt: 'En ___ llueve mucho.',
      correctAnswer: 'otoño',
      strictAccent: true,
      explanation: '"Otoño" means "autumn / fall".',
    }),
  ],
  nx_invierno: [
    () => ({
      frameId: 'sp_nx_invierno_1',
      englishPrompt: 'In winter we drink hot tea. (winter)',
      spanishPrompt: 'En ___ bebemos té caliente.',
      correctAnswer: 'invierno',
      explanation: '"Invierno" means "winter".',
    }),
  ],
  nx_fiebre: [
    () => ({
      frameId: 'sp_nx_fiebre_1',
      englishPrompt: 'I cannot work because I have a fever. (fever)',
      spanishPrompt: 'No puedo trabajar porque tengo ___.',
      correctAnswer: 'fiebre',
      explanation: '"Fiebre" means "fever".',
    }),
  ],
  nx_dolor: [
    () => ({
      frameId: 'sp_nx_dolor_1',
      englishPrompt: 'I have a strong pain today. (pain / ache)',
      spanishPrompt: 'Hoy tengo mucho ___.',
      correctAnswer: 'dolor',
      explanation: '"Dolor" means "pain / ache".',
    }),
  ],
  nx_cabeza: [
    () => ({
      frameId: 'sp_nx_cabeza_1',
      englishPrompt: 'My head hurts a lot today. (head)',
      spanishPrompt: 'Hoy me duele mucho la ___.',
      correctAnswer: 'cabeza',
      explanation: '"Cabeza" means "head".',
    }),
  ],
  nx_estomago: [
    () => ({
      frameId: 'sp_nx_estomago_1',
      englishPrompt: 'My stomach hurts after eating. (stomach)',
      spanishPrompt: 'Me duele el ___ después de comer.',
      correctAnswer: 'estómago',
      explanation: '"Estómago" means "stomach".',
    }),
  ],
  nx_garganta: [
    () => ({
      frameId: 'sp_nx_garganta_1',
      englishPrompt: 'My throat hurts; I want warm tea. (throat)',
      spanishPrompt: 'Me duele la ___; quiero té caliente.',
      correctAnswer: 'garganta',
      explanation: '"Garganta" means "throat".',
    }),
  ],
  nx_espalda: [
    () => ({
      frameId: 'sp_nx_espalda_1',
      englishPrompt: 'My back hurts today. (back)',
      spanishPrompt: 'Hoy me duele la ___.',
      correctAnswer: 'espalda',
      explanation: '"Espalda" means "back".',
    }),
  ],
  nx_pie: [
    () => ({
      frameId: 'sp_nx_pie_1',
      englishPrompt: 'My foot hurts after walking. (foot)',
      spanishPrompt: 'Me duele el ___ después de caminar.',
      correctAnswer: 'pie',
      explanation: '"Pie" means "foot".',
    }),
  ],
  nx_mano: [
    () => ({
      frameId: 'sp_nx_mano_1',
      englishPrompt: 'I wash my hands before cooking. (hands)',
      spanishPrompt: 'Me lavo las ___ antes de cocinar.',
      correctAnswer: 'manos',
      acceptedAlternatives: ['mano'],
      explanation: '"La mano / las manos" means "hand / hands" (feminine!).',
    }),
  ],
};

function buildNounFrames(
  noun: NounEntry,
  shiftNumber: number,
  allNouns: NounEntry[]
): ContextualFrame[] {
  const frames: ContextualFrame[] = [];
  const artDef = defArt(noun);
  const artIndef = indefArt(noun);
  const distractors = shuffle(
    allNouns.filter((n) => n.id !== noun.id && (n.category === noun.category || n.world === noun.world))
  )
    .slice(0, 3)
    .map((n) => n.singular);

  while (distractors.length < 3) {
    const extra = pick(ALL_NOUNS);
    if (extra.id !== noun.id && !distractors.includes(extra.singular)) {
      distractors.push(extra.singular);
    }
  }

  // Check special abstract/time/weather/body templates first
  const specialBuilders = SPECIAL_NOUN_FRAMES[noun.id];
  if (specialBuilders && specialBuilders.length > 0) {
    for (const fn of specialBuilders) {
      const base = fn();
      frames.push({
        ...base,
        mode: 'CLOZE',
      });
      frames.push({
        ...base,
        frameId: `${base.frameId}_4c`,
        mode: 'FOUR_CHOICE',
        choices: shuffle([base.correctAnswer, ...distractors]),
      });
    }
    return frames;
  }

  // Category-tailored Spanish contextual frames
  if (noun.category === 'food' || noun.category === 'drink') {
    const verbHint = noun.category === 'drink' ? 'tomar' : 'comer';
    frames.push(
      {
        frameId: `nf_order_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `${cap(withEnArt(noun.englishSg))} with ice or lemon, please. (${noun.englishSg})`,
        spanishPrompt: `${cap(artIndef)} ___, por favor.`,
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artIndef} ${noun.singular}`],
        explanation: `"${noun.singular}" (${artDef} ${noun.singular}) means "${noun.englishSg}".`,
      },
      {
        frameId: `nf_want_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `I want ${withEnArt(noun.englishSg)} right now.`,
        spanishPrompt: `Quiero ${artIndef} ___ ahora mismo.`,
        choices: shuffle([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${cap(noun.singular)}" means "${noun.englishSg}".`,
      },
      {
        frameId: `nf_pref_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `We like to ${verbHint === 'tomar' ? 'drink' : 'eat'} the ${noun.englishSg}. (${noun.englishSg})`,
        spanishPrompt: `Nos gusta ${verbHint} ${artDef} ___.`,
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artDef} ${noun.singular}`],
        explanation: `"${artDef} ${noun.singular}" means "the ${noun.englishSg}".`,
      }
    );

    const scrambleTokens =
      shiftNumber >= 14
        ? ['Quiero', artIndef, noun.singular, 'por', 'favor']
        : [cap(artIndef), noun.singular, 'por', 'favor'];
    frames.push({
      frameId: `nf_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish phrase:',
      spanishPrompt:
        shiftNumber >= 14
          ? `I want ${withEnArt(noun.englishSg)}, please.`
          : `${cap(withEnArt(noun.englishSg))}, please.`,
      scrambleTokens: shuffle([
        ...scrambleTokens,
        ...(shiftNumber > 12 ? [noun.gender === 'm' ? 'una' : 'un'] : []),
      ]),
      correctAnswer: scrambleTokens.join(' '),
      explanation: `"${scrambleTokens.join(' ')}" uses "${noun.singular}" (${noun.englishSg}).`,
    });
  } else if (noun.category === 'kitchen' || noun.category === 'object') {
    frames.push(
      {
        frameId: `no_need_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `Do you have ${withEnArt(noun.englishSg)} here? (${noun.englishSg})`,
        spanishPrompt: `¿Tienes ${artIndef} ___ aquí?`,
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artIndef} ${noun.singular}`],
        explanation: `"${noun.singular}" means "${noun.englishSg}".`,
      },
      {
        frameId: `no_loc_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `Where is the ${noun.englishSg}?`,
        spanishPrompt: `¿Dónde está ${artDef} ___?`,
        choices: shuffle([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${artDef} ${noun.singular}" means "the ${noun.englishSg}".`,
      }
    );

    const tokens =
      shiftNumber >= 16
        ? ['¿Dónde', 'está', artDef, noun.singular + '?']
        : ['Necesito', artIndef, noun.singular];
    const cleanTokens = tokens.map((t) => t.replace(/[¿?]/g, ''));
    frames.push({
      frameId: `no_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: shiftNumber >= 16 ? `Where is the ${noun.englishSg}?` : `I need ${withEnArt(noun.englishSg)}.`,
      scrambleTokens: shuffle([...cleanTokens, ...(shiftNumber > 12 ? [noun.gender === 'm' ? 'la' : 'el'] : [])]),
      correctAnswer: cleanTokens.join(' '),
      explanation: `"${cleanTokens.join(' ')}" uses "${noun.singular}" (${noun.englishSg}).`,
    });
  } else if (noun.category === 'person') {
    frames.push(
      {
        frameId: `np_is_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `My ${noun.englishSg} is very kind. (${noun.englishSg})`,
        spanishPrompt: `Mi ___ es muy amable.`,
        correctAnswer: noun.singular,
        explanation: `"${noun.singular}" means "${noun.englishSg}".`,
      },
      {
        frameId: `np_loc_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `The ${noun.englishSg} is in the café today.`,
        spanishPrompt: `${cap(artDef)} ___ está en el café hoy.`,
        choices: shuffle([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${cap(artDef)} ${noun.singular}" means "the ${noun.englishSg}".`,
      }
    );
    const tokens = ['Mi', noun.singular, 'está', 'en', 'casa'];
    frames.push({
      frameId: `np_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `My ${noun.englishSg} is at home.`,
      scrambleTokens: shuffle([...tokens, ...(shiftNumber > 12 ? ['es'] : [])]),
      correctAnswer: tokens.join(' '),
      explanation: `"Mi ${noun.singular} está en casa."`,
    });
  } else {
    // place
    const toPrep = noun.gender === 'm' ? 'al' : 'a la';
    frames.push(
      {
        frameId: `npl_go_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `Today we go to the ${noun.englishSg}. (${noun.englishSg})`,
        spanishPrompt: `Hoy vamos ${toPrep} ___.`,
        correctAnswer: noun.singular,
        explanation: `"${noun.singular}" means "${noun.englishSg}".`,
      },
      {
        frameId: `npl_near_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `Is the ${noun.englishSg} near here?`,
        spanishPrompt: `¿Está ${artDef} ___ cerca de aquí?`,
        choices: shuffle([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${artDef} ${noun.singular}" means "the ${noun.englishSg}".`,
      }
    );
    const tokens = ['Hay', artIndef, noun.singular, 'cerca'];
    frames.push({
      frameId: `npl_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `There is ${withEnArt(noun.englishSg)} nearby.`,
      scrambleTokens: shuffle([...tokens, ...(shiftNumber > 12 ? ['está'] : [])]),
      correctAnswer: tokens.join(' '),
      explanation: `"Hay ${artIndef} ${noun.singular} cerca."`,
    });
  }

  return frames;
}

function buildAdjectiveFrames(
  adj: AdjectiveEntry,
  shiftNumber: number,
  activeNouns: NounEntry[],
  activeAdjs: AdjectiveEntry[]
): ContextualFrame[] {
  const compatible = activeNouns.filter((n) => adj.applicableCategories.includes(n.category));
  const noun = pick(compatible.length > 0 ? compatible : activeNouns);
  const useFem = noun.gender === 'f';
  const form = useFem ? adj.f_sg : adj.m_sg;
  const eng = adj.english.split('/')[0].trim();
  const copula = adj.copula === 'estar' ? 'está' : 'es';
  const art = defArt(noun);

  const targetSyns = new Set(getSpanishSynonyms(form).concat(getSpanishSynonyms(adj.m_sg)));
  const otherAdjs = shuffle(
    activeAdjs.filter(
      (a) =>
        a.id !== adj.id &&
        a.english !== adj.english &&
        !targetSyns.has(a.m_sg.toLowerCase()) &&
        !targetSyns.has(a.f_sg.toLowerCase())
    )
  ).slice(0, 3);
  const distractors = otherAdjs.map((a) => (useFem ? a.f_sg : a.m_sg));
  while (distractors.length < 3) {
    const extra = pick(ALL_ADJECTIVES);
    const f = useFem ? extra.f_sg : extra.m_sg;
    if (
      extra.id !== adj.id &&
      !distractors.includes(f) &&
      !targetSyns.has(extra.m_sg.toLowerCase()) &&
      !targetSyns.has(extra.f_sg.toLowerCase())
    ) {
      distractors.push(f);
    }
  }

  const adjClozeAlts = Array.from(
    new Set([adj.m_sg, adj.f_sg, adj.m_pl, adj.f_pl, ...getSpanishSynonyms(form), ...getSpanishSynonyms(adj.m_sg)])
  );

  const frames: ContextualFrame[] = [
    {
      frameId: `af_cop_${adj.id}_${noun.id}`,
      mode: 'CLOZE',
      englishPrompt: `The ${noun.englishSg} is very ${eng}. (${eng})`,
      spanishPrompt: `${cap(art)} ${noun.singular} ${copula} muy ___.`,
      correctAnswer: form,
      acceptedAlternatives: adjClozeAlts,
      explanation: `"${cap(art)} ${noun.singular}" takes "${form}" (${eng}).`,
    },
    {
      frameId: `af_4c_${adj.id}_${noun.id}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: `The ${noun.englishSg} is ${eng} today.`,
      spanishPrompt: `${cap(art)} ${noun.singular} ${copula} ___.`,
      choices: shuffle([form, ...distractors]),
      correctAnswer: form,
      explanation: `"${form}" means "${eng}" and agrees with "${noun.singular}".`,
    },
  ];

  const tokens = [cap(art), noun.singular, form];
  frames.push({
    frameId: `af_scram_${adj.id}_${noun.id}`,
    mode: 'SCRAMBLE',
    englishPrompt: 'Build the Spanish phrase:',
    spanishPrompt: `the ${eng} ${noun.englishSg}`,
    scrambleTokens: shuffle([...tokens, ...(shiftNumber > 12 ? [useFem ? adj.m_sg : adj.f_sg] : [])]),
    correctAnswer: tokens.join(' '),
    explanation: `In Spanish, adjectives usually follow the noun: "${tokens.join(' ')}".`,
  });

  return frames;
}

function buildVerbFrames(
  verb: VerbEntry,
  shiftNumber: number,
  activeVerbs: VerbEntry[]
): ContextualFrame[] {
  const frames: ContextualFrame[] = [];
  const eng = verb.infinitive === 'tomar' ? 'have / drink' : verb.englishInf.split('/')[0].trim();
  const obj = verb.sampleObjects[0] || { es: 'en casa', en: 'at home', dop: 'la' as const };
  const verbSyns = new Set(getSpanishSynonyms(verb.infinitive));
  const otherVerbs = shuffle(
    activeVerbs.filter((v) => v.id !== verb.id && !verbSyns.has(v.infinitive.toLowerCase()))
  ).slice(0, 3);
  while (otherVerbs.length < 3) {
    const extra = pick(ALL_VERBS);
    if (
      extra.id !== verb.id &&
      !verbSyns.has(extra.infinitive.toLowerCase()) &&
      !otherVerbs.some((v) => v.id === extra.id)
    ) {
      otherVerbs.push(extra);
    }
  }

  // 1. Infinitive slot in contextual order (works at all levels >= World 2, great for Shift 23/25 intro!)
  const starter = pick([
    { es: 'Hoy quiero', en: 'Today I want to' },
    { es: 'Necesito', en: 'I need to' },
    { es: 'Vamos a', en: 'We are going to' },
  ]);
  const infSyns = getSpanishSynonyms(verb.infinitive);
  frames.push(
    {
      frameId: `vf_inf_cloze_${verb.id}`,
      mode: 'CLOZE',
      englishPrompt: `${starter.en} ${eng} ${obj.en}. (to ${verb.englishInf})`,
      spanishPrompt: `${starter.es} ___ ${obj.es}.`,
      correctAnswer: verb.infinitive,
      acceptedAlternatives: infSyns.length > 0 ? infSyns : undefined,
      explanation: `After "${starter.es}", use the infinitive "${verb.infinitive}" (to ${verb.englishInf}).`,
    },
    {
      frameId: `vf_inf_4c_${verb.id}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: `${starter.en} ${eng} ${obj.en}.`,
      spanishPrompt: `${starter.es} ___ ${obj.es}.`,
      choices: shuffle([verb.infinitive, ...otherVerbs.map((v) => v.infinitive)]),
      correctAnswer: verb.infinitive,
      explanation: `"${cap(verb.infinitive)}" means "to ${verb.englishInf}".`,
    }
  );

  // 2. Conjugated slot (Present or Preterite if shift >= 24)
  if (shiftNumber >= 24) {
    const subj = pick(SUBJECT_PRONOUNS.filter((s) => s.personKey !== 'vosotros'));
    const conj = verb.present[subj.personKey];
    const wrongConjs = Array.from(new Set(Object.values(verb.present))).filter((c) => c !== conj).slice(0, 3);
    frames.push({
      frameId: `vf_conj_4c_${verb.id}_${subj.personKey}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: `${cap(subj.pronoun === 'yo' ? 'I' : subj.english.split(' ')[0])} ${eng} ${obj.en}. (${verb.infinitive})`,
      spanishPrompt: `${cap(subj.pronoun)} ___ ${obj.es}.`,
      choices: shuffle([conj, ...wrongConjs]),
      correctAnswer: conj,
      explanation: `"${verb.infinitive}" for "${subj.pronoun}" is "${conj}".`,
    });

    const tokens = [subj.pronoun, conj, ...obj.es.split(' ')];
    frames.push({
      frameId: `vf_scram_${verb.id}_${subj.personKey}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `${cap(subj.pronoun === 'yo' ? 'I' : subj.english.split(' ')[0])} ${
        subj.personKey === 'él/ella/ud.' && !eng.includes('/') ? `${eng}s` : eng
      } ${obj.en}.`,
      scrambleTokens: shuffle([...tokens, ...(wrongConjs.slice(0, 1))]),
      correctAnswer: tokens.join(' '),
      acceptedAlternatives: [[conj, ...obj.es.split(' ')].join(' ')],
      explanation: `"${subj.pronoun} ${conj} ${obj.es}."`,
    });
  } else {
    const tokens = ['Quiero', verb.infinitive, ...obj.es.split(' ')];
    frames.push({
      frameId: `vf_scram_inf_${verb.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `I want to ${eng} ${obj.en}.`,
      scrambleTokens: shuffle([...tokens, ...(otherVerbs.slice(0, 1).map((v) => v.infinitive))]),
      correctAnswer: tokens.join(' '),
      explanation: `"Quiero ${verb.infinitive} ${obj.es}."`,
    });
  }

  return frames;
}

function buildPhraseFrames(
  item: VocabItem,
  shiftNumber: number,
  shiftVocab: VocabItem[]
): ContextualFrame[] {
  const sameTypeDistractors = shuffle(
    [
      ...shiftVocab.filter((w) => w.id !== item.id && w.partOfSpeechLabel === item.partOfSpeechLabel),
      ...ALMANAC_CATALOG.filter((w) => w.id !== item.id && w.unlockShift <= Math.max(8, shiftNumber) && w.wordType === item.wordType),
    ].filter((w, i, arr) => arr.findIndex((x) => x.id === w.id) === i)
  )
    .slice(0, 3)
    .map((w) => w.headword);

  while (sameTypeDistractors.length < 3) {
    const fallback = pick(ALL_PHRASES);
    if (fallback.spanish !== item.headword && !sameTypeDistractors.includes(fallback.spanish)) {
      sameTypeDistractors.push(fallback.spanish);
    }
  }

  const hw = item.headword;
  const hwLower = hw.toLowerCase();

  // Check if the item's exampleEs cleanly contains the headword so we can blank it naturally!
  const idx = item.exampleEs.toLowerCase().indexOf(hwLower);
  const frames: ContextualFrame[] = [];

  if (idx !== -1) {
    const before = item.exampleEs.slice(0, idx);
    const actualSpan = item.exampleEs.slice(idx, idx + hw.length);
    const after = item.exampleEs.slice(idx + hw.length);
    const blankedEs = `${before}___${after}`;
    const tokens = item.exampleEs.replace(/[¡¿,.!?]/g, '').trim().split(/\s+/);

    frames.push(
      {
        frameId: `pf_ex_cloze_${item.id}`,
        mode: 'CLOZE',
        englishPrompt: `${item.exampleEn} (${item.english})`,
        spanishPrompt: blankedEs,
        correctAnswer: actualSpan,
        acceptedAlternatives: [hw],
        strictAccent: /[áéíóúñ]/i.test(hw),
        explanation: `"${hw}" means "${item.english}" — "${item.exampleEs}".`,
      },
      {
        frameId: `pf_ex_4c_${item.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: item.exampleEn,
        spanishPrompt: blankedEs,
        choices: shuffle([actualSpan, ...sameTypeDistractors]),
        correctAnswer: actualSpan,
        explanation: `"${hw}" means "${item.english}".`,
      }
    );

    if (tokens.length >= 3) {
      frames.push({
        frameId: `pf_ex_scram_${item.id}`,
        mode: 'SCRAMBLE',
        englishPrompt: 'Build the Spanish sentence:',
        spanishPrompt: item.exampleEn,
        scrambleTokens: shuffle([...tokens, ...(shiftNumber > 12 ? [sameTypeDistractors[0]] : [])]),
        correctAnswer: tokens.join(' '),
        explanation: `"${item.exampleEs}" (${item.exampleEn}).`,
      });
    }
  }

  // Fallback contextual frame if headword wasn't verbatim in exampleEs
  if (frames.length === 0) {
    frames.push({
      frameId: `pf_ctx_4c_${item.id}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: `${item.exampleEn} — fill in "${item.english}":`,
      spanishPrompt: `${item.exampleEs} (Target: ___)`,
      choices: shuffle([hw, ...sameTypeDistractors]),
      correctAnswer: hw,
      explanation: `"${hw}" means "${item.english}".`,
    });
  }

  return frames;
}

/**
 * Core irregular/reflexive verbs represented in ALMANAC_CATALOG (`v_ser`, `v_estar`, `v_hay`, `v_gustar`, etc.)
 */
function buildSpecialVerbFrames(item: VocabItem, shiftNumber: number): ContextualFrame[] {
  const map: Record<string, ContextualFrame[]> = {
    v_ser: [
      {
        frameId: 'sv_ser_1',
        mode: 'CLOZE',
        englishPrompt: 'I am a student at the school. (ser)',
        spanishPrompt: 'Yo ___ estudiante en la escuela.',
        correctAnswer: 'soy',
        explanation: '"Soy" is the "yo" form of "ser".',
      },
      {
        frameId: 'sv_ser_2',
        mode: 'SCRAMBLE',
        englishPrompt: 'Build the Spanish sentence:',
        spanishPrompt: 'My sister is a doctor.',
        scrambleTokens: shuffle(['Mi', 'hermana', 'es', 'médica', 'está']),
        correctAnswer: 'Mi hermana es médica',
        explanation: 'Professions use "ser": "Mi hermana es médica".',
      },
    ],
    v_estar: [
      {
        frameId: 'sv_estar_1',
        mode: 'CLOZE',
        englishPrompt: 'Today we are in the kitchen. (estar)',
        spanishPrompt: 'Hoy nosotros ___ en la cocina.',
        correctAnswer: 'estamos',
        explanation: 'Location for "nosotros" uses "estamos".',
      },
      {
        frameId: 'sv_estar_2',
        mode: 'SCRAMBLE',
        englishPrompt: 'Build the Spanish sentence:',
        spanishPrompt: 'The coffee is hot.',
        scrambleTokens: shuffle(['El', 'café', 'está', 'caliente', 'es']),
        correctAnswer: 'El café está caliente',
        explanation: 'Temperature uses "estar": "El café está caliente".',
      },
    ],
    v_hay: [
      {
        frameId: 'sv_hay_1',
        mode: 'FOUR_CHOICE',
        englishPrompt: 'There is a park near my house.',
        spanishPrompt: '___ un parque cerca de mi casa.',
        choices: shuffle(['Hay', 'Está', 'Es', 'Son']),
        correctAnswer: 'Hay',
        explanation: '"Hay" means "there is / there are".',
      },
    ],
    v_gustar: [
      {
        frameId: 'sv_gustar_1',
        mode: 'FOUR_CHOICE',
        englishPrompt: 'I like hot coffee.',
        spanishPrompt: 'Me ___ el café caliente.',
        choices: shuffle(['gusta', 'gustan', 'gusto', 'quiere']),
        correctAnswer: 'gusta',
        explanation: 'Singular noun "el café" takes "gusta".',
      },
    ],
    v_encantar: [
      {
        frameId: 'sv_encantar_1',
        mode: 'FOUR_CHOICE',
        englishPrompt: 'We love sweet desserts!',
        spanishPrompt: 'Nos ___ los postres dulces.',
        choices: shuffle(['encantan', 'encanta', 'encantamos', 'gustan']),
        correctAnswer: 'encantan',
        explanation: 'Plural "los postres" takes "encantan".',
      },
    ],
    v_doler: [
      {
        frameId: 'sv_doler_1',
        mode: 'CLOZE',
        englishPrompt: 'My head hurts today. (doler)',
        spanishPrompt: 'Hoy me ___ la cabeza.',
        correctAnswer: 'duele',
        explanation: '"La cabeza" is singular → "duele".',
      },
    ],
    v_levantarse: [
      {
        frameId: 'sv_levantarse_1',
        mode: 'CLOZE',
        englishPrompt: 'I get up early on Mondays. (levantarse)',
        spanishPrompt: 'Los lunes ___ temprano.',
        correctAnswer: 'me levanto',
        acceptedAlternatives: ['levanto'],
        explanation: 'Reflexive "levantarse" for "yo" is "me levanto".',
      },
    ],
    v_lavarse: [
      {
        frameId: 'sv_lavarse_1',
        mode: 'FOUR_CHOICE',
        englishPrompt: 'We wash our hands before eating.',
        spanishPrompt: 'Nosotros ___ las manos antes de comer.',
        choices: shuffle(['nos lavamos', 'me lavo', 'se lavan', 'lavamos']),
        correctAnswer: 'nos lavamos',
        explanation: 'Reflexive "lavarse" for "nosotros" is "nos lavamos".',
      },
    ],
    v_sentarse: [
      {
        frameId: 'sv_sentarse_1',
        mode: 'FOUR_CHOICE',
        englishPrompt: 'They sit down in the living room.',
        spanishPrompt: 'Ellos ___ en el salón.',
        choices: shuffle(['se sientan', 'nos sentamos', 'me siento', 'se sentan']),
        correctAnswer: 'se sientan',
        explanation: 'Stem-changing reflexive "sentarse" for "ellos" is "se sientan".',
      },
    ],
  };

  const base = map[item.id] || [];
  if (shiftNumber >= 1 && base.length > 0) return base;
  return [
    {
      frameId: `sv_gen_${item.id}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: item.exampleEn,
      spanishPrompt: item.exampleEs,
      choices: shuffle([item.headword, ...Object.values(SER_CONJUGATION).slice(0, 3)]),
      correctAnswer: item.headword,
      explanation: `"${item.headword}" means "${item.english}".`,
    },
  ];
}

export interface ContextualVocabBuildResult {
  question: TicketQuestion;
  frameId: string;
  targetWordId: string;
}

/**
 * Generates a contextual sentence blank, sentence scramble, or seeded vocab order
 * for a focus shift—minimizing isolated word-translation flashcards.
 */
export function buildContextualVocabTicket(
  vocabShift: number,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext
): ContextualVocabBuildResult {
  const shiftPack = getVocabItemsForShift(vocabShift);
  const pool =
    shiftPack.length > 0
      ? shiftPack
      : ALMANAC_CATALOG.filter((item) => item.unlockShift <= vocabShift);
  const safePool = pool.length > 0 ? pool : ALMANAC_CATALOG.slice(0, 10);

  const chosenId = drawNextShiftVocabId(
    safePool.map((w) => w.id),
    tracker,
    discoveredWordIds
  );
  const target = safePool.find((w) => w.id === chosenId) || pick(safePool);

  const activeNouns = getUnlockedNounsUpToShift(Math.max(vocabShift, 2));
  const activeAdjs = getUnlockedAdjectivesUpToShift(Math.max(vocabShift, 6));
  const activeVerbs = getUnlockedVerbsUpToShift(Math.max(vocabShift, 23));

  let candidateFrames: ContextualFrame[] = [];

  const nounMatch = ALL_NOUNS.find((n) => n.id === target.id);
  const adjMatch = ALL_ADJECTIVES.find((a) => a.id === target.id);
  const verbMatch = ALL_VERBS.find((v) => v.id === target.id);

  if (nounMatch) {
    candidateFrames = buildNounFrames(nounMatch, vocabShift, activeNouns);
  } else if (adjMatch) {
    candidateFrames = buildAdjectiveFrames(adjMatch, vocabShift, activeNouns, activeAdjs);
  } else if (verbMatch) {
    candidateFrames = buildVerbFrames(verbMatch, vocabShift, activeVerbs);
  } else if (target.wordType === 'verb') {
    candidateFrames = buildSpecialVerbFrames(target, vocabShift);
  } else {
    candidateFrames = buildPhraseFrames(target, vocabShift, safePool);
  }

  // Filter frames according to filterMode
  let eligible = candidateFrames;
  if (filterMode === 'CHOICE_ONLY') {
    const onlyChoice = candidateFrames.filter((f) => f.mode === 'FOUR_CHOICE');
    if (onlyChoice.length > 0) eligible = onlyChoice;
  } else if (filterMode === 'WRITING_CLOZE') {
    const writing = candidateFrames.filter((f) => f.mode === 'CLOZE' || f.mode === 'SCRAMBLE');
    if (writing.length > 0) eligible = writing;
  }

  // Prefer unused frame IDs in this shift and pick balanced mode
  const unusedFrames = tracker
    ? eligible.filter((f) => !tracker.usedFrameIds.has(f.frameId))
    : eligible;
  const framePool = unusedFrames.length > 0 ? unusedFrames : eligible;
  const availableModes = Array.from(new Set(framePool.map((f) => f.mode))) as InputMode[];
  const preferredMode = chooseWeightedInputMode(availableModes, filterMode, tracker, tableCtx);
  const modeMatches = framePool.filter((f) => f.mode === preferredMode);
  const chosenFrame = pick(modeMatches.length > 0 ? modeMatches : framePool);

  const q: TicketQuestion = {
    id: `qv_${vocabShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    stepId: 0,
    stepTitle: `Word Context · Shift ${vocabShift}`,
    inputMode: chosenFrame.mode,
    tableLabel: makeTableLabel(),
    dishName: pick(DINER_DISH_LABELS),
    englishPrompt: chosenFrame.englishPrompt,
    spanishPrompt: chosenFrame.spanishPrompt,
    choices: chosenFrame.choices,
    scrambleTokens: chosenFrame.scrambleTokens,
    correctAnswer: chosenFrame.correctAnswer,
    acceptedAlternatives: chosenFrame.acceptedAlternatives,
    strictGrammaticalAccent: chosenFrame.strictAccent,
    hideHintsOnChoices: chosenFrame.mode === 'FOUR_CHOICE',
    explanation: chosenFrame.explanation,
    featuredWordIds: [target.id],
  };

  return {
    question: q,
    frameId: chosenFrame.frameId,
    targetWordId: target.id,
  };
}

/**
 * Generates a fast Weight-1 1-word Spanish <-> English translation order
 * (prioritizing nouns, verbs, and adjectives from current/recent shifts)
 * with zero in-shift concept repeats.
 */
export function buildWordTranslationTicket(
  maxShift: number,
  focusShift: number | null,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker
): ContextualVocabBuildResult {
  const safeShift = Math.max(1, maxShift);
  const focusPack = focusShift ? getVocabItemsForShift(focusShift) : [];
  const unlockedPool = ALMANAC_CATALOG.filter((item) => item.unlockShift <= safeShift);
  const safePool = unlockedPool.length >= 6 ? unlockedPool : ALMANAC_CATALOG.slice(0, 12);

  // Prefer unused focus words first, then recent unlocked nouns/verbs/adjectives
  const unusedFocus = focusPack.filter((w) => !tracker?.usedConceptIds.has(w.id));
  const recentNounsVerbsAdjs = safePool.filter(
    (w) =>
      (w.wordType === 'verb' || w.wordType === 'noun' || w.wordType === 'adjective') &&
      w.unlockShift >= Math.max(1, safeShift - 18) &&
      !tracker?.usedConceptIds.has(w.id)
  );
  const anyUnusedNVA = safePool.filter(
    (w) =>
      (w.wordType === 'verb' || w.wordType === 'noun' || w.wordType === 'adjective') &&
      !tracker?.usedConceptIds.has(w.id)
  );

  const discSet = new Set(discoveredWordIds);
  let candidatePool =
    unusedFocus.length > 0
      ? unusedFocus
      : recentNounsVerbsAdjs.length > 0
      ? recentNounsVerbsAdjs
      : anyUnusedNVA.length > 0
      ? anyUnusedNVA
      : safePool;

  const unseenPreferred = candidatePool.filter((w) => !discSet.has(w.id));
  if (unseenPreferred.length > 0 && Math.random() < 0.72) {
    candidatePool = unseenPreferred;
  }

  const target = pick(candidatePool);

  // Pick 3 distractors preferring same wordType, strictly excluding equivalent synonyms
  const sameType = safePool.filter(
    (w) => w.id !== target.id && w.wordType === target.wordType && !areVocabItemsEquivalent(w, target)
  );
  const anyNonEquivalent = safePool.filter(
    (w) => w.id !== target.id && !areVocabItemsEquivalent(w, target)
  );
  const distractorSource = sameType.length >= 3 ? sameType : anyNonEquivalent;

  const cleanSingleSpanish = target.headword
    .replace(/^(el|la|los|las|un|una)\s+/i, '')
    .trim();
  const isSingleWord = !cleanSingleSpanish.includes(' ') && !cleanSingleSpanish.includes('/');

  // Choose mode: 40% Span->Eng 4-choice, 35% Eng->Span 4-choice, 25% Typed 1-word (when single word)
  const roll = Math.random();
  let mode: 'FOUR_CHOICE' | 'CLOZE' = 'FOUR_CHOICE';
  if (filterMode === 'WRITING_CLOZE' && isSingleWord) {
    mode = 'CLOZE';
  } else if (filterMode !== 'CHOICE_ONLY' && isSingleWord && roll < 0.28) {
    mode = 'CLOZE';
  }

  const tableLabel = makeTableLabel();
  const dishName = pick(DINER_DISH_LABELS);
  const posTag =
    target.wordType === 'verb'
      ? 'Verb'
      : target.wordType === 'noun'
      ? 'Noun'
      : target.wordType === 'adjective'
      ? 'Adjective'
      : 'Expression';

  if (mode === 'CLOZE') {
    const alts = getTolerantSpanishAnswersForItem(target);
    return {
      frameId: `wt_cloze_${target.id}`,
      targetWordId: target.id,
      question: {
        id: `qwt_${safeShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 0,
        stepTitle: `Quick Word · ${posTag}`,
        inputMode: 'CLOZE',
        isWordTranslation: true,
        tableLabel,
        dishName,
        englishPrompt: `Type the Spanish ${posTag.toLowerCase()} for "${target.english}":`,
        spanishPrompt: '___',
        correctAnswer: cleanSingleSpanish,
        acceptedAlternatives: Array.from(new Set(alts)),
        strictGrammaticalAccent: /[áéíóúñ]/i.test(cleanSingleSpanish),
        hideHintsOnChoices: true,
        explanation: `"${target.headword}" means "${target.english}". Example: ${target.exampleEs}`,
        featuredWordIds: [target.id],
      },
    };
  }

  const askEngToSpan = roll >= 0.62;
  if (askEngToSpan) {
    const pickedDistractors: string[] = [];
    const usedLower = new Set<string>([target.headword.toLowerCase()]);
    for (const d of shuffle(distractorSource)) {
      if (pickedDistractors.length >= 3) break;
      const lower = d.headword.toLowerCase();
      if (!usedLower.has(lower)) {
        usedLower.add(lower);
        pickedDistractors.push(d.headword);
      }
    }
    return {
      frameId: `wt_e2s_${target.id}`,
      targetWordId: target.id,
      question: {
        id: `qwt_${safeShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 0,
        stepTitle: `Quick Word · ${posTag}`,
        inputMode: 'FOUR_CHOICE',
        isWordTranslation: true,
        tableLabel,
        dishName,
        englishPrompt: `Choose the Spanish ${posTag.toLowerCase()}:`,
        spanishPrompt: `"${target.english}"`,
        choices: shuffle([target.headword, ...pickedDistractors]),
        correctAnswer: target.headword,
        hideHintsOnChoices: true,
        explanation: `"${target.english}" in Spanish is "${target.headword}".`,
        featuredWordIds: [target.id],
      },
    };
  }

  // Span -> Eng 4-choice
  const pickedEngDistractors: string[] = [];
  const usedEngLower = new Set<string>([target.english.toLowerCase()]);
  for (const d of shuffle(distractorSource)) {
    if (pickedEngDistractors.length >= 3) break;
    const lower = d.english.toLowerCase();
    if (!usedEngLower.has(lower)) {
      usedEngLower.add(lower);
      pickedEngDistractors.push(d.english);
    }
  }

  return {
    frameId: `wt_s2e_${target.id}`,
    targetWordId: target.id,
    question: {
      id: `qwt_${safeShift}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 0,
      stepTitle: `Quick Word · ${posTag}`,
      inputMode: 'FOUR_CHOICE',
      isWordTranslation: true,
      tableLabel,
      dishName,
      englishPrompt: `What does this Spanish ${posTag.toLowerCase()} mean?`,
      spanishPrompt: target.headword,
      choices: shuffle([target.english, ...pickedEngDistractors]),
      correctAnswer: target.english,
      hideHintsOnChoices: true,
      explanation: `"${target.headword}" means "${target.english}". Example: ${target.exampleEs}`,
      featuredWordIds: [target.id],
    },
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatPrimaryEnglishForTyping(raw: string): string {
  const noParens = raw.replace(/\s*\([^)]*\)/g, '').trim();
  const first = noParens.split('/')[0]?.trim() || raw.trim();
  return first;
}

/**
 * Builds contextual & situational questions strictly from a single TopicDefinition
 * (`topic.vocabIds` + `topic.sampleDialogues`) without leaking unrelated campaign topics.
 */
export function buildTopicTicket(
  topic: TopicDefinition,
  filterMode: PracticeFilterMode = 'MIXED',
  discoveredWordIds: string[] = [],
  tracker?: ShiftSessionTracker,
  tableCtx?: TableGenerationContext
): ContextualVocabBuildResult {
  const topicItems = topic.vocabIds
    .map((id) => VOCAB_BY_ID[id])
    .filter((item): item is VocabItem => Boolean(item));
  const safePool = topicItems.length > 0 ? topicItems : ALMANAC_CATALOG.slice(0, 8);

  // Pick next target strictly from this topic's vocabulary deck
  const chosenId = drawNextShiftVocabId(
    safePool.map((w) => w.id),
    tracker,
    discoveredWordIds
  );
  const target = safePool.find((w) => w.id === chosenId) || pick(safePool);

  const topicShiftCeiling = Math.max(10, topic.sector * 10);
  const topicNounIds = new Set(topic.vocabIds);
  const unlockedNouns = getUnlockedNounsUpToShift(topicShiftCeiling);
  const topicNouns = ALL_NOUNS.filter((n) => topicNounIds.has(n.id));
  const activeNouns = topicNouns.length >= 4 ? topicNouns : [...topicNouns, ...unlockedNouns];

  const topicAdjs = ALL_ADJECTIVES.filter((a) => topicNounIds.has(a.id));
  const unlockedAdjs = getUnlockedAdjectivesUpToShift(topicShiftCeiling);
  const activeAdjs = topicAdjs.length >= 4 ? topicAdjs : [...topicAdjs, ...unlockedAdjs];

  const topicVerbs = ALL_VERBS.filter((v) => topicNounIds.has(v.id));
  const unlockedVerbs = getUnlockedVerbsUpToShift(topicShiftCeiling);
  const activeVerbs = topicVerbs.length >= 4 ? topicVerbs : [...topicVerbs, ...unlockedVerbs];

  let candidateFrames: ContextualFrame[] = [];

  const nounMatch = ALL_NOUNS.find((n) => n.id === target.id);
  const adjMatch = ALL_ADJECTIVES.find((a) => a.id === target.id);
  const verbMatch = ALL_VERBS.find((v) => v.id === target.id);

  if (nounMatch) {
    candidateFrames = buildNounFrames(nounMatch, topicShiftCeiling, activeNouns);
  } else if (adjMatch) {
    candidateFrames = buildAdjectiveFrames(adjMatch, topicShiftCeiling, activeNouns, activeAdjs);
  } else if (verbMatch) {
    candidateFrames = buildVerbFrames(verbMatch, topicShiftCeiling, activeVerbs);
  } else if (target.wordType === 'verb') {
    candidateFrames = buildSpecialVerbFrames(target, topicShiftCeiling);
  } else {
    candidateFrames = buildPhraseFrames(target, topicShiftCeiling, safePool);
  }

  // Add dialogue frames directly grounded in this topic's sample dialogues
  for (let dIdx = 0; dIdx < topic.sampleDialogues.length; dIdx++) {
    const dlg = topic.sampleDialogues[dIdx];
    const hwRegex = new RegExp(`(^|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])${escapeRegExp(target.headword)}(?=$|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])`, 'i');
    const match = hwRegex.exec(dlg.es);
    if (match) {
      const start = match.index + match[1].length;
      const matchedSpan = dlg.es.slice(start, start + target.headword.length);
      const blanked = `${dlg.es.slice(0, start)}___${dlg.es.slice(start + target.headword.length)}`;
      const peerDistractors = shuffle(
        safePool.filter((w) => w.id !== target.id && !areVocabItemsEquivalent(w, target))
      )
        .slice(0, 3)
        .map((w) => w.headword);
      while (peerDistractors.length < 3) {
        const extra = pick(ALMANAC_CATALOG);
        if (extra.id !== target.id && !peerDistractors.includes(extra.headword)) {
          peerDistractors.push(extra.headword);
        }
      }
      candidateFrames.push(
        {
          frameId: `tp_${topic.topicNumber}_dlg_${dIdx}_${target.id}_cloze`,
          mode: 'CLOZE',
          englishPrompt: `${dlg.en} (${target.english})`,
          spanishPrompt: blanked,
          correctAnswer: matchedSpan,
          acceptedAlternatives: getTolerantSpanishAnswersForItem(target),
          strictAccent: /[áéíóúñ]/i.test(matchedSpan),
          explanation: `"${target.headword}" means "${target.english}" in this ${topic.shortTag.toLowerCase()} phrase.`,
        },
        {
          frameId: `tp_${topic.topicNumber}_dlg_${dIdx}_${target.id}_4c`,
          mode: 'FOUR_CHOICE',
          englishPrompt: dlg.en,
          spanishPrompt: blanked,
          choices: shuffle([matchedSpan, ...peerDistractors]),
          correctAnswer: matchedSpan,
          explanation: `"${matchedSpan}" means "${target.english}".`,
        }
      );
    }
  }

  let eligible = candidateFrames;
  if (filterMode === 'CHOICE_ONLY') {
    const onlyChoice = candidateFrames.filter((f) => f.mode === 'FOUR_CHOICE');
    if (onlyChoice.length > 0) eligible = onlyChoice;
  } else if (filterMode === 'WRITING_CLOZE') {
    const writing = candidateFrames.filter((f) => f.mode === 'CLOZE' || f.mode === 'SCRAMBLE');
    if (writing.length > 0) eligible = writing;
  }

  const unusedFrames = tracker
    ? eligible.filter((f) => !tracker.usedFrameIds.has(f.frameId))
    : eligible;
  const framePool = unusedFrames.length > 0 ? unusedFrames : eligible;
  const availableModes = Array.from(new Set(framePool.map((f) => f.mode))) as InputMode[];
  const preferredMode = chooseWeightedInputMode(availableModes, filterMode, tracker, tableCtx);
  const modeMatches = framePool.filter((f) => f.mode === preferredMode);
  const chosenFrame = pick(modeMatches.length > 0 ? modeMatches : framePool);

  return {
    frameId: chosenFrame.frameId,
    targetWordId: target.id,
    question: {
      id: `qtp_${topic.topicNumber}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 0,
      stepTitle: `Topic ${topic.topicNumber} · ${topic.shortTag}`,
      inputMode: chosenFrame.mode,
      tableLabel: makeTableLabel(),
      dishName: pick(DINER_DISH_LABELS),
      englishPrompt: chosenFrame.englishPrompt,
      spanishPrompt: chosenFrame.spanishPrompt,
      choices: chosenFrame.choices,
      scrambleTokens: chosenFrame.scrambleTokens,
      correctAnswer: chosenFrame.correctAnswer,
      acceptedAlternatives: chosenFrame.acceptedAlternatives,
      strictGrammaticalAccent: chosenFrame.strictAccent,
      hideHintsOnChoices: chosenFrame.mode === 'FOUR_CHOICE',
      explanation: chosenFrame.explanation,
      featuredWordIds: [target.id],
    },
  };
}

/**
 * Exclusively generates 1-to-1 Spanish <-> English translation orders from the player's
 * Almanac selection, honoring CHOICE_ONLY (Multiple Choice), WRITING_CLOZE (Typing), or MIXED.
 */
export function buildAlmanacTranslationTicket(
  wordIds: string[],
  inputMode: AlmanacDrillInputMode = 'MIXED',
  tracker?: ShiftSessionTracker
): ContextualVocabBuildResult {
  const resolvedItems = wordIds
    .map((id) => VOCAB_BY_ID[id])
    .filter((item): item is VocabItem => Boolean(item));
  const safePool = resolvedItems.length > 0 ? resolvedItems : ALMANAC_CATALOG.slice(0, 12);

  // Cycle through the selected Almanac word deck cleanly before repeating
  const unused = tracker
    ? safePool.filter((w) => !tracker.usedConceptIds.has(w.id))
    : safePool;
  const pickPool = unused.length > 0 ? unused : safePool;
  const target = pick(pickPool);

  // Pick 3 non-equivalent distractors from full catalog (preferring same wordType)
  const sameType = ALMANAC_CATALOG.filter(
    (w) => w.id !== target.id && w.wordType === target.wordType && !areVocabItemsEquivalent(w, target)
  );
  const fallbackPool = ALMANAC_CATALOG.filter(
    (w) => w.id !== target.id && !areVocabItemsEquivalent(w, target)
  );
  const distractorSource = sameType.length >= 3 ? sameType : fallbackPool;

  // Decide between FOUR_CHOICE and CLOZE strictly according to inputMode
  let resolvedInputMode: 'FOUR_CHOICE' | 'CLOZE' = 'FOUR_CHOICE';
  if (inputMode === 'CHOICE_ONLY') {
    resolvedInputMode = 'FOUR_CHOICE';
  } else if (inputMode === 'WRITING_CLOZE') {
    resolvedInputMode = 'CLOZE';
  } else {
    // MIXED: balance Multiple Choice and Typing cleanly (~50/50)
    const lastMode = tracker?.recentModes[tracker.recentModes.length - 1];
    if (lastMode === 'FOUR_CHOICE') {
      resolvedInputMode = Math.random() < 0.72 ? 'CLOZE' : 'FOUR_CHOICE';
    } else if (lastMode === 'CLOZE') {
      resolvedInputMode = Math.random() < 0.72 ? 'FOUR_CHOICE' : 'CLOZE';
    } else {
      resolvedInputMode = Math.random() < 0.5 ? 'CLOZE' : 'FOUR_CHOICE';
    }
  }

  // Flip direction (~50% ES -> EN, ~50% EN -> ES)
  const askEngToSpan = Math.random() < 0.5;
  const tableLabel = makeTableLabel();
  const dishName = pick(DINER_DISH_LABELS);
  const posTag =
    target.wordType === 'verb'
      ? 'Verb'
      : target.wordType === 'noun'
      ? 'Noun'
      : target.wordType === 'adjective'
      ? 'Adjective'
      : 'Phrase';

  if (resolvedInputMode === 'CLOZE') {
    if (askEngToSpan) {
      const cleanSpanish = target.headword
        .replace(/^(el|la|los|las|un|una)\s+/i, '')
        .trim();
      const alts = getTolerantSpanishAnswersForItem(target);
      return {
        frameId: `alm_cloze_e2s_${target.id}`,
        targetWordId: target.id,
        question: {
          id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          stepId: 0,
          stepTitle: `Almanac · EN → ES`,
          inputMode: 'CLOZE',
          isWordTranslation: true,
          answerLanguage: 'es',
          tableLabel,
          dishName,
          englishPrompt: `Type the Spanish ${posTag.toLowerCase()} for "${target.english}":`,
          spanishPrompt: '___',
          correctAnswer: cleanSpanish || target.headword,
          acceptedAlternatives: Array.from(new Set([target.headword, ...alts])),
          strictGrammaticalAccent: /[áéíóúñ]/i.test(cleanSpanish || target.headword),
          hideHintsOnChoices: true,
          explanation: `"${target.english}" = "${target.headword}".`,
          featuredWordIds: [target.id],
        },
      };
    }

    const primaryEn = formatPrimaryEnglishForTyping(target.english);
    const enVariants = getEnglishMeaningVariants(target.english);
    return {
      frameId: `alm_cloze_s2e_${target.id}`,
      targetWordId: target.id,
      question: {
        id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 0,
        stepTitle: `Almanac · ES → EN`,
        inputMode: 'CLOZE',
        isWordTranslation: true,
        answerLanguage: 'en',
        tableLabel,
        dishName,
        englishPrompt: `Type the English translation (${posTag.toLowerCase()}):`,
        spanishPrompt: target.headword,
        correctAnswer: primaryEn,
        acceptedAlternatives: Array.from(new Set([target.english, primaryEn, ...enVariants])),
        strictGrammaticalAccent: false,
        hideHintsOnChoices: true,
        explanation: `"${target.headword}" means "${target.english}".`,
        featuredWordIds: [target.id],
      },
    };
  }

  // FOUR_CHOICE: 1-to-1 ES <-> EN
  if (askEngToSpan) {
    const pickedEsDistractors: string[] = [];
    const usedEs = new Set<string>([target.headword.toLowerCase()]);
    for (const d of shuffle(distractorSource)) {
      if (pickedEsDistractors.length >= 3) break;
      const key = d.headword.toLowerCase();
      if (!usedEs.has(key)) {
        usedEs.add(key);
        pickedEsDistractors.push(d.headword);
      }
    }
    return {
      frameId: `alm_4c_e2s_${target.id}`,
      targetWordId: target.id,
      question: {
        id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 0,
        stepTitle: `Almanac · EN → ES`,
        inputMode: 'FOUR_CHOICE',
        isWordTranslation: true,
        answerLanguage: 'es',
        tableLabel,
        dishName,
        englishPrompt: `Choose the Spanish ${posTag.toLowerCase()}:`,
        spanishPrompt: `"${target.english}"`,
        choices: shuffle([target.headword, ...pickedEsDistractors]),
        correctAnswer: target.headword,
        hideHintsOnChoices: true,
        explanation: `"${target.english}" = "${target.headword}".`,
        featuredWordIds: [target.id],
      },
    };
  }

  const pickedEnDistractors: string[] = [];
  const usedEn = new Set<string>([target.english.toLowerCase()]);
  for (const d of shuffle(distractorSource)) {
    if (pickedEnDistractors.length >= 3) break;
    const key = d.english.toLowerCase();
    if (!usedEn.has(key)) {
      usedEn.add(key);
      pickedEnDistractors.push(d.english);
    }
  }
  return {
    frameId: `alm_4c_s2e_${target.id}`,
    targetWordId: target.id,
    question: {
      id: `qalm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 0,
      stepTitle: `Almanac · ES → EN`,
      inputMode: 'FOUR_CHOICE',
      isWordTranslation: true,
      answerLanguage: 'en',
      tableLabel,
      dishName,
      englishPrompt: `Choose the English translation (${posTag.toLowerCase()}):`,
      spanishPrompt: target.headword,
      choices: shuffle([target.english, ...pickedEnDistractors]),
      correctAnswer: target.english,
      hideHintsOnChoices: true,
      explanation: `"${target.headword}" means "${target.english}".`,
      featuredWordIds: [target.id],
    },
  };
}

