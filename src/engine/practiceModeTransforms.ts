import { getActiveCourseId, getActiveCourseMeta } from '../courses/activeCourse';
import { getCourseVocabById } from '../courses/courseRegistry';
import { segmentJapaneseSentence, stripBracketedHints } from '../courses/courseSessionHelpers';
import { PracticeFilterMode, TicketQuestion } from '../types/game';
import { isStrictGrammaticalAccentWord } from './answerValidation';
import { shuffleArray } from './spanishHelpers';

function cleanEnglishSentencePrompt(raw: string): string {
  const stripped = raw
    .replace(
      /^(Build the (?:Spanish|German|Japanese) sentence|Unscramble the (?:Spanish|German|Japanese) sentence|Type the full (?:Spanish|German|Japanese) (?:sentence|word)|Type the (?:Spanish|German|Japanese) sentence|Complete the sentence|Complete|Fill in the blank|Choose the right [^:]+|Choose the correct [^:]+|Choose the (?:Spanish|German|Japanese) [^:]+|Choose)\s*:\s*/i,
      ''
    )
    .trim();
  return stripped.length > 0 ? stripped : raw.trim();
}

function isJapaneseText(text: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
}

function tokenizeSentenceWords(sentence: string): string[] {
  const trimmed = sentence.trim();
  if (!trimmed) return [];
  if (getActiveCourseId() === 'ja' && isJapaneseText(trimmed)) {
    const spaced = trimmed.replace(/\s+/g, ' ').split(' ').filter((t) => t.length > 0);
    if (spaced.length >= 2) return spaced;
    return segmentJapaneseSentence(trimmed);
  }
  return trimmed
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter((t) => t.length > 0);
}

function shuffleTokensOutOfOrder(tokens: string[]): string[] {
  if (tokens.length < 2) return [...tokens];
  const targetJoined = tokens.join(' ');
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = shuffleArray(tokens);
    if (candidate.join(' ') !== targetJoined) {
      return candidate;
    }
  }
  return [...tokens.slice(1), tokens[0]];
}

export interface ReconstructedSentence {
  fullEs: string;
  fullEn: string;
  fullAlternatives: string[];
}

export function reconstructFullSpanishSentence(
  question: TicketQuestion
): ReconstructedSentence {
  if (
    question.inputMode === 'MESSAGE_CLOZE' &&
    question.messageSegments &&
    question.messageBlanks &&
    question.messageBlanks.length > 0
  ) {
    let assembled = '';
    for (let i = 0; i < question.messageSegments.length; i++) {
      assembled += question.messageSegments[i] || '';
      const blank = question.messageBlanks[i];
      if (blank) {
        assembled += blank.correctAnswer;
      }
    }
    const cleanEs = assembled.replace(/\s+/g, ' ').trim();
    return {
      fullEs: cleanEs,
      fullEn: cleanEnglishSentencePrompt(question.englishPrompt),
      fullAlternatives: [cleanEs],
    };
  }

  if (question.inputMode === 'SCRAMBLE') {
    const cleanEs = question.correctAnswer.replace(/\s+/g, ' ').trim();
    const alts = Array.from(
      new Set([
        cleanEs,
        ...(question.acceptedAlternatives || []).map((a) => a.replace(/\s+/g, ' ').trim()),
      ])
    ).filter(Boolean);
    return {
      fullEs: cleanEs,
      fullEn: cleanEnglishSentencePrompt(question.spanishPrompt),
      fullAlternatives: alts,
    };
  }

  if (question.spanishPrompt.includes('___')) {
    const fillWith = (ans: string) =>
      question.spanishPrompt.replace('___', ans.trim()).replace(/\s+/g, ' ').trim();
    const fullEs = fillWith(question.correctAnswer);
    const alts = Array.from(
      new Set([
        fullEs,
        ...(question.acceptedAlternatives || []).map((alt) => fillWith(alt)),
      ])
    ).filter(Boolean);
    return {
      fullEs,
      fullEn: cleanEnglishSentencePrompt(question.englishPrompt),
      fullAlternatives: alts,
    };
  }

  const cleanEs = question.correctAnswer.replace(/\s+/g, ' ').trim();
  const alts = Array.from(
    new Set([
      cleanEs,
      ...(question.acceptedAlternatives || []).map((a) => a.replace(/\s+/g, ' ').trim()),
    ])
  ).filter(Boolean);

  return {
    fullEs: cleanEs,
    fullEn: cleanEnglishSentencePrompt(question.englishPrompt),
    fullAlternatives: alts,
  };
}

