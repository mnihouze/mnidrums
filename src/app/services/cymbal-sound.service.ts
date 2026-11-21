import { Injectable } from '@angular/core';

export type CymbalKind = 'crash' | 'ride' | 'splash';

/** How each cymbal sounds. All sounds are synthesised; no audio files. */
interface CymbalPreset {
  /** Seconds until the ring fades out. */
  decay: number;
  /** Base pitch of the metallic partials, in Hz. */
  baseFrequency: number;
  /** Centre of the band that shapes the tone, in Hz. */
  bandFrequency: number;
  /** Everything below this is cut, in Hz. */
  highpassFrequency: number;
  /** Level of the metallic partials (0–1). */
  metal: number;
  /** Level of the noise "wash" (0–1). */
  wash: number;
}

export const CYMBAL_PRESETS: Readonly<Record<CymbalKind, CymbalPreset>> = {
  crash: { decay: 2.4, baseFrequency: 60, bandFrequency: 7000, highpassFrequency: 3000, metal: 0.35, wash: 0.9 },
  ride: { decay: 3.2, baseFrequency: 95, bandFrequency: 5200, highpassFrequency: 2200, metal: 0.7, wash: 0.35 },
  splash: { decay: 0.9, baseFrequency: 110, bandFrequency: 9000, highpassFrequency: 5000, metal: 0.3, wash: 1 },
};

/**
 * Inharmonic frequency ratios of the square-wave partials. Their beating is
 * what makes the tone sound like metal rather than a musical note.
 */
const METAL_RATIOS = [2, 3, 4.16, 5.43, 6.79, 8.21] as const;

const ATTACK_SECONDS = 0.004;
/** Gain ramps cannot reach 0, so they end just above it. */
const SILENT = 0.0001;
const NOISE_SECONDS = 4;

/**
 * Plays synthesised cymbal hits. One AudioContext is shared by every cymbal
 * on the page (browsers limit how many can exist). It is created on the first
 * hit, which always comes from a click, as autoplay rules require.
 */
@Injectable({ providedIn: 'root' })
export class CymbalSoundService {
  private context: AudioContext | null = null;
  private noise: AudioBuffer | null = null;

  /** Plays one hit. `volume` is clamped to 0–1. */
  play(kind: CymbalKind = 'crash', volume = 0.8): void {
    const level = Math.min(1, Math.max(0, volume));
    if (level === 0) return;

    const ctx = this.audioContext();
    const preset = CYMBAL_PRESETS[kind];
    const start = ctx.currentTime;
    const end = start + preset.decay;

    // Envelope: near-instant attack, then an exponential fade.
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(SILENT, start);
    envelope.gain.linearRampToValueAtTime(level, start + ATTACK_SECONDS);
    envelope.gain.exponentialRampToValueAtTime(SILENT, end);
    envelope.connect(ctx.destination);

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = preset.highpassFrequency;
    highpass.connect(envelope);

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = preset.bandFrequency;
    band.Q.value = 0.6;
    band.connect(highpass);

    const metalGain = ctx.createGain();
    metalGain.gain.value = preset.metal / METAL_RATIOS.length;
    metalGain.connect(band);
    for (const ratio of METAL_RATIOS) {
      const oscillator = ctx.createOscillator();
      oscillator.type = 'square';
      oscillator.frequency.value = preset.baseFrequency * ratio;
      oscillator.connect(metalGain);
      oscillator.start(start);
      oscillator.stop(end);
    }

    const washGain = ctx.createGain();
    washGain.gain.value = preset.wash;
    washGain.connect(band);
    const wash = ctx.createBufferSource();
    wash.buffer = this.noiseBuffer(ctx);
    wash.connect(washGain);
    wash.start(start);
    wash.stop(end);
  }

  private audioContext(): AudioContext {
    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') {
      void this.context.resume();
    }
    return this.context;
  }

  /** White noise, generated once and reused by every hit. */
  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noise) {
      const length = Math.floor(ctx.sampleRate * NOISE_SECONDS);
      this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) {
        samples[i] = Math.random() * 2 - 1;
      }
    }
    return this.noise;
  }
}
