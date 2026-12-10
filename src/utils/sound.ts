import { Howl, Howler } from 'howler';
import {
  AUDIO_PREFS_KEY,
  AudioPrefs,
  MENU_OST_TRACK,
  OST_TRACKS,
  OstTrackInfo,
  PRELOAD_CORE_SFX_KEYS,
  SFX_PATHS,
  SHIFT_OST_TRACKS,
  SfxKey,
  clampVolume,
} from './soundCatalog';
import { ToneOptions, WebAudioSynth } from './soundSynth';
import { AmbientLoopsController } from './soundLoops';
import { OstTrackManager } from './soundOstManager';

export type { OstTrackInfo };
export { MENU_OST_TRACK, SHIFT_OST_TRACKS, OST_TRACKS };

class SoundEngine {
  private sfxCache: Partial<Record<SfxKey, Howl>> = {};
  private activeEndChime: { key: SfxKey; id: number } | null = null;
  private endChimeTimeout: number | null = null;
  private lastNonZeroMusicVolume: number = 1;
  private lastNonZeroSfxVolume: number = 1;
  private readonly synth = new WebAudioSynth();
  private readonly loops: AmbientLoopsController;
  private readonly ost: OstTrackManager;

  public isMuted: boolean = false;
  public isMusicMuted: boolean = false;
  public isSfxMuted: boolean = false;
  public musicVolume: number = 1;
  public sfxVolume: number = 1;

  private readonly BGM_TARGET_VOL = 0.24;

