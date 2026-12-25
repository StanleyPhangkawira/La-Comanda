import {
  InputMode,
  PracticeFilterMode,
  TicketQuestion,
  WordSrsRecord,
} from '../../types/game';
import { pickRandom, shuffleArray } from '../../engine/spanishHelpers';
import { applyPracticeFilterTransform } from '../../engine/practiceModeTransforms';
import { TableGenerationContext } from '../../engine/shiftSession';
import {
  dedupeChoices,
  extractCourseFeaturedWordIds,
  resolveCourseTableLabel,
  selectDueCourseVocab,
} from '../courseSessionHelpers';
import { DE_STEPS } from './deCurriculum';
import { DE_GRAMMAR_TEMPLATES } from './deGrammarTemplates';
import {
  DE_ALMANAC_CATALOG,
  DE_NOUNS,
  DE_VERBS,
  DeNounEntry,
  DeVerbEntry,
  deAccArt,
  deDatArt,
  deDefArt,
  deIndefArt,
} from './deVocabData';

function makeQId(prefix: string): string {
  return `de_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function unlockedNouns(maxShift: number): DeNounEntry[] {
  const pool = DE_NOUNS.filter((n) => n.unlockShift <= maxShift);
  return pool.length >= 4 ? pool : DE_NOUNS.slice(0, 8);
}

function unlockedVerbs(maxShift: number): DeVerbEntry[] {
  const pool = DE_VERBS.filter((v) => v.unlockShift <= maxShift);
  return pool.length >= 3 ? pool : DE_VERBS.slice(0, 6);
}

function pickMode(allowed: InputMode[], filterMode: PracticeFilterMode): InputMode {
  if (filterMode === 'WRITING_CLOZE' || filterMode === 'FILL_BLANKS') {
    return allowed.includes('CLOZE') ? 'CLOZE' : allowed[0];
  }
  if (filterMode === 'WORD_BANK') {
    return allowed.includes('SCRAMBLE') ? 'SCRAMBLE' : allowed[0];
  }
  if (filterMode === 'CHOICE_ONLY') {
    if (allowed.includes('FOUR_CHOICE')) return 'FOUR_CHOICE';
    if (allowed.includes('BINARY_TOGGLE')) return 'BINARY_TOGGLE';
  }
  return pickRandom(allowed);
}

export { buildDeMessageCloze } from './deMessageCloze';

export function buildDeStepTicketCore(
  stepId: number,
  filterMode: PracticeFilterMode,
  levelNumber: number,
  tableCtx?: TableGenerationContext,
  wordSrsById?: Record<string, WordSrsRecord>
): TicketQuestion {
  const step = DE_STEPS.find((s) => s.stepNumber === stepId) || DE_STEPS[0];
  const stepTitle = `Step ${step.stepNumber}: ${step.title}`;
  const nouns = unlockedNouns(levelNumber);
  const verbs = unlockedVerbs(levelNumber);
  const n = selectDueCourseVocab(nouns, wordSrsById, [], undefined, levelNumber);
  const v = selectDueCourseVocab(verbs, wordSrsById, [], undefined, levelNumber);
  const tableLabel = resolveCourseTableLabel('TISCH', tableCtx, (stepId % 8) + 1);

  const finalize = (q: TicketQuestion): TicketQuestion =>
    applyPracticeFilterTransform(q, filterMode);

  if (stepId === 1) {
    const ans = deDefArt(n.gender);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId('s1'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `Choose the German definite article for "the ${n.english}".`,
      spanishPrompt: `___ ${n.singular}`,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(['der', 'die', 'das', 'den']) : undefined,
      correctAnswer: ans,
      acceptedAlternatives: [`${ans} ${n.singular}`],
      explanation: `"${n.singular}" (${n.english}) takes "${ans}".`,
      featuredWordIds: [n.id],
      conceptKey: `de_s1|${n.id}`,
    });
  }

  if (stepId === 2) {
    const ans = deIndefArt(n.gender);
    const mode = pickMode(['BINARY_TOGGLE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId('s2'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `How do you say "a / an ${n.english}" in German?`,
      spanishPrompt: `___ ${n.singular}`,
      choices: mode === 'BINARY_TOGGLE' ? ['ein', 'eine'] : undefined,
      correctAnswer: ans,
      acceptedAlternatives: [`${ans} ${n.singular}`],
      explanation: `Feminine nouns take "eine"; masculine and neuter nouns take "ein" (${ans} ${n.singular}).`,
      featuredWordIds: [n.id],
      conceptKey: `de_s2|${n.id}`,
    });
  }

  if (stepId === 3) {
    const prompts = [
      { en: 'I am here.', es: 'Ich ___ hier.', ans: 'bin', alts: ['bin', 'bist', 'ist', 'sind'] },
      { en: 'We have coffee.', es: 'Wir ___ Kaffee.', ans: 'haben', alts: ['habe', 'hast', 'hat', 'haben'] },
      { en: 'The coffee is hot.', es: 'Der Kaffee ___ heiß.', ans: 'ist', alts: ['bin', 'bist', 'ist', 'sind'] },
      { en: 'Do you (du) have time?', es: '___ du Zeit?', ans: 'Hast', alts: ['Habe', 'Hast', 'Hat', 'Haben'] },
    ];
    const p = pickRandom(prompts);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    const fullSentence = p.es.replace('___', p.ans);
    return finalize({
      id: makeQId('s3'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: 'sein / haben',
      englishPrompt: p.en,
      spanishPrompt: p.es,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(p.alts) : undefined,
      correctAnswer: p.ans,
      explanation: `Correct present-tense conjugation: "${p.ans}".`,
      featuredWordIds: extractCourseFeaturedWordIds(fullSentence, DE_ALMANAC_CATALOG, levelNumber),
      conceptKey: `de_s3|${p.ans}`,
    });
  }

  if (stepId === 4 || stepId === 12) {
    const persons: Array<{ key: keyof DeVerbEntry['present']; pron: string; enPron: string }> = [
      { key: 'ich', pron: 'Ich', enPron: 'I' },
      { key: 'du', pron: 'Du', enPron: 'You' },
      { key: 'er', pron: 'Er', enPron: 'He' },
      { key: 'wir', pron: 'Wir', enPron: 'We' },
    ];
    const per = pickRandom(persons);
    const ans = v.present[per.key].split(' ')[0];
    const allForms = Object.values(v.present).map((x) => x.split(' ')[0]);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId(`s${stepId}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: v.infinitive,
      englishPrompt: `${per.enPron} ${v.english} (${v.infinitive}).`,
      spanishPrompt: `${per.pron} ___${v.separablePrefix ? ` ... ${v.separablePrefix}` : ''}.`,
      choices:
        mode === 'FOUR_CHOICE'
          ? dedupeChoices(ans, allForms, ['bin', 'hast', 'macht', 'gehen'])
          : undefined,
      correctAnswer: ans,
      explanation: `${per.pron} + ${v.infinitive} → "${per.pron} ${v.present[per.key]}".`,
      featuredWordIds: [v.id],
      conceptKey: `de_s${stepId}|${v.id}|${per.key}`,
    });
  }

  if (stepId === 10) {
    const mascPool = nouns.filter((x) => x.gender === 'm');
    const targetN = mascPool.length > 0 ? pickRandom(mascPool) : n;
    const ans = deAccArt(targetN.gender, true);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId('s10'),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: targetN.english,
      englishPrompt: `I'll take the ${targetN.english}. (Accusative)`,
      spanishPrompt: `Ich nehme ___ ${targetN.singular}.`,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(['der', 'den', 'die', 'das']) : undefined,
      correctAnswer: ans,
      explanation: `In the Accusative case, masculine "der" changes to "den" (Ich nehme ${ans} ${targetN.singular}).`,
      featuredWordIds: [targetN.id],
      conceptKey: `de_s10|${targetN.id}`,
    });
  }

  if (stepId === 13 || stepId === 14) {
    const ans = deDatArt(n.gender);
    const mode = pickMode(['FOUR_CHOICE', 'CLOZE'], filterMode);
    return finalize({
      id: makeQId(`s${stepId}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: n.english,
      englishPrompt: `With the ${n.english}. (mit + Dative)`,
      spanishPrompt: `mit ___ ${n.singular}`,
      choices: mode === 'FOUR_CHOICE' ? shuffleArray(['dem', 'der', 'den', 'das']) : undefined,
      correctAnswer: ans,
      explanation: `"mit" always takes Dative: masculine/neuter → "dem", feminine → "der" (mit ${ans} ${n.singular}).`,
      featuredWordIds: [n.id],
      conceptKey: `de_s${stepId}|${n.id}`,
    });
  }

  if (stepId === 16 || stepId === 17) {
    const aux = v.perfektAux === 'sein' ? 'bin' : 'habe';
    const mode = pickMode(['FOUR_CHOICE', 'SCRAMBLE', 'CLOZE'], filterMode);
    if (mode === 'SCRAMBLE') {
      const tokens = ['Ich', aux, 'gestern', v.participle];
      return finalize({
        id: makeQId(`s${stepId}_scr`),
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName: v.infinitive,
        englishPrompt: `Build the German Perfekt sentence: "I ${v.english} (past) yesterday."`,
        spanishPrompt: `Yesterday I (${v.english}).`,
        scrambleTokens: shuffleArray([...tokens, aux === 'habe' ? 'bin' : 'habe']),
        correctAnswer: tokens.join(' '),
        explanation: `Perfekt puts "${aux}" in position 2 and "${v.participle}" at the very end.`,
        featuredWordIds: [v.id],
        conceptKey: `de_s${stepId}|${v.id}`,
      });
    }
    return finalize({
      id: makeQId(`s${stepId}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: v.infinitive,
      englishPrompt: `Complete the Perfekt past participle of "${v.infinitive}" (to ${v.english}).`,
      spanishPrompt: `Ich ${aux} gestern ___.`,
      choices:
        mode === 'FOUR_CHOICE'
          ? dedupeChoices(
              v.participle,
              [v.infinitive, v.prateritum, `ge${v.infinitive}`, v.present.er],
              ['gemacht', 'gegangen', 'gesehen', 'genommen']
            )
          : undefined,
      correctAnswer: v.participle,
      explanation: `${v.infinitive} forms Perfekt with "${aux} ${v.participle}".`,
      featuredWordIds: [v.id],
      conceptKey: `de_s${stepId}|${v.id}`,
    });
  }

  if (stepId === 22 || stepId === 23 || stepId === 35) {
    const conj = stepId === 22 ? 'weil' : stepId === 23 ? 'wenn' : 'obwohl';
    const gloss = stepId === 22 ? 'because' : stepId === 23 ? 'if / when' : 'although';
    const clauses = [
      { tokens: [conj, 'der', 'Kaffee', 'heiß', 'ist'], en: `${gloss} the coffee is hot` },
      { tokens: [conj, 'wir', 'heute', 'Zeit', 'haben'], en: `${gloss} we have time today` },
      { tokens: [conj, 'das', 'Essen', 'frisch', 'ist'], en: `${gloss} the food is fresh` },
    ];
    const c = pickRandom(clauses);
    const fullSentence = c.tokens.join(' ');
    const featured = extractCourseFeaturedWordIds(fullSentence, DE_ALMANAC_CATALOG, levelNumber);
    const mode = pickMode(['SCRAMBLE', 'FOUR_CHOICE', 'CLOZE'], filterMode);
    if (mode === 'SCRAMBLE') {
      return finalize({
        id: makeQId(`s${stepId}_scr`),
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName: conj,
        englishPrompt: `Build the subordinate clause: "${c.en}"`,
        spanishPrompt: `"...${c.en}"`,
        scrambleTokens: shuffleArray([...c.tokens]),
        correctAnswer: fullSentence,
        explanation: `"${conj}" sends the conjugated verb to the very end of the clause.`,
        featuredWordIds: featured,
        conceptKey: `de_s${stepId}|${conj}|${c.tokens[2]}|scr`,
      });
    }
    return finalize({
      id: makeQId(`s${stepId}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: conj,
      englishPrompt: `Complete the subordinate clause: "...${c.en}."`,
      spanishPrompt: `... ___ ${c.tokens.slice(1).join(' ')}.`,
      choices: mode === 'FOUR_CHOICE' ? dedupeChoices(conj, ['weil', 'wenn', 'obwohl', 'dass']) : undefined,
      correctAnswer: conj,
      explanation: `"${conj}" means "${gloss}" and sends the conjugated verb to the end.`,
      featuredWordIds: featured,
      conceptKey: `de_s${stepId}|${conj}|${c.tokens[2]}|${mode}`,
    });
  }

  // Curated grammar-accurate templates covering every remaining step (5–48)
  const templateList = DE_GRAMMAR_TEMPLATES[stepId];
  if (templateList && templateList.length > 0) {
    const idx = Math.floor(Math.random() * templateList.length);
    const item = templateList[idx];
    const fullSentence = item.prompt.replace('___', item.answer);
    const words = fullSentence.replace(/[.!?]+$/g, '').split(/\s+/).filter(Boolean);
    const featured = extractCourseFeaturedWordIds(fullSentence, DE_ALMANAC_CATALOG, levelNumber);
    const allowed: InputMode[] =
      words.length >= 3 ? ['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE'] : ['FOUR_CHOICE', 'CLOZE'];
    const mode = pickMode(allowed, filterMode);

    if (mode === 'SCRAMBLE' && words.length >= 3) {
      return finalize({
        id: makeQId(`s${stepId}_tscr`),
        stepId,
        stepTitle,
        inputMode: 'SCRAMBLE',
        tableLabel,
        dishName: step.shortTag,
        englishPrompt: `Build the German sentence (${step.shortTag}):`,
        spanishPrompt: item.en,
        scrambleTokens: shuffleArray([...words]),
        correctAnswer: words.join(' '),
        acceptedAlternatives: [fullSentence],
        explanation: `${item.explanation} Full sentence: "${fullSentence}"`,
        featuredWordIds: featured,
        conceptKey: `de_s${stepId}|t${idx}|scr`,
      });
    }

    return finalize({
      id: makeQId(`s${stepId}_t${idx}`),
      stepId,
      stepTitle,
      inputMode: mode,
      tableLabel,
      dishName: step.shortTag,
      englishPrompt: `${item.en} (${step.shortTag})`,
      spanishPrompt: item.prompt,
      choices:
        mode === 'FOUR_CHOICE'
          ? dedupeChoices(item.answer, item.distractors)
          : undefined,
      correctAnswer: item.answer,
      explanation: `${item.explanation} Full sentence: "${fullSentence}"`,
      featuredWordIds: featured,
      conceptKey: `de_s${stepId}|t${idx}|${mode}`,
    });
  }

  // Defensive fallback (should not be reached since all 48 steps are covered)
  const fallbackEx = step.examples[0] || { es: 'Ich hätte gern einen Kaffee.', en: 'I would like a coffee.' };
  const words = fallbackEx.es.replace(/[.!?]+$/g, '').split(/\s+/).filter(Boolean);
  return finalize({
    id: makeQId(`s${stepId}_fb`),
    stepId,
    stepTitle,
    inputMode: 'SCRAMBLE',
    tableLabel,
    dishName: step.shortTag,
    englishPrompt: `Build the German sentence (${step.shortTag}):`,
    spanishPrompt: fallbackEx.en,
    scrambleTokens: shuffleArray([...words]),
    correctAnswer: words.join(' '),
    explanation: `${step.grammarRule} Example: "${fallbackEx.es}"`,
    featuredWordIds: extractCourseFeaturedWordIds(fallbackEx.es, DE_ALMANAC_CATALOG, levelNumber),
    conceptKey: `de_s${stepId}|fb`,
  });
}
