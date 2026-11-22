import { Howl } from 'howler';
import { soundFX } from './sound';

type FeedbackClipKey =
  | 'grab'
  | 'rotate'
  | 'hoverMatch'
  | 'hoverMatchAlt'
  | 'wrongTable'
  | 'wrongBump'
  | 'cleanSparkle';

const FEEDBACK_CLIPS: Record<FeedbackClipKey, { src: string; baseVol: number }> = {
  grab: { src: './audio/sfx/seat_pop.ogg', baseVol: 0.46 },
  rotate: { src: './audio/sfx/ui_click.ogg', baseVol: 0.36 },
  hoverMatch: {
    src: './assets/aistudio/u_o8xh7gwsrj-correct_answer_toy_bi-bling-476370_0de91cf7.mp3',
    baseVol: 0.24,
  },
  hoverMatchAlt: {
    src: './assets/aistudio/alexzavesa-clinking-coins-4-468430_1d656123.mp3',
    baseVol: 0.2,
  },
  wrongTable: { src: './audio/sfx/error_buzz.ogg', baseVol: 0.42 },
  wrongBump: { src: './audio/sfx/ui_back.ogg', baseVol: 0.38 },
  cleanSparkle: {
    src: './assets/aistudio/u_o8xh7gwsrj-correct_answer_toy_bi-bling-476370_0de91cf7.mp3',
    baseVol: 0.34,
  },
};

const clipCache: Partial<Record<FeedbackClipKey, Howl>> = {};
let lastRotateAt = 0;
let lastHoverMatchAt = 0;

function getClip(key: FeedbackClipKey): Howl | null {
  if (typeof window === 'undefined') return null;
  if (!clipCache[key]) {
    const cfg = FEEDBACK_CLIPS[key];
    clipCache[key] = new Howl({
      src: [cfg.src],
      volume: cfg.baseVol,
      preload: true,
    });
  }
  return clipCache[key] ?? null;
}

function playFeedbackClip(key: FeedbackClipKey, rate = 1.0, volScale = 1.0) {
  if (soundFX.isMuted || soundFX.isSfxMuted || soundFX.sfxVolume <= 0) return;
  const clip = getClip(key);
  if (!clip) return;
  const cfg = FEEDBACK_CLIPS[key];
  const id = clip.play();
  clip.rate(rate, id);
  clip.volume(Math.min(1, cfg.baseVol * volScale * soundFX.sfxVolume), id);
}

/** Tactile lift pop when grabbing a waiting party */
export function playPartyGrabSfx() {
  const jitter = 1.18 + (Math.random() * 0.08 - 0.04);
  playFeedbackClip('grab', jitter, 0.92);
}

/** Subtle crisp tick when rotating/cycling party chairs during drag */
export function playSeatRotateSfx() {
  const now = performance.now();
  if (now - lastRotateAt < 65) return;
  lastRotateAt = now;
  const jitter = 1.32 + (Math.random() * 0.1 - 0.05);
  playFeedbackClip('rotate', jitter, 0.88);
}

/** Soft bright micro-chime when hovering a party onto a color-matched chair */
export function playHoverSeatMatchSfx(matchCount: number) {
  const now = performance.now();
  if (now - lastHoverMatchAt < 110) return;
  lastHoverMatchAt = now;
  const rate = 1.18 + Math.min(Math.max(matchCount - 1, 0), 3) * 0.08;
  playFeedbackClip('hoverMatch', rate, 0.85);
}

/** Gentle invalid-drop feedback when dropping a party onto a wrong/occupied/too-small table */
export function playWrongTableDropSfx() {
  playFeedbackClip('wrongTable', 0.86, 0.9);
  playFeedbackClip('wrongBump', 0.84, 0.82);
}

/** Fresh sparkling chime when a dirty table finishes being cleaned */
export function playCleanTableSparkleSfx() {
  playFeedbackClip('cleanSparkle', 1.28, 0.9);
}
