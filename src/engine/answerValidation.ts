import {
  findVocabItemForToken,
  getEnglishMeaningVariants,
  getSpanishSynonyms,
} from '../data/vocabCatalog';
import { TicketQuestion } from '../types/game';
import { getActiveCourseId } from '../courses/activeCourse';
import { getLoadedJaCourse } from '../courses/courseBundles';
import { numberToSpanishWords } from './numbersTimeEngine';

function stripAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function stripLeadingPronoun(str: string): string {
  return str
    .replace(
      /^(yo|tú|tu|él|el|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/i,
      ''
    )
    .trim();
}

const CONTRAST_GUARDED_WORDS = new Set(['saber', 'conocer']);

/**
 * Words where omitting the written Spanish accent changes grammatical meaning or tense
 * (e.g. sí vs. si, tú vs. tu, él vs. el, está vs. esta, qué vs. que).
 * Regular vocabulary words (café, limón, plátano) should give a friendly soft accent reminder
 * instead of costing the player a heart.
 */
const STRICT_GRAMMATICAL_ACCENT_WORDS = new Set([
  'sí', 'tú', 'él', 'mí', 'té', 'sé', 'dé', 'más', 'aún',
  'qué', 'quién', 'quiénes', 'cuál', 'cuáles', 'cómo', 'cuándo', 'dónde', 'adónde', 'cuánto', 'cuánta', 'cuántos', 'cuántas',
  'está', 'estás', 'están', 'esté', 'estés', 'estén',
]);

export function isStrictGrammaticalAccentWord(word: string): boolean {
  const clean = word
    .trim()
    .toLowerCase()
    .replace(/^[¡¿"'([{-]+|[.,!?;:"')\]}]+$/g, '');
  return STRICT_GRAMMATICAL_ACCENT_WORDS.has(clean);
}

function getRegionalSynonymsSafe(word: string, allowContrastPairs: boolean): string[] {
  const syns = getSpanishSynonyms(word);
  if (allowContrastPairs) return syns;
  const clean = word.trim().toLowerCase();
  if (CONTRAST_GUARDED_WORDS.has(clean)) return [];
  return syns.filter((s) => !CONTRAST_GUARDED_WORDS.has(s));
}

export interface AnswerValidationResult {
  isCorrect: boolean;
  softAccentWarning?: string;
  strictAccentError?: boolean;
}

export function validateSpanishAnswer(
  rawInput: string,
  question: TicketQuestion
): AnswerValidationResult {
  const cleanInput = rawInput
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.,!?¡¿]/g, '')
    .toLowerCase();
  const baseTargets = [question.correctAnswer, ...(question.acceptedAlternatives || [])].map((t) =>
    t.trim().replace(/\s+/g, ' ').replace(/[.,!?¡¿]/g, '').toLowerCase()
  );

  // Course-specific validation for Japanese (Romaji / Hiragana / Katakana / Kanji) & German (ß/ss + umlauts)
  const activeCourse = getActiveCourseId();
  if (question.answerLanguage !== 'en' && activeCourse === 'ja') {
    const rawTargets = [question.correctAnswer, ...(question.acceptedAlternatives || [])];
    const cleanJaRaw = rawInput.trim().replace(/[\s.,!?。、！？「」『』]/g, '');
    const normalizeJa = getLoadedJaCourse()?.normalizeJapaneseForCompare;
    const normJaInput = normalizeJa ? normalizeJa(rawInput) : cleanJaRaw.toLowerCase();
    for (const target of rawTargets) {
      const cleanJaTarget = target.trim().replace(/[\s.,!?。、！？「」『』]/g, '');
      if (cleanJaRaw && cleanJaRaw === cleanJaTarget) {
        return { isCorrect: true };
      }
      const normJaTarget = normalizeJa ? normalizeJa(target) : cleanJaTarget.toLowerCase();
      if (normJaInput && normJaTarget && normJaInput === normJaTarget) {
        return { isCorrect: true };
      }
    }
    return { isCorrect: false };
  }

  if (question.answerLanguage !== 'en' && activeCourse === 'de') {
    const foldDeStrict = (s: string) =>
      s
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[.,!?¡¿„“"']/g, '')
        .toLowerCase()
        .replace(/ß/g, 'ss');
    const foldDeSoft = (s: string) =>
      foldDeStrict(s)
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue');
    const foldDeBare = (s: string) =>
      foldDeStrict(s)
        .replace(/ä/g, 'a')
        .replace(/ö/g, 'o')
        .replace(/ü/g, 'u');
    const stripDeArt = (s: string) =>
      s.replace(/^(der|die|das|den|dem|des|ein|eine|einen|einem|einer)\s+/i, '').trim();

    const isWordDrill = question.stepId === 0 || Boolean(question.isWordTranslation);
    const strictInput = foldDeStrict(rawInput);
    const softInput = foldDeSoft(rawInput);
    const bareInput = foldDeBare(rawInput);
    const rawTargets = [question.correctAnswer, ...(question.acceptedAlternatives || [])];

    for (const target of rawTargets) {
      const tStrict = foldDeStrict(target);
      const tStrictNoArt = isWordDrill ? stripDeArt(tStrict) : tStrict;
      if (strictInput === tStrict || (isWordDrill && strictInput === tStrictNoArt)) {
        return { isCorrect: true };
      }
      const tSoft = foldDeSoft(target);
      const tSoftNoArt = isWordDrill ? stripDeArt(tSoft) : tSoft;
      if (softInput === tSoft || (isWordDrill && softInput === tSoftNoArt)) {
        return { isCorrect: true };
      }
      const tBare = foldDeBare(target);
      const tBareNoArt = isWordDrill ? stripDeArt(tBare) : tBare;
      if (bareInput === tBare || (isWordDrill && bareInput === tBareNoArt)) {
        return {
          isCorrect: true,
          softAccentWarning: `Nice! Watch the umlaut: "${question.correctAnswer}"`,
        };
      }
    }
    return { isCorrect: false };
  }

  // Clean 1-to-1 English validation path for ES -> EN typing drills
  if (question.answerLanguage === 'en') {
    const engSet = new Set<string>(baseTargets);
    for (const t of baseTargets) {
      for (const variant of getEnglishMeaningVariants(t)) {
        engSet.add(variant);
        const stripped = variant.replace(/^(to|a|an|the)\s+/i, '').trim();
        if (stripped) engSet.add(stripped);
      }
      const bare = t.replace(/^(to|a|an|the)\s+/i, '').trim();
      if (bare) engSet.add(bare);
    }
    if (engSet.has('soft / mild')) {
      ['smooth', 'gentle', 'tender', 'bland'].forEach((s) => engSet.add(s));
    }
    if (engSet.has('soft / tender')) {
      ['mild', 'gentle', 'mushy', 'bland'].forEach((s) => engSet.add(s));
    }
    const cleanInputBare = cleanInput.replace(/^(to|a|an|the)\s+/i, '').trim();
    if (engSet.has(cleanInput) || (cleanInputBare && engSet.has(cleanInputBare))) {
      return { isCorrect: true };
    }
    return { isCorrect: false };
  }

  const expandedSet = new Set<string>(baseTargets);
  const isWordLevelDrill = question.stepId === 0 || Boolean(question.isWordTranslation);

  // Expand numeric literals into Spanish words symmetrically
  for (const t of baseTargets) {
    if (/^\d{1,4}$/.test(t)) {
      const n = Number(t);
      if (n >= 0 && n <= 9999) {
        expandedSet.add(numberToSpanishWords(n));
        expandedSet.add(numberToSpanishWords(n, 'm'));
        expandedSet.add(numberToSpanishWords(n, 'f'));
      }
    }
  }

  // Regional synonym expansion (protecting contrast steps like Saber vs Conocer)
  const allowContrast = isWordLevelDrill;
  for (const t of baseTargets) {
    for (const syn of getRegionalSynonymsSafe(t, allowContrast)) {
      expandedSet.add(syn);
    }
    const bare = t.replace(/^(el|la|los|las|un|una)\s+/i, '').trim();
    if (bare) {
      for (const syn of getRegionalSynonymsSafe(bare, allowContrast)) {
        expandedSet.add(syn);
        const prefix = t.slice(0, t.length - bare.length);
        if (prefix) expandedSet.add(`${prefix}${syn}`);
      }
    }
  }

  if (isWordLevelDrill) {
    for (const t of baseTargets) {
      const bare = t.replace(/^(el|la|los|las|un|una)\s+/i, '').trim();
      if (bare) expandedSet.add(bare);
      for (const enVar of getEnglishMeaningVariants(t)) expandedSet.add(enVar);
      const item = findVocabItemForToken(bare || t);
      if (
        item &&
        (item.wordType === 'adjective' || (question.isWordTranslation && item.wordType === 'noun'))
      ) {
        for (const f of item.forms) {
          expandedSet.add(f.toLowerCase());
        }
      }
    }
    for (const syn of getRegionalSynonymsSafe(cleanInput, allowContrast)) {
      if (expandedSet.has(syn)) {
        return { isCorrect: true };
      }
    }
  }

  // Build candidate forms for player input (including digit -> word expansion if numeric)
  const inputCandidates = new Set<string>([cleanInput]);
  if (/^\d{1,4}$/.test(cleanInput)) {
    const numVal = Number(cleanInput);
    if (numVal >= 0 && numVal <= 9999) {
      inputCandidates.add(numberToSpanishWords(numVal));
      inputCandidates.add(numberToSpanishWords(numVal, 'm'));
      inputCandidates.add(numberToSpanishWords(numVal, 'f'));
    }
  }

  const targets = Array.from(expandedSet);

  for (const candidateInput of inputCandidates) {
    for (const target of targets) {
      if (candidateInput === target) {
        return { isCorrect: true };
      }
      if (question.stepId !== 4) {
        if (stripLeadingPronoun(candidateInput) === stripLeadingPronoun(target)) {
          return { isCorrect: true };
        }
      }
    }
  }

  for (const candidateInput of inputCandidates) {
    for (const target of targets) {
      const inputNoAccent = stripAccents(candidateInput);
      const targetNoAccent = stripAccents(target);
      const proDropMatch =
        question.stepId !== 4 &&
        stripAccents(stripLeadingPronoun(candidateInput)) ===
          stripAccents(stripLeadingPronoun(target));

      if (inputNoAccent === targetNoAccent || proDropMatch) {
        if (question.strictGrammaticalAccent) {
          return {
            isCorrect: false,
            strictAccentError: true,
          };
        } else {
          return {
            isCorrect: true,
            softAccentWarning: `Accepted! Watch the written accent in "${question.correctAnswer}".`,
          };
        }
      }
    }
  }

  return { isCorrect: false };
}
