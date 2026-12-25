import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  VOCAB_BY_ID,
  areVocabItemsEquivalent,
  getSpanishSynonyms,
} from '../../data/vocabCatalog';
import { AdjectiveEntry, NounEntry } from '../../types/game';
import {
  capitalize,
  cleanAdjEnglish,
  defArt,
  hasNounTag,
  indefArt,
  isMassNoun,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
} from '../spanishHelpers';
import { buildAbstractNounFrames } from './abstractNounFrames';
import {
  escapeRegExp,
  hasContractionsFrameUnlocked,
  hasEstarFrameUnlocked,
  hasGustarFrameUnlocked,
  hasHarderDistractors,
  hasPossessiveFrameUnlocked,
  hasSerFrameUnlocked,
  isStepUnlocked,
} from './frameUnlockHelpers';

const ICE_OR_LEMON_DRINKS = new Set(['agua', 'té', 'zumo', 'limonada', 'refresco', 'infusión']);
import { ContextualFrame, SPECIAL_NOUN_FRAMES } from './specialNounFrames';
import {
  buildPhraseFrames,
  buildSpecialVerbFrames,
  buildVerbFrames,
} from './verbAndPhraseFrames';

export {
  buildAbstractNounFrames,
  buildPhraseFrames,
  buildSpecialVerbFrames,
  buildVerbFrames,
  escapeRegExp,
  isStepUnlocked,
};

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
  const useHarderDistractors = hasHarderDistractors(shiftNumber);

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

  // 1. Hand-crafted special abstract/time/weather/body templates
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

  // 2. Dedicated abstract noun frame builder (never place abstract nouns in edible/drinkable/physical frames)
  if (hasNounTag(noun, 'abstract')) {
    return buildAbstractNounFrames(noun, shiftNumber, distractors);
  }

  // Beginner-safe frames for Shifts 1–2 across ALL noun categories (before articles/verbs unlock)
  if (!isStepUnlocked(1, shiftNumber)) {
    const isOrderable = noun.category === 'food' || noun.category === 'drink';
    frames.push(
      {
        frameId: `nf_beg_4c_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: `Choose the Spanish word for "${cleanEnSg}".`,
        spanishPrompt: isOrderable ? `___, por favor.` : `"${cleanEnSg}"`,
        choices: shuffleArray([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${noun.singular}" means "${cleanEnSg}".`,
      },
      {
        frameId: `nf_beg_cloze_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: isOrderable
          ? `Order "${cleanEnSg}, please." in Spanish.`
          : `Type the Spanish word for "${cleanEnSg}".`,
        spanishPrompt: isOrderable ? `___, por favor.` : '___',
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artDef} ${noun.singular}`, `${artIndef} ${noun.singular}`],
        explanation: `"${noun.singular}" means "${cleanEnSg}".`,
      }
    );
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
          englishPrompt: `I want some ${cleanEnSg}, please.`,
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
        }
      );
      if (hasGustarFrameUnlocked(shiftNumber)) {
        frames.push({
          frameId: `nf_mass_pref_${noun.id}`,
          mode: 'CLOZE',
          englishPrompt: `We like to ${prefVerbEn} the ${cleanEnSg} here.`,
          spanishPrompt: `Nos gusta ${prefVerbEs} ${artDef} ___ aquí.`,
          correctAnswer: noun.singular,
          acceptedAlternatives: [`${artDef} ${noun.singular}`],
          explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
        });
      }
      const scrambleTokens = ['Quiero', 'un', 'poco', 'de', noun.singular];
      frames.push({
        frameId: `nf_scram_${noun.id}`,
        mode: 'SCRAMBLE',
        englishPrompt: 'Build the Spanish phrase:',
        spanishPrompt: `I want a little ${cleanEnSg}.`,
        scrambleTokens: shuffleArray([
          ...scrambleTokens,
          ...(useHarderDistractors ? ['la'] : []),
        ]),
        correctAnswer: scrambleTokens.join(' '),
        explanation: `"${scrambleTokens.join(' ')}" uses mass noun "${noun.singular}".`,
      });
      return frames;
    }

    const verbHint = isDrink ? 'tomar' : 'comer';
    const fitsIceLemon = isDrink && ICE_OR_LEMON_DRINKS.has(noun.singular.toLowerCase());
    frames.push(
      {
        frameId: `nf_order_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: fitsIceLemon
          ? `${capitalize(withIndefiniteArticle(cleanEnSg))} with ice or lemon, please.`
          : `${capitalize(withIndefiniteArticle(cleanEnSg))} for the table, please.`,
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
      }
    );
    if (hasGustarFrameUnlocked(shiftNumber)) {
      frames.push({
        frameId: `nf_pref_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `We like to ${verbHint === 'tomar' ? 'drink' : 'eat'} the ${cleanEnSg}.`,
        spanishPrompt: `Nos gusta ${verbHint} ${artDef} ___.`,
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artDef} ${noun.singular}`],
        explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
      });
    }

    const useQuieroStarter = hasSerFrameUnlocked(shiftNumber);
    const scrambleTokens = useQuieroStarter
      ? ['Quiero', artIndef, noun.singular, 'por', 'favor']
      : [capitalize(artIndef), noun.singular, 'por', 'favor'];
    frames.push({
      frameId: `nf_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish phrase:',
      spanishPrompt: useQuieroStarter
        ? `I want ${withIndefiniteArticle(cleanEnSg)}, please.`
        : `${capitalize(withIndefiniteArticle(cleanEnSg))}, please.`,
      scrambleTokens: shuffleArray([
        ...scrambleTokens,
        ...(useHarderDistractors ? [noun.gender === 'm' ? 'una' : 'un'] : []),
      ]),
      correctAnswer: scrambleTokens.join(' '),
      explanation: `"${scrambleTokens.join(' ')}" uses "${noun.singular}" (${cleanEnSg}).`,
    });
  } else if (noun.category === 'kitchen' || noun.category === 'object') {
    const useEstarLoc = hasEstarFrameUnlocked(shiftNumber);
    frames.push(
      {
        frameId: `no_need_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: `Do you have ${withIndefiniteArticle(cleanEnSg)} here?`,
        spanishPrompt: `¿Tienes ${artIndef} ___ aquí?`,
        correctAnswer: noun.singular,
        acceptedAlternatives: [`${artIndef} ${noun.singular}`],
        explanation: `"${noun.singular}" means "${cleanEnSg}".`,
      },
      {
        frameId: `no_loc_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: useEstarLoc
          ? `Where is the ${cleanEnSg}?`
          : `We have ${withIndefiniteArticle(cleanEnSg)} here.`,
        spanishPrompt: useEstarLoc
          ? `¿Dónde está ${artDef} ___?`
          : `Aquí hay ${artIndef} ___.`,
        choices: shuffleArray([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
      }
    );

    const tokens = useEstarLoc
      ? ['¿Dónde', 'está', artDef, `${noun.singular}?`]
      : ['Aquí', 'hay', artIndef, noun.singular];
    const cleanTokens = tokens.map((t) => t.replace(/[¿?]/g, ''));
    frames.push({
      frameId: `no_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: useEstarLoc
        ? `Where is the ${cleanEnSg}?`
        : `There is ${withIndefiniteArticle(cleanEnSg)} here.`,
      scrambleTokens: shuffleArray([
        ...cleanTokens,
        ...(useHarderDistractors ? [noun.gender === 'm' ? 'la' : 'el'] : []),
      ]),
      correctAnswer: cleanTokens.join(' '),
      explanation: `"${cleanTokens.join(' ')}" uses "${noun.singular}" (${cleanEnSg}).`,
    });
  } else if (noun.category === 'person') {
    const usePoss = hasPossessiveFrameUnlocked(shiftNumber);
    const useEstar = hasEstarFrameUnlocked(shiftNumber);
    frames.push(
      {
        frameId: `np_is_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: usePoss
          ? `My ${cleanEnSg} is very kind.`
          : `The ${cleanEnSg} is very good.`,
        spanishPrompt: usePoss
          ? `Mi ___ es muy amable.`
          : `${capitalize(artDef)} ___ es muy ${noun.gender === 'f' ? 'buena' : 'bueno'}.`,
        correctAnswer: noun.singular,
        explanation: `"${noun.singular}" means "${cleanEnSg}".`,
      },
      {
        frameId: `np_loc_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: useEstar
          ? `The ${cleanEnSg} is in the café today.`
          : `Choose the Spanish word for "the ${cleanEnSg}".`,
        spanishPrompt: useEstar
          ? `${capitalize(artDef)} ___ está en el café hoy.`
          : `${capitalize(artDef)} ___`,
        choices: shuffleArray([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${capitalize(artDef)} ${noun.singular}" means "the ${cleanEnSg}".`,
      }
    );
    const tokens = usePoss && useEstar
      ? ['Mi', noun.singular, 'está', 'en', 'casa']
      : [capitalize(artDef), noun.singular, 'es', noun.gender === 'f' ? 'buena' : 'bueno'];
    frames.push({
      frameId: `np_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: usePoss && useEstar
        ? `My ${cleanEnSg} is at home.`
        : `The ${cleanEnSg} is good.`,
      scrambleTokens: shuffleArray([...tokens, ...(useHarderDistractors ? ['es'] : [])]),
      correctAnswer: tokens.join(' '),
      explanation: `"${tokens.join(' ')}."`,
    });
  } else {
    const toPrep = noun.gender === 'm' ? 'al' : 'a la';
    const useContr = hasContractionsFrameUnlocked(shiftNumber);
    const useEstar = hasEstarFrameUnlocked(shiftNumber);
    frames.push(
      {
        frameId: `npl_go_${noun.id}`,
        mode: 'CLOZE',
        englishPrompt: useContr
          ? `Today we go to the ${cleanEnSg}. (${cleanEnSg})`
          : `There is ${withIndefiniteArticle(cleanEnSg)} here.`,
        spanishPrompt: useContr
          ? `Hoy vamos ${toPrep} ___.`
          : `Aquí hay ${artIndef} ___.`,
        correctAnswer: noun.singular,
        explanation: `"${noun.singular}" means "${cleanEnSg}".`,
      },
      {
        frameId: `npl_near_${noun.id}`,
        mode: 'FOUR_CHOICE',
        englishPrompt: useEstar
          ? `Is the ${cleanEnSg} near here?`
          : `Choose the Spanish word for "the ${cleanEnSg}".`,
        spanishPrompt: useEstar
          ? `¿Está ${artDef} ___ cerca de aquí?`
          : `${capitalize(artDef)} ___`,
        choices: shuffleArray([noun.singular, ...distractors]),
        correctAnswer: noun.singular,
        explanation: `"${artDef} ${noun.singular}" means "the ${cleanEnSg}".`,
      }
    );
    const tokens = ['Hay', artIndef, noun.singular, 'aquí'];
    frames.push({
      frameId: `npl_scram_${noun.id}`,
      mode: 'SCRAMBLE',
      englishPrompt: 'Build the Spanish sentence:',
      spanishPrompt: `There is ${withIndefiniteArticle(cleanEnSg)} here.`,
      scrambleTokens: shuffleArray([...tokens, ...(useHarderDistractors ? ['está'] : [])]),
      correctAnswer: tokens.join(' '),
      explanation: `"Hay ${artIndef} ${noun.singular} aquí."`,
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
    (n) =>
      adj.applicableCategories.includes(n.category) &&
      n.singular !== 'gente' &&
      !hasNounTag(n, 'abstract')
  );
  const concreteFallback = activeNouns.filter((n) => !hasNounTag(n, 'abstract'));
  const noun = pickRandom(
    compatible.length > 0 ? compatible : concreteFallback.length > 0 ? concreteFallback : activeNouns
  );
  const useFem = noun.gender === 'f';
  const form = useFem ? adj.f_sg : adj.m_sg;
  const eng = cleanAdjEnglish(adj.english);
  const copula = adj.copula === 'estar' ? 'está' : 'es';
  const canUseCopula =
    adj.copula === 'estar' ? hasEstarFrameUnlocked(shiftNumber) : hasSerFrameUnlocked(shiftNumber);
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
    new Set([
      adj.m_sg,
      adj.f_sg,
      adj.m_pl,
      adj.f_pl,
      ...getSpanishSynonyms(form),
      ...getSpanishSynonyms(adj.m_sg),
    ])
  );

  const frames: ContextualFrame[] = canUseCopula
    ? [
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
      ]
    : [
        {
          frameId: `af_phr_${adj.id}_${noun.id}`,
          mode: 'CLOZE',
          englishPrompt: `the ${eng} ${noun.englishSg} (${eng})`,
          spanishPrompt: `${art} ${noun.singular} ___`,
          correctAnswer: form,
          acceptedAlternatives: adjClozeAlts,
          explanation: `"${art} ${noun.singular} ${form}" means "the ${eng} ${noun.englishSg}".`,
        },
        {
          frameId: `af_4c_phr_${adj.id}_${noun.id}`,
          mode: 'FOUR_CHOICE',
          englishPrompt: `Choose "${eng}" to describe "${art} ${noun.singular}":`,
          spanishPrompt: `${art} ${noun.singular} ___`,
          choices: shuffleArray([form, ...distractors]),
          correctAnswer: form,
          explanation: `"${form}" means "${eng}" and matches "${noun.singular}".`,
        },
      ];

  const tokens = [capitalize(art), noun.singular, form];
  frames.push({
    frameId: `af_scram_${adj.id}_${noun.id}`,
    mode: 'SCRAMBLE',
    englishPrompt: 'Build the Spanish phrase:',
    spanishPrompt: `the ${eng} ${noun.englishSg}`,
    scrambleTokens: shuffleArray([
      ...tokens,
      ...(hasHarderDistractors(shiftNumber) ? [useFem ? adj.m_sg : adj.f_sg] : []),
    ]),
    correctAnswer: tokens.join(' '),
    explanation: `In Spanish, adjectives usually follow the noun: "${tokens.join(' ')}".`,
  });

  return frames;
}
