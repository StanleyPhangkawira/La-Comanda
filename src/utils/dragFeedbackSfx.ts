import { soundFX } from './sound';

let lastRotateAt = 0;
let lastHoverMatchAt = 0;

/** Tactile lift pop when grabbing a waiting party */
export function playPartyGrabSfx() {
  const jitter = 1.18 + (Math.random() * 0.08 - 0.04);
  soundFX.playCatalogClip('seatPop', jitter, 0.85);
}

/** Subtle crisp tick when rotating/cycling party chairs during drag */
export function playSeatRotateSfx() {
  const now = performance.now();
  if (now - lastRotateAt < 65) return;
  lastRotateAt = now;
  const jitter = 1.32 + (Math.random() * 0.1 - 0.05);
  soundFX.playCatalogClip('uiClick', jitter, 0.85);
}

/** Soft bright micro-chime when hovering a party onto a color-matched chair */
export function playHoverSeatMatchSfx(matchCount: number) {
  const now = performance.now();
  if (now - lastHoverMatchAt < 110) return;
  lastHoverMatchAt = now;
  const rate = 1.18 + Math.min(Math.max(matchCount - 1, 0), 3) * 0.08;
  soundFX.playCatalogClip('seatMatchBling', rate, 0.72);
}

/** Gentle invalid-drop feedback when dropping a party onto a wrong/occupied/too-small table */
export function playWrongTableDropSfx() {
  soundFX.playCatalogClip('errorBuzz', 0.86, 0.82);
  soundFX.playCatalogClip('uiBack', 0.84, 0.82);
}

/** Fresh sparkling chime when a dirty table finishes being cleaned */
export function playCleanTableSparkleSfx() {
  soundFX.playCatalogClip('seatMatchBling', 1.28, 0.92);
}
