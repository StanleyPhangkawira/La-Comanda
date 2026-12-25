import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getActiveCourseId, setActiveCourseId } from '../activeCourse';
import {
  ensureCourseLoaded,
  extractCourseVocabItemsFromText,
  getCourseCampaignLevels,
  getCourseCurriculumSteps,
  getCourseVocabCatalog,
  getCourseVocabItemsForShift,
  getCourseWorlds,
} from '../courseRegistry';
import { normalizeJapaneseForCompare, romajiToHiragana } from '../ja/jaRomaji';
import {
  generateQuestionForLevel,
  generateQuestionForStep,
  generateQuestionForTopic,
  validateSpanishAnswer,
} from '../../engine/questionGenerator';
import { createShiftSessionTracker } from '../../engine/shiftSession';
import { CURRICULUM_TOPICS } from '../../data/topics';
import { getAlmanacWordDetails } from '../../data/almanacDetails';
import { DE_VERBS } from '../de/deVocabData';
import { getVisualGuideForShift } from '../../data/shiftGuides';
import { buildLevelIntroBrief } from '../../engine/levelIntroBriefs';
import {
  getStorageKeyForCourse,
  loadProgressState,
  saveProgressState,
} from '../../utils/progressStorage';
import { createFreshProgressState } from '../../utils/progressMigration';
import { TicketQuestion } from '../../types/game';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

beforeAll(async () => {
  await Promise.all([ensureCourseLoaded('de'), ensureCourseLoaded('ja')]);
});

afterEach(() => {
  setActiveCourseId('es');
  vi.unstubAllGlobals();
});

