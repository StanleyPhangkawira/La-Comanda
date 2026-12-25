import {
  ALL_PHRASES,
  ALL_VERBS,
  ALMANAC_CATALOG,
  areVocabItemsEquivalent,
  getSpanishSynonyms,
} from '../../data/vocabCatalog';
import { REFLEXIVE_PRONOUNS, SUBJECT_PRONOUNS } from '../../data/lexicon';
import { VerbEntry, VocabItem } from '../../types/game';
import { isStrictGrammaticalAccentWord } from '../answerValidation';
import {
  capitalize,
  conjugateEnglishPresent,
  getEnglishVerbBase,
  pickRandom,
  shuffleArray,
} from '../spanishHelpers';
import {
  findWholeWordMatch,
  hasHarderDistractors,
  hasPresentConjugationUnlocked,
} from './frameUnlockHelpers';
import { ContextualFrame } from './specialNounFrames';

export function buildVerbFrames(
  verb: VerbEntry,
  shiftNumber: number,
  activeVerbs: VerbEntry[]
): ContextualFrame[] {
  const frames: ContextualFrame[] = [];
  const eng = getEnglishVerbBase(verb);
  const obj = verb.sampleObjects[0] || { es: 'en casa', en: 'at home', dop: 'la' as const };
  const headword = verb.isReflexive ? `${verb.infinitive}se` : verb.infinitive;

  if (verb.impersonal3sgOnly) {
    const pres = verb.present['él/ella/ud.'];
    const pret = verb.preterite['él/ella/ud.'];
    const imp = verb.imperfect['él/ella/ud.'];
    const wrongVerb = ALL_VERBS.find((v) => v.impersonal3sgOnly && v.id !== verb.id);
    const other3sg = wrongVerb ? wrongVerb.present['él/ella/ud.'] : 'hace sol';
    return [
      {
        frameId: `vf_imp_cloze_${verb.id}`,
        mode: 'CLOZE',
        englishPrompt: `Today it ${eng}s a lot. (${verb.infinitive})`,
        spanishPrompt: 'Hoy ___ mucho.',
        correctAnswer: pres,
        explanation: `"${capitalize(verb.infinitive)}" is a weather verb: "Hoy ${pres} mucho."`,
      },
      {
        frameId: `vf_imp_4c_${verb.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `Yesterday it ${verb.englishPast} all afternoon.`,
        spanishPrompt: 'Ayer ___ toda la tarde.',
        choices: shuffleArray([pret, pres, imp, other3sg]),
        correctAnswer: pret,
        explanation: `Completed past of "${verb.infinitive}" is "${pret}".`,
      },
    ];
  }

  const verbSyns = new Set(getSpanishSynonyms(verb.infinitive));
  const otherVerbs = shuffleArray(
    activeVerbs.filter(
      (v) => v.id !== verb.id && !v.impersonal3sgOnly && !verbSyns.has(v.infinitive.toLowerCase())
    )
  ).slice(0, 3);
  while (otherVerbs.length < 3) {
    const extra = pickRandom(ALL_VERBS);
    if (
      extra.id !== verb.id &&
      !extra.impersonal3sgOnly &&
      !verbSyns.has(extra.infinitive.toLowerCase()) &&
      !otherVerbs.some((v) => v.id === extra.id)
    ) {
      otherVerbs.push(extra);
    }
  }

  if (verb.isReflexive) {
    const yoInf = `${verb.infinitive}me`;
    const subj = pickRandom(SUBJECT_PRONOUNS.filter((s) => s.personKey !== 'vosotros'));
    const reflPr = REFLEXIVE_PRONOUNS[subj.personKey];
    const conj = verb.present[subj.personKey];
    const fullRefl = `${reflPr} ${conj}`;
    const engSubj = subj.pronoun === 'yo' ? 'I' : subj.english.split(' ')[0];
    const engBaseVerb = conjugateEnglishPresent(verb, subj.personKey === 'él/ella/ud.');
    const objStr = obj.es && obj.es !== 'temprano' ? obj.es : 'temprano';
    const objEn = obj.en && obj.en !== 'early' ? obj.en : 'early';

    frames.push(
      {
        frameId: `vf_refl_inf_cloze_${verb.id}`,
        mode: 'CLOZE',
        englishPrompt: `Today I want to ${eng} ${objEn}. (${headword})`,
        spanishPrompt: `Hoy quiero ___ ${objStr}.`,
        correctAnswer: yoInf,
        acceptedAlternatives: [verb.infinitive, headword],
        explanation: `After "quiero", attach "me" to the infinitive: "${yoInf}".`,
      },
      {
        frameId: `vf_refl_4c_${verb.id}_${subj.personKey}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `${capitalize(engSubj)} ${engBaseVerb} ${objEn}. (${headword})`,
        spanishPrompt: `${capitalize(subj.pronoun)} ___ ${objStr}.`,
        choices: shuffleArray([
          fullRefl,
          `${reflPr === 'me' ? 'te' : 'me'} ${conj}`,
          `${reflPr === 'se' ? 'nos' : 'se'} ${conj}`,
          conj,
        ]),
        correctAnswer: fullRefl,
        explanation: `Reflexive "${headword}" for "${subj.pronoun}" needs "${reflPr}" + "${conj}".`,
      }
    );

    const tokens = [subj.pronoun, reflPr, conj, ...objStr.split(' ')];
    frames.push({
      frameId: `vf_refl_scram_${verb.id}_${subj.personKey}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `${capitalize(engSubj)} ${engBaseVerb} ${objEn}.`,
      scrambleTokens: shuffleArray([...tokens, reflPr === 'se' ? 'me' : 'se']),
      correctAnswer: tokens.join(' '),
      acceptedAlternatives: [[reflPr, conj, ...objStr.split(' ')].join(' ')],
      explanation: `"${subj.pronoun} ${fullRefl} ${objStr}."`,
    });
    return frames;
  }

  const starterPool =
    verb.infinitive === 'querer' || verb.infinitive === 'poder' || verb.infinitive === 'deber'
      ? [
          { es: 'Es importante', en: 'It is important to' },
          { es: 'Es bueno', en: 'It is good to' },
        ]
      : [
          { es: 'Hoy quiero', en: 'Today I want to' },
          { es: 'Necesito', en: 'I need to' },
          { es: 'Vamos a', en: 'We are going to' },
        ];
  const starter = pickRandom(starterPool);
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
      choices: shuffleArray([verb.infinitive, ...otherVerbs.map((v) => v.infinitive)]),
      correctAnswer: verb.infinitive,
      explanation: `"${capitalize(verb.infinitive)}" means "to ${verb.englishInf}".`,
    }
  );

  if (hasPresentConjugationUnlocked(shiftNumber)) {
    const subj = pickRandom(SUBJECT_PRONOUNS.filter((s) => s.personKey !== 'vosotros'));
    const conj = verb.present[subj.personKey];
    const wrongConjs = Array.from(new Set(Object.values(verb.present)))
      .filter((c) => c !== conj)
      .slice(0, 3);
    const engPresent = conjugateEnglishPresent(verb, subj.personKey === 'él/ella/ud.');
    frames.push({
      frameId: `vf_conj_4c_${verb.id}_${subj.personKey}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: `${capitalize(subj.pronoun === 'yo' ? 'I' : subj.english.split(' ')[0])} ${engPresent} ${obj.en}. (${verb.infinitive})`,
      spanishPrompt: `${capitalize(subj.pronoun)} ___ ${obj.es}.`,
      choices: shuffleArray([conj, ...wrongConjs]),
      correctAnswer: conj,
      explanation: `"${verb.infinitive}" for "${subj.pronoun}" is "${conj}".`,
    });

    const tokens = [subj.pronoun, conj, ...obj.es.split(' ')];
    frames.push({
      frameId: `vf_scram_${verb.id}_${subj.personKey}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `${capitalize(subj.pronoun === 'yo' ? 'I' : subj.english.split(' ')[0])} ${engPresent} ${obj.en}.`,
      scrambleTokens: shuffleArray([...tokens, ...wrongConjs.slice(0, 1)]),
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
      scrambleTokens: shuffleArray([
        ...tokens,
        ...otherVerbs.slice(0, 1).map((v) => v.infinitive),
      ]),
      correctAnswer: tokens.join(' '),
      explanation: `"Quiero ${verb.infinitive} ${obj.es}."`,
    });
  }

  return frames;
}

export function buildPhraseFrames(
  item: VocabItem,
  shiftNumber: number,
  shiftVocab: VocabItem[]
): ContextualFrame[] {
  const sameTypeDistractors = shuffleArray(
    [
      ...shiftVocab.filter(
        (w) =>
          w.id !== item.id &&
          w.partOfSpeechLabel === item.partOfSpeechLabel &&
          !areVocabItemsEquivalent(w, item)
      ),
      ...ALMANAC_CATALOG.filter(
        (w) =>
          w.id !== item.id &&
          w.unlockShift <= Math.max(8, shiftNumber) &&
          w.wordType === item.wordType &&
          !areVocabItemsEquivalent(w, item)
      ),
    ].filter((w, i, arr) => arr.findIndex((x) => x.id === w.id) === i)
  )
    .slice(0, 3)
    .map((w) => w.headword);

  while (sameTypeDistractors.length < 3) {
    const fallback = pickRandom(ALL_PHRASES);
    if (
      fallback.spanish !== item.headword &&
      !sameTypeDistractors.includes(fallback.spanish) &&
      !getSpanishSynonyms(item.headword).includes(fallback.spanish.toLowerCase())
    ) {
      sameTypeDistractors.push(fallback.spanish);
    }
  }

  const hw = item.headword;
  const frames: ContextualFrame[] = [];
  const candidateSurfaceForms = [
    hw,
    ...item.forms.filter((f) => f.length >= 2).sort((a, b) => b.length - a.length),
  ];

  let foundMatch: { start: number; span: string } | null = null;
  for (const form of candidateSurfaceForms) {
    const m = findWholeWordMatch(item.exampleEs, form);
    if (m) {
      foundMatch = m;
      break;
    }
  }

  if (foundMatch) {
    const { start, span } = foundMatch;
    const before = item.exampleEs.slice(0, start);
    const after = item.exampleEs.slice(start + span.length);
    const blankedEs = `${before}___${after}`;
    const tokens = item.exampleEs.replace(/[¡¿,.!?]/g, '').trim().split(/\s+/);

    frames.push(
      {
        frameId: `pf_ex_cloze_${item.id}`,
        mode: 'CLOZE',
        englishPrompt: item.exampleEn,
        spanishPrompt: blankedEs,
        correctAnswer: span,
        acceptedAlternatives: [span, hw],
        strictAccent: isStrictGrammaticalAccentWord(span),
        explanation: `"${hw}" means "${item.english}" — "${item.exampleEs}".`,
      },
      {
        frameId: `pf_ex_4c_${item.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: item.exampleEn,
        spanishPrompt: blankedEs,
        choices: shuffleArray([span, ...sameTypeDistractors]),
        correctAnswer: span,
        explanation: `"${hw}" means "${item.english}".`,
      }
    );

    if (tokens.length >= 3) {
      frames.push({
        frameId: `pf_ex_scram_${item.id}`,
        mode: 'SCRAMBLE',
        englishPrompt: 'Build the Spanish sentence:',
        spanishPrompt: item.exampleEn,
        scrambleTokens: shuffleArray([
          ...tokens,
          ...(hasHarderDistractors(shiftNumber) ? [sameTypeDistractors[0]] : []),
        ]),
        correctAnswer: tokens.join(' '),
        explanation: `"${item.exampleEs}" (${item.exampleEn}).`,
      });
    }
  }

  if (frames.length === 0) {
    frames.push({
      frameId: `pf_ctx_4c_${item.id}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: `Choose the Spanish expression for "${item.english}":`,
      spanishPrompt: `"${item.english}"`,
      choices: shuffleArray([hw, ...sameTypeDistractors]),
      correctAnswer: hw,
      explanation: `"${hw}" means "${item.english}" (${item.exampleEs}).`,
    });
  }

  return frames;
}

/**
 * Core irregular & gustar-type verbs represented directly in ALMANAC_CATALOG.
 */
export function buildSpecialVerbFrames(item: VocabItem, _shiftNumber: number): ContextualFrame[] {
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
        scrambleTokens: shuffleArray(['Mi', 'hermana', 'es', 'médica', 'está']),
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
        scrambleTokens: shuffleArray(['El', 'café', 'está', 'caliente', 'es']),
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
        choices: shuffleArray(['Hay', 'Está', 'Es', 'Son']),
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
        choices: shuffleArray(['gusta', 'gustan', 'gusto', 'quiere']),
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
        choices: shuffleArray(['encantan', 'encanta', 'encantamos', 'gustan']),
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
    v_interesar: [
      {
        frameId: 'sv_interesar_1',
        mode: 'FOUR_CHOICE',
        englishPrompt: 'Spanish music interests me.',
        spanishPrompt: 'Me ___ la música española.',
        choices: shuffleArray(['interesa', 'interesan', 'intereso', 'gusta']),
        correctAnswer: 'interesa',
        explanation: 'Singular noun "la música" takes "interesa".',
      },
    ],
  };

  return (
    map[item.id] || [
      {
        frameId: `sv_fallback_${item.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `Choose the Spanish verb for "${item.english}":`,
        spanishPrompt: `"${item.english}"`,
        choices: shuffleArray([item.headword, 'ser', 'estar', 'tener']),
        correctAnswer: item.headword,
        explanation: `"${item.headword}" means "${item.english}".`,
      },
    ]
  );
}
