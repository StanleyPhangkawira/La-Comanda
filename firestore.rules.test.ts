import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MAX_DIAMONDS,
  MAX_DISCOVERED_WORDS,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_ID_LENGTH,
  MAX_SHIFT_NUMBER,
  MAX_TIPS,
  MAX_WRONG_QUESTIONS,
  buildCourseSaveMutablePayload,
  clampString,
  isValidCourseId,
  isValidFirestoreId,
  mergeLocalAndCloudProgress,
} from './src/firebase/cloudSaveValidation';
import { createFreshProgressState } from './src/utils/progressMigration';

const RULES_TEXT = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
const BLUEPRINT = JSON.parse(
  readFileSync(resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, { required: string[]; properties: Record<string, unknown> }>;
  firestore: Record<string, unknown>;
};

describe('Firestore Security Rules & Dirty Dozen Invariants', () => {
  it('enforces global default-deny safety net and rules_version 2', () => {
    expect(RULES_TEXT).toContain("rules_version = '2';");
    expect(RULES_TEXT).toMatch(/match \/\{document=\*\*\}[\s\S]*allow read, write: if false;/);
  });

  it('blocks Dirty Dozen #1, #2, #8, #9: strict ownership, verified email writes, no blanket reads or list', () => {
    expect(RULES_TEXT).toContain('request.auth.token.email_verified == true');
    expect(RULES_TEXT).toContain('request.auth.uid == userId');
    expect(RULES_TEXT).toContain('data.uid == request.auth.uid');
    expect(RULES_TEXT).not.toMatch(/allow\s+read:\s*if\s+isSignedIn\(\)/);
    expect(RULES_TEXT).toMatch(/match \/users\/\{userId\}[\s\S]*allow list: if false;/);
    expect(RULES_TEXT).toMatch(/match \/courseSaves\/\{courseId\}[\s\S]*allow list: if false;/);
  });

  it('blocks Dirty Dozen #3, #4, #5: strict hasAll/hasOnly, affectedKeys allowlist, immutable createdAt/uid, server timestamps', () => {
    expect(RULES_TEXT).toContain('data.keys().hasAll([');
    expect(RULES_TEXT).toContain('data.keys().hasOnly([');
    expect(RULES_TEXT).toContain('incoming().diff(existing()).affectedKeys().hasOnly([');
    expect(RULES_TEXT).toContain('incoming().createdAt == request.time');
    expect(RULES_TEXT).toContain('incoming().updatedAt == request.time');
    expect(RULES_TEXT).toContain('incoming().createdAt == existing().createdAt');
    expect(RULES_TEXT).toContain('incoming().uid == existing().uid');
  });

  it('blocks Dirty Dozen #6 & #12: ID poisoning and invalid courseId rejected', () => {
    expect(isValidFirestoreId('uid_alice_123')).toBe(true);
    expect(isValidFirestoreId('../../admin')).toBe(false);
    expect(isValidFirestoreId('a'.repeat(MAX_ID_LENGTH + 1))).toBe(false);
    expect(isValidFirestoreId('')).toBe(false);
    expect(isValidCourseId('es')).toBe(true);
    expect(isValidCourseId('de')).toBe(true);
    expect(isValidCourseId('ja')).toBe(true);
    expect(isValidCourseId('fr')).toBe(false);
    expect(RULES_TEXT).toContain("courseId in ['es', 'de', 'ja']");
    expect(RULES_TEXT).toContain('data.courseId == courseId');
  });

  it('blocks Dirty Dozen #7: Master Gate requires parent /users/{userId} before courseSaves access', () => {
    expect(RULES_TEXT).toContain('parentUserExists(userId)');
    expect(RULES_TEXT).toContain('exists(/databases/$(database)/documents/users/$(userId))');
  });

  it('blocks Dirty Dozen #10 & #11: client payload builder clamps values & arrays to Blueprint limits', () => {
    const poisoned = createFreshProgressState();
    poisoned.tips = 999_999_999_999;
    poisoned.diamonds = 999_999_999;
    poisoned.lastShiftNumber = 9999;
    poisoned.discoveredWordIds = Array.from({ length: MAX_DISCOVERED_WORDS + 50 }, (_, i) => `w_${i}`);
    poisoned.wrongQuestions = Array.from({ length: MAX_WRONG_QUESTIONS + 20 }, (_, i) => ({
      id: `q_${i}`,
      stepId: 1,
      stepTitle: 'Step 1',
      inputMode: 'FOUR_CHOICE',
      tableLabel: 'T1',
      dishName: 'Tapa',
      englishPrompt: 'Hello',
      spanishPrompt: 'Hola',
      correctAnswer: 'Hola',
      explanation: 'Greeting',
      autoHint: undefined,
    }));

    const payload = buildCourseSaveMutablePayload(poisoned);
    expect(payload.tips).toBe(MAX_TIPS);
    expect(payload.diamonds).toBe(MAX_DIAMONDS);
    expect(payload.lastShiftNumber).toBeGreaterThanOrEqual(1);
    expect(payload.lastShiftNumber).toBeLessThanOrEqual(MAX_SHIFT_NUMBER);
    expect(payload.discoveredWordIds.length).toBeLessThanOrEqual(MAX_DISCOVERED_WORDS);
    expect(payload.wrongQuestions.length).toBeLessThanOrEqual(MAX_WRONG_QUESTIONS);
    expect('autoHint' in payload.wrongQuestions[0]).toBe(false);
    expect(clampString('x'.repeat(500), MAX_DISPLAY_NAME_LENGTH).length).toBe(MAX_DISPLAY_NAME_LENGTH);
  });

  it('keeps firebase-blueprint.json synchronized with firestore.rules keys', () => {
    for (const reqKey of BLUEPRINT.entities.UserProfile.required) {
      expect(RULES_TEXT).toContain(`'${reqKey}'`);
    }
    for (const reqKey of BLUEPRINT.entities.CourseSave.required) {
      expect(RULES_TEXT).toContain(`'${reqKey}'`);
    }
    expect(BLUEPRINT.firestore['/users/{userId}']).toBeDefined();
    expect(BLUEPRINT.firestore['/users/{userId}/courseSaves/{courseId}']).toBeDefined();
  });

  it('merges local and cloud progress losslessly on first sign-in', () => {
    const local = createFreshProgressState();
    local.starsByShift = { 1: 3, 2: 2 };
    local.tips = 450;
    local.discoveredWordIds = ['w_hola', 'w_cafe'];
    local.upgrades.espresso_pass = 3;

    const cloud = createFreshProgressState();
    cloud.starsByShift = { 1: 2, 3: 3 };
    cloud.tips = 300;
    cloud.diamonds = 55;
    cloud.discoveredWordIds = ['w_hola', 'w_agua'];
    cloud.upgrades.tip_jar = 4;

    const merged = mergeLocalAndCloudProgress(local, cloud);
    expect(merged.starsByShift[1]).toBe(3);
    expect(merged.starsByShift[2]).toBe(2);
    expect(merged.starsByShift[3]).toBe(3);
    expect(merged.tips).toBe(450);
    expect(merged.diamonds).toBe(55);
    expect(merged.upgrades.espresso_pass).toBe(3);
    expect(merged.upgrades.tip_jar).toBe(4);
    expect(merged.discoveredWordIds).toEqual(expect.arrayContaining(['w_hola', 'w_cafe', 'w_agua']));
  });
});
