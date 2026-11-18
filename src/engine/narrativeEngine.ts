import { SER_CONJUGATION, ESTAR_CONJUGATION } from '../data/lexicon';
import {
  ALL_ADJECTIVES,
  ALL_NOUNS,
  ALL_VERBS,
  getUnlockedAdjectivesUpToShift,
  getUnlockedNounsUpToShift,
  getUnlockedVerbsUpToShift,
  areVocabItemsEquivalent,
  VOCAB_BY_ID,
} from '../data/vocabCatalog';
import {
  AdjectiveEntry,
  MessageBlankSpec,
  NounEntry,
  TicketQuestion,
  VerbEntry,
  VerbPerson,
} from '../types/game';
import { formatSpanishClockTime, SPANISH_MONTHS } from './numbersTimeEngine';
import { ShiftSessionTracker } from './shiftSession';
import {
  capitalize,
  cleanAdjEnglish,
  defArt,
  getAdjectiveForm,
  getConditionalConjugation,
  getDop,
  getDynamicComplementsForVerb,
  getEnglishVerbBase,
  getFutureConjugation,
  getMatchingAdjectives,
  hasNounTag,
  indefArt,
  isMassNoun,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
  withIndefiniteArticle,
} from './spanishHelpers';
import { selectSpiralItem } from './spiralSelector';

export interface NarrativeContext {
  worldNumber: number;
  maxShift: number;
  speaker: {
    es: string;
    en: string;
    personKey: VerbPerson;
    isPlural: boolean;
    gender: 'm' | 'f';
    possessiveSgEs: string;
    possessiveEn: string;
  };
  place: NounEntry;
  activeNoun: NounEntry;
  secondaryNoun: NounEntry;
  targetAdjective: AdjectiveEntry;
  timeMarker: {
    es: string;
    en: string;
    tenseFrame: 'present' | 'preterite' | 'future' | 'imperfect';
  };
}

export interface ProceduralNarrativeResult {
  frameId: string;
  title: string;
  englishPrompt: string;
  messageSegments: string[];
  messageBlanks: MessageBlankSpec[];
}

function makeUniqueChoices(correct: string, candidates: string[], fallbacks: string[]): string[] {
  const seen = new Set<string>([correct.toLowerCase()]);
  const result = [correct];
  for (const cand of [...candidates, ...fallbacks]) {
    if (result.length >= 4) break;
    const clean = cand.trim();
    if (!clean) continue;
    if (!seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
    }
  }
  return shuffleArray(result);
}

function buildNarrativeContext(
  worldNumber: number,
  tracker?: ShiftSessionTracker,
  discoveredWordIds: string[] = [],
  wrongQuestions: TicketQuestion[] = []
): NarrativeContext {
  const maxShift = Math.max(10, worldNumber * 10);
  const unlockedNouns = getUnlockedNounsUpToShift(maxShift);
  const unlockedAdjs = getUnlockedAdjectivesUpToShift(maxShift);

  const places = unlockedNouns.filter((n) => n.category === 'place' || hasNounTag(n, 'place'));
  const place = selectSpiralItem(places.length > 0 ? places : ALL_NOUNS.filter((n) => n.category === 'place'), {
    currentShift: maxShift,
    tracker,
    discoveredWordIds,
    wrongQuestions,
  });

  const physicalPool = unlockedNouns.filter(
    (n) =>
      n.id !== place.id &&
      isPhysicalNoun(n) &&
      !n.invariablePlural &&
      n.singular !== 'ropa' &&
      (n.category === 'food' || n.category === 'drink' || n.category === 'object' || n.category === 'kitchen')
  );
  const activeNoun = selectSpiralItem(physicalPool.length > 0 ? physicalPool : unlockedNouns, {
    currentShift: maxShift,
    tracker,
    discoveredWordIds,
    wrongQuestions,
  });

  const secondaryPool = physicalPool.filter((n) => {
    if (n.id === activeNoun.id) return false;
    const a = VOCAB_BY_ID[activeNoun.id];
    const b = VOCAB_BY_ID[n.id];
    return !(a && b && areVocabItemsEquivalent(a, b));
  });
  const secondaryNoun =
    secondaryPool.length > 0 ? pickRandom(secondaryPool) : unlockedNouns[0];

  const matchingAdjs = getMatchingAdjectives(activeNoun, unlockedAdjs, ALL_ADJECTIVES);
  const targetAdjective = selectSpiralItem(matchingAdjs, {
    currentShift: maxShift,
    tracker,
    discoveredWordIds,
    wrongQuestions,
  });

  const speaker = pickRandom([
    { es: 'yo', en: 'I', personKey: 'yo' as VerbPerson, isPlural: false, gender: 'm' as const, possessiveSgEs: 'mi', possessiveEn: 'my' },
    { es: 'nosotros', en: 'we', personKey: 'nosotros' as VerbPerson, isPlural: true, gender: 'm' as const, possessiveSgEs: 'nuestro', possessiveEn: 'our' },
    { es: 'mi hermana', en: 'my sister', personKey: 'él/ella/ud.' as VerbPerson, isPlural: false, gender: 'f' as const, possessiveSgEs: 'su', possessiveEn: 'her' },
    { es: 'mi amigo', en: 'my friend', personKey: 'él/ella/ud.' as VerbPerson, isPlural: false, gender: 'm' as const, possessiveSgEs: 'su', possessiveEn: 'his' },
  ]);

  const timeMarker =
    worldNumber >= 11
      ? pickRandom([
          { es: 'Mañana', en: 'Tomorrow', tenseFrame: 'future' as const },
          { es: 'El próximo mes', en: 'Next month', tenseFrame: 'future' as const },
        ])
      : worldNumber >= 8
      ? pickRandom([
          { es: 'Ayer', en: 'Yesterday', tenseFrame: 'preterite' as const },
          { es: 'La semana pasada', en: 'Last week', tenseFrame: 'preterite' as const },
        ])
      : pickRandom([
          { es: 'Hoy', en: 'Today', tenseFrame: 'present' as const },
          { es: 'Esta tarde', en: 'This afternoon', tenseFrame: 'present' as const },
        ]);

  return {
    worldNumber,
    maxShift,
    speaker,
    place,
    activeNoun,
    secondaryNoun,
    targetAdjective,
    timeMarker,
  };
}