describe('Multi-language courses (DE & JA)', () => {
  it('provides full 384-level, 12-world, 48-step, 2000+ word curricula for German and Japanese', () => {
    for (const cid of ['de', 'ja'] as const) {
      const levels = getCourseCampaignLevels(cid);
      const worlds = getCourseWorlds(cid);
      const steps = getCourseCurriculumSteps(cid);
      const vocab = getCourseVocabCatalog(cid);

      expect(levels.length).toBe(384);
      expect(worlds.length).toBe(12);
      expect(steps.length).toBe(48);
      expect(vocab.length).toBeGreaterThanOrEqual(2000);
      expect(levels[0].levelNumber).toBe(1);
      expect(levels[383].levelNumber).toBe(384);

      const vocabLevels = levels.filter((l) => l.type === 'Vocab');
      expect(vocabLevels.length).toBe(192);
      for (const vl of vocabLevels) {
        const shiftWords = getCourseVocabItemsForShift(vl.levelNumber, cid);
        expect(shiftWords.length).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('generates valid tickets, shift guides, and intro briefs with zero Spanish leaks for DE and JA', () => {
    const sampleShifts = [1, 2, 16, 17, 192, 193, 250, 384];
    for (const cid of ['de', 'ja'] as const) {
      setActiveCourseId(cid);
      expect(getActiveCourseId()).toBe(cid);
      const levels = getCourseCampaignLevels(cid);
      const steps = getCourseCurriculumSteps(cid);

      for (const shiftNum of sampleShifts) {
        const level = levels[shiftNum - 1];
        const q = generateQuestionForLevel(level, level.primaryStep ?? 1);
        expect(q.spanishPrompt.length).toBeGreaterThan(0);
        expect(q.correctAnswer.length).toBeGreaterThan(0);
        expect(q.explanation.length).toBeGreaterThan(0);

        const shiftVocabItems = getCourseVocabItemsForShift(shiftNum, cid);
        const step = level.primaryStep
          ? steps.find((s) => s.stepNumber === level.primaryStep) ?? null
          : null;
        const guide = getVisualGuideForShift({
          step,
          topic: null,
          level,
          vocabItems: shiftVocabItems,
        });
        expect(guide.title.length).toBeGreaterThan(0);
        expect(guide.rules.length).toBeGreaterThan(0);
        expect(guide.badge).not.toContain('ES');

        const brief = buildLevelIntroBrief({
          level,
          customSession: null,
          shiftVocabItems,
          hasTutorialGuide: true,
        });
        expect(brief.headline.length).toBeGreaterThan(0);
        expect(brief.headline).not.toMatch(/Spanish/i);
      }
    }
  });

  it('extracts course-scoped vocabulary without leaking Spanish IDs into DE/JA', () => {
    const deItems = extractCourseVocabItemsFromText('Ich möchte einen Kaffee, bitte.', 'de');
    expect(deItems.length).toBeGreaterThan(0);
    expect(deItems.every((w) => w.id.startsWith('de_'))).toBe(true);

    const jaItems = extractCourseVocabItemsFromText('コーヒーをください。', 'ja');
    expect(jaItems.length).toBeGreaterThan(0);
    expect(jaItems.every((w) => w.id.startsWith('ja_'))).toBe(true);
  });

  it('validates German umlauts and ß/ss cleanly', () => {
    setActiveCourseId('de');
    const q: TicketQuestion = {
      id: 'de_test_1',
      stepId: 1,
      stepTitle: 'DE Test',
      tableLabel: 'Table 1',
      dishName: 'Kaffee',
      inputMode: 'CLOZE',
      englishPrompt: 'large',
      spanishPrompt: 'Ich möchte ___',
      correctAnswer: 'groß',
      explanation: 'groß = large',
    };
    expect(validateSpanishAnswer('groß', q).isCorrect).toBe(true);
    expect(validateSpanishAnswer('gross', q).isCorrect).toBe(true);

    const qUmlaut: TicketQuestion = {
      ...q,
      id: 'de_test_2',
      correctAnswer: 'Brötchen',
    };
    expect(validateSpanishAnswer('Brötchen', qUmlaut).isCorrect).toBe(true);
    expect(validateSpanishAnswer('Broetchen', qUmlaut).isCorrect).toBe(true);
    const soft = validateSpanishAnswer('Brotchen', qUmlaut);
    expect(soft.isCorrect).toBe(true);
    expect(soft.softAccentWarning).toBeTruthy();
  });

  it('validates Japanese answers across Romaji, Hiragana, Katakana, and Kanji', () => {
    expect(romajiToHiragana('kudasai')).toBe('ください');
    expect(normalizeJapaneseForCompare('コーヒー')).toBe(normalizeJapaneseForCompare('こーひー'));

    setActiveCourseId('ja');
    const q: TicketQuestion = {
      id: 'ja_test_1',
      stepId: 1,
      stepTitle: 'JA Test',
      tableLabel: 'Table 1',
      dishName: 'コーヒー',
      inputMode: 'CLOZE',
      englishPrompt: 'please give me',
      spanishPrompt: 'コーヒーを___。',
      correctAnswer: 'ください',
      acceptedAlternatives: ['下さい', 'kudasai'],
      explanation: 'ください = please',
    };
    expect(validateSpanishAnswer('ください', q).isCorrect).toBe(true);
    expect(validateSpanishAnswer('kudasai', q).isCorrect).toBe(true);
    expect(validateSpanishAnswer('下さい', q).isCorrect).toBe(true);
    expect(validateSpanishAnswer('クダサイ', q).isCorrect).toBe(true);
    expect(validateSpanishAnswer('ありがとう', q).isCorrect).toBe(false);
  });

  it('isolates progress storage keys per language course', () => {
    vi.stubGlobal('localStorage', createMemoryStorage());

    expect(getStorageKeyForCourse('es')).toBe('la_comanda_progress_v2');
    expect(getStorageKeyForCourse('de')).toBe('la_comanda_progress_v2_de');
    expect(getStorageKeyForCourse('ja')).toBe('la_comanda_progress_v2_ja');

    const deState = { ...createFreshProgressState(), tips: 420, lastShiftNumber: 7 };
    saveProgressState(deState, 'de');
    const jaState = { ...createFreshProgressState(), tips: 99, lastShiftNumber: 3 };
    saveProgressState(jaState, 'ja');

    expect(loadProgressState('de').tips).toBe(420);
    expect(loadProgressState('de').lastShiftNumber).toBe(7);
    expect(loadProgressState('ja').tips).toBe(99);
    expect(loadProgressState('ja').lastShiftNumber).toBe(3);
  });

  it('dispatches Study Hub Topic drills to German and Japanese without Spanish leaks', () => {
    const sampleTopic = CURRICULUM_TOPICS[0];
    for (const cid of ['de', 'ja'] as const) {
      setActiveCourseId(cid);
      const q = generateQuestionForTopic(sampleTopic, 'MIXED');
      expect(q.id.startsWith(`${cid}_`)).toBe(true);
      expect(q.featuredWordIds?.every((id) => id.startsWith(`${cid}_`))).toBe(true);
      expect(q.correctAnswer.length).toBeGreaterThan(0);
    }
  });

  it('respects CHOICE_ONLY and WRITING_CLOZE filters with unique choices across all 48 DE & JA steps', () => {
    for (const cid of ['de', 'ja'] as const) {
      setActiveCourseId(cid);
      for (let stepId = 1; stepId <= 48; stepId++) {
        const choiceQ = generateQuestionForStep(stepId, 'CHOICE_ONLY', 120);
        expect(['FOUR_CHOICE', 'BINARY_TOGGLE']).toContain(choiceQ.inputMode);
        if (choiceQ.choices) {
          const unique = new Set(choiceQ.choices.map((c) => c.trim().toLowerCase()));
          expect(unique.size).toBe(choiceQ.choices.length);
        }

        const writeQ = generateQuestionForStep(stepId, 'WRITING_CLOZE', 120);
        expect(writeQ.inputMode).toBe('CLOZE');
      }
    }
  });

  it('supports ShiftSessionTracker deduplication, due SRS words, and Message/Boss parity for DE & JA', () => {
    for (const cid of ['de', 'ja'] as const) {
      setActiveCourseId(cid);
      const levels = getCourseCampaignLevels(cid);
      const vocab = getCourseVocabCatalog(cid);
      const reviewLevel = levels.find((l) => l.type === 'Review')!;
      const messageLevel = levels.find((l) => l.type === 'Message')!;
      const bossLevel = levels.find((l) => l.type === 'Boss')!;

      const tracker = createShiftSessionTracker(reviewLevel, 10);
      const dueWord = vocab.find((w) => w.unlockShift <= reviewLevel.levelNumber)!;
      const wordSrsById = {
        [dueWord.id]: {
          wordId: dueWord.id,
          seenCount: 3,
          correctStreak: 0,
          mistakeCount: 2,
          lastSeenShift: 1,
          nextDueShift: Math.max(1, reviewLevel.levelNumber - 1),
        },
      };

      const seenIds = new Set<string>();
      for (let i = 0; i < 6; i++) {
        const q = generateQuestionForLevel(
          reviewLevel,
          1,
          'MIXED',
          [dueWord.id],
          tracker,
          { seatIndex: i, partySize: 2, tableModesSoFar: [], tableHasMessageNote: false },
          1,
          [],
          wordSrsById
        );
        if (q.featuredWordIds?.[0]) seenIds.add(q.featuredWordIds[0]);
      }
      expect(seenIds.has(dueWord.id)).toBe(true);
      expect(seenIds.size).toBeGreaterThanOrEqual(4);

      // Message shift Weight-5 serves MESSAGE_CLOZE; Weight-3 serves grammar step
      const msgW5 = generateQuestionForLevel(messageLevel, 1, 'MIXED', [], undefined, undefined, 5);
      expect(msgW5.inputMode).toBe('MESSAGE_CLOZE');
      const msgW3 = generateQuestionForLevel(messageLevel, 1, 'MIXED', [], undefined, undefined, 3);
      expect(msgW3.inputMode).not.toBe('MESSAGE_CLOZE');

      // Boss shift generates valid tickets
      const bossQ = generateQuestionForLevel(bossLevel, 1, 'MIXED');
      expect(bossQ.correctAnswer.length).toBeGreaterThan(0);
    }
  });

  it('builds a full verb conjugation table for German verbs in AlmanacWordDetails', () => {
    setActiveCourseId('de');
    const deCatalog = getCourseVocabCatalog('de');
    const sampleVerb = DE_VERBS[0];
    const vocabItem = deCatalog.find((w) => w.id === sampleVerb.id)!;
    const details = getAlmanacWordDetails(vocabItem);
    expect(details.verbTable).toBeDefined();
    expect(details.verbTable!.rows.length).toBe(6);
    expect(details.verbTable!.participle).toContain(sampleVerb.participle);
  });

  it('supports WORD_BANK and FILL_BLANKS across DE & JA steps, stops JA romaji prompt leaks, and fixes JA EN typing', () => {
    for (const cid of ['de', 'ja'] as const) {
      setActiveCourseId(cid);
      const levels = getCourseCampaignLevels(cid);
      const catalog = getCourseVocabCatalog(cid);

      // Gentle World 1 pacing: every W1 Tour 1 shift has <= 10 words
      const w1Counts = new Map<number, number>();
      for (const item of catalog) {
        if (item.unlockShift <= 16) {
          w1Counts.set(item.unlockShift, (w1Counts.get(item.unlockShift) || 0) + 1);
        }
      }
      for (const count of w1Counts.values()) {
        expect(count).toBeLessThanOrEqual(10);
      }

      // Check WORD_BANK and FILL_BLANKS across representative steps
      for (const stepId of [1, 4, 8, 15, 22, 31, 40, 48]) {
        const wb = generateQuestionForStep(stepId, 'WORD_BANK', 220);
        expect(['SCRAMBLE', 'CLOZE']).toContain(wb.inputMode);
        if (wb.inputMode === 'SCRAMBLE') {
          expect(wb.scrambleTokens && wb.scrambleTokens.length >= 2).toBe(true);
        }

        const fb = generateQuestionForStep(stepId, 'FILL_BLANKS', 220);
        expect(fb.inputMode).toBe('CLOZE');
      }

      // Verify Vocab tickets on Shift 1..20 never leak romaji in JA prompts or use food frames on verbs/adjectives
      const vocabLvl = levels.find((l) => l.type === 'Vocab' && l.levelNumber >= 5)!;
      for (let i = 0; i < 12; i++) {
        const q = generateQuestionForLevel(vocabLvl, 1, 'MIXED');
        if (cid === 'ja') {
          expect(q.englishPrompt).not.toMatch(/\[[a-z]+\]/i);
          expect(q.englishPrompt).not.toMatch(/\((?:kore wa|watashi|mizu|ocha|koohii)/i);
        }
      }
    }

    // JA Almanac EN typing accepts plain English without [romaji] brackets
    setActiveCourseId('ja');
    const enQ: TicketQuestion = {
      id: 'ja_alm_en_check',
      stepId: 0,
      stepTitle: 'Almanac Drill (EN)',
      tableLabel: 'Almanac',
      dishName: '水',
      inputMode: 'CLOZE',
      answerLanguage: 'en',
      isWordTranslation: true,
      englishPrompt: 'Translate into English: 水',
      spanishPrompt: '水',
      correctAnswer: 'water [mizu]',
      explanation: '水 = water [mizu]',
    };
    expect(validateSpanishAnswer('water', enQ).isCorrect).toBe(true);
  });
});
