/**
 * Minimal Web Audio stand-in so the metronome can start/stop in jsdom.
 * `currentTime` follows Date.now(), so with vi.useFakeTimers() advancing the
 * fake clock also advances audio time (and the metronome keeps scheduling).
 * Setting `currentTime` shifts that clock.
 */
export class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  private readonly createdAt = Date.now();
  private offset = 0;
  state: AudioContextState = 'suspended';

  get currentTime(): number {
    return (Date.now() - this.createdAt) / 1000 + this.offset;
  }

  set currentTime(value: number) {
    this.offset += value - this.currentTime;
  }

  destination = {};
  resume = vi.fn(() => {
    this.state = 'running';
    return Promise.resolve();
  });
  close = vi.fn(() => Promise.resolve());
  readonly sampleRate = 8000;
  oscillators: FakeOscillator[] = [];
  gains: FakeGain[] = [];
  filters: FakeFilter[] = [];
  bufferSources: FakeBufferSource[] = [];
  buffers: FakeBuffer[] = [];

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  createOscillator(): FakeOscillator {
    const osc = { type: 'sine', frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    this.oscillators.push(osc);
    return osc;
  }

  createGain(): FakeGain {
    const gain = {
      gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    this.gains.push(gain);
    return gain;
  }

  createBiquadFilter(): FakeFilter {
    const filter = { type: 'lowpass', frequency: { value: 0 }, Q: { value: 1 }, connect: vi.fn() };
    this.filters.push(filter);
    return filter;
  }

  createBuffer(channels: number, length: number, sampleRate: number): FakeBuffer {
    const data = new Float32Array(length);
    const buffer = { numberOfChannels: channels, length, sampleRate, getChannelData: vi.fn(() => data) };
    this.buffers.push(buffer);
    return buffer;
  }

  createBufferSource(): FakeBufferSource {
    const source = { buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    this.bufferSources.push(source);
    return source;
  }
}

type Mock = ReturnType<typeof vi.fn>;

interface FakeNode {
  connect: Mock;
}

interface FakeScheduledSource extends FakeNode {
  start: Mock;
  stop: Mock;
}

export interface FakeOscillator extends FakeScheduledSource {
  type: string;
  frequency: { value: number };
}

export interface FakeGain extends FakeNode {
  gain: {
    value: number;
    setValueAtTime: Mock;
    linearRampToValueAtTime: Mock;
    exponentialRampToValueAtTime: Mock;
  };
}

export interface FakeFilter extends FakeNode {
  type: string;
  frequency: { value: number };
  Q: { value: number };
}

export interface FakeBuffer {
  numberOfChannels: number;
  length: number;
  sampleRate: number;
  getChannelData: Mock;
}

export interface FakeBufferSource extends FakeScheduledSource {
  buffer: FakeBuffer | null;
}

/** Replaces window.AudioContext with FakeAudioContext (undo with vi.unstubAllGlobals). */
export function stubAudioContext(): void {
  FakeAudioContext.instances = [];
  vi.stubGlobal('AudioContext', FakeAudioContext);
}
