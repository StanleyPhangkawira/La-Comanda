import { describe, expect, it } from 'vitest';
import { CAMPAIGN_LEVELS, CURRICULUM_STEPS } from '../../data/curriculum';
import { getShiftNumber } from '../../data/curriculum/worldScale';
import { CURRICULUM_TOPICS } from '../../data/topics';
import { ALMANAC_CATALOG } from '../../data/vocabCatalog';
import {
  generateAlmanacTranslationQuestion,
  generateMessageClozeQuestion,
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
  validateSpanishAnswer,
} from '../questionGenerator';
import { createShiftSessionTracker } from '../shiftSession';

function assertValidTicketQuestion(q: ReturnType<typeof generateQuestionForStep>) {
  expect(q.id).toBeTruthy();
  expect(q.spanishPrompt.trim().length).toBeGreaterThan(0);
  expect(q.englishPrompt.trim().length).toBeGreaterThan(0);
  expect(q.correctAnswer.trim().length).toBeGreaterThan(0);
  if (q.inputMode === 'FOUR_CHOICE' || q.inputMode === 'BINARY_TOGGLE') {
    expect(q.choices && q.choices.length >= 2).toBe(true);
    expect(q.choices).toContain(q.correctAnswer);
  }
  if (q.inputMode === 'MESSAGE_CLOZE') {
    expect(q.messageBlanks && q.messageBlanks.length >= 1).toBe(true);
  }
}

describe('questionGenerator', () => {
  it('generates valid tickets across all 72 grammar steps', () => {
    expect(CURRICULUM_STEPS).toHaveLength(72);
    for (const step of CURRICULUM_STEPS) {
      const q = generateQuestionForStep(step.stepNumber, 'MIXED', Math.min(384, step.stepNumber * 5));
      assertValidTicketQuestion(q);
    }
  });

  it('generates valid tickets across all 70 topics', () => {
    expect(CURRICULUM_TOPICS).toHaveLength(70);
    for (const topic of CURRICULUM_TOPICS) {
      const q = generateQuestionForTopic(topic, 'MIXED');
      assertValidTicketQuestion(q);
    }
  });

  it('generates valid tickets across 384 campaign levels including Message Cloze worlds 2..12', () => {
    expect(CAMPAIGN_LEVELS).toHaveLength(384);
    const tracker = createShiftSessionTracker(CAMPAIGN_LEVELS[0], 10);
    const sampleShifts = [1, 32, 65, 110, 160, 210, 256, 300, 352, 384];
    for (const shiftNum of sampleShifts) {
      const lvl = CAMPAIGN_LEVELS[shiftNum - 1];
      const q = generateQuestionForLevel(lvl, lvl.primaryStep ?? 1, 'MIXED', [], tracker);
      assertValidTicketQuestion(q);
    }

    for (let world = 2; world <= 12; world++) {
      const msg = generateMessageClozeQuestion(getShiftNumber(world, 12), world, tracker);
      assertValidTicketQuestion(msg);
      expect(msg.inputMode).toBe('MESSAGE_CLOZE');
    }
  });

  it('generates valid Almanac 1-to-1 translation tickets', () => {
    const wordIds = ALMANAC_CATALOG.slice(0, 12).map((w) => w.id);
    const q = generateAlmanacTranslationQuestion(wordIds, 'MIXED');
    assertValidTicketQuestion(q);
  });

  it('validates Spanish and English answers cleanly (exact, accent tolerance, English stripping)', () => {
    const esSample = {
      id: 't-1',
      stepId: 1,
      stepTitle: 'Test',
      customerName: 'Ana',
      tableLabel: 'MESA 01',
      dishName: 'Café',
      englishPrompt: 'the coffee',
      spanishPrompt: 'Quiero ____ café.',
      correctAnswer: 'el',
      acceptedAlternatives: ['un'],
      explanation: 'Masculine singular article.',
      inputMode: 'CLOZE' as const,
      answerLanguage: 'es' as const,
    };
    expect(validateSpanishAnswer('el', esSample).isCorrect).toBe(true);
    expect(validateSpanishAnswer('  UN ', esSample).isCorrect).toBe(true);
    expect(validateSpanishAnswer('la', esSample).isCorrect).toBe(false);

    const accentSample = {
      ...esSample,
      correctAnswer: 'café',
      acceptedAlternatives: [],
    };
    const missingAccent = validateSpanishAnswer('cafe', accentSample);
    expect(missingAccent.isCorrect).toBe(true);
    expect(missingAccent.softAccentWarning).toBeTruthy();

    const enSample = {
      ...esSample,
      correctAnswer: 'the table',
      answerLanguage: 'en' as const,
    };
    expect(validateSpanishAnswer('table', enSample).isCorrect).toBe(true);
    expect(validateSpanishAnswer('the table', enSample).isCorrect).toBe(true);
    expect(validateSpanishAnswer('chair', enSample).isCorrect).toBe(false);
  });

  it('enforces real-life resortment invariants, World 1 Mini-Notes, and Spanish engine flaw fixes', () => {
    // 0 world mismatches across Spanish catalog and World 1 capped at <= 10 words per shift
    const w1Counts = new Map<number, number>();
    for (const item of ALMANAC_CATALOG) {
      expect(item.world).toBeGreaterThanOrEqual(1);
      expect(item.world).toBeLessThanOrEqual(12);
      if (item.unlockShift <= 16) {
        w1Counts.set(item.unlockShift, (w1Counts.get(item.unlockShift) || 0) + 1);
      }
    }
    for (const count of w1Counts.values()) {
      expect(count).toBeLessThanOrEqual(10);
    }

    // Core everyday additions are present in early Tour 1 shifts
    const byHead = new Map(ALMANAC_CATALOG.map((w) => [w.headword.toLowerCase(), w]));
    for (const core of ['tiempo', 'trabajo', 'ahora', 'más', 'bien', 'mal']) {
      const entry = byHead.get(core);
      expect(entry, `Missing Spanish core everyday word: ${core}`).toBeDefined();
      expect(entry!.unlockShift).toBeLessThanOrEqual(80);
    }

    // World 1 Mini-Note uses beginner-safe grammar (no untaught estar/hay leaks)
    for (let i = 0; i < 8; i++) {
      const w1Note = generateMessageClozeQuestion(12, 1);
      expect(w1Note.inputMode).toBe('MESSAGE_CLOZE');
      expect(w1Note.spanishPrompt).not.toMatch(/\bestá\b|\bestán\b|\bhay\b/i);
    }

    // Non-grammatical accents like café give soft warning, while strict grammatical contrasts enforce accents
    const cafeQ = {
      id: 'acc_cafe',
      stepId: 0,
      stepTitle: 'Word',
      tableLabel: 'MESA 01',
      dishName: 'coffee',
      englishPrompt: 'coffee',
      spanishPrompt: '___',
      correctAnswer: 'café',
      strictGrammaticalAccent: false,
      explanation: 'café',
      inputMode: 'CLOZE' as const,
      answerLanguage: 'es' as const,
    };
    const cafeRes = validateSpanishAnswer('cafe', cafeQ);
    expect(cafeRes.isCorrect).toBe(true);
    expect(cafeRes.softAccentWarning).toBeTruthy();

    const strictSiQ = {
      ...cafeQ,
      id: 'acc_si',
      correctAnswer: 'sí',
      strictGrammaticalAccent: true,
    };
    expect(validateSpanishAnswer('si', strictSiQ).isCorrect).toBe(false);
    expect(validateSpanishAnswer('sí', strictSiQ).isCorrect).toBe(true);
  });
});
