import { TestBed } from '@angular/core/testing';

import { CYMBAL_PRESETS, CymbalSoundService } from './cymbal-sound.service';
import { FakeAudioContext, stubAudioContext } from '../../testing/fake-audio-context';

describe('CymbalSoundService', () => {
  let service: CymbalSoundService;

  const context = () => FakeAudioContext.instances[0];

  beforeEach(() => {
    stubAudioContext();
    service = TestBed.inject(CymbalSoundService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates no audio context until the first hit', () => {
    expect(FakeAudioContext.instances.length).toBe(0);
  });

  it('creates one context on the first hit and resumes it', () => {
    service.play('crash');

    expect(FakeAudioContext.instances.length).toBe(1);
    expect(context().resume).toHaveBeenCalled();
  });

  it('reuses the same context and noise for later hits', () => {
    service.play('crash');
    service.play('ride');
    service.play('splash');

    expect(FakeAudioContext.instances.length).toBe(1);
    expect(context().buffers.length).toBe(1);
    expect(context().bufferSources.every((s) => s.buffer === context().buffers[0])).toBe(true);
  });

  it('builds six inharmonic square partials at the preset pitch', () => {
    service.play('ride');

    const base = CYMBAL_PRESETS.ride.baseFrequency;
    expect(context().oscillators.map((o) => o.type)).toEqual(Array(6).fill('square'));
    expect(context().oscillators.map((o) => o.frequency.value)).toEqual(
      [2, 3, 4.16, 5.43, 6.79, 8.21].map((ratio) => base * ratio),
    );
  });

  it('shapes the tone with a band-pass and a high-pass filter', () => {
    service.play('splash');

    const [highpass, band] = context().filters;
    expect(highpass.type).toBe('highpass');
    expect(highpass.frequency.value).toBe(CYMBAL_PRESETS.splash.highpassFrequency);
    expect(band.type).toBe('bandpass');
    expect(band.frequency.value).toBe(CYMBAL_PRESETS.splash.bandFrequency);
  });

  it.each(['crash', 'ride', 'splash'] as const)('%s fades out and stops after its decay', (kind) => {
    service.play(kind, 0.5);

    const start = context().currentTime;
    const end = start + CYMBAL_PRESETS[kind].decay;
    const envelope = context().gains[0].gain;
    expect(envelope.linearRampToValueAtTime).toHaveBeenCalledWith(0.5, expect.closeTo(start, 1));
    expect(envelope.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.0001, expect.closeTo(end, 1));
    for (const source of [...context().oscillators, ...context().bufferSources]) {
      expect(source.stop).toHaveBeenCalledWith(expect.closeTo(end, 1));
    }
  });

  it('clamps the volume to 0–1', () => {
    service.play('crash', 3);

    expect(context().gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(1, expect.any(Number));
  });

  it('plays nothing at volume 0', () => {
    service.play('crash', 0);

    expect(FakeAudioContext.instances.length).toBe(0);
  });

  it('gives each cymbal its own character', () => {
    const { crash, ride, splash } = CYMBAL_PRESETS;
    expect(splash.decay).toBeLessThan(crash.decay);
    expect(crash.decay).toBeLessThan(ride.decay);
    expect(ride.metal).toBeGreaterThan(crash.metal);
  });
});
