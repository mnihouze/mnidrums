import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MetronomePlusComponent } from './metronome-plus.component';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { MetronomeChainsService } from '../../services/metronome-chains.service';
import { MetronomeChain, MetronomeSettings } from '../../models/metronome-settings';
import { stubAudioContext } from '../../../testing/fake-audio-context';
import { LAST_SETTINGS_STORAGE_KEY, LastSettingsService } from '../../services/last-settings.service';

const settings = (bpm: number, bars: number, beatsPerBar = 4): MetronomeSettings => ({
  bpm,
  beatsPerBar,
  subdivision: 1,
  accents: [0],
  bars,
});

describe('MetronomePlusComponent', () => {
  let fixture: ComponentFixture<MetronomePlusComponent>;
  let component: MetronomePlusComponent;
  let store: MetronomeBlocksService;
  let chains: MetronomeChainsService;
  let el: HTMLElement;
  let ids: Record<string, string>;

  const playingName = () => component.currentBlock?.name ?? null;
  const render = () => fixture.detectChanges();
  const button = (label: string) => el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const text = (selector: string) => el.querySelector(selector)?.textContent?.trim() ?? null;

  /** Advances fake time a little past `seconds`, so a block that long has finished. */
  const elapse = (seconds: number) => vi.advanceTimersByTime(seconds * 1000 + 150);

  beforeEach(async () => {
    vi.useFakeTimers();
    localStorage.clear();
    stubAudioContext();

    await TestBed.configureTestingModule({
      imports: [MetronomePlusComponent, NoopAnimationsModule],
    }).compileComponents();

    store = TestBed.inject(MetronomeBlocksService);
    chains = TestBed.inject(MetronomeChainsService);
    fixture = TestBed.createComponent(MetronomePlusComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;

    store.add('Warm-up', settings(60, 1)); // 1 bar of 4 beats at 60 BPM = 4 s
    store.add('Groove', settings(120, 4, 3)); // 4 bars of 3 beats at 120 BPM = 6 s
    store.add('Cool-down', settings(60, 1)); // 4 s
    ids = Object.fromEntries(store.blocks.map((b) => [b.name, b.id]));
    render();
  });

  afterEach(() => {
    component.metronome.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function addChain(names = ['Warm-up', 'Groove', 'Cool-down'], repeat = false): MetronomeChain {
    const chain = chains.add('Routine', names.map((n) => ids[n]), repeat);
    render();
    return chain;
  }

  it('is the Metronome page, with a "How it works" dialog', () => {
    expect(text('h1')).toBe('Metronome');
    expect(el.querySelector('dialog')).toBeNull();

    el.querySelector<HTMLButtonElement>('.help-link')!.click();
    render();
    const dialog = el.querySelector('app-how-it-works-dialog dialog')!;
    expect(dialog.querySelector('h2')?.textContent?.trim()).toBe('How the metronome works');
    expect(Array.from(dialog.querySelectorAll('li b')).map((b) => b.textContent?.trim())).toEqual([
      'Set the metronome',
      'Save it as a block',
      'Chain blocks together',
      'Play the chain',
    ]);

    Array.from(dialog.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Got it')!.click();
    render();
    expect(el.querySelector('app-how-it-works-dialog')).toBeNull();
  });

  describe('last settings', () => {
    const saved: MetronomeSettings = { bpm: 137, beatsPerBar: 3, subdivision: 2, accents: [0, 2], bars: 8 };

    it('opens with the settings last used', () => {
      TestBed.inject(LastSettingsService).save(saved);
      const again = TestBed.createComponent(MetronomePlusComponent);
      again.detectChanges();
      expect(again.componentInstance.metronome.getSettings()).toEqual(saved);
      again.destroy();
    });

    it('remembers the settings when leaving the page', () => {
      component.metronome.applySettings(saved);
      fixture.destroy();
      expect(TestBed.inject(LastSettingsService).settings).toEqual(saved);
      expect(JSON.parse(localStorage.getItem(LAST_SETTINGS_STORAGE_KEY)!)).toEqual(saved);
    });
  });

  it('puts the metronome beside the blocks and the saved chains', () => {
    const metronome = el.querySelector('.kit-columns > app-metronome');
    const side = el.querySelector('.kit-columns > .kit-side');
    expect(metronome).not.toBeNull();
    const [blocks, chainList] = Array.from(side!.children).map((c) => c.tagName.toLowerCase());
    expect([blocks, chainList]).toEqual(['app-metronome-blocks', 'app-metronome-chains']);
  });

  it('plays each block of a chain for its bars, then the next, then stops', () => {
    addChain();
    button('Start Routine').click();
    render();

    expect(component.activeChainId).not.toBeNull();
    expect(playingName()).toBe('Warm-up');
    expect(component.metronome.isPlaying).toBe(true);
    expect(component.metronome.bpm).toBe(60);
    expect(text('.now-playing .status')).toBe('Now playing · Block 1 of 3 · Warm-up');
    expect(text('.chain-steps .current')).toBe('Warm-up');

    elapse(4);
    render();
    expect(playingName()).toBe('Groove');
    expect(component.metronome.bpm).toBe(120);
    expect(component.metronome.beatsPerBar).toBe(3);
    expect(component.metronome.barsTarget).toBe(4);
    expect(text('.bar-label')).toMatch(/^Bar \d \/ 4$/);

    elapse(3);
    expect(playingName()).toBe('Groove'); // 6-second block still running

    elapse(3);
    expect(playingName()).toBe('Cool-down');

    elapse(4);
    render();
    expect(component.activeChainId).toBeNull();
    expect(component.metronome.isPlaying).toBe(false);
    expect(el.querySelector('.now-playing')).toBeNull();
  });

  it('highlights the playing block in the blocks list', () => {
    addChain();
    component.startChain(chains.chains[0].id);
    render();

    const items = el.querySelectorAll('.block-item');
    expect(items[0].classList).toContain('playing');
    expect(items[1].classList).not.toContain('playing');
  });

  it('loops back to the first block when the chain repeats', () => {
    addChain(undefined, true);
    component.startChain(chains.chains[0].id);

    elapse(14.5);
    expect(component.activeChainId).not.toBeNull();
    expect(playingName()).toBe('Warm-up');
  });

  it('the Repeat chain switch on the playing chain saves the setting', () => {
    const chain = addChain();
    component.startChain(chain.id);
    render();

    const repeat = el.querySelector<HTMLButtonElement>('.repeat-btn')!;
    expect(repeat.getAttribute('aria-pressed')).toBe('false');
    repeat.click();
    render();

    expect(chains.chains[0].repeat).toBe(true);
    expect(repeat.getAttribute('aria-pressed')).toBe('true');
  });

  it('pauses on the current block and resumes it from its first bar', () => {
    const chain = addChain();
    component.startChain(chain.id);
    component.skipNext(); // Groove
    render();

    button('Pause Routine').click();
    render();
    expect(component.paused).toBe(true);
    expect(component.metronome.isPlaying).toBe(false);
    expect(text('.now-playing .status')).toBe('Paused · Block 2 of 3 · Groove');
    elapse(60);
    expect(playingName()).toBe('Groove');

    button('Resume Routine').click();
    render();
    expect(component.paused).toBe(false);
    expect(component.metronome.isPlaying).toBe(true);
    expect(component.metronome.bpm).toBe(120);
  });

  it('stopping the metronome itself ends the chain', () => {
    addChain();
    component.startChain(chains.chains[0].id);

    component.metronome.toggle();

    expect(component.activeChainId).toBeNull();
    elapse(60);
    expect(component.metronome.isPlaying).toBe(false);
  });

  it('playing a block on its own ends the chain', () => {
    addChain();
    component.startChain(chains.chains[0].id);
    render();

    button('Play Cool-down').click();
    render();

    expect(component.activeChainId).toBeNull();
    expect(component.metronome.isPlaying).toBe(true);
    expect(el.querySelectorAll('.block-item')[2].classList).toContain('playing');
  });

  it('skips to the next and previous block from the chain card', () => {
    addChain();
    component.startChain(chains.chains[0].id);
    render();

    button('Next block').click();
    expect(playingName()).toBe('Groove');
    expect(component.metronome.barsTarget).toBe(4);

    button('Next block').click();
    expect(playingName()).toBe('Cool-down');

    button('Previous block').click();
    expect(playingName()).toBe('Groove');
    expect(component.chainRunning).toBe(true);
  });

  it('keeps playing a block without a bar count until Next is pressed', () => {
    store.add('Free', settings(100, 0));
    ids['Free'] = store.blocks[3].id;
    addChain(['Free', 'Warm-up']);
    component.startChain(chains.chains[0].id);
    render();

    expect(text('.bar-label')).toContain('∞');
    expect(el.querySelector('.now-playing .kit-progress')).toBeNull();

    elapse(120);
    expect(playingName()).toBe('Free');
    expect(component.metronome.isPlaying).toBe(true);

    component.skipNext();
    expect(playingName()).toBe('Warm-up');
  });

  it('plays a chain in its own order, repeating blocks as needed', () => {
    addChain(['Cool-down', 'Warm-up', 'Cool-down']);
    component.startChain(chains.chains[0].id);

    expect(playingName()).toBe('Cool-down');
    elapse(4);
    expect(playingName()).toBe('Warm-up');
    elapse(4);
    expect(playingName()).toBe('Cool-down');
    expect(component.currentPosition).toBe(2);
    elapse(4);
    expect(component.activeChainId).toBeNull();
  });

  it('skips steps whose block was deleted', () => {
    const chain = addChain();
    store.remove(ids['Groove']);

    component.startChain(chain.id);
    elapse(4);
    expect(playingName()).toBe('Cool-down');
  });

  it('follows edits made to the chain while it plays', () => {
    const chain = addChain(['Warm-up', 'Groove']);
    component.startChain(chain.id);
    chains.updateSteps(chain.id, [ids['Warm-up'], ids['Cool-down']]);

    elapse(4);
    expect(playingName()).toBe('Cool-down');
  });

  it('continues with the next block if the playing one is deleted', () => {
    const chain = addChain();
    component.startChain(chain.id);
    component.skipNext(); // Groove
    store.remove(component.currentBlockId!);

    elapse(6);
    expect(playingName()).toBe('Cool-down');
  });

  it('ignores a chain that does not exist', () => {
    component.startChain('missing');
    expect(component.activeChainId).toBeNull();
    expect(component.metronome.isPlaying).toBe(false);
  });

  it('shows the phone player bar only while a chain is active', () => {
    expect(el.querySelector('.player-bar')).toBeNull();

    addChain();
    component.startChain(chains.chains[0].id);
    render();

    expect(text('.player-bar-status')).toBe('Block 1 of 3 · Bar 1 / 1');
    expect(text('.player-bar-name')).toBe('Warm-up · 60 BPM');
    el.querySelector<HTMLButtonElement>('.player-bar .main-btn')!.click();
    expect(component.paused).toBe(true);
  });
});