  constructor() {
    this.ost = new OstTrackManager({
      getTargetMusicVolume: () => this.getTargetMusicVolume(),
      stopEndChimes: () => this.stopEndChimes(),
    });
    this.loops = new AmbientLoopsController({
      canPlaySfx: () => this.canPlaySfx(),
      getSfxVolume: () => this.sfxVolume,
      getSfx: (key) => this.getSfx(key),
      getCachedSfx: (key) => this.sfxCache[key],
      playSfx: (key, rate, volumeScale) => this.playSfx(key, rate, volumeScale),
      jitterRate: (base, spread) => this.jitterRate(base, spread),
      playTone: (freq, durationSec, options) => this.playTone(freq, durationSec, options),
      playFilteredNoise: (durationSec, filterHz, gain, delaySec) =>
        this.playFilteredNoise(durationSec, filterHz, gain, delaySec),
    });

    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
          this.isMuted = Boolean(parsed.isMuted);
          this.isMusicMuted = Boolean(parsed.isMusicMuted);
          this.isSfxMuted = Boolean(parsed.isSfxMuted);
          this.musicVolume = clampVolume(parsed.musicVolume, 1);
          this.sfxVolume = clampVolume(parsed.sfxVolume, 1);
          if (this.musicVolume > 0) this.lastNonZeroMusicVolume = this.musicVolume;
          else this.isMusicMuted = true;
          if (this.sfxVolume > 0) this.lastNonZeroSfxVolume = this.sfxVolume;
          else this.isSfxMuted = true;
          Howler.mute(this.isMuted);
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  private canPlaySfx(): boolean {
    return !this.isMuted && !this.isSfxMuted && this.sfxVolume > 0;
  }

  private savePrefs() {
    if (typeof window === 'undefined') return;
    try {
      const prefs: AudioPrefs = {
        isMuted: this.isMuted,
        isMusicMuted: this.isMusicMuted,
        isSfxMuted: this.isSfxMuted,
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
      };
      window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }

  public preloadCoreSfx() {
    if (typeof window === 'undefined') return;
    PRELOAD_CORE_SFX_KEYS.forEach((k) => this.getSfx(k));
  }

  private getSfx(key: SfxKey): Howl | null {
    if (typeof window === 'undefined') return null;
    if (!this.sfxCache[key]) {
      const spec = SFX_PATHS[key];
      this.sfxCache[key] = new Howl({
        src: [spec.src],
        volume: spec.volume,
        loop: Boolean(spec.loop),
        preload: true,
        ...(spec.sprite ? { sprite: spec.sprite } : {}),
      });
    }
    return this.sfxCache[key] || null;
  }

  private playSfx(
    key: SfxKey,
    rate: number = 1,
    volumeScale: number = 1,
    spriteName?: string
  ): number | null {
    if (!this.canPlaySfx()) return null;
    const howl = this.getSfx(key);
    if (!howl) return null;
    try {
      const id = spriteName ? howl.play(spriteName) : howl.play();
      howl.rate(rate, id);
      howl.volume(SFX_PATHS[key].volume * volumeScale * this.sfxVolume, id);
      return id;
    } catch {
      return null;
    }
  }

  private jitterRate(base: number = 1, spread: number = 0.08): number {
    return base + (Math.random() * 2 - 1) * spread;
  }

  private playTone(freq: number, durationSec: number, options?: ToneOptions) {
    this.synth.playTone(freq, durationSec, this.sfxVolume, this.canPlaySfx(), options);
  }

  private playFilteredNoise(
    durationSec: number,
    filterHz: number,
    gain: number = 0.12,
    delaySec: number = 0
  ) {
    this.synth.playFilteredNoise(durationSec, filterHz, this.sfxVolume, this.canPlaySfx(), gain, delaySec);
  }

  private getTargetMusicVolume(): number {
    if (this.isMuted || this.isMusicMuted || this.musicVolume <= 0) return 0;
    const base = this.BGM_TARGET_VOL * this.musicVolume;
    return this.ost.isMusicPaused ? base * 0.28 : base;
  }

  // Master / Music / SFX Controls
  public setMuted(muted: boolean) {
    this.isMuted = muted;
    Howler.mute(muted);
    this.loops.syncElectricLoopPlayback();
    this.savePrefs();
  }

  public setMusicMuted(muted: boolean) {
    this.isMusicMuted = muted;
    if (!muted && this.musicVolume <= 0) {
      this.musicVolume = this.lastNonZeroMusicVolume > 0 ? this.lastNonZeroMusicVolume : 0.7;
    }
    this.ost.syncActiveVolume();
    this.savePrefs();
  }

  public setMusicVolume(volume: number) {
    const clamped = clampVolume(volume, this.musicVolume);
    this.musicVolume = clamped;
    if (clamped > 0) {
      this.lastNonZeroMusicVolume = clamped;
      this.isMusicMuted = false;
    } else {
      this.isMusicMuted = true;
    }
    this.ost.syncActiveVolume();
    this.savePrefs();
  }

  private syncActiveEndChimeVolume() {
    if (!this.activeEndChime) return;
    const howl = this.sfxCache[this.activeEndChime.key];
    if (!howl) return;
    const vol =
      this.isSfxMuted || this.sfxVolume <= 0
        ? 0
        : SFX_PATHS[this.activeEndChime.key].volume * this.sfxVolume;
    howl.volume(vol, this.activeEndChime.id);
  }

  public setSfxMuted(muted: boolean) {
    this.isSfxMuted = muted;
    if (!muted && this.sfxVolume <= 0) {
      this.sfxVolume = this.lastNonZeroSfxVolume > 0 ? this.lastNonZeroSfxVolume : 0.7;
    }
    this.loops.syncElectricLoopPlayback();
    this.syncActiveEndChimeVolume();
    this.savePrefs();
  }

  public setSfxVolume(volume: number) {
    const clamped = clampVolume(volume, this.sfxVolume);
    this.sfxVolume = clamped;
    if (clamped > 0) {
      this.lastNonZeroSfxVolume = clamped;
      this.isSfxMuted = false;
    } else {
      this.isSfxMuted = true;
    }
    this.loops.syncElectricLoopPlayback();
    this.syncActiveEndChimeVolume();
    this.savePrefs();
  }

  // OST delegation
  public getCurrentOst() { return this.ost.getCurrentOst(); }
  public playRandomShiftOst() { return this.ost.playRandomShiftOst(); }
  public playShiftOstForLevel(level?: { levelNumber: number; type: string } | null) {
    return this.ost.playShiftOstForLevel(level);
  }
  public playMenuOst() { return this.ost.playMenuOst(); }
  public playOstTrack(trackId: OstTrackInfo['id']) { this.ost.playOstTrack(trackId); }
  public setMusicPaused(paused: boolean) { this.ost.setMusicPaused(paused); }
  public stopMusic(fadeMs: number = 500, stopChimes: boolean = true) { this.ost.stopMusic(fadeMs, stopChimes); }

  public stopEndChimes() {
    if (typeof window !== 'undefined' && this.endChimeTimeout !== null) {
      window.clearTimeout(this.endChimeTimeout);
      this.endChimeTimeout = null;
    }
    if (this.activeEndChime) {
      const howl = this.sfxCache[this.activeEndChime.key];
      if (howl) howl.stop(this.activeEndChime.id);
      this.activeEndChime = null;
    }
  }

  // Continuous Ambient Loops delegation
  public playCookingBurst() { this.loops.playCookingBurst(); }
  public setCookingLoopActive(active: boolean) { this.loops.setCookingLoopActive(active); }
  public setElectricOutageLoopActive(active: boolean) { this.loops.setElectricOutageLoopActive(active); }
  public setStylistDecorateLoopActive(active: boolean) { this.loops.setStylistDecorateLoopActive(active); }

  // Core Gameplay & UI SFX Cues
  public playRestaurantOpenBell() { this.playSfx('guestArrive', 0.96, 0.95); }
  public playGuestArrive() { this.playSfx('guestArrive', this.jitterRate(1.01, 0.03), 0.85); }
  public playMenuOpen() { this.playSfx('menuOpen', this.jitterRate(1.0, 0.05), 0.9); }
  public playMenuClose() { this.playSfx('menuClose', this.jitterRate(1.02, 0.05), 0.8); }
  public playTileTap() { this.playSfx('uiClick', this.jitterRate(1.08, 0.06), 0.85); }
  public playWordCapture() { this.playSfx('seasoning', this.jitterRate(1.1, 0.05), 0.8); }
  public playUiClick() { this.playSfx('uiClick', this.jitterRate(1.0, 0.04), 0.9); }
  public playUiNode() { this.playSfx('uiNode', this.jitterRate(1.0, 0.05), 1.0); }
  public playUiBack() { this.playSfx('uiBack', 1.0, 0.9); }
  public playTicketSpawn() { this.playSeatGuests(); }
  public playWrongPenalty() { this.playSfx('errorBuzz', 0.96, 1.0); }
  public playBacklogStrike() { this.playSfx('angryStrike', 0.92, 1.0); }
  public playKitchenReady() { this.playSfx('orderBell', 1.12, 0.65); }
  public playTrayPickup() { this.playSfx('platePut1', 1.18, 0.72); }
  public playCashTip() { this.playChaChing(); }
  public playPowerOutage() { this.playSfx('errorBuzz', 0.72, 0.75); }
  public playPackagingComplete() { this.playFilteredNoise(0.11, 1400, 0.08, 0); }
  public playReceiptTick() { this.playTone(940, 0.028, { type: 'triangle', gain: 0.045 }); }

  public playSeatGuests() {
    this.playSfx('seatPop', this.jitterRate(1.0, 0.06), 0.9);
    window.setTimeout(() => this.playSfx('menuOpen', this.jitterRate(1.08, 0.05), 0.55), 65);
  }

  public playTakeDishes() {
    const key: SfxKey = Math.random() < 0.5 ? 'dishTake1' : 'dishTake2';
    this.playSfx(key, this.jitterRate(1.02, 0.07), 1.0);
  }

  public playPutPlate() {
    const key: SfxKey = Math.random() < 0.5 ? 'platePut1' : 'platePut2';
    this.playSfx(key, this.jitterRate(1.0, 0.06), 0.95);
  }

  public playDrinkServe() {
    const key: SfxKey = Math.random() < 0.5 ? 'drinkClink1' : 'drinkClink2';
    this.playSfx(key, this.jitterRate(1.04, 0.06), 1.0);
  }

  public playOrderBell(combo: number = 1) {
    const bellRate = 0.96 + Math.min(Math.max(combo - 1, 0), 4) * 0.065;
    this.playCookingBurst();
    window.setTimeout(() => this.playPutPlate(), 90);
    window.setTimeout(() => this.playSfx('orderBell', bellRate, 1.0), 150);
  }

  public playCustomerPoof() {
    if (!this.canPlaySfx()) return;
    this.playFilteredNoise(0.24, 620, 0.22, 0);
    this.playFilteredNoise(0.18, 1280, 0.14, 0.015);
    this.playTone(235, 0.13, { type: 'sine', gain: 0.18, delaySec: 0, freqEnd: 68 });
    this.playTone(360, 0.07, { type: 'triangle', gain: 0.08, delaySec: 0.01, freqEnd: 140 });
  }

  public playShiftVictory() {
    this.stopEndChimes();
    this.stopMusic(650, false);
    this.playSfx('orderBell', 1.15, 0.78);
    if (typeof window !== 'undefined') {
      this.endChimeTimeout = window.setTimeout(() => {
        this.endChimeTimeout = null;
        const id = this.playSfx('victoryJazz', 1.0, 1.0, 'win');
        if (id !== null) this.activeEndChime = { key: 'victoryJazz', id };
      }, 120);
    }
  }

  public playShiftDefeat() {
    this.stopEndChimes();
    this.stopMusic(650, false);
    if (typeof window !== 'undefined') {
      this.endChimeTimeout = window.setTimeout(() => {
        this.endChimeTimeout = null;
        const id = this.playSfx('defeatJazz', 1.0, 1.0);
        if (id !== null) this.activeEndChime = { key: 'defeatJazz', id };
      }, 120);
    }
  }

  public playCameraSnap() {
    this.playSfx('uiNode', 1.45, 0.75);
    window.setTimeout(() => this.playSfx('seasoning', 1.32, 0.65), 85);
  }

  public playActionChain(chainCount: number) {
    if (chainCount <= 1) return;
    const rate = 1.0 + Math.min(chainCount - 1, 6) * 0.08;
    this.playSfx('uiNode', rate, 0.72);
  }

  public playPowerRestore() {
    this.playSfx('stoveIgnite', 1.15, 0.65);
    window.setTimeout(() => this.playSfx('orderBell', 1.28, 0.9), 85);
  }

  public playPodiumStart() {
    this.playSfx('uiNode', 1.12, 0.75);
    window.setTimeout(() => this.playSfx('orderBell', 0.94, 0.65), 75);
  }

  public playPodiumChime() {
    this.playSfx('orderBell', 1.06, 0.85);
    window.setTimeout(() => this.playSfx('seasoning', 1.18, 0.72), 75);
    window.setTimeout(() => this.playSfx('orderBell', 1.28, 0.82), 155);
  }

  public playDessertServe() {
    this.playSfx('platePut2', 1.16, 0.85);
    window.setTimeout(() => this.playSfx('seasoning', 1.28, 0.6), 65);
  }

  public playTapasServe() {
    this.playSfx('platePut1', 1.08, 0.88);
    window.setTimeout(() => this.playSfx('seasoning', 1.06, 0.65), 65);
  }

  public playVinylStart() {
    this.playSfx('stoveIgnite', 1.32, 0.45);
    window.setTimeout(() => this.playSfx('seatMatchBling', 0.94, 0.55), 80);
  }

  public playStylistStart() {
    this.playFilteredNoise(0.14, 1900, 0.095, 0);
    this.playSfx('platePut1', 1.18, 0.45);
    this.playTone(587.33, 0.075, { type: 'sine', gain: 0.075, delaySec: 0.03 });
    this.playTone(783.99, 0.1, { type: 'sine', gain: 0.08, delaySec: 0.085 });
  }

  public playStylistDecorateComplete() {
    this.playFilteredNoise(0.12, 1600, 0.08, 0);
    this.playSfx('seatMatchBling', 1.15, 0.48);
    this.playTone(523.25, 0.09, { type: 'triangle', gain: 0.08, delaySec: 0.02 });
    this.playTone(659.25, 0.1, { type: 'triangle', gain: 0.08, delaySec: 0.08 });
    this.playTone(783.99, 0.11, { type: 'sine', gain: 0.09, delaySec: 0.14 });
    this.playTone(1046.5, 0.18, { type: 'sine', gain: 0.095, delaySec: 0.21 });
  }

  public playStylistDecoratePoof() {
    this.playCustomerPoof();
    window.setTimeout(() => this.playSfx('seatMatchBling', 1.12, 0.58), 75);
    window.setTimeout(() => this.playSfx('orderBell', 1.34, 0.68), 150);
  }

  public playPhoneRing() {
    if (!this.canPlaySfx()) return;
    for (let burst = 0; burst < 2; burst++) {
      const baseDelay = burst * 0.34;
      for (let pulse = 0; pulse < 5; pulse++) {
        this.playTone(pulse % 2 === 0 ? 1318 : 1568, 0.055, {
          type: 'triangle',
          gain: 0.11,
          delaySec: baseDelay + pulse * 0.048,
        });
      }
    }
  }

  public playPhonePickup() {
    this.playSfx('uiClick', 1.18, 0.75);
    this.playTone(520, 0.06, { type: 'sine', gain: 0.12, delaySec: 0.02, freqEnd: 680 });
    this.playTone(784, 0.09, { type: 'triangle', gain: 0.1, delaySec: 0.08 });
  }

  public playPhoneHangup() {
    this.playSfx('angryStrike', 0.96, 0.9);
    this.playTone(440, 0.14, { type: 'sawtooth', gain: 0.09, delaySec: 0.02, freqEnd: 260 });
    this.playTone(260, 0.2, { type: 'sawtooth', gain: 0.08, delaySec: 0.17, freqEnd: 170 });
  }

  public playRingAnnoyance() {
    this.playTone(392, 0.09, { type: 'triangle', gain: 0.1, freqEnd: 311 });
    this.playTone(349, 0.11, { type: 'triangle', gain: 0.09, delaySec: 0.09, freqEnd: 261 });
  }

  public playPackagingWrap() {
    this.playSfx('platePut1', 1.08, 0.72);
    this.playFilteredNoise(0.16, 1850, 0.14, 0.04);
    this.playFilteredNoise(0.14, 2400, 0.11, 0.35);
    this.playTone(460, 0.07, { type: 'sine', gain: 0.11, delaySec: 0.65, freqEnd: 690 });
  }

  public playRevealAnswer() {
    this.playSfx('uiNode', 1.2, 0.75);
    this.playTone(659, 0.08, { type: 'sine', gain: 0.1, delaySec: 0.02 });
    this.playTone(987, 0.14, { type: 'sine', gain: 0.11, delaySec: 0.09 });
  }

  public playMenuDoneReading() {
    this.playFilteredNoise(0.11, 2250, 0.12, 0);
    this.playFilteredNoise(0.09, 3000, 0.085, 0.065);
    this.playSfx('menuClose', this.jitterRate(1.14, 0.04), 0.45);
  }

  public playChaChing() {
    if (!this.canPlaySfx()) return;
    const key: SfxKey = Math.random() < 0.5 ? 'cashierKaChing' : 'vintageCashDrawer';
    this.playSfx(key, this.jitterRate(1.0, 0.03), 1.0);
  }

  public playColorSeatMatch() {
    if (!this.canPlaySfx()) return;
    const coinPool: SfxKey[] = ['coinClink4', 'coinClink7', 'coinDrop'];
    const pickedCoin = coinPool[Math.floor(Math.random() * coinPool.length)];
    this.playSfx(pickedCoin, this.jitterRate(1.0, 0.04), 1.0);
    this.playSfx('seatMatchBling', 1.0, 1.0);
  }

  public playTipCoinClink(stepIndex: number = 0) {
    if (!this.canPlaySfx()) return;
    const key: SfxKey = stepIndex % 2 === 0 ? 'coinClink4' : 'coinClink7';
    const rate = 1.0 + Math.min(5, Math.max(0, stepIndex)) * 0.075;
    this.playSfx(key, this.jitterRate(rate, 0.02), 0.72);
  }

  public playTableWipe() {
    this.playFilteredNoise(0.15, 1180, 0.065, 0);
    this.playFilteredNoise(0.14, 1460, 0.055, 0.17);
  }

  public playPageTurn() {
    this.playFilteredNoise(0.12, 1900, 0.11, 0);
    this.playTone(165, 0.07, { type: 'sine', gain: 0.055, delaySec: 0.02, freqEnd: 95 });
  }

  public playStampSlam() {
    this.playTone(155, 0.12, { type: 'triangle', gain: 0.15, freqEnd: 58 });
    this.playFilteredNoise(0.06, 1300, 0.11, 0);
  }

  public playCatalogClip(key: SfxKey, rate = 1.0, volumeScale = 1.0) {
    this.playSfx(key, this.jitterRate(rate, 0.03), volumeScale);
  }

  public playEditorPop(pitchScale = 1.0) {
    this.playSfx('seatPop', this.jitterRate(pitchScale, 0.04), 0.78);
  }

  public playEditorPaint() {
    this.playSfx('seasoning', this.jitterRate(1.12, 0.06), 0.52);
  }

  public playEditorToss() {
    this.playSfx('uiBack', this.jitterRate(0.92, 0.05), 0.78);
    this.playFilteredNoise(0.14, 980, 0.09, 0.01);
  }
}

export const soundFX = new SoundEngine();
