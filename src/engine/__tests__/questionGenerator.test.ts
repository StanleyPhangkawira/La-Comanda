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
});