/**
 * Ensures Typing mode (`WRITING_CLOZE`) always requires typing the ENTIRE word or full sentence.
 */
export function convertQuestionToFullTyping(question: TicketQuestion): TicketQuestion {
  if (question.isWordTranslation) {
    return {
      ...question,
      inputMode: 'CLOZE',
      choices: undefined,
      scrambleTokens: undefined,
      messageSegments: undefined,
      messageBlanks: undefined,
    };
  }

  const { fullEs, fullEn, fullAlternatives } = reconstructFullSpanishSentence(question);
  const wordCount = tokenizeSentenceWords(fullEs).length;
  const promptHeader =
    wordCount <= 1
      ? `Type the full ${getActiveCourseMeta().label} word:`
      : `Type the full ${getActiveCourseMeta().label} sentence:`;

  return {
    ...question,
    inputMode: 'CLOZE',
    englishPrompt: promptHeader,
    spanishPrompt: fullEn,
    correctAnswer: fullEs,
    acceptedAlternatives: fullAlternatives,
    strictGrammaticalAccent: Boolean(question.strictGrammaticalAccent),
    choices: undefined,
    scrambleTokens: undefined,
    messageSegments: undefined,
    messageBlanks: undefined,
    answerLanguage: 'es',
  };
}

/**
 * Ensures Word Bank mode (`WORD_BANK`) always presents an unscramble-the-sentence puzzle.
 */
export function convertQuestionToWordBankScramble(
  question: TicketQuestion
): TicketQuestion {
  if (
    question.inputMode === 'SCRAMBLE' &&
    question.scrambleTokens &&
    question.scrambleTokens.length >= 2
  ) {
    return {
      ...question,
      englishPrompt: `Unscramble the ${getActiveCourseMeta().label} sentence:`,
    };
  }

  let { fullEs, fullEn, fullAlternatives } = reconstructFullSpanishSentence(question);
  let tokens = tokenizeSentenceWords(fullEs);

  // If the base ticket only had a single word, promote to the featured word's example sentence
  if (tokens.length < 2) {
    const vocabId = question.featuredWordIds?.[0];
    const vocabItem = vocabId ? getCourseVocabById()[vocabId] : undefined;
    if (vocabItem && tokenizeSentenceWords(vocabItem.exampleEs).length >= 2) {
      fullEs = vocabItem.exampleEs.trim();
      fullEn = vocabItem.exampleEn.trim();
      fullAlternatives = [fullEs];
      tokens = tokenizeSentenceWords(fullEs);
    }
  }

  if (tokens.length < 2) {
    return convertQuestionToFullTyping(question);
  }

  const isJa = getActiveCourseId() === 'ja' && isJapaneseText(fullEs);
  const cleanEn = stripBracketedHints(fullEn);
  const scrambleAnswer = isJa ? tokens.join('') : fullEs;
  const scrambleAlts = isJa
    ? Array.from(new Set([scrambleAnswer, fullEs, tokens.join(' '), ...fullAlternatives]))
    : fullAlternatives;

  return {
    ...question,
    inputMode: 'SCRAMBLE',
    englishPrompt: `Unscramble the ${getActiveCourseMeta().label} sentence:`,
    spanishPrompt: cleanEn,
    scrambleTokens: shuffleTokensOutOfOrder(tokens),
    correctAnswer: scrambleAnswer,
    acceptedAlternatives: scrambleAlts,
    choices: undefined,
    messageSegments: undefined,
    messageBlanks: undefined,
    answerLanguage: 'es',
  };
}

/**
 * Ensures Fill in the Blanks mode (`FILL_BLANKS`) always asks the player to type a missing blank.
 */
