import { useEffect, useState } from 'react';
import { flushAllPendingStorageWrites } from '../utils/storageWriteCoalescer';

export type CourseId = 'es' | 'de' | 'ja';

export interface CourseMeta {
  id: CourseId;
  label: string;
  nativeLabel: string;
  shortCode: string;
  ttsLocale: string;
  specialChars: readonly string[];
  scrambleJoiner: string;
  proficiencyLabel: string;
  inputHint: string;
}

export const COURSE_ORDER: readonly CourseId[] = ['es', 'de', 'ja'];

export const COURSE_METAS: Record<CourseId, CourseMeta> = {
  es: {
    id: 'es',
    label: 'Spanish',
    nativeLabel: 'Español',
    shortCode: 'ES',
    ttsLocale: 'es-ES',
    specialChars: ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'],
    scrambleJoiner: ' ',
    proficiencyLabel: 'CEFR A1–B2',
    inputHint: 'Type Spanish...',
  },
  de: {
    id: 'de',
    label: 'German',
    nativeLabel: 'Deutsch',
    shortCode: 'DE',
    ttsLocale: 'de-DE',
    specialChars: ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'],
    scrambleJoiner: ' ',
    proficiencyLabel: 'CEFR A1–B2',
    inputHint: 'Type German (ä/ö/ü/ß or ae/oe/ue/ss accepted)',
  },
  ja: {
    id: 'ja',
    label: 'Japanese',
    nativeLabel: '日本語',
    shortCode: 'JA',
    ttsLocale: 'ja-JP',
    specialChars: ['は', 'が', 'を', 'に', 'で', 'の', 'と', 'も', 'ー', '。'],
    scrambleJoiner: '',
    proficiencyLabel: 'JLPT N5–N2',
    inputHint: 'Romaji, Hiragana, Katakana, or Kanji accepted',
  },
};

const ACTIVE_COURSE_STORAGE_KEY = 'la_comanda_active_course_v1';

function readStoredCourse(): CourseId {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(ACTIVE_COURSE_STORAGE_KEY);
      if (raw === 'es' || raw === 'de' || raw === 'ja') return raw;
    }
  } catch {
    // Ignore storage errors in tests/sandbox
  }
  return 'es';
}

let activeCourse: CourseId = readStoredCourse();
const listeners = new Set<(courseId: CourseId) => void>();

export function getActiveCourseId(): CourseId {
  return activeCourse;
}

export function getActiveCourseMeta(): CourseMeta {
  return COURSE_METAS[activeCourse];
}

export function setActiveCourseId(next: CourseId): void {
  if (next === activeCourse) return;
  flushAllPendingStorageWrites();
  activeCourse = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ACTIVE_COURSE_STORAGE_KEY, next);
    }
  } catch {
    // Ignore storage errors
  }
  for (const fn of listeners) {
    fn(next);
  }
}

export function subscribeActiveCourse(fn: (courseId: CourseId) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useActiveCourse(): [CourseId, (next: CourseId) => void] {
  const [courseId, setCourseState] = useState<CourseId>(() => getActiveCourseId());
  useEffect(() => subscribeActiveCourse(setCourseState), []);
  return [courseId, setActiveCourseId];
}

// ── Japanese Romaji Hint Preference ───────────────────────────────────────────

const JA_ROMAJI_STORAGE_KEY = 'la_comanda_ja_show_romaji_v1';

function readStoredJaRomaji(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(JA_ROMAJI_STORAGE_KEY);
      if (raw === '0' || raw === 'false') return false;
      if (raw === '1' || raw === 'true') return true;
    }
  } catch {
    // Ignore storage errors
  }
  return true;
}

let showJaRomaji: boolean = readStoredJaRomaji();
const romajiListeners = new Set<(show: boolean) => void>();

export function getShowJaRomaji(): boolean {
  return showJaRomaji;
}

export function setShowJaRomaji(next: boolean): void {
  if (next === showJaRomaji) return;
  showJaRomaji = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(JA_ROMAJI_STORAGE_KEY, next ? '1' : '0');
    }
  } catch {
    // Ignore storage errors
  }
  for (const fn of romajiListeners) {
    fn(next);
  }
}

export function useShowJaRomaji(): [boolean, (next: boolean) => void] {
  const [show, setShow] = useState<boolean>(() => getShowJaRomaji());
  useEffect(() => {
    romajiListeners.add(setShow);
    return () => {
      romajiListeners.delete(setShow);
    };
  }, []);
  return [show, setShowJaRomaji];
}
