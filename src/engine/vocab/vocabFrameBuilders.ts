import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_PHRASES,
  ALL_VERBS,
  ALMANAC_CATALOG,
  VOCAB_BY_ID,
  areVocabItemsEquivalent,
  getSpanishSynonyms,
} from '../../data/vocabCatalog';
import { REFLEXIVE_PRONOUNS, SUBJECT_PRONOUNS } from '../../data/lexicon';
import {
  AdjectiveEntry,
  NounEntry,
  VerbEntry,
  VocabItem,
} from '../../types/game';
import {
  capitalize,
  cleanAdjEnglish,
  conjugateEnglishPresent,
  defArt,
  getEnglishVerbBase,
  indefArt,
  isMassNoun,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
} from '../spanishHelpers';
import { ContextualFrame, SPECIAL_NOUN_FRAMES } from './specialNounFrames';

export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findWholeWordMatch(text: string, candidate: string): { start: number; span: string } | null {
  if (!candidate) return null;
  const rx = new RegExp(
    `(^|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])${escapeRegExp(candidate)}(?=$|[^a-zA-ZáéíóúñüÁÉÍÓÚÑÜ])`,
    'i'
  );
  const m = rx.exec(text);
  if (!m) return null;
  const start = m.index + m[1].length;
  return { start, span: text.slice(start, start + candidate.length) };
}

