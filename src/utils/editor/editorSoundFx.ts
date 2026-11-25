import { soundFX } from '../sound';
import type { SfxKey } from '../soundCatalog';

export type EditorFoleyMaterial = 'WOOD' | 'STONE' | 'SOFT' | 'METAL';

const PENTATONIC_RATIOS = [1.0, 1.122, 1.26, 1.414, 1.498, 1.682] as const;

let lastSnapTickMs = 0;
let brushStreakCount = 0;
let lastBrushStepMs = 0;

/**
 * Material-aware, pitch-scaled acoustic foley facade for the 3D Room Editor.
 * Routes 100% through `soundFX` + `soundCatalog.ts` (zero duplicate Howl caches,
 * zero default click placeholders).
 */
export const editorSoundFX = {
  /** Tactile placement thock/tap scaled by material family and object weight (`0.7` light .. `1.3` heavy). */
  playPlace(material: EditorFoleyMaterial, weight = 1.0) {
    const pitch = Math.max(0.74, Math.min(1.28, 1.08 - (weight - 0.85) * 0.42));
    if (material === 'WOOD') {
      const key: SfxKey = Math.random() < 0.5 ? 'cookChop1' : 'cookChop2';
      soundFX.playCatalogClip(key, pitch * 0.94, 0.72);
      soundFX.playCatalogClip('seatPop', pitch * 1.02, 0.42);
      return;
    }
    if (material === 'STONE') {
      const key: SfxKey = Math.random() < 0.5 ? 'platePut1' : 'platePut2';
      soundFX.playCatalogClip(key, pitch * 0.82, 0.76);
      return;
    }
    if (material === 'METAL') {
      const key: SfxKey = Math.random() < 0.5 ? 'drinkClink1' : 'drinkClink2';
      soundFX.playCatalogClip(key, pitch * 1.04, 0.58);
      soundFX.playCatalogClip('platePut2', pitch * 0.92, 0.35);
      return;
    }
    soundFX.playCatalogClip('menuClose', pitch * 0.96, 0.55);
    soundFX.playCatalogClip('seatPop', pitch * 0.9, 0.52);
  },

  /** Throttled tactile snap tick; `JOIN` plays a warm harmonic double-chime on wall miter or deck fusion. */
  playSnapTick(kind: 'GRID' | 'ALIGN' | 'JOIN') {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastSnapTickMs < 55) return;
    lastSnapTickMs = now;
    if (kind === 'JOIN') {
      soundFX.playCatalogClip('drinkClink1', 1.16, 0.42);
      soundFX.playCatalogClip('stylistFinish', 1.24, 0.32);
      return;
    }
    if (kind === 'ALIGN') {
      soundFX.playCatalogClip('platePut2', 1.32, 0.28);
      return;
    }
    soundFX.playCatalogClip('dishTake1', 1.38, 0.2);
  },

  /** Ascending pentatonic foley step for continuous floor sculpting and sweep-painting strokes. */
  playBrushStep(mode: 'ADD' | 'CARVE' | 'PAINT') {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastBrushStepMs > 650) {
      brushStreakCount = 0;
    }
    lastBrushStepMs = now;
    const ratio = PENTATONIC_RATIOS[brushStreakCount % PENTATONIC_RATIOS.length];
    brushStreakCount += 1;

    if (mode === 'PAINT') {
      soundFX.playCatalogClip('seasoning', 0.96 * ratio, 0.48);
      return;
    }
    if (mode === 'CARVE') {
      soundFX.playCatalogClip('dishTake2', 0.92 / Math.sqrt(ratio), 0.56);
      return;
    }
    soundFX.playCatalogClip('cookChop1', 0.88 * ratio, 0.58);
  },

  /** Distinct mechanical acoustic cue for Undo / Redo transitions. */
  playUndoRedo(isRedo: boolean) {
    if (isRedo) {
      soundFX.playCatalogClip('menuOpen', 1.14, 0.56);
      soundFX.playCatalogClip('platePut2', 1.22, 0.3);
    } else {
      soundFX.playCatalogClip('menuClose', 0.92, 0.56);
      soundFX.playCatalogClip('dishTake1', 0.88, 0.3);
    }
  },

  /** Tactile swoosh + thump when tossing an item off the floor. */
  playToss() {
    soundFX.playCatalogClip('menuClose', 0.84, 0.6);
    soundFX.playEditorToss();
  },
};
