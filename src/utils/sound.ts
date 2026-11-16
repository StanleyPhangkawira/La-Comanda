import { Howl, Howler } from 'howler';

export interface OstTrackInfo {
  id: 'bossa_town' | 'relaxing_jazz' | 'upbeat_swing';
  title: string;
  composer: string;
  src: string;
}

export const OST_TRACKS: OstTrackInfo[] = [
  {
    id: 'bossa_town',
    title: 'Bossa Town',
    composer: 'CC0 Acoustic Lounge',
    src: './audio/ost/bossa_town.mp3',
  },
  {
    id: 'relaxing_jazz',
    title: 'Relaxing Jazz',
    composer: 'AtlasAudio',
    src: './audio/ost/atlasaudio-relaxing-jazz-621593.mp3',
  },
  {
    id: 'upbeat_swing',
    title: 'Upbeat Swing',
    composer: 'AtlasAudio',
    src: './audio/ost/atlasaudio-upbeat-swing-625742.mp3',
  },
];

type SfxKey =
  | 'platePut1'
  | 'platePut2'
  | 'dishTake1'
  | 'dishTake2'
  | 'drinkClink1'
  | 'drinkClink2'
  | 'menuOpen'
  | 'menuClose'
  | 'guestArrive'
  | 'seatPop'
  | 'stoveIgnite'
  | 'cookSizzle'
  | 'orderBell'
  | 'seasoning'
  | 'uiClick'
  | 'uiNode'
  | 'uiBack'
  | 'shiftVictory'
  | 'victoryJazz'
  | 'defeatJazz'
  | 'errorBuzz'
  | 'angryStrike';

const SFX_PATHS: Record<
  SfxKey,
  { src: string; volume: number; sprite?: Record<string, [number, number]> }
> = {
  platePut1: { src: './audio/sfx/plate_put_1.ogg', volume: 0.55 },
  platePut2: { src: './audio/sfx/plate_put_2.ogg', volume: 0.55 },
  dishTake1: { src: './audio/sfx/dish_take_1.ogg', volume: 0.6 },
  dishTake2: { src: './audio/sfx/dish_take_2.ogg', volume: 0.6 },
  drinkClink1: { src: './audio/sfx/drink_clink_1.ogg', volume: 0.55 },
  drinkClink2: { src: './audio/sfx/drink_clink_2.ogg', volume: 0.55 },
  menuOpen: { src: './audio/sfx/menu_open.ogg', volume: 0.5 },
  menuClose: { src: './audio/sfx/menu_close.ogg', volume: 0.45 },
  guestArrive: { src: './audio/sfx/guest_arrive.ogg', volume: 0.35 },
  seatPop: { src: './audio/sfx/seat_pop.ogg', volume: 0.5 },
  stoveIgnite: { src: './audio/sfx/stove_ignite.ogg', volume: 0.45 },
  cookSizzle: { src: './audio/sfx/cook_sizzle.ogg', volume: 0.28 },
  orderBell: { src: './audio/sfx/order_bell.ogg', volume: 0.55 },
  seasoning: { src: './audio/sfx/seasoning_shake.ogg', volume: 0.35 },
  uiClick: { src: './audio/sfx/ui_click.ogg', volume: 0.38 },
  uiNode: { src: './audio/sfx/ui_node.ogg', volume: 0.45 },
  uiBack: { src: './audio/sfx/ui_back.ogg', volume: 0.38 },
  shiftVictory: { src: './audio/sfx/shift_victory.ogg', volume: 0.65 },
  victoryJazz: {
    src: './assets/aistudio/hitslab-jazz-restaurant-cafe-626446_8a4ba936.mp3',
    volume: 0.72,
    sprite: { win: [21000, 8180] },
  },
  defeatJazz: {
    src: './assets/aistudio/freesound_community-short-jazz-solo-79737_8d75e997.mp3',
    volume: 0.72,
  },
  errorBuzz: { src: './audio/sfx/error_buzz.ogg', volume: 0.48 },
  angryStrike: { src: './audio/sfx/angry_strike.ogg', volume: 0.55 },
};

const AUDIO_PREFS_KEY = 'la_comanda_audio_prefs_v1';

interface AudioPrefs {
  isMuted: boolean;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
}