export function buildNounFrames(
  noun: NounEntry,
  shiftNumber: number,
  allNouns: NounEntry[]
): ContextualFrame[] {
  const frames: ContextualFrame[] = [];
  const artDef = defArt(noun);
  const artIndef = indefArt(noun);
  const mass = isMassNoun(noun);
  const cleanEnSg = noun.englishSg.split('/')[0].trim();
  const targetVocab = VOCAB_BY_ID[noun.id];
  const distractors = shuffleArray(
    allNouns.filter((n) => {
      if (n.id === noun.id || n.singular === noun.singular) return false;
      const candVocab = VOCAB_BY_ID[n.id];
      if (targetVocab && candVocab && areVocabItemsEquivalent(targetVocab, candVocab)) return false;
      return n.category === noun.category || n.world === noun.world;
    })
  )
    .slice(0, 3)
    .map((n) => n.singular);

  while (distractors.length < 3) {
    const extra = pickRandom(ALL_NOUNS);
    const extraVocab = VOCAB_BY_ID[extra.id];
    if (
      extra.id !== noun.id &&
      extra.singular !== noun.singular &&
      !distractors.includes(extra.singular) &&
      !(targetVocab && extraVocab && areVocabItemsEquivalent(targetVocab, extraVocab))
    ) {
      distractors.push(extra.singular);
    }
  }

  // Special abstract/time/weather/body templates
  const specialBuilders = SPECIAL_NOUN_FRAMES[noun.id];
  if (specialBuilders && specialBuilders.length > 0) {
    for (const fn of specialBuilders) {
      const base = fn();
      frames.push({ ...base, mode: 'CLOZE' });
      frames.push({
        ...base,
        frameId: `${base.frameId}_4c`,
        mode: 'FOUR_CHOICE',
        choices: shuffleArray([base.correctAnswer, ...distractors]),
      });
    }
    return frames;
  }

  if (noun.category === 'food' || noun.category === 'drink') {
    const isDrink = noun.category === 'drink';
    if (mass) {
      const prefVerbEs = isDrink ? 'tomar' : 'preparar';
      const prefVerbEn = isDrink ? 'drink' : 'make';
      const frescoWord = noun.gender === 'f' ? 'fresca' : 'fresco';
      frames.push(
        {
          frameId: `nf_mass_want_${noun.id}`,
          mode: 'CLOZE',
          englishPrompt: `I want some ${cleanEnSg}, please. (${cleanEnSg})`,
          spanishPrompt: `Quiero un poco de ___, por favor.`,
          correctAnswer: noun.singular,
          explanation: `"${noun.singular}" (${artDef} ${noun.singular}) means "${cleanEnSg}".`,
        },
        {
          frameId: `nf_mass_4c_${noun.id}`,
          mode: 'FOUR_CHOICE',
          englishPrompt: `Today we have very fresh ${cleanEnSg}.`,
          spanishPrompt: `Hoy tenemos ___ muy ${frescoWord}.`,
          choices: shuffleArray([noun.singular, ...distractors]),
          correctAnswer: noun.singular,
          explanation: `"${capitalize(noun.singular)}" agrees with "${frescoWord}".`,
        },
        {
          frameId: `nf_mass_pref_${noun.id}`,
          mode: 'CLOZE',
          englishPrompt: `We like to ${prefVerbEn} the ${cleanEnSg} here. (${cleanEnSg})`,
          spanishPrompt: `Nos gusta ${prefVerbEs} ${artDef} ___ aquí.`,
          correctAnswer: noun.singular,
          acceptedAlternatives: [`${artDef} ${noun.singular}`],
          explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
        }
      );
      const scrambleTokens = ['Quiero', 'un', 'poco', 'de', noun.singular];
      frames.push({
        frameId: `nf_scram_${noun.id}`,
        mode: 'SCRAMBLE',
        englishPrompt: 'Build the Spanish phrase:',
        spanishPrompt: `I want a little ${cleanEnSg}.`,
        scrambleTokens: shuffleArray([...scrambleTokens, ...(shiftNumber > 12 ? ['la'] : [])]),
        correctAnswer: scrambleTokens.join(' '),
        explanation: `"${scrambleTokens.join(' ')}" uses mass noun "${noun.singular}".`,
      });
      return frames;
    }

    const verbHint = isDrink ? 'tomar' : 'comer';
    frames.push(
      {
        frameId: `nf_order_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: isDrink
          ? `${capitalize(withIndefiniteArticle(cleanEnSg))} with ice or lemon, please. (${cleanEnSg})`
          : `${capitalize(withIndefiniteArticle(cleanEnSg))} for the table, please. (${cleanEnSg})`,
        spanishPrompt: `${capitalize(artIndef)} ___, por favor.`,
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artIndef} ${noun.singular}`],
        explanation: `"${noun.singular}" (${artDef} ${noun.singular}) means "${cleanEnSg}".`,
      },
      {
        frameId: `nf_want_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `I want ${withIndefiniteArticle(cleanEnSg)} right now.`,
        spanishPrompt: `Quiero ${artIndef} ___ ahora mismo.`,
        choices: shuffleArray([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${capitalize(noun.singular)}" means "${cleanEnSg}".`,
      },
      {
        frameId: `nf_pref_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `We like to ${verbHint === 'tomar' ? 'drink' : 'eat'} the ${cleanEnSg}. (${cleanEnSg})`,
        spanishPrompt: `Nos gusta ${verbHint} ${artDef} ___.`,
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artDef} ${noun.singular}`],
        explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
      }
    );

    const scrambleTokens =
      shiftNumber >= 14
        ? ['Quiero', artIndef, noun.singular, 'por', 'favor']
        : [capitalize(artIndef), noun.singular, 'por', 'favor'];
    frames.push({
      frameId: `nf_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish phrase:',
      spanishPrompt:
        shiftNumber >= 14
          ? `I want ${withIndefiniteArticle(cleanEnSg)}, please.`
          : `${capitalize(withIndefiniteArticle(cleanEnSg))}, please.`,
      scrambleTokens: shuffleArray([
        ...scrambleTokens,
        ...(shiftNumber > 12 ? [noun.gender === 'm' ? 'una' : 'un'] : []),
      ]),
      correctAnswer: scrambleTokens.join(' '),
      explanation: `"${scrambleTokens.join(' ')}" uses "${noun.singular}" (${cleanEnSg}).`,
    });
  } else if (noun.category === 'kitchen' || noun.category === 'object') {
    frames.push(
      {
        frameId: `no_need_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `Do you have ${withIndefiniteArticle(cleanEnSg)} here? (${cleanEnSg})`,
        spanishPrompt: `¿Tienes ${artIndef} ___ aquí?`,
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artIndef} ${noun.singular}`],
        explanation: `"${noun.singular}" means "${cleanEnSg}".`,
      },
      {
        frameId: `no_loc_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `Where is the ${cleanEnSg}?`,
        spanishPrompt: `¿Dónde está ${artDef} ___?`,
        choices: shuffleArray([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
      }
    );

    const tokens =
      shiftNumber >= 16
        ? ['¿Dónde', 'está', artDef, `${noun.singular}?`]
        : ['Necesito', artIndef, noun.singular];
    const cleanTokens = tokens.map((t) => t.replace(/[¿?]/g, ''));
    frames.push({
      frameId: `no_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: shiftNumber >= 16 ? `Where is the ${cleanEnSg}?` : `I need ${withIndefiniteArticle(cleanEnSg)}.`,
      scrambleTokens: shuffleArray([...cleanTokens, ...(shiftNumber > 12 ? [noun.gender === 'm' ? 'la' : 'el'] : [])]),
      correctAnswer: cleanTokens.join(' '),
      explanation: `"${cleanTokens.join(' ')}" uses "${noun.singular}" (${cleanEnSg}).`,
    });
  } else if (noun.category === 'person') {
    frames.push(
      {
        frameId: `np_is_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `My ${cleanEnSg} is very kind. (${cleanEnSg})`,
        spanishPrompt: `Mi ___ es muy amable.`,
        correctAnswer: noun.singular,
        explanation: `"${noun.singular}" means "${cleanEnSg}".`,
      },
      {
        frameId: `np_loc_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `The ${cleanEnSg} is in the café today.`,
        spanishPrompt: `${capitalize(artDef)} ___ está en el café hoy.`,
        choices: shuffleArray([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${capitalize(artDef)} ${noun.singular}" means "the ${cleanEnSg}".`,
      }
    );
    const tokens = ['Mi', noun.singular, 'está', 'en', 'casa'];
    frames.push({
      frameId: `np_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `My ${cleanEnSg} is at home.`,
      scrambleTokens: shuffleArray([...tokens, ...(shiftNumber > 12 ? ['es'] : [])]),
      correctAnswer: tokens.join(' '),
      explanation: `"Mi ${noun.singular} está en casa."`,
    });
  } else {
    const toPrep = noun.gender === 'm' ? 'al' : 'a la';
    frames.push(
      {
        frameId: `npl_go_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `Today we go to the ${cleanEnSg}. (${cleanEnSg})`,
        spanishPrompt: `Hoy vamos ${toPrep} ___.`,
        correctAnswer: noun.singular,
        explanation: `"${noun.singular}" means "${cleanEnSg}".`,
      },
      {
        frameId: `npl_near_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `Is the ${cleanEnSg} near here?`,
        spanishPrompt: `¿Está ${artDef} ___ cerca de aquí?`,
        choices: shuffleArray([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
      }
    );
    const tokens = ['Hay', artIndef, noun.singular, 'cerca'];
    frames.push({
      frameId: `npl_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `There is ${withIndefiniteArticle(cleanEnSg)} nearby.`,
      scrambleTokens: shuffleArray([...tokens, ...(shiftNumber > 12 ? ['está'] : [])]),
      correctAnswer: tokens.join(' '),
      explanation: `"Hay ${artIndef} ${noun.singular} cerca."`,
    });
  }

  return frames;
}

