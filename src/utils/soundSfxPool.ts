import { Howl } from 'howler';
import { PRELOAD_CORE_SFX_KEYS, SFX_PATHS, SfxKey } from './soundCatalog';

const CORE_PINNED_KEYS = new Set<SfxKey>(PRELOAD_CORE_SFX_KEYS);

/**
 * Heavy music-length clips streamed via HTML5 Audio so they never decode
 * 10–15 MB of uncompressed stereo Float32 PCM into Web Audio RAM.
 */
const STREAMING_SFX_KEYS = new Set<SfxKey>(['victoryJazz', 'defeatJazz']);

/**
 * Bounded LRU cap for non-core decoded Web Audio SFX clips (cooking loops,
 * electric arc, cashier drawers, coins, etc.) to keep decoded PCM memory tiny.
 */
const MAX_EVICTABLE_SFX = 8;

/**
 * Manages tiered SFX `Howl` caching (core pinned + bounded LRU evictable pool),
 * streaming end-chimes, and cancellable layered cue timeouts.
 */
export class SoundSfxPool {
  private readonly cache = new Map<SfxKey, Howl>();
  private readonly evictableOrder: SfxKey[] = [];
  private readonly pendingTimers = new Set<number>();

  public preloadCore(): void {
    if (typeof window === 'undefined') return;
    for (let i = 0; i < PRELOAD_CORE_SFX_KEYS.length; i++) {
      this.get(PRELOAD_CORE_SFX_KEYS[i]);
    }
  }

  public getCached(key: SfxKey): Howl | undefined {
    return this.cache.get(key);
  }

  public get(key: SfxKey): Howl | null {
    if (typeof window === 'undefined') return null;
    const existing = this.cache.get(key);
    if (existing) {
      this.touchEvictable(key);
      return existing;
    }

    const spec = SFX_PATHS[key];
    const isStreaming = STREAMING_SFX_KEYS.has(key);
    const howl = new Howl({
      src: [spec.src],
      volume: spec.volume,
      loop: Boolean(spec.loop),
      preload: true,
      ...(isStreaming ? { html5: true } : {}),
      ...(spec.sprite ? { sprite: spec.sprite } : {}),
    });

    this.cache.set(key, howl);
    if (!CORE_PINNED_KEYS.has(key)) {
      this.evictableOrder.push(key);
      this.evictOverflowIfNeeded(key);
    }
    return howl;
  }

  public play(
    key: SfxKey,
    sfxVolume: number,
    canPlay: boolean,
    rate: number = 1,
    volumeScale: number = 1,
    spriteName?: string
  ): number | null {
    if (!canPlay) return null;
    const howl = this.get(key);
    if (!howl) return null;
    try {
      const id = spriteName ? howl.play(spriteName) : howl.play();
      howl.rate(rate, id);
      howl.volume(SFX_PATHS[key].volume * volumeScale * sfxVolume, id);
      return id;
    } catch {
      return null;
    }
  }

  public unloadKey(key: SfxKey): void {
    if (CORE_PINNED_KEYS.has(key)) return;
    const howl = this.cache.get(key);
    if (!howl) return;
    try {
      howl.stop();
      howl.unload();
    } catch {
      // ignore unload errors
    }
    this.cache.delete(key);
    const idx = this.evictableOrder.indexOf(key);
    if (idx !== -1) this.evictableOrder.splice(idx, 1);
  }

  /** Unloads all non-playing evictable SFX clips to reclaim decoded PCM RAM. */
  public evictIdleHeavySfx(): void {
    for (let i = this.evictableOrder.length - 1; i >= 0; i--) {
      const k = this.evictableOrder[i];
      const howl = this.cache.get(k);
      if (howl && !howl.playing()) {
        this.unloadKey(k);
      }
    }
  }

  public scheduleCue(fn: () => void, delayMs: number): number | null {
    if (typeof window === 'undefined') return null;
    const id = window.setTimeout(() => {
      this.pendingTimers.delete(id);
      fn();
    }, delayMs);
    this.pendingTimers.add(id);
    return id;
  }

  public clearScheduledCues(): void {
    if (typeof window === 'undefined') return;
    for (const id of this.pendingTimers) {
      window.clearTimeout(id);
    }
    this.pendingTimers.clear();
  }

  public getStats() {
    return {
      totalCached: this.cache.size,
      evictableCached: this.evictableOrder.length,
      pendingTimers: this.pendingTimers.size,
    };
  }

  private touchEvictable(key: SfxKey): void {
    if (CORE_PINNED_KEYS.has(key)) return;
    const idx = this.evictableOrder.indexOf(key);
    if (idx !== -1 && idx !== this.evictableOrder.length - 1) {
      this.evictableOrder.splice(idx, 1);
      this.evictableOrder.push(key);
    }
  }

  private evictOverflowIfNeeded(protectedKey: SfxKey): void {
    while (this.evictableOrder.length > MAX_EVICTABLE_SFX) {
      let evicted = false;
      for (let i = 0; i < this.evictableOrder.length; i++) {
        const candidate = this.evictableOrder[i];
        if (candidate === protectedKey) continue;
        const howl = this.cache.get(candidate);
        if (howl && howl.playing()) continue;
        this.unloadKey(candidate);
        evicted = true;
        break;
      }
      if (!evicted) break;
    }
  }
}
