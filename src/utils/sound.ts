import { Howl, Howler } from 'howler';

export interface OstTrackInfo {
  id: 'bossa_town' | 'relaxing_jazz' | 'upbeat_swing' | 'menu_jazz';
  title: string;
  composer: string;
  src: string;
}

export const MENU_OST_TRACK: OstTrackInfo = {
  id: 'menu_jazz',
  title: 'Jazz Study',
  composer: 'Alex Morgan',
  src: './assets/aistudio/alex-morgan-jazz-study-music-563581_69a04082.mp3',
};

export const SHIFT_OST_TRACKS: OstTrackInfo[] = [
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

export const OST_TRACKS: OstTrackInfo[] = [MENU_OST_TRACK, ...SHIFT_OST_TRACKS];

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
  | 'angryStrike'
  | 'electricLoop'
  | 'cashierKaChing'
  | 'vintageCashDrawer'
  | 'cookFry1'
  | 'cookFry2'
  | 'cookBoil1'
  | 'cookBoil2'
  | 'cookChop1'
  | 'cookChop2'
  | 'seatMatchBling'
  | 'coinClink4'
  | 'coinClink7'
  | 'coinDrop';

const SFX_PATHS: Record<
  SfxKey,
  { src: string; volume: number; loop?: boolean; sprite?: Record<string, [number, number]> }
> = {
  platePut1: { src: './audio/sfx/plate_put_1.ogg', volume: 0.55 },
  platePut2: { src: './audio/sfx/plate_put_2.ogg', volume: 0.55 },
  dishTake1: { src: './audio/sfx/dish_take_1.ogg', volume: 0.6 },
  dishTake2: { src: './audio/sfx/dish_take_2.ogg', volume: 0.6 },
  drinkClink1: { src: './audio/sfx/drink_clink_1.ogg', volume: 0.55 },
  drinkClink2: { src: './audio/sfx/drink_clink_2.ogg', volume: 0.55 },
  menuOpen: { src: './audio/sfx/menu_open.ogg', volume: 0.5 },
  menuClose: { src: './audio/sfx/menu_close.ogg', volume: 0.45 },
  guestArrive: {
    src: './assets/aistudio/universfield-bell-ring-123742_9417bd15.mp3',
    volume: 0.24,
  },
  seatPop: { src: './audio/sfx/seat_pop.ogg', volume: 0.5 },
  stoveIgnite: { src: './audio/sfx/stove_ignite.ogg', volume: 0.45 },
  cookSizzle: { src: './audio/sfx/cook_sizzle.ogg', volume: 0.22 },
  cookFry1: { src: './audio/sfx/cook_fry_1.mp3', volume: 0.18 },
  cookFry2: { src: './audio/sfx/cook_fry_2.mp3', volume: 0.19 },
  cookBoil1: { src: './audio/sfx/cook_boil_1.mp3', volume: 0.22 },
  cookBoil2: { src: './audio/sfx/cook_boil_2.mp3', volume: 0.2 },
  cookChop1: { src: './audio/sfx/cook_chop_1.mp3', volume: 0.24 },
  cookChop2: { src: './audio/sfx/cook_chop_2.mp3', volume: 0.24 },
  orderBell: { src: './audio/sfx/order_bell.ogg', volume: 0.48 },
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
  electricLoop: {
    src: './assets/aistudio/freesound_community-electricity-101990_45d476be.mp3',
    volume: 0.34,
    loop: true,
  },
  cashierKaChing: {
    src: './assets/aistudio/u_byub5wd934-cashier-quotka-chingquot-sound-effect-129698_ae6702f6.mp3',
    volume: 0.26,
  },
  vintageCashDrawer: {
    src: './assets/aistudio/vadim_makes_sound-vintage-cash-drawer-open-1-547824_d3adec6c.mp3',
    volume: 0.26,
  },
  seatMatchBling: {
    src: './assets/aistudio/u_o8xh7gwsrj-correct_answer_toy_bi-bling-476370_0de91cf7.mp3',
    volume: 0.72,
  },
  coinClink4: {
    src: './assets/aistudio/alexzavesa-clinking-coins-4-468430_1d656123.mp3',
    volume: 0.24,
  },
  coinClink7: {
    src: './assets/aistudio/alexzavesa-clinking-coins-7-468427_c79564dc.mp3',
    volume: 0.28,
  },
  coinDrop: {
    src: './assets/aistudio/universfield-coin-drop-229314_af8a9ec4.mp3',
    volume: 0.34,
  },
  errorBuzz: { src: './audio/sfx/error_buzz.ogg', volume: 0.48 },
  angryStrike: { src: './audio/sfx/angry_strike.ogg', volume: 0.55 },
};

const COOKING_VARIATION_KEYS: SfxKey[] = [
  'cookFry1',
  'cookFry2',
  'cookBoil1',
  'cookBoil2',
  'cookChop1',
  'cookChop2',
];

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
  private activeCookingLoopClip: { key: SfxKey; id: number } | null = null;
  private lastCookingKey: SfxKey | null = null;
  private activeEndChime: { key: SfxKey; id: number } | null = null;
  private endChimeTimeout: number | null = null;
  private isMusicPaused: boolean = false;
  private lastNonZeroMusicVolume: number = 1;
  private lastNonZeroSfxVolume: number = 1;
  private cookingLoopActive: boolean = false;
  private cookingLoopIntervalId: number | null = null;
  private electricLoopActive: boolean = false;
  private activeElectricLoopId: number | null = null;
  private stylistDecorateLoopActive: boolean = false;
  private stylistDecorateLoopIntervalId: number | null = null;
  private stylistDecorateStep: number = 0;
  private unlockGestureAttached: boolean = false;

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
      'guestArrive',
      'cookFry1',
      'cookFry2',
      'cookBoil1',
      'cookBoil2',
      'cookChop1',
      'cookChop2',
      'cashierKaChing',
      'vintageCashDrawer',
      'seatMatchBling',
      'coinClink4',
      'coinClink7',
      'coinDrop',
      'electricLoop',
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
    this.syncElectricLoopPlayback();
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
    this.syncElectricLoopPlayback();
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
    this.syncElectricLoopPlayback();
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
    this.isMusicPaused = false;
    const candidates = SHIFT_OST_TRACKS.filter((t) => t.id !== this.lastOstId);
    const pool = candidates.length > 0 ? candidates : SHIFT_OST_TRACKS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    this.playOstTrack(picked.id);
    return picked;
  }

  public playMenuOst(): OstTrackInfo {
    if (this.activeOstId === MENU_OST_TRACK.id) {
      const howl = this.ostCache[MENU_OST_TRACK.id];
      if (howl && howl.playing()) {
        if (this.isMusicPaused) this.setMusicPaused(false);
        return MENU_OST_TRACK;
      }
    }
    this.isMusicPaused = false;
    this.playOstTrack(MENU_OST_TRACK.id);
    return MENU_OST_TRACK;
  }

  private ensureAutoplayUnlockListener() {
    if (typeof window === 'undefined' || this.unlockGestureAttached) return;
    this.unlockGestureAttached = true;
    const resumeActiveOst = () => {
      if (this.activeOstId) {
        const howl = this.ostCache[this.activeOstId];
        if (howl && !howl.playing()) {
          howl.volume(this.getTargetMusicVolume());
          howl.play();
        }
      }
      window.removeEventListener('pointerdown', resumeActiveOst);
      window.removeEventListener('keydown', resumeActiveOst);
      this.unlockGestureAttached = false;
    };
    window.addEventListener('pointerdown', resumeActiveOst, { once: true, passive: true });
    window.addEventListener('keydown', resumeActiveOst, { once: true, passive: true });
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
    const track = OST_TRACKS.find((t) => t.id === trackId) || SHIFT_OST_TRACKS[0];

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
        onplayerror: () => {
          this.ensureAutoplayUnlockListener();
        },
      });
    }

    const nextHowl = this.ostCache[track.id]!;
    this.activeOstId = track.id;
    if (track.id !== 'menu_jazz') {
      this.lastOstId = track.id;
    }

    const targetVol = this.getTargetMusicVolume();
    if (!nextHowl.playing()) {
      nextHowl.volume(0);
      nextHowl.play();
      this.ensureAutoplayUnlockListener();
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

  public stopMusic(fadeMs: number = 500, stopChimes: boolean = true) {
    if (stopChimes) {
      this.stopEndChimes();
    }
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
    }, fadeMs + 40);
  }

  // ============================================================================
  // IMMERSIVE CAFE & KITCHEN SOUND EFFECTS
  // ============================================================================

  /** Restaurant opening bell when first entering a level */
  public playRestaurantOpenBell() {
    this.playSfx('guestArrive', 0.96, 0.95);
  }

  /** New guest party walks through the café entrance (service bell ring) */
  public playGuestArrive() {
    this.playSfx('guestArrive', this.jitterRate(1.01, 0.03), 0.85);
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

  private pickNextCookingKey(): SfxKey {
    const pool = COOKING_VARIATION_KEYS.filter((k) => k !== this.lastCookingKey);
    const picked = pool[Math.floor(Math.random() * pool.length)] || 'cookFry1';
    this.lastCookingKey = picked;
    return picked;
  }

  private stopActiveCookingClip() {
    if (!this.activeCookingLoopClip) return;
    const { key, id } = this.activeCookingLoopClip;
    this.activeCookingLoopClip = null;
    const howl = this.sfxCache[key];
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

  /** Varied frying pan, boiling pot, or knife chopping burst while cooking */
  public playCookingBurst() {
    if (this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return;
    const key = this.pickNextCookingKey();
    const id = this.playSfx(key, this.jitterRate(1.0, 0.05), 0.85);
    if (id !== null) {
      this.activeCookingLoopClip = { key, id };
    }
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

  /** Soft cartoon smoke-cloud "poof" when an angry customer vanishes */
  public playCustomerPoof() {
    if (this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return;
    // Layered air-puff burst + soft descending hollow pop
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
        if (id !== null) {
          this.activeEndChime = { key: 'victoryJazz', id };
        }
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
    this.playChaChing();
  }

  /** Electricity outage initial trip cue */
  public playPowerOutage() {
    this.playSfx('errorBuzz', 0.72, 0.75);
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

  /** Savory Tapas warmer plate serve */
  public playTapasServe() {
    this.playSfx('platePut1', 1.08, 0.88);
    window.setTimeout(() => {
      this.playSfx('seasoning', 1.06, 0.65);
    }, 65);
  }

  /** Acoustic Vinyl Turntable tonearm drop & warm vinyl shimmer */
  public playVinylStart() {
    this.playSfx('stoveIgnite', 1.32, 0.45);
    window.setTimeout(() => {
      this.playSfx('seatMatchBling', 0.94, 0.55);
    }, 80);
  }

  /** Crisp linen flourish when Stylist steps up to decorate a table */
  public playStylistStart() {
    this.playFilteredNoise(0.14, 1900, 0.095, 0);
    this.playSfx('platePut1', 1.18, 0.45);
    this.playTone(587.33, 0.075, { type: 'sine', gain: 0.075, delaySec: 0.03 });
    this.playTone(783.99, 0.1, { type: 'sine', gain: 0.08, delaySec: 0.085 });
  }

  /** Warm reveal chime when Stylist finishes transforming a table */
  public playStylistDecorateComplete() {
    this.playFilteredNoise(0.12, 1600, 0.08, 0);
    this.playSfx('seatMatchBling', 1.15, 0.48);
    this.playTone(523.25, 0.09, { type: 'triangle', gain: 0.08, delaySec: 0.02 });
    this.playTone(659.25, 0.1, { type: 'triangle', gain: 0.08, delaySec: 0.08 });
    this.playTone(783.99, 0.11, { type: 'sine', gain: 0.09, delaySec: 0.14 });
    this.playTone(1046.5, 0.18, { type: 'sine', gain: 0.095, delaySec: 0.21 });
  }

  /** Legacy burst helper retained for compatibility */
  public playStylistDecoratePoof() {
    this.playCustomerPoof();
    window.setTimeout(() => {
      this.playSfx('seatMatchBling', 1.12, 0.58);
    }, 75);
    window.setTimeout(() => {
      this.playSfx('orderBell', 1.34, 0.68);
    }, 150);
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

  /** Boxed takeout handed out invisible window -> kraft bag rustle */
  public playPackagingComplete() {
    this.playFilteredNoise(0.11, 1400, 0.08, 0);
  }

  /** Answer reveal sparkle cue */
  public playRevealAnswer() {
    this.playSfx('uiNode', 1.2, 0.75);
    this.playTone(659, 0.08, { type: 'sine', gain: 0.1, delaySec: 0.02 });
    this.playTone(987, 0.14, { type: 'sine', gain: 0.11, delaySec: 0.09 });
  }

  /** Crisp paper rustle when seated guests finish reading their menu */
  public playMenuDoneReading() {
    this.playFilteredNoise(0.11, 2250, 0.12, 0);
    this.playFilteredNoise(0.09, 3000, 0.085, 0.065);
    this.playSfx('menuClose', this.jitterRate(1.14, 0.04), 0.45);
  }

  /** Random cashier ka-ching or vintage cash drawer on check payout & shop purchases */
  public playChaChing() {
    if (this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return;
    const key: SfxKey = Math.random() < 0.5 ? 'cashierKaChing' : 'vintageCashDrawer';
    this.playSfx(key, this.jitterRate(1.0, 0.03), 1.0);
  }

  /** Color-matched chair seating: Toy Bi-Bling overlay + random coin clink/drop */
  public playColorSeatMatch() {
    if (this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return;
    const coinPool: SfxKey[] = ['coinClink4', 'coinClink7', 'coinDrop'];
    const pickedCoin = coinPool[Math.floor(Math.random() * coinPool.length)];
    this.playSfx(pickedCoin, this.jitterRate(1.0, 0.04), 1.0);
    this.playSfx('seatMatchBling', 1.0, 1.0);
  }

  /** Soft cloth wipe sound when server cleans a dirty table */
  public playTableWipe() {
    this.playFilteredNoise(0.15, 1180, 0.065, 0);
    this.playFilteredNoise(0.14, 1460, 0.055, 0.17);
  }

  /** Physical book page turn for Shift Briefing */
  public playPageTurn() {
    this.playFilteredNoise(0.12, 1900, 0.11, 0);
    this.playTone(165, 0.07, { type: 'sine', gain: 0.055, delaySec: 0.02, freqEnd: 95 });
  }

  /** Soft receipt tally tick for Victory Bill count-up */
  public playReceiptTick() {
    this.playTone(940, 0.028, { type: 'triangle', gain: 0.045 });
  }

  /** Rubber PAID stamp slam on Victory Bill */
  public playStampSlam() {
    this.playTone(155, 0.12, { type: 'triangle', gain: 0.15, freqEnd: 58 });
    this.playFilteredNoise(0.06, 1300, 0.11, 0);
  }

  /** Continuous cooking frying/boiling/chopping loop while Chef is actively cooking */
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
      if (!this.cookingLoopActive || this.isMuted || this.isSfxMuted || this.sfxVolume <= 0) return;
      const key = this.pickNextCookingKey();
      const id = this.playSfx(key, this.jitterRate(1.0, 0.05), 0.82);
      if (id !== null) {
        this.activeCookingLoopClip = { key, id };
      }
    };
    triggerCookingVariation();
    this.cookingLoopIntervalId = window.setInterval(triggerCookingVariation, 1850);
  }

  private syncElectricLoopPlayback() {
    const howl = this.sfxCache.electricLoop;
    const shouldPlay =
      this.electricLoopActive && !this.isMuted && !this.isSfxMuted && this.sfxVolume > 0;

    if (!shouldPlay) {
      if (howl && this.activeElectricLoopId !== null) {
        howl.stop(this.activeElectricLoopId);
        this.activeElectricLoopId = null;
      }
      return;
    }

    const targetHowl = this.getSfx('electricLoop');
    if (!targetHowl) return;
    const targetVol = SFX_PATHS.electricLoop.volume * this.sfxVolume;

    if (this.activeElectricLoopId === null || !targetHowl.playing(this.activeElectricLoopId)) {
      const id = targetHowl.play();
      targetHowl.loop(true, id);
      targetHowl.volume(targetVol, id);
      this.activeElectricLoopId = id;
    } else {
      targetHowl.volume(targetVol, this.activeElectricLoopId);
    }
  }

  /** Real electric arc sound loop during active electricity outage until solved */
  public setElectricOutageLoopActive(active: boolean) {
    if (typeof window === 'undefined') return;
    if (this.electricLoopActive === active) return;
    this.electricLoopActive = active;
    this.syncElectricLoopPlayback();
  }

  /** Continuous tactile table-dressing loop (linen drape, crystal clinks, soft porcelain taps & shimmer) while Stylist decorates */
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
      if (
        !this.stylistDecorateLoopActive ||
        this.isMuted ||
        this.isSfxMuted ||
        this.sfxVolume <= 0
      ) {
        return;
      }
      const step = this.stylistDecorateStep % 4;
      this.stylistDecorateStep += 1;

      if (step === 0) {
        this.playFilteredNoise(0.14, 1780, 0.082, 0);
        this.playSfx('platePut1', this.jitterRate(1.14, 0.06), 0.34);
      } else if (step === 1) {
        this.playFilteredNoise(0.09, 2750, 0.055, 0.03);
        this.playSfx('drinkClink1', this.jitterRate(1.18, 0.07), 0.24);
      } else if (step === 2) {
        this.playFilteredNoise(0.12, 2120, 0.072, 0);
        this.playSfx('seasoning', this.jitterRate(1.12, 0.07), 0.34);
        this.playTone(740, 0.07, { type: 'sine', gain: 0.042, delaySec: 0.06 });
      } else {
        this.playSfx('drinkClink2', this.jitterRate(1.22, 0.07), 0.24);
        this.playSfx('platePut2', this.jitterRate(1.18, 0.06), 0.28);
      }
    };

    triggerDecorateBeat();
    this.stylistDecorateLoopIntervalId = window.setInterval(triggerDecorateBeat, 440);
  }
}

export const soundFX = new SoundEngine();