export function buildAdjectiveFrames(
  adj: AdjectiveEntry,
  shiftNumber: number,
  activeNouns: NounEntry[],
  activeAdjs: AdjectiveEntry[]
): ContextualFrame[] {
  const compatible = activeNouns.filter(
    (n) => adj.applicableCategories.includes(n.category) && n.singular !== 'gente'
  );
  const noun = pickRandom(compatible.length > 0 ? compatible : activeNouns);
  const useFem = noun.gender === 'f';
  const form = useFem ? adj.f_sg : adj.m_sg;
  const eng = cleanAdjEnglish(adj.english);
  const copula = adj.copula === 'estar' ? 'está' : 'es';
  const art = defArt(noun);

  const targetSyns = new Set(getSpanishSynonyms(form).concat(getSpanishSynonyms(adj.m_sg)));
  const otherAdjs = shuffleArray(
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
    const extra = pickRandom(ALL_ADJECTIVES);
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
      spanishPrompt: `${capitalize(art)} ${noun.singular} ${copula} muy ___.`,
      correctAnswer: form,
      acceptedAlternatives: adjClozeAlts,
      explanation: `"${capitalize(art)} ${noun.singular}" takes "${form}" (${eng}).`,
    },
    {
      frameId: `af_4c_${adj.id}_${noun.id}`,
      mode: 'FOUR_CHOICE',
      englishPrompt: `The ${noun.englishSg} is ${eng} today.`,
      spanishPrompt: `${capitalize(art)} ${noun.singular} ${copula} ___.`,
      choices: shuffleArray([form, ...distractors]),
      correctAnswer: form,
      explanation: `"${form}" means "${eng}" and agrees with "${noun.singular}".`,
    },
  ];

  const tokens = [capitalize(art), noun.singular, form];
  frames.push({
    frameId: `af_scram_${adj.id}_${noun.id}`,
    mode: 'SCRAMBLE',
    englishPrompt: 'Build the Spanish phrase:',
    spanishPrompt: `the ${eng} ${noun.englishSg}`,
    scrambleTokens: shuffleArray([...tokens, ...(shiftNumber > 12 ? [useFem ? adj.m_sg : adj.f_sg] : [])]),
    correctAnswer: tokens.join(' '),
    explanation: `In Spanish, adjectives usually follow the noun: "${tokens.join(' ')}".`,
  });

  return frames;
}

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
    activeVerbs.filter((v) => v.id !== verb.id && !v.impersonal3sgOnly && !verbSyns.has(v.infinitive.toLowerCase()))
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
          { es: 'Quiero', en: 'I want to' },
          { es: 'Vamos a', en: 'We are going to' },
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

  if (shiftNumber >= 12) {
    const subj = pickRandom(SUBJECT_PRONOUNS.filter((s) => s.personKey !== 'vosotros'));
    const conj = verb.present[subj.personKey];
    const wrongConjs = Array.from(new Set(Object.values(verb.present))).filter((c) => c !== conj).slice(0, 3);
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
      scrambleTokens: shuffleArray([...tokens, ...(wrongConjs.slice(0, 1))]),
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
      scrambleTokens: shuffleArray([...tokens, ...(otherVerbs.slice(0, 1).map((v) => v.infinitive))]),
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

  // Match headword or inflected/extra surface forms using whole-word boundaries (prevents "aquel" inside "Aquella")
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
        englishPrompt: `${item.exampleEn} (${item.english})`,
        spanishPrompt: blankedEs,
        correctAnswer: span,
        acceptedAlternatives: [span, hw],
        strictAccent: /[áéíóúñ]/i.test(span),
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
        scrambleTokens: shuffleArray([...tokens, ...(shiftNumber > 12 ? [sameTypeDistractors[0]] : [])]),
        correctAnswer: tokens.join(' '),
        explanation: `"${item.exampleEs}" (${item.exampleEn}).`,
      });
    }
  }

  // Clean fallback: direct Spanish translation choice (never leak "(Target: ___)")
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
 * Core irregular & gustar-type verbs represented directly in ALMANAC_CATALOG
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
