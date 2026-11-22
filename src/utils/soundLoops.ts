import { Howl } from 'howler';
import { COOKING_VARIATION_KEYS, SFX_PATHS, SfxKey } from './soundCatalog';
import { ToneOptions } from './soundSynth';

export interface AmbientLoopsHost {
  canPlaySfx: () => boolean;
  getSfxVolume: () => number;
  getSfx: (key: SfxKey) => Howl | null;
  getCachedSfx: (key: SfxKey) => Howl | undefined;
  playSfx: (key: SfxKey, rate?: number, volumeScale?: number) => number | null;
  jitterRate: (base?: number, spread?: number) => number;
  playTone: (freq: number, durationSec: number, options?: ToneOptions) => void;
  playFilteredNoise: (durationSec: number, filterHz: number, gain?: number, delaySec?: number) => void;
}

/**
 * Coordinates continuous ambient gameplay SFX loops:
 * - Chef cooking variations (fry/boil/chop)
 * - Electrical outage arc buzz
 * - Bistro Stylist table-dressing cadence
 */
export class AmbientLoopsController {
  private activeCookingLoopClip: { key: SfxKey; id: number } | null = null;
  private lastCookingKey: SfxKey | null = null;
  private cookingLoopActive: boolean = false;
  private cookingLoopIntervalId: number | null = null;

  private electricLoopActive: boolean = false;
  private activeElectricLoopId: number | null = null;

  private stylistDecorateLoopActive: boolean = false;
  private stylistDecorateLoopIntervalId: number | null = null;
  private stylistDecorateStep: number = 0;

  constructor(private readonly host: AmbientLoopsHost) {}

  public pickNextCookingKey(): SfxKey {
    const pool = COOKING_VARIATION_KEYS.filter((k) => k !== this.lastCookingKey);
    const picked = pool[Math.floor(Math.random() * pool.length)] || 'cookFry1';
    this.lastCookingKey = picked;
    return picked;
  }

  public playCookingBurst() {
    if (!this.host.canPlaySfx()) return;
    const key = this.pickNextCookingKey();
    const id = this.host.playSfx(key, this.host.jitterRate(1.0, 0.05), 0.85);
    if (id !== null) {
      this.activeCookingLoopClip = { key, id };
    }
  }

  private stopActiveCookingClip() {
    if (!this.activeCookingLoopClip) return;
    const { key, id } = this.activeCookingLoopClip;
    this.activeCookingLoopClip = null;
    const howl = this.host.getCachedSfx(key);
    if (!howl) return;
    const currentVol = Number(howl.volume(id) ?? 0);
    if (currentVol > 0.005) {
      howl.fade(currentVol, 0, 220, id);
      window.setTimeout(() => {
        howl.stop(id);
      }, 240);
    } else {
      howl.stop(id);
    }
  }

  public setCookingLoopActive(active: boolean) {
    if (typeof window === 'undefined') return;
    if (this.cookingLoopActive === active) return;
    this.cookingLoopActive = active;
    if (this.cookingLoopIntervalId !== null) {
      window.clearInterval(this.cookingLoopIntervalId);
      this.cookingLoopIntervalId = null;
    }
    if (!active) {
      this.stopActiveCookingClip();
      return;
    }

    const triggerCookingVariation = () => {
      if (!this.cookingLoopActive || !this.host.canPlaySfx()) return;
      const key = this.pickNextCookingKey();
      const id = this.host.playSfx(key, this.host.jitterRate(1.0, 0.05), 0.82);
      if (id !== null) {
        this.activeCookingLoopClip = { key, id };
      }
    };
    triggerCookingVariation();
    this.cookingLoopIntervalId = window.setInterval(triggerCookingVariation, 1850);
  }

  public syncElectricLoopPlayback() {
    const howl = this.host.getCachedSfx('electricLoop');
    const shouldPlay = this.electricLoopActive && this.host.canPlaySfx();

    if (!shouldPlay) {
      if (howl && this.activeElectricLoopId !== null) {
        howl.stop(this.activeElectricLoopId);
        this.activeElectricLoopId = null;
      }
      return;
    }

    const targetHowl = this.host.getSfx('electricLoop');
    if (!targetHowl) return;
    const targetVol = SFX_PATHS.electricLoop.volume * this.host.getSfxVolume();

    if (this.activeElectricLoopId === null || !targetHowl.playing(this.activeElectricLoopId)) {
      const id = targetHowl.play();
      targetHowl.loop(true, id);
      targetHowl.volume(targetVol, id);
      this.activeElectricLoopId = id;
    } else {
      targetHowl.volume(targetVol, this.activeElectricLoopId);
    }
  }

  public setElectricOutageLoopActive(active: boolean) {
    if (typeof window === 'undefined') return;
    if (this.electricLoopActive === active) return;
    this.electricLoopActive = active;
    this.syncElectricLoopPlayback();
  }

  public setStylistDecorateLoopActive(active: boolean) {
    if (typeof window === 'undefined') return;
    if (this.stylistDecorateLoopActive === active) return;
    this.stylistDecorateLoopActive = active;
    if (this.stylistDecorateLoopIntervalId !== null) {
      window.clearInterval(this.stylistDecorateLoopIntervalId);
      this.stylistDecorateLoopIntervalId = null;
    }
    if (!active) {
      this.stylistDecorateStep = 0;
      return;
    }

    const triggerDecorateBeat = () => {
      if (!this.stylistDecorateLoopActive || !this.host.canPlaySfx()) return;
      const step = this.stylistDecorateStep % 4;
      this.stylistDecorateStep += 1;

      if (step === 0) {
        this.host.playFilteredNoise(0.14, 1780, 0.082, 0);
        this.host.playSfx('platePut1', this.host.jitterRate(1.14, 0.06), 0.34);
      } else if (step === 1) {
        this.host.playFilteredNoise(0.09, 2750, 0.055, 0.03);
        this.host.playSfx('drinkClink1', this.host.jitterRate(1.18, 0.07), 0.24);
      } else if (step === 2) {
        this.host.playFilteredNoise(0.12, 2120, 0.072, 0);
        this.host.playSfx('seasoning', this.host.jitterRate(1.12, 0.07), 0.34);
        this.host.playTone(740, 0.07, { type: 'sine', gain: 0.042, delaySec: 0.06 });
      } else {
        this.host.playSfx('drinkClink2', this.host.jitterRate(1.22, 0.07), 0.24);
        this.host.playSfx('platePut2', this.host.jitterRate(1.18, 0.06), 0.28);
      }
    };

    triggerDecorateBeat();
    this.stylistDecorateLoopIntervalId = window.setInterval(triggerDecorateBeat, 440);
  }
}
