// Web Speech API multi-language Text-to-Speech helper (ES / DE / JA)
import { getActiveCourseMeta } from '../courses/activeCourse';

let cachedVoices: SpeechSynthesisVoice[] = [];

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      cachedVoices = voices;
    }
  } catch {
    // Ignore restricted environments
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
  } catch {
    // Ignore listener errors in restricted WebViews
  }
}

export function isSpanishTtsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function pickBestVoiceForLocale(locale: string): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (voices.length === 0) return null;

  const langPrefix = locale.toLowerCase().split('-')[0];
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  if (matching.length === 0) return null;

  const exact = locale.toLowerCase();
  const preferred =
    matching.find((v) => v.lang.toLowerCase() === exact && v.localService) ||
    (langPrefix === 'es'
      ? matching.find((v) => v.lang.toLowerCase() === 'es-mx' && v.localService)
      : undefined) ||
    matching.find((v) => v.lang.toLowerCase() === exact) ||
    matching.find((v) => v.localService) ||
    matching[0];

  return preferred || null;
}

export function stopSpanishSpeech(): void {
  if (!isSpanishTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors
  }
}

export function speakSpanish(text: string, rate = 0.92): boolean {
  const cleaned = text.replace(/___+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned || !isSpanishTtsSupported()) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleaned);
    const locale = getActiveCourseMeta().ttsLocale;
    const voice = pickBestVoiceForLocale(locale);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = locale;
    }
    utterance.rate = Math.max(0.6, Math.min(1.2, rate));
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