export function convertQuestionToTypedBlank(question: TicketQuestion): TicketQuestion {
  if (question.inputMode === 'CLOZE' && question.spanishPrompt.includes('___')) {
    return question;
  }

  if (question.spanishPrompt.includes('___')) {
    const cleanedPrompt = question.englishPrompt
      .replace(/^Choose the right /i, 'Fill in the ')
      .replace(/^Choose the correct /i, 'Fill in the ')
      .replace(/^Choose /i, 'Fill in ');
    return {
      ...question,
      inputMode: 'CLOZE',
      englishPrompt: cleanedPrompt,
      choices: undefined,
      scrambleTokens: undefined,
      messageSegments: undefined,
      messageBlanks: undefined,
      answerLanguage: question.answerLanguage ?? 'es',
    };
  }

  if (
    question.inputMode === 'MESSAGE_CLOZE' &&
    question.messageSegments &&
    question.messageBlanks &&
    question.messageBlanks.length > 0
  ) {
    const targetIdx = Math.floor(Math.random() * question.messageBlanks.length);
    const targetBlank = question.messageBlanks[targetIdx];
    let sentenceWithOneBlank = '';
    for (let i = 0; i < question.messageSegments.length; i++) {
      sentenceWithOneBlank += question.messageSegments[i] || '';
      const blank = question.messageBlanks[i];
      if (blank) {
        sentenceWithOneBlank += i === targetIdx ? '___' : blank.correctAnswer;
      }
    }
    return {
      ...question,
      inputMode: 'CLOZE',
      englishPrompt: cleanEnglishSentencePrompt(question.englishPrompt),
      spanishPrompt: sentenceWithOneBlank.replace(/\s+/g, ' ').trim(),
      correctAnswer: targetBlank.correctAnswer,
      acceptedAlternatives: targetBlank.acceptedAlternatives || [targetBlank.correctAnswer],
      explanation: targetBlank.explanation || question.explanation,
      choices: undefined,
      scrambleTokens: undefined,
      messageSegments: undefined,
      messageBlanks: undefined,
      answerLanguage: 'es',
    };
  }

  // Fallback for SCRAMBLE or non-blank prompts: blank out one meaningful token in the full sentence
  const { fullEs, fullEn } = reconstructFullSpanishSentence(question);
  const words = tokenizeSentenceWords(fullEs);
  if (words.length >= 2) {
    const featuredItem = question.featuredWordIds?.[0]
      ? getCourseVocabById()[question.featuredWordIds[0]]
      : undefined;
    const featuredForms = new Set(
      featuredItem
        ? [featuredItem.headword, ...featuredItem.forms].map((f) => f.toLowerCase())
        : []
    );

    let pickIdx = words.findIndex((w) =>
      featuredForms.has(w.replace(/[.,!?¡¿]/g, '').toLowerCase())
    );
    if (pickIdx === -1) {
      let bestLen = -1;
      for (let i = 0; i < words.length; i++) {
        const clean = words[i].replace(/[.,!?¡¿]/g, '');
        if (clean.length > bestLen) {
          bestLen = clean.length;
          pickIdx = i;
        }
      }
    }
    if (pickIdx < 0) pickIdx = words.length - 1;

    const rawWord = words[pickIdx];
    const leadPunct = rawWord.match(/^[¡¿"'([]+/)?.[0] || '';
    const trailPunct = rawWord.match(/[.,!?:;"')\]-]+$/)?.[0] || '';
    const coreWord = rawWord.slice(
      leadPunct.length,
      trailPunct.length > 0 ? rawWord.length - trailPunct.length : rawWord.length
    );

    if (coreWord.length > 0) {
      const isJa = getActiveCourseId() === 'ja' && isJapaneseText(fullEs);
      const blankedWords = words.map((w, idx) =>
        idx === pickIdx ? `${leadPunct}___${trailPunct}` : w
      );
      return {
        ...question,
        inputMode: 'CLOZE',
        englishPrompt: `Fill in the blank: ${stripBracketedHints(fullEn)}`,
        spanishPrompt: isJa ? blankedWords.join('') : blankedWords.join(' '),
        correctAnswer: coreWord,
        acceptedAlternatives: [coreWord],
        strictGrammaticalAccent: isStrictGrammaticalAccentWord(coreWord),
        choices: undefined,
        scrambleTokens: undefined,
        messageSegments: undefined,
        messageBlanks: undefined,
        answerLanguage: 'es',
      };
    }
  }

  return {
    ...question,
    inputMode: 'CLOZE',
    choices: undefined,
    scrambleTokens: undefined,
    messageSegments: undefined,
    messageBlanks: undefined,
  };
}

export function applyPracticeFilterTransform(
  question: TicketQuestion,
  filterMode: PracticeFilterMode
): TicketQuestion {
  if (filterMode === 'WRITING_CLOZE') {
    return convertQuestionToFullTyping(question);
  }
  if (filterMode === 'WORD_BANK') {
    return convertQuestionToWordBankScramble(question);
  }
  if (filterMode === 'FILL_BLANKS') {
    return convertQuestionToTypedBlank(question);
  }
  return question;
}