function clampVolume(value: unknown, fallback: number = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

class SoundEngine {
  private sfxCache: Partial<Record<SfxKey, Howl>> = {};
  private ostCache: Partial<Record<OstTrackInfo['id'], Howl>> = {};
  private activeOstId: OstTrackInfo['id'] | null = null;
  private lastOstId: OstTrackInfo['id'] | null = null;
  private activeSizzleId: number | null = null;
  private activeEndChime: { key: SfxKey; id: number } | null = null;
  private endChimeTimeout: number | null = null;
  private isMusicPaused: boolean = false;
  private lastNonZeroMusicVolume: number = 1;
  private lastNonZeroSfxVolume: number = 1;

  public isMuted: boolean = false;
  public isMusicMuted: boolean = false;
  public isSfxMuted: boolean = false;
  public musicVolume: number = 1;
  public sfxVolume: number = 1;

  private readonly BGM_TARGET_VOL = 0.24;

  constructor() {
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
    const keys: SfxKey[] = [
      'uiClick',
      'uiNode',
      'uiBack',
      'seatPop',
      'platePut1',
      'platePut2',
      'dishTake1',
      'dishTake2',
      'orderBell',
      'cookSizzle',
      'menuOpen',
      'menuClose',
      'victoryJazz',
      'defeatJazz',
    ];
    keys.forEach((k) => this.getSfx(k));
  }

  private getSfx(key: SfxKey): Howl | null {
    if (typeof window === 'undefined') return null;
    if (!this.sfxCache[key]) {
      const spec = SFX_PATHS[key];
      this.sfxCache[key] = new Howl({
        src: [spec.src],
        volume: spec.volume,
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
    if (this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return null;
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

  private getTargetMusicVolume(): number {
    if (this.isMuted || this.isMusicMuted || this.musicVolume <= 0) return 0;
    const base = this.BGM_TARGET_VOL * this.musicVolume;
    return this.isMusicPaused ? base * 0.28 : base;
  }

  // ============================================================================
  // MASTER / MUSIC / SFX MUTE & VOLUME CONTROLS
  // ============================================================================

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    Howler.mute(muted);
    this.savePrefs();
  }

  public setMusicMuted(muted: boolean) {
    this.isMusicMuted = muted;
    if (!muted && this.musicVolume <= 0) {
      this.musicVolume = this.lastNonZeroMusicVolume > 0 ? this.lastNonZeroMusicVolume : 0.7;
    }
    if (this.activeOstId) {
      const howl = this.ostCache[this.activeOstId];
      if (howl) {
        howl.volume(this.getTargetMusicVolume());
      }
    }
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
    if (this.activeOstId) {
      const howl = this.ostCache[this.activeOstId];
      if (howl) {
        howl.volume(this.getTargetMusicVolume());
      }
    }
    this.savePrefs();
  }

  private syncActiveEndChimeVolume() {
    if (!this.activeEndChime) return;
    const howl = this.sfxCache[this.activeEndChime.key];
    if (!howl) return;
    const vol = this.isSfxMuted || this.sfxVolume <= 0 ? 0 : SFX_PATHS[this.activeEndChime.key].volume * this.sfxVolume;
    howl.volume(vol, this.activeEndChime.id);
  }

  public setSfxMuted(muted: boolean) {
    this.isSfxMuted = muted;
    if (!muted && this.sfxVolume <= 0) {
      this.sfxVolume = this.lastNonZeroSfxVolume > 0 ? this.lastNonZeroSfxVolume : 0.7;
    }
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
    this.syncActiveEndChimeVolume();
    this.savePrefs();
  }

  // ============================================================================
  // BACKGROUND MUSIC (3 NON-AI CC0 OST TRACKS, RANDOM PER SHIFT)
  // ============================================================================

  public getCurrentOst(): OstTrackInfo | null {
    if (!this.activeOstId) return null;
    return OST_TRACKS.find((t) => t.id === this.activeOstId) || null;
  }

  public playRandomShiftOst(): OstTrackInfo {
    const candidates = OST_TRACKS.filter((t) => t.id !== this.lastOstId);
    const pool = candidates.length > 0 ? candidates : OST_TRACKS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    this.playOstTrack(picked.id);
    return picked;
  }

  public stopEndChimes() {
    if (typeof window !== 'undefined' && this.endChimeTimeout !== null) {
      window.clearTimeout(this.endChimeTimeout);
      this.endChimeTimeout = null;
    }
    if (this.activeEndChime) {
      const howl = this.sfxCache[this.activeEndChime.key];
      if (howl) {
        howl.stop(this.activeEndChime.id);
      }
      this.activeEndChime = null;
    }
  }

  public playOstTrack(trackId: OstTrackInfo['id']) {
    if (typeof window === 'undefined') return;
    this.stopEndChimes();
    const track = OST_TRACKS.find((t) => t.id === trackId) || OST_TRACKS[0];

    // Fade out previous track cleanly if another is playing
    if (this.activeOstId && this.activeOstId !== track.id) {
      const prev = this.ostCache[this.activeOstId];
      if (prev) {
        prev.fade(prev.volume(), 0, 450);
        window.setTimeout(() => {
          if (this.activeOstId !== trackId) {
            prev.stop();
          }
        }, 470);
      }
    }

    if (!this.ostCache[track.id]) {
      this.ostCache[track.id] = new Howl({
        src: [track.src],
        loop: true,
        volume: 0,
        html5: false,
      });
    }

    const nextHowl = this.ostCache[track.id]!;
    this.activeOstId = track.id;
    this.lastOstId = track.id;

    const targetVol = this.getTargetMusicVolume();
    if (!nextHowl.playing()) {
      nextHowl.volume(0);
      nextHowl.play();
    }
    nextHowl.fade(nextHowl.volume(), targetVol, 800);
  }

  public setMusicPaused(paused: boolean) {
    this.isMusicPaused = paused;
    if (!this.activeOstId) return;
    const howl = this.ostCache[this.activeOstId];
    if (!howl) return;
    howl.fade(howl.volume(), this.getTargetMusicVolume(), paused ? 250 : 350);
  }

  public stopMusic(fadeMs: number = 500) {
    this.stopEndChimes();
    if (!this.activeOstId) return;
    const idToStop = this.activeOstId;
    const howl = this.ostCache[idToStop];
    this.activeOstId = null;
    if (!howl) return;
    howl.fade(howl.volume(), 0, fadeMs);
    window.setTimeout(() => {
      if (this.activeOstId !== idToStop) {
        howl.stop();
      }
    }, fadeMs + 30);
  }

  // ============================================================================
  // IMMERSIVE CAFE & KITCHEN SOUND EFFECTS
  // ============================================================================

  /** New guest party walks through the café entrance */
  public playGuestArrive() {
    this.playSfx('guestArrive', this.jitterRate(1.04, 0.06), 0.85);
  }

  /** Seating guests at a table + setting down menus/placemats */
  public playSeatGuests() {
    this.playSfx('seatPop', this.jitterRate(1.0, 0.06), 0.9);
    window.setTimeout(() => {
      this.playSfx('menuOpen', this.jitterRate(1.08, 0.05), 0.55);
    }, 65);
  }

  /** Opening a customer's Menu Book order */
  public playMenuOpen() {
    this.playSfx('menuOpen', this.jitterRate(1.0, 0.05), 0.9);
  }

  /** Closing the Menu Book */
  public playMenuClose() {
    this.playSfx('menuClose', this.jitterRate(1.02, 0.05), 0.8);
  }

  /** Clicking a dirty table & clearing stacked ceramic dishes */
  public playTakeDishes() {
    const key: SfxKey = Math.random() < 0.5 ? 'dishTake1' : 'dishTake2';
    this.playSfx(key, this.jitterRate(1.02, 0.07), 1.0);
  }

  /** Putting a fresh cooked dish plate onto a customer's table */
  public playPutPlate() {
    const key: SfxKey = Math.random() < 0.5 ? 'platePut1' : 'platePut2';
    this.playSfx(key, this.jitterRate(1.0, 0.06), 0.95);
  }

  /** Brief pan sizzle + stove ignition sound while cooking / plating */
  public playCookingBurst() {
    if (this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return;
    const sizzleHowl = this.getSfx('cookSizzle');
    if (sizzleHowl) {
      if (this.activeSizzleId !== null) {
        sizzleHowl.stop(this.activeSizzleId);
      }
      this.activeSizzleId = this.playSfx('cookSizzle', this.jitterRate(1.0, 0.05), 0.9);
    }
    this.playSfx('stoveIgnite', this.jitterRate(1.05, 0.05), 0.55);
  }

  /** Serving a chilled beverage from the vending machine */
  public playDrinkServe() {
    const key: SfxKey = Math.random() < 0.5 ? 'drinkClink1' : 'drinkClink2';
    this.playSfx(key, this.jitterRate(1.04, 0.06), 1.0);
  }

  /** Tapping a scramble word tile or seasoning garnish */
  public playTileTap() {
    this.playSfx('uiClick', this.jitterRate(1.08, 0.06), 0.85);
  }

  /** Collecting a new Spanish word into the Almanac */
  public playWordCapture() {
    this.playSfx('seasoning', this.jitterRate(1.1, 0.05), 0.8);
  }

  /** Tactile UI clicks & level-map node selection */
  public playUiClick() {
    this.playSfx('uiClick', this.jitterRate(1.0, 0.04), 0.9);
  }

  public playUiNode() {
    this.playSfx('uiNode', this.jitterRate(1.0, 0.05), 1.0);
  }

  public playUiBack() {
    this.playSfx('uiBack', 1.0, 0.9);
  }

  // Backward-compatible & core gameplay cues
  public playTicketSpawn() {
    this.playSeatGuests();
  }

  /** Order completed: stove sizzle + plate placed + service bell with combo pitch */
  public playOrderBell(combo: number = 1) {
    const bellRate = 0.96 + Math.min(Math.max(combo - 1, 0), 4) * 0.065;
    this.playCookingBurst();
    window.setTimeout(() => {
      this.playPutPlate();
    }, 90);
    window.setTimeout(() => {
      this.playSfx('orderBell', bellRate, 1.0);
    }, 150);
  }

  public playWrongPenalty() {
    this.playSfx('errorBuzz', 0.96, 1.0);
  }

  public playBacklogStrike() {
    this.playSfx('angryStrike', 0.92, 1.0);
  }

  public playShiftVictory() {
    this.stopEndChimes();
    this.setMusicPaused(true);
    this.playSfx('orderBell', 1.15, 0.85);
    if (typeof window !== 'undefined') {
      this.endChimeTimeout = window.setTimeout(() => {
        this.endChimeTimeout = null;
        const id = this.playSfx('victoryJazz', 1.0, 1.0, 'win');
        if (id !== null) {
          this.activeEndChime = { key: 'victoryJazz', id };
        }
      }, 120);
    }
  }

  public playShiftDefeat() {
    this.stopEndChimes();
    this.setMusicPaused(true);
    if (typeof window !== 'undefined') {
      this.endChimeTimeout = window.setTimeout(() => {
        this.endChimeTimeout = null;
        const id = this.playSfx('defeatJazz', 1.0, 1.0);
        if (id !== null) {
          this.activeEndChime = { key: 'defeatJazz', id };
        }
      }, 120);
    }
  }

  /** Chef finishes plating on the pass counter */
  public playKitchenReady() {
    this.playSfx('orderBell', 1.12, 0.65);
  }

  /** Server picks up plated dish tray from Kitchen Pass */
  public playTrayPickup() {
    this.playSfx('platePut1', 1.18, 0.72);
  }

  /** 1-second Tourist photo camera shutter cue */
  public playCameraSnap() {
    this.playSfx('uiNode', 1.45, 0.75);
    window.setTimeout(() => {
      this.playSfx('seasoning', 1.32, 0.65);
    }, 85);
  }

  /** Escalating chime for consecutive Seat/Order/Serve/Bus action chains */
  public playActionChain(chainCount: number) {
    if (chainCount <= 1) return;
    const rate = 1.0 + Math.min(chainCount - 1, 6) * 0.08;
    this.playSfx('uiNode', rate, 0.72);
  }

  /** Tip / Shop upgrade chime */
  public playCashTip() {
    this.playSfx('seasoning', 1.24, 0.85);
    window.setTimeout(() => {
      this.playSfx('orderBell', 1.25, 0.5);
    }, 70);
  }

  /** Electricity outage spark cue */
  public playPowerOutage() {
    this.playSfx('errorBuzz', 0.72, 0.9);
    this.playFilteredNoise(0.22, 3200, 0.16, 0);
    this.playTone(220, 0.34, { type: 'sawtooth', gain: 0.11, delaySec: 0.02, freqEnd: 58 });
    window.setTimeout(() => {
      this.playSfx('angryStrike', 0.85, 0.65);
    }, 90);
  }

  /** Electricity restored chime */
  public playPowerRestore() {
    this.playSfx('stoveIgnite', 1.15, 0.65);
    window.setTimeout(() => {
      this.playSfx('orderBell', 1.28, 0.9);
    }, 85);
  }

  /** Podium start cue when server begins hosting line */
  public playPodiumStart() {
    this.playSfx('uiNode', 1.12, 0.75);
    window.setTimeout(() => {
      this.playSfx('orderBell', 0.94, 0.65);
    }, 75);
  }

  /** Podium host bell & heart boost chime */
  public playPodiumChime() {
    this.playSfx('orderBell', 1.06, 0.85);
    window.setTimeout(() => {
      this.playSfx('seasoning', 1.18, 0.72);
    }, 75);
    window.setTimeout(() => {
      this.playSfx('orderBell', 1.28, 0.82);
    }, 155);
  }

  /** Dessert stand sweet plate serve */
  public playDessertServe() {
    this.playSfx('platePut2', 1.16, 0.85);
    window.setTimeout(() => {
      this.playSfx('seasoning', 1.28, 0.6);
    }, 65);
  }

  private audioCtx: AudioContext | null = null;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined' || this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.audioCtx = new Ctx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    options: {
      type?: OscillatorType;
      gain?: number;
      delaySec?: number;
      freqEnd?: number;
    } = {}
  ) {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + (options.delaySec ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = options.type ?? 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (options.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(options.freqEnd, now + durationSec);
    }
    const peakGain = Math.max(0.001, (options.gain ?? 0.14) * this.sfxVolume);
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.exponentialRampToValueAtTime(peakGain, now + 0.014);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playFilteredNoise(durationSec: number, filterHz: number, gain: number = 0.12, delaySec: number = 0) {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterHz;
    filter.Q.value = 1.6;

    const gainNode = ctx.createGain();
    const now = ctx.currentTime + delaySec;
    const peakGain = Math.max(0.001, gain * this.sfxVolume);
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    src.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    src.start(now);
    src.stop(now + durationSec + 0.02);
  }

  /** Classic vintage rotary bistro phone double-bell ring */
  public playPhoneRing() {
    if (this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return;
    // Rapid alternating dual-bell chime burst x2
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

  /** Receiver lifted & line answered */
  public playPhonePickup() {
    this.playSfx('uiClick', 1.18, 0.75);
    this.playTone(520, 0.06, { type: 'sine', gain: 0.12, delaySec: 0.02, freqEnd: 680 });
    this.playTone(784, 0.09, { type: 'triangle', gain: 0.1, delaySec: 0.08 });
  }

  /** Caller hung up angry (ran out of hearts) */
  public playPhoneHangup() {
    this.playSfx('angryStrike', 0.96, 0.9);
    this.playTone(440, 0.14, { type: 'sawtooth', gain: 0.09, delaySec: 0.02, freqEnd: 260 });
    this.playTone(260, 0.2, { type: 'sawtooth', gain: 0.08, delaySec: 0.17, freqEnd: 170 });
  }

  /** Hidden 10s ring annoyance strike on seated guests */
  public playRingAnnoyance() {
    this.playTone(392, 0.09, { type: 'triangle', gain: 0.1, freqEnd: 311 });
    this.playTone(349, 0.11, { type: 'triangle', gain: 0.09, delaySec: 0.09, freqEnd: 261 });
  }

  /** Food placed on Packaging Table -> crisp kraft paper fold & seal pop */
  public playPackagingWrap() {
    this.playSfx('platePut1', 1.08, 0.72);
    this.playFilteredNoise(0.16, 1850, 0.14, 0.04);
    this.playFilteredNoise(0.14, 2400, 0.11, 0.35);
    this.playTone(460, 0.07, { type: 'sine', gain: 0.11, delaySec: 0.65, freqEnd: 690 });
  }

  /** Boxed takeout handed out invisible window -> bright cash payout chime */
  public playPackagingComplete() {
    this.playFilteredNoise(0.11, 1400, 0.08, 0);
    this.playCashTip();
    this.playTone(880, 0.1, { type: 'triangle', gain: 0.1, delaySec: 0.04 });
    this.playTone(1174, 0.14, { type: 'triangle', gain: 0.1, delaySec: 0.11 });
  }

  /** Answer reveal sparkle cue */
  public playRevealAnswer() {
    this.playSfx('uiNode', 1.2, 0.75);
    this.playTone(659, 0.08, { type: 'sine', gain: 0.1, delaySec: 0.02 });
    this.playTone(987, 0.14, { type: 'sine', gain: 0.11, delaySec: 0.09 });
  }
}

export const soundFX = new SoundEngine();
