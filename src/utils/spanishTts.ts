// Web Speech API Spanish Text-to-Speech helper (used strictly inside the Almanac UI)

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

function pickBestSpanishVoice(): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (voices.length === 0) return null;

  const esVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
  if (esVoices.length === 0) return null;

  const preferred =
    esVoices.find((v) => v.lang.toLowerCase() === 'es-es' && v.localService) ||
    esVoices.find((v) => v.lang.toLowerCase() === 'es-mx' && v.localService) ||
    esVoices.find((v) => v.lang.toLowerCase() === 'es-es') ||
    esVoices.find((v) => v.lang.toLowerCase() === 'es-mx') ||
    esVoices[0];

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
    const voice = pickBestSpanishVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'es-ES';
    }
    utterance.rate = Math.max(0.6, Math.min(1.2, rate));
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
