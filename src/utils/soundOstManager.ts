import { Howl } from 'howler';
import { getLevelInWorld } from '../data/curriculum/worldScale';
import {
  MENU_OST_TRACK,
  OST_TRACKS,
  OstTrackInfo,
  SHIFT_OST_TRACKS,
} from './soundCatalog';

export interface OstManagerHost {
  getTargetMusicVolume: () => number;
  stopEndChimes: () => void;
}

/**
 * Manages menu & shift OST track caching, crossfades, autoplay unlock, and pause ducking.
 */
export class OstTrackManager {
  private ostCache: Partial<Record<OstTrackInfo['id'], Howl>> = {};
  private activeOstId: OstTrackInfo['id'] | null = null;
  private lastOstId: OstTrackInfo['id'] | null = null;
  private unlockGestureAttached: boolean = false;
  public isMusicPaused: boolean = false;

  constructor(private readonly host: OstManagerHost) {}

  public getCurrentOst(): OstTrackInfo | null {
    if (!this.activeOstId) return null;
    return OST_TRACKS.find((t) => t.id === this.activeOstId) || null;
  }

  public syncActiveVolume() {
    if (!this.activeOstId) return;
    const howl = this.ostCache[this.activeOstId];
    if (howl) {
      howl.volume(this.host.getTargetMusicVolume());
    }
  }

  public playRandomShiftOst(): OstTrackInfo {
    this.isMusicPaused = false;
    const candidates = SHIFT_OST_TRACKS.filter((t) => t.id !== this.lastOstId);
    const pool = candidates.length > 0 ? candidates : SHIFT_OST_TRACKS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    this.playOstTrack(picked.id);
    return picked;
  }

  /**
   * Selects the deterministic shift OST track for a campaign/custom level:
   * - SRS Review levels (`type === 'Review'`) across all worlds -> `relaxing_jazz`
   * - Mid-world Rush (level 16) and World Boss levels (level 32) in any world -> `upbeat_swing`
   * - All other shifts -> `bossa_town`
   */
  public playShiftOstForLevel(level?: { levelNumber: number; type: string } | null): OstTrackInfo {
    this.isMusicPaused = false;
    let targetId: OstTrackInfo['id'] = 'bossa_town';
    const levelInWorld = level ? getLevelInWorld(level.levelNumber) : 0;
    if (level?.type === 'Review') {
      targetId = 'relaxing_jazz';
    } else if (levelInWorld === 16 || levelInWorld === 32) {
      targetId = 'upbeat_swing';
    }
    const picked = SHIFT_OST_TRACKS.find((t) => t.id === targetId) || SHIFT_OST_TRACKS[0];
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
          howl.volume(this.host.getTargetMusicVolume());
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

  public playOstTrack(trackId: OstTrackInfo['id']) {
    if (typeof window === 'undefined') return;
    this.host.stopEndChimes();
    const track = OST_TRACKS.find((t) => t.id === trackId) || SHIFT_OST_TRACKS[0];

    if (this.activeOstId && this.activeOstId !== track.id) {
      const prevId = this.activeOstId;
      const prev = this.ostCache[prevId];
      if (prev) {
        prev.fade(prev.volume(), 0, 450);
        window.setTimeout(() => {
          if (this.activeOstId !== prevId) {
            prev.stop();
            prev.unload();
            if (this.ostCache[prevId] === prev) {
              delete this.ostCache[prevId];
            }
          }
        }, 470);
      }
    }

    if (!this.ostCache[track.id]) {
      this.ostCache[track.id] = new Howl({
        src: [track.src],
        loop: true,
        volume: 0,
        html5: true,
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

    const targetVol = this.host.getTargetMusicVolume();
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
    howl.fade(howl.volume(), this.host.getTargetMusicVolume(), paused ? 250 : 350);
  }

  public stopMusic(fadeMs: number = 500, stopChimes: boolean = true) {
    if (stopChimes) {
      this.host.stopEndChimes();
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
        howl.unload();
        if (this.ostCache[idToStop] === howl) {
          delete this.ostCache[idToStop];
        }
      }
    }, fadeMs + 40);
  }
}
