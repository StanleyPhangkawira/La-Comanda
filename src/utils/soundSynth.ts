export interface ToneOptions {
  type?: OscillatorType;
  gain?: number;
  delaySec?: number;
  freqEnd?: number;
}

const SHARED_NOISE_DURATION_SEC = 1.5;

/**
 * Lightweight Web Audio synthesizer for tactile bistro micro-cues
 * (phone bells, paper rustles, cloth wipes, receipt ticks, and soft poofs).
 * Reuses a single pre-baked white-noise AudioBuffer to eliminate per-cue allocations.
 */
export class WebAudioSynth {
  private audioCtx: AudioContext | null = null;
  private sharedNoiseBuffer: AudioBuffer | null = null;

  private getAudioContext(canPlay: boolean): AudioContext | null {
    if (typeof window === 'undefined' || !canPlay) return null;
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

  private getSharedNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.sharedNoiseBuffer && this.sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.sharedNoiseBuffer;
    }
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * SHARED_NOISE_DURATION_SEC));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.sharedNoiseBuffer = buffer;
    return buffer;
  }

  public playTone(
    freq: number,
    durationSec: number,
    sfxVolume: number,
    canPlay: boolean,
    options: ToneOptions = {}
  ) {
    const ctx = this.getAudioContext(canPlay);
    if (!ctx) return;
    const now = ctx.currentTime + (options.delaySec ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = options.type ?? 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (options.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(options.freqEnd, now + durationSec);
    }
    const peakGain = Math.max(0.001, (options.gain ?? 0.14) * sfxVolume);
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.exponentialRampToValueAtTime(peakGain, now + 0.014);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playFilteredNoise(
    durationSec: number,
    filterHz: number,
    sfxVolume: number,
    canPlay: boolean,
    gain: number = 0.12,
    delaySec: number = 0
  ) {
    const ctx = this.getAudioContext(canPlay);
    if (!ctx) return;
    const buffer = this.getSharedNoiseBuffer(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterHz;
    filter.Q.value = 1.6;

    const gainNode = ctx.createGain();
    const now = ctx.currentTime + delaySec;
    const peakGain = Math.max(0.001, gain * sfxVolume);
    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    src.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    const maxOffset = Math.max(0, buffer.duration - Math.min(durationSec, buffer.duration * 0.5));
    const randomOffset = maxOffset > 0 ? Math.random() * maxOffset : 0;
    src.start(now, randomOffset, durationSec + 0.02);
  }
}
