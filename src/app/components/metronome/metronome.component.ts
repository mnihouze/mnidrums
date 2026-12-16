import { Component, EventEmitter, HostListener, OnDestroy, Output, ChangeDetectionStrategy, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { MetronomeSettings } from '../../models/metronome-settings';
import { I18nService } from '../../i18n/i18n.service';
import { ClickSound, PreferencesService } from '../../settings/preferences.service';

export type MetronomeStopReason = 'user' | 'completed';

/** A subdivision button; its name comes from the translations (metronome.subdivisions). */
interface SubdivisionOption {
  value: number;
  symbol: string;
}

@Component({
    selector: 'app-metronome',
    imports: [FormsModule],
    templateUrl: './metronome.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './metronome.component.scss'
})
export class MetronomeComponent implements OnDestroy {
  /**
   * Emitted whenever playback stops: `'completed'` after the last of the
   * "play for X bars" has sounded, `'user'` for any other stop (Stop button,
   * `stop()` call).
   */
  @Output() stopped = new EventEmitter<MetronomeStopReason>();

  protected readonly i18n = inject(I18nService);
  /** Click sound, volume, count-in, beat flash and screen wake lock come from Settings. */
  protected readonly preferences = inject(PreferencesService);

  // --- Tempo ---
  bpm = 100;
  readonly minBpm = 30;
  readonly maxBpm = 260;

  // --- Bars / beats per bar ---
  beatsPerBar = 4;
  readonly barOptions = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  // --- Accented beats (toggled by clicking the beat dots) ---
  /** 0-based beats of the bar that get the strong click. Kept when the bar shrinks, so growing it back restores them. */
  accents: number[] = [0];

  // --- Subdivision (notation) ---
  readonly subdivisionOptions: SubdivisionOption[] = [
    { value: 1, symbol: '♩' },
    { value: 2, symbol: '♫' },
    { value: 3, symbol: '♪₃' },
    { value: 4, symbol: '♬' },
  ];
  subdivision = 1;

  // --- Play for X bars (optional) ---
  /** Bars to play; empty (null) or 0 = play indefinitely. A bar is `beatsPerBar` beats. */
  barsToPlay: number | null = null;
  /** Bar limit of the current run (snapshot of `barsToPlay` at start), or null. */
  barsTarget: number | null = null;
  /** 1-based bar currently sounding (0 before the first click). */
  currentBar = 0;
  /** 0–100 progress through `barsTarget`, beat by beat. */
  barProgress = 0;

  // --- Playback state ---
  isPlaying = false;
  currentBeat = 0;
  currentSub = 0;
  pulse = false;

  private audioCtx: AudioContext | null = null;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;
  private readonly lookahead = 25; // ms
  private readonly scheduleAheadTime = 0.1; // seconds

  // Ahead-of-time counters used only for scheduling; `currentBeat`/`currentSub`
  // (bound in the template) are updated separately by `flashBeat`, in sync
  // with when each note actually sounds.
  private schedulingBeat = 0;
  private schedulingSub = 0;

  private tapTimes: number[] = [];

  /** Bars whose first note has been scheduled in this run. */
  private scheduledBars = 0;
  /** Pending "last bar has finished" stop, once all bars are scheduled. */
  private endTimeoutId: number | null = null;
  /** Increments every start, so beat flashes from a previous run are ignored. */
  private runId = 0;
  /** Count-in clicks still to schedule before the first bar. */
  private countInLeft = 0;
  /** Keeps the screen on while playing, when asked for in Settings. */
  private wakeLock: { release(): Promise<void> } | null = null;

  // ----- Playback control -----

  toggle(): void {
    this.isPlaying ? this.stop() : this.start();
  }

  /**
   * Starts playing. With `countIn` (the default), the bars of count-in set
   * in Settings click first; a chain moving to its next block skips them.
   */
  start(countIn = true): void {
    if (this.isPlaying) return;
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    this.isPlaying = true;
    this.runId++;
    this.currentBeat = 0;
    this.currentSub = 0;
    this.schedulingBeat = 0;
    this.schedulingSub = 0;
    this.barsTarget = normalizeBars(this.barsToPlay);
    this.scheduledBars = 0;
    this.currentBar = 0;
    this.barProgress = 0;
    this.countInLeft = countIn ? this.preferences.prefs().countIn * this.beatsPerBar : 0;
    this.nextNoteTime = this.audioCtx.currentTime + 0.05;
    this.keepScreenOn();
    this.scheduler();
  }

  stop(): void {
    this.halt('user');
  }

  private halt(reason: MetronomeStopReason): void {
    const wasPlaying = this.isPlaying;
    this.isPlaying = false;
    this.pulse = false;
    if (this.schedulerId !== null) {
      clearTimeout(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.endTimeoutId !== null) {
      clearTimeout(this.endTimeoutId);
      this.endTimeoutId = null;
    }
    this.barProgress = 0;
    this.countInLeft = 0;
    this.releaseScreen();
    if (wasPlaying) {
      this.stopped.emit(reason);
    }
  }

  /** e.g. "Bar 3 of 8". */
  get barLabel(): string {
    return this.i18n.t().metronome.barOf(Math.max(1, this.currentBar), this.barsTarget ?? 0);
  }

  // ----- Scheduling (Web Audio API, no libraries) -----

  private scheduler = (): void => {
    if (!this.audioCtx) return;
    while (this.endTimeoutId === null && this.nextNoteTime < this.audioCtx.currentTime + this.scheduleAheadTime) {
      if (this.countInLeft > 0) {
        // Count-in: one click per beat, the first of each bar stronger; no bar counting.
        const total = this.preferences.prefs().countIn * this.beatsPerBar;
        const beat = (total - this.countInLeft) % this.beatsPerBar;
        this.playClick(beat === 0 ? 'accent' : 'beat', this.nextNoteTime);
        this.nextNoteTime += 60 / this.bpm;
        this.countInLeft--;
        continue;
      }
      const startsBar = this.schedulingBeat === 0 && this.schedulingSub === 0;
      if (startsBar) {
        if (this.barsTarget !== null && this.scheduledBars >= this.barsTarget) {
          // Every bar is scheduled: stop when the next bar would begin, i.e.
          // right after the last bar's final beat has fully played.
          this.scheduleEnd(this.nextNoteTime);
          break;
        }
        this.scheduledBars++;
      }
      this.scheduleNote(this.schedulingBeat, this.schedulingSub, this.nextNoteTime);
      this.advanceNote();
    }
    this.schedulerId = window.setTimeout(this.scheduler, this.lookahead);
  };

  private scheduleEnd(time: number): void {
    const delayMs = Math.max(0, (time - this.audioCtx!.currentTime) * 1000);
    this.endTimeoutId = window.setTimeout(() => {
      this.endTimeoutId = null;
      this.halt('completed');
    }, delayMs);
  }

  private advanceNote(): void {
    const secondsPerBeat = 60 / this.bpm;
    const secondsPerSub = secondsPerBeat / this.subdivision;
    this.nextNoteTime += secondsPerSub;

    this.schedulingSub++;
    if (this.schedulingSub >= this.subdivision) {
      this.schedulingSub = 0;
      this.schedulingBeat = (this.schedulingBeat + 1) % this.beatsPerBar;
    }
  }

  private scheduleNote(beat: number, sub: number, time: number): void {
    if (!this.audioCtx) return;
    const isDownbeat = sub === 0;
    const isAccent = isDownbeat && this.isAccented(beat);

    this.playClick(isAccent ? 'accent' : isDownbeat ? 'beat' : 'sub', time);

    const delayMs = Math.max(0, (time - this.audioCtx.currentTime) * 1000);
    const runId = this.runId;
    window.setTimeout(() => this.flashBeat(beat, sub, runId), delayMs);
  }

  /**
   * One click in the sound chosen in Settings: `accent` for stressed beats,
   * `beat` for the other beats, `sub` for subdivisions.
   */
  private playClick(level: 'accent' | 'beat' | 'sub', time: number): void {
    const ctx = this.audioCtx;
    if (!ctx) return;
    const { clickSound, volume } = this.preferences.prefs();
    const loud = { accent: 0.9, beat: 0.6, sub: 0.3 }[level] * (volume / 100);
    if (loud <= 0) return;
    const voice = CLICK_VOICES[clickSound];
    const out = ctx.createGain();
    out.gain.setValueAtTime(loud, time);
    out.gain.exponentialRampToValueAtTime(0.001, time + voice.decay);
    out.connect(ctx.destination);
    let input: AudioNode = out;
    if (voice.band) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = voice.band;
      filter.Q.value = 1.2;
      filter.connect(out);
      input = filter;
    }
    for (const freq of voice.freqs[level]) {
      const osc = ctx.createOscillator();
      osc.type = voice.wave;
      osc.frequency.value = freq;
      osc.connect(input);
      osc.start(time);
      osc.stop(time + voice.decay + 0.01);
    }
  }

  /** Asks the device not to dim the screen while playing (Settings → Keep the screen on). */
  private keepScreenOn(): void {
    const wakeLock = (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
    if (!this.preferences.prefs().keepAwake || !wakeLock || this.wakeLock) return;
    wakeLock.request('screen').then(
      (lock) => {
        if (this.isPlaying) this.wakeLock = lock;
        else void lock.release();
      },
      () => undefined, // Not allowed (e.g. battery saver): the screen may dim.
    );
  }

  private releaseScreen(): void {
    void this.wakeLock?.release().catch(() => undefined);
    this.wakeLock = null;
  }

  /** Whether the beat dots light up: while playing, unless turned off in Settings. */
  get showBeat(): boolean {
    return this.isPlaying && this.preferences.prefs().flash;
  }

  private flashBeat(beat: number, sub: number, runId: number): void {
    if (runId !== this.runId || !this.isPlaying) return;
    this.currentBeat = beat;
    this.currentSub = sub;
    if (sub === 0) {
      if (beat === 0) this.currentBar++;
      if (this.barsTarget) {
        const beatsDone = (this.currentBar - 1) * this.beatsPerBar + beat + 1;
        this.barProgress = Math.min(100, (beatsDone / (this.barsTarget * this.beatsPerBar)) * 100);
      }
    }
    if (!this.preferences.prefs().flash) return;
    this.pulse = true;
    window.setTimeout(() => (this.pulse = false), 90);
  }

  // ----- User controls -----

  /** Italian tempo marking for the current BPM, e.g. "Moderato". */
  get tempoName(): string {
    return tempoName(this.bpm);
  }

  /** Where the slider's filled part ends, 0–100. */
  get bpmPercent(): number {
    return ((this.bpm - this.minBpm) / (this.maxBpm - this.minBpm)) * 100;
  }

  /** Space starts or stops; ↑ and ↓ change the tempo (with Shift, by 5). */
  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (handlesKeysItself(event.target)) return;
    if (event.key === ' ') {
      event.preventDefault();
      this.toggle();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const step = event.shiftKey ? 5 : 1;
      this.nudgeBpm(event.key === 'ArrowUp' ? step : -step);
    }
  }

  onBpmChange(value: number): void {
    this.bpm = Math.min(this.maxBpm, Math.max(this.minBpm, Math.round(value)));
  }

  nudgeBpm(delta: number): void {
    this.onBpmChange(this.bpm + delta);
  }

  onBeatsPerBarChange(): void {
    this.currentBeat = 0;
    this.currentSub = 0;
    this.schedulingBeat = 0;
    this.schedulingSub = 0;
  }

  nudgeBeatsPerBar(delta: number): void {
    const currentIndex = this.barOptions.indexOf(this.beatsPerBar);
    const nextIndex = Math.min(this.barOptions.length - 1, Math.max(0, currentIndex + delta));
    this.beatsPerBar = this.barOptions[nextIndex];
    this.onBeatsPerBarChange();
  }

  tapTempo(): void {
    const now = performance.now();
    this.tapTimes = this.tapTimes.filter((t) => now - t < 2500);
    this.tapTimes.push(now);
    if (this.tapTimes.length < 2) return;

    const intervals: number[] = [];
    for (let i = 1; i < this.tapTimes.length; i++) {
      intervals.push(this.tapTimes[i] - this.tapTimes[i - 1]);
    }
    const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    this.onBpmChange(60000 / avgMs);
  }

  // ----- Settings snapshot (used by Metronome Plus blocks) -----

  getSettings(): MetronomeSettings {
    return {
      bpm: this.bpm,
      beatsPerBar: this.beatsPerBar,
      subdivision: this.subdivision,
      accents: this.accents.filter((b) => b < this.beatsPerBar).sort((a, b) => a - b),
      bars: normalizeBars(this.barsToPlay) ?? 0,
    };
  }

  /** Applies saved settings, ignoring values outside the supported options. */
  applySettings(settings: MetronomeSettings): void {
    this.onBpmChange(settings.bpm);

    if (this.barOptions.includes(settings.beatsPerBar) && settings.beatsPerBar !== this.beatsPerBar) {
      this.beatsPerBar = settings.beatsPerBar;
      this.onBeatsPerBarChange();
    }

    if (this.subdivisionOptions.some((o) => o.value === settings.subdivision)) {
      this.subdivision = settings.subdivision;
    }

    this.accents = normalizeAccents(settings.accents, this.beatsPerBar);

    // The bars field is locked while playing, so only change it when stopped.
    if (!this.isPlaying) {
      this.barsToPlay = normalizeBars(settings.bars);
    }
  }

  isAccented(beat: number): boolean {
    return this.accents.includes(beat);
  }

  /** Turns the strong click on/off for one beat of the bar (clicking its dot). */
  toggleAccent(beat: number): void {
    if (beat < 0 || beat >= this.beatsPerBar) return;
    this.accents = this.isAccented(beat)
      ? this.accents.filter((b) => b !== beat)
      : [...this.accents, beat].sort((a, b) => a - b);
  }

  get beatDots(): number[] {
    return Array.from({ length: this.beatsPerBar }, (_, i) => i);
  }

  ngOnDestroy(): void {
    this.stop();
    this.audioCtx?.close();
  }
}

/** How each click sound is made: oscillator wave and pitches per level, length, optional band-pass. */
const CLICK_VOICES: Record<ClickSound, {
  wave: OscillatorType;
  decay: number;
  band?: number;
  freqs: Record<'accent' | 'beat' | 'sub', number[]>;
}> = {
  // The original click.
  wood: { wave: 'sine', decay: 0.04, freqs: { accent: [1600], beat: [1100], sub: [700] } },
  rim: { wave: 'square', decay: 0.025, band: 2500, freqs: { accent: [1900, 2650], beat: [1500, 2100], sub: [1200, 1700] } },
  // Two detuned square waves through a band-pass, like a drum machine cowbell.
  cowbell: { wave: 'square', decay: 0.12, band: 1000, freqs: { accent: [587, 845], beat: [540, 800], sub: [470, 700] } },
  beep: { wave: 'triangle', decay: 0.09, freqs: { accent: [1760], beat: [1320], sub: [880] } },
};

/** Tempo markings by their lowest BPM, fastest first. */
const TEMPO_NAMES: readonly [number, string][] = [
  [200, 'Prestissimo'],
  [168, 'Presto'],
  [120, 'Allegro'],
  [98, 'Moderato'],
  [76, 'Andante'],
  [66, 'Adagio'],
  [60, 'Larghetto'],
  [40, 'Largo'],
  [0, 'Grave'],
];

/** Italian tempo marking for a BPM, e.g. 100 → "Moderato". */
export function tempoName(bpm: number): string {
  return TEMPO_NAMES.find(([min]) => bpm >= min)![1];
}

/**
 * Whether the key press belongs to a control that uses Space or the arrows
 * itself (fields, selects, sliders, buttons, links) or to an open dialog.
 */
function handlesKeysItself(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.closest('[role="dialog"]')) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName);
}

/** Unique, sorted, whole beat indexes within the bar. */
export function normalizeAccents(accents: readonly number[] | null | undefined, beatsPerBar: number): number[] {
  const valid = (accents ?? []).filter((b) => Number.isInteger(b) && b >= 0 && b < beatsPerBar);
  return [...new Set(valid)].sort((a, b) => a - b);
}

/** Whole number of bars to play, or null for "play indefinitely" (empty, 0, invalid). */
export function normalizeBars(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1 ? Math.floor(value) : null;
}