/**
 * Generates coherent, state-tracked 2–3 sentence mini-narratives from unlocked vocabulary
 * across Worlds 2..12, preserving pronoun, gender/number, copula, and tense continuity.
 */
export function buildProceduralNarrativeScenario(
  worldNumber: number,
  tracker?: ShiftSessionTracker,
  discoveredWordIds: string[] = [],
  wrongQuestions: TicketQuestion[] = []
): ProceduralNarrativeResult {
  const ctx = buildNarrativeContext(worldNumber, tracker, discoveredWordIds, wrongQuestions);
  const { speaker, place, activeNoun, targetAdjective } = ctx;

  const families: Array<() => ProceduralNarrativeResult> = [];

  // 1. World 2+: Place + State + Agreement Narrative
  families.push(() => {
    const estarVerb = ESTAR_CONJUGATION[speaker.personKey];
    const serVerb = SER_CONJUGATION[speaker.personKey];
    const isPluralObj = Math.random() < 0.45 && !activeNoun.invariablePlural;
    const objEs = isPluralObj ? activeNoun.plural : activeNoun.singular;
    const objEn = isPluralObj ? activeNoun.englishPl : activeNoun.englishSg;
    const objArt = defArt(activeNoun, isPluralObj);
    const objIndef = indefArt(activeNoun, false);
    const adjPool = getMatchingAdjectives(activeNoun, getUnlockedAdjectivesUpToShift(ctx.maxShift), ALL_ADJECTIVES, 'estar');
    const chosenAdj = adjPool.length > 0 ? pickRandom(adjPool) : targetAdjective;
    const adjForm = getAdjectiveForm(chosenAdj, activeNoun.gender, isPluralObj ? 'pl' : 'sg');
    const adjEn = cleanAdjEnglish(chosenAdj.english);

    return {
      frameId: `proc_w2_loc_${place.id}_${activeNoun.id}`,
      title: `Note from ${capitalize(place.englishSg)}`,
      englishPrompt: `Complete the note: "${capitalize(speaker.en)} ${speaker.personKey === 'yo' ? 'am' : speaker.personKey === 'nosotros' ? 'are' : 'is'} at the ${place.englishSg}. There is a ${activeNoun.englishSg} on the table, and the ${objEn} ${isPluralObj ? 'are' : 'is'} ${adjEn}!"`,
      messageSegments: [
        `Hola, hoy ${speaker.es} `,
        ` en ${defArt(place)} ${place.singular}. Aquí `,
        ` ${objIndef} ${activeNoun.singular} cerca, y ${objArt} ${objEs} está${isPluralObj ? 'n' : ''} `,
        '.',
      ],
      messageBlanks: [
        {
          id: 'b1',
          choices: makeUniqueChoices(estarVerb, [serVerb, 'hay', 'están'], ['estoy', 'está', 'estamos', 'son']),
          correctAnswer: estarVerb,
          explanation: `Location always uses "estar" → "${estarVerb}" for "${speaker.es}".`,
        },
        {
          id: 'b2',
          choices: makeUniqueChoices('hay', ['está', 'es', 'son'], ['están', 'tiene']),
          correctAnswer: 'hay',
          explanation: 'Existence ("there is / there are") always uses "hay".',
        },
        {
          id: 'b3',
          choices: makeUniqueChoices(
            adjForm,
            [chosenAdj.m_sg, chosenAdj.f_sg, chosenAdj.m_pl, chosenAdj.f_pl],
            ['bueno', 'buena', 'buenos', 'buenas']
          ),
          correctAnswer: adjForm,
          explanation: `"${capitalize(objArt)} ${objEs}" agrees with "${adjForm}".`,
        },
      ],
    };
  });

  // 2. World 3+: Routine + Cause/Result Discourse Graph
  if (worldNumber >= 3) {
    families.push(() => {
      const unlockedVerbs = getUnlockedVerbsUpToShift(ctx.maxShift).filter(
        (v) => !v.impersonal3sgOnly && !v.isReflexive
      );
      const verb = selectSpiralItem(unlockedVerbs.length > 0 ? unlockedVerbs : ALL_VERBS, {
        currentShift: ctx.maxShift,
        tracker,
        discoveredWordIds,
        wrongQuestions,
      });
      const comp = pickRandom(getDynamicComplementsForVerb(verb, [activeNoun, ctx.secondaryNoun, place]));
      const verbConj = verb.present[speaker.personKey];
      const connectorPool =
        worldNumber >= 9
          ? [
              { es: 'porque', en: 'because', clauseEs: 'hace buen tiempo', clauseEn: 'the weather is nice', wrong: ['por eso', 'sin embargo', 'pero'], fallbacks: ['mientras', 'entonces'] },
              { es: 'y además', en: 'and besides', clauseEs: 'estamos muy contentos', clauseEn: 'we are very happy', wrong: ['porque', 'sin embargo', 'aunque'], fallbacks: ['mientras', 'entonces'] },
            ]
          : [
              { es: 'porque', en: 'because', clauseEs: 'hace buen tiempo', clauseEn: 'the weather is nice', wrong: ['pero', 'y', 'o'], fallbacks: ['cuando', 'si'] },
            ];
      const connector = pickRandom(connectorPool);
      const tenerConj = speaker.personKey === 'yo' ? 'tengo que' : speaker.personKey === 'nosotros' ? 'tenemos que' : 'tiene que';

      const mustEn = speaker.personKey === 'él/ella/ud.' ? 'has to' : 'have to';
      return {
        frameId: `proc_w3_plan_${verb.id}_${place.id}`,
        title: 'Daily Plan Message',
        englishPrompt: `Complete the message: "Today ${speaker.en} ${speaker.personKey === 'él/ella/ud.' ? `${getEnglishVerbBase(verb)}s` : getEnglishVerbBase(verb)} ${comp.en} ${connector.en} ${connector.clauseEn}. Later, ${speaker.en} ${mustEn} go to the ${place.englishSg}."`,
        messageSegments: [
          `Hoy ${speaker.es} `,
          ` ${comp.es} `,
          ` ${connector.clauseEs}. Después, ${speaker.es} `,
          ` ir ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular}.`,
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices(verbConj, Object.values(verb.present), [verb.infinitive]),
            correctAnswer: verbConj,
            explanation: `"${verb.infinitive}" for "${speaker.es}" is "${verbConj}".`,
          },
          {
            id: 'b2',
            choices: makeUniqueChoices(connector.es, connector.wrong, connector.fallbacks),
            correctAnswer: connector.es,
            explanation: `"${capitalize(connector.es)}" means "${connector.en}".`,
          },
          {
            id: 'b3',
            choices: makeUniqueChoices(tenerConj, ['tengo que', 'tienes que', 'tiene que', 'tenemos que'], ['hay que']),
            correctAnswer: tenerConj,
            explanation: `Obligation matching "${speaker.es}" is "${tenerConj}".`,
          },
        ],
      };
    });
  }

  // 3. World 7+: Errand / Shopping + DOP Pronoun Continuity
  if (worldNumber >= 7) {
    families.push(() => {
      const isPl = Math.random() < 0.45 && !activeNoun.invariablePlural;
      const objEs = isPl ? activeNoun.plural : activeNoun.singular;
      const objEn = isPl ? activeNoun.englishPl : activeNoun.englishSg;
      const art = defArt(activeNoun, isPl);
      const dop = getDop(activeNoun, isPl);
      const verb = ALL_VERBS.find((v) => v.infinitive === 'querer') || ALL_VERBS[0];
      const prep = 'para';

      return {
        frameId: `proc_w5_dop_${activeNoun.id}_${place.id}`,
        title: 'Quick Errand Note',
        englishPrompt: `Complete the note: "Are we going to the ${place.englishSg}? Yes, I want the ${objEn} for my family, so I am going to buy ${isPl ? 'them' : 'it'} today."`,
        messageSegments: [
          `¿Vamos ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular}? Sí, yo `,
          ` ${art} ${objEs} `,
          ` mi familia; por eso voy a comprar`,
          ' hoy.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices(verb.present['yo'], Object.values(verb.present), [verb.infinitive]),
            correctAnswer: verb.present['yo'],
            explanation: `"${capitalize(verb.infinitive)}" for "yo" is "${verb.present['yo']}".`,
          },
          {
            id: 'b2',
            choices: makeUniqueChoices(prep, ['por', 'con', 'sin'], ['de']),
            correctAnswer: prep,
            explanation: 'Recipient ("for my family") takes "para".',
          },
          {
            id: 'b3',
            choices: makeUniqueChoices(dop, ['lo', 'la', 'los', 'las'], ['le']),
            correctAnswer: dop,
            explanation: `"${capitalize(art)} ${objEs}" is replaced by "${dop}", attached to "comprar${dop}".`,
          },
        ],
      };
    });
  }

  // 4. World 9+: Past Story with Preterite vs Imperfect & Contrast Connector
  if (worldNumber >= 9) {
    families.push(() => {
      const unlockedVerbs = getUnlockedVerbsUpToShift(ctx.maxShift).filter(
        (v) => !v.impersonal3sgOnly && !v.isReflexive
      );
      const verb = selectSpiralItem(unlockedVerbs.length > 0 ? unlockedVerbs : ALL_VERBS, {
        currentShift: ctx.maxShift,
        tracker,
        discoveredWordIds,
        wrongQuestions,
      });
      const pret = verb.preterite[speaker.personKey];
      const comp = pickRandom(getDynamicComplementsForVerb(verb, [activeNoun, place]));
      const adj = pickRandom(getMatchingAdjectives(place, getUnlockedAdjectivesUpToShift(ctx.maxShift), ALL_ADJECTIVES, 'estar'));
      const placeAdj = getAdjectiveForm(adj, place.gender, 'sg');

      return {
        frameId: `proc_w7_past_${verb.id}_${place.id}`,
        title: 'Yesterday’s Recap',
        englishPrompt: `Complete the recap: "Yesterday ${speaker.en} ${verb.englishPast} ${comp.en}. The ${place.englishSg} was ${cleanAdjEnglish(adj.english)}; however, we returned early."`,
        messageSegments: [
          `Ayer ${speaker.es} `,
          ` ${comp.es}. ${capitalize(defArt(place))} ${place.singular} estaba ${placeAdj}; `,
          ', nosotros ',
          ' temprano a casa.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices(
              pret,
              [verb.present[speaker.personKey], verb.imperfect[speaker.personKey], ...Object.values(verb.preterite)],
              [verb.infinitive]
            ),
            correctAnswer: pret,
            explanation: `Completed action yesterday ("Ayer") uses the Preterite: "${pret}".`,
          },
          {
            id: 'b2',
            choices: makeUniqueChoices('sin embargo', ['porque', 'por eso', 'mientras'], ['además']),
            correctAnswer: 'sin embargo',
            explanation: '"Sin embargo" introduces a contrast ("however").',
          },
          {
            id: 'b3',
            choices: makeUniqueChoices('volvimos', ['volvemos', 'volvíamos', 'volveremos'], ['volvió']),
            correctAnswer: 'volvimos',
            explanation: 'Preterite of "volver" for "nosotros" is "volvimos".',
          },
        ],
      };
    });
  }

  // 5. World 3+: Calendar Month, Clock Time & Tener Idiom
  if (worldNumber >= 3) {
    families.push(() => {
      const month = pickRandom([...SPANISH_MONTHS]);
      const clock = formatSpanishClockTime(pickRandom([9, 10, 11, 4, 6]), pickRandom([0, 15, 30]));
      const idiom = pickRandom([
        { es: 'prisa', en: 'in a hurry', wrong: ['miedo', 'sueño', 'razón'] },
        { es: 'hambre', en: 'hungry', wrong: ['sed', 'frío', 'prisa'] },
        { es: 'sed', en: 'thirsty', wrong: ['hambre', 'suerte', 'miedo'] },
      ]);
      const adjEn = cleanAdjEnglish(targetAdjective.english);
      const massObj = isMassNoun(activeNoun);
      const cleanObjEn = activeNoun.englishSg.split('/')[0].trim();
      const needObjEn = massObj ? `some ${cleanObjEn}` : withIndefiniteArticle(cleanObjEn);
      const needObjEs = massObj ? `un poco de ${activeNoun.singular}` : `${indefArt(activeNoun)} ${activeNoun.singular}`;
      return {
        frameId: `proc_w9_cal_${month.es}_${idiom.es}`,
        title: 'Appointment & Plan Note',
        englishPrompt: `Complete the note: "In ${month.en} we have a meeting at ${clock.englishLabel}. Today I am ${idiom.en}, so I need ${needObjEn} right away!"`,
        messageSegments: [
          `En ${month.es} tenemos una reunión a `,
          '. Hoy yo tengo mucha ',
          ` y necesito ${needObjEs} `,
          '.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices(
              clock.esPredicate,
              ['las doce menos cuarto', 'la una en punto', 'las ocho y media', 'las cinco y cuarto'],
              ['las diez en punto']
            ),
            correctAnswer: clock.esPredicate,
            explanation: `"${clock.digital}" is "${clock.esPredicate}".`,
          },
          {
            id: 'b2',
            choices: makeUniqueChoices(idiom.es, idiom.wrong, ['calor']),
            correctAnswer: idiom.es,
            explanation: `"Tener ${idiom.es}" means "to be ${idiom.en}".`,
          },
          {
            id: 'b3',
            choices: makeUniqueChoices(
              getAdjectiveForm(targetAdjective, activeNoun.gender, 'sg'),
              [targetAdjective.m_sg, targetAdjective.f_sg, targetAdjective.m_pl, targetAdjective.f_pl],
              ['rápido', 'rápida']
            ),
            correctAnswer: getAdjectiveForm(targetAdjective, activeNoun.gender, 'sg'),
            explanation: `"${activeNoun.singular}" agrees with "${getAdjectiveForm(targetAdjective, activeNoun.gender, 'sg')}" (${adjEn}).`,
          },
        ],
      };
    });
  }

  // 6. World 11+: Simple Future, Polite Conditional & Relative Clause
  if (worldNumber >= 11) {
    families.push(() => {
      const poderVerb = ALL_VERBS.find((v) => v.infinitive === 'poder') || ALL_VERBS[0];
      const futVerb = ALL_VERBS.find((v) => v.infinitive === 'tener') || ALL_VERBS[0];
      const condForm = getConditionalConjugation(poderVerb, 'tú');
      const futForm = getFutureConjugation(futVerb, 'nosotros');

      return {
        frameId: `proc_w11_fut_${place.id}_${activeNoun.id}`,
        title: 'Weekend Trip Invitation',
        englishPrompt: `Complete the message: "Next week we will have free time! Could you go with me to the ${place.englishSg} where I bought the ${activeNoun.englishSg}?"`,
        messageSegments: [
          'La próxima semana nosotros ',
          ' tiempo libre. ¿',
          ` ir conmigo ${place.gender === 'm' ? 'al' : 'a la'} ${place.singular} `,
          ` compré ${defArt(activeNoun)} ${activeNoun.singular}?`,
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices(futForm, ['tenemos', 'tuvimos', 'tendrá', 'tendrían'], ['tengo']),
            correctAnswer: futForm,
            explanation: `Irregular future stem of "tener" (tendr-) + "-emos" = "${futForm}".`,
          },
          {
            id: 'b2',
            choices: makeUniqueChoices(
              capitalize(condForm),
              ['Puedes', 'Pudiste', 'Podrás', 'Pueda'],
              ['Podría']
            ),
            correctAnswer: capitalize(condForm),
            explanation: `Polite conditional of "poder" for "tú" is "${condForm}" ("could you").`,
          },
          {
            id: 'b3',
            choices: makeUniqueChoices('donde', ['quien', 'cuando', 'cual'], ['que']),
            correctAnswer: 'donde',
            explanation: `Relative pronoun referring to a place ("${place.singular}") is "donde".`,
          },
        ],
      };
    });
  }

  // Prefer an unused procedural family/frame when tracker is provided
  const candidates = families.map((fn) => fn());
  const unused = tracker
    ? candidates.filter((c) => !tracker.usedFrameIds.has(c.frameId))
    : candidates;
  return pickRandom(unused.length > 0 ? unused : candidates);
}
