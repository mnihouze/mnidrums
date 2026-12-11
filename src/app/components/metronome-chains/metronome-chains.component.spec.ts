import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Dialog } from '@angular/cdk/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MetronomeChainsComponent } from './metronome-chains.component';
import { ChainEditorComponent } from '../chain-editor/chain-editor.component';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { MetronomeChainsService } from '../../services/metronome-chains.service';
import { MetronomeChain, MetronomeSettings } from '../../models/metronome-settings';

const settings = (bpm: number, bars: number): MetronomeSettings => ({
  bpm,
  beatsPerBar: 4,
  subdivision: 1,
  accents: [0],
  bars,
});

describe('MetronomeChainsComponent', () => {
  let fixture: ComponentFixture<MetronomeChainsComponent>;
  let component: MetronomeChainsComponent;
  let blocks: MetronomeBlocksService;
  let chains: MetronomeChainsService;
  let el: HTMLElement;
  let ids: Record<string, string>;

  const render = () => fixture.detectChanges();
  const byLabel = (label: string, root: ParentNode = el) =>
    root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const chainItems = () => Array.from(el.querySelectorAll<HTMLElement>('.chain-item'));

  function addBlocks(): void {
    // Warm-up: 1 bar at 80 BPM = 3 s; Groove: 2 bars at 100 = 4.8 s; Cool-down: 3 bars at 120 = 6 s.
    ['Warm-up', 'Groove', 'Cool-down'].forEach((n, i) => blocks.add(n, settings(80 + i * 20, i + 1)));
    ids = Object.fromEntries(blocks.blocks.map((b) => [b.name, b.id]));
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MetronomeChainsComponent, NoopAnimationsModule],
    }).compileComponents();

    blocks = TestBed.inject(MetronomeBlocksService);
    chains = TestBed.inject(MetronomeChainsService);
    fixture = TestBed.createComponent(MetronomeChainsComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
  });

  afterEach(() => {
    TestBed.inject(Dialog).closeAll();
    vi.restoreAllMocks();
  });

  it('asks for blocks first and disables New chain when there are none', () => {
    render();
    expect(el.querySelector('.empty-msg')?.textContent).toContain('Save some blocks first');
    expect(el.querySelector<HTMLButtonElement>('.new-chain-btn')!.disabled).toBe(true);
  });

  it('shows each chain with its length and its blocks in order', () => {
    addBlocks();
    chains.add('Daily', [ids['Groove'], ids['Warm-up'], ids['Groove']]);
    render();

    const item = chainItems()[0];
    expect(item.querySelector('.chain-name')?.textContent).toBe('Daily');
    // 2 + 1 + 2 bars; 4.8 + 3 + 4.8 = 12.6 s, rounded to 15 s.
    expect(item.querySelector('.chain-summary')?.textContent).toBe('3 blocks · 5 bars · about 15 s');
    expect(item.querySelector('.chain-steps')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Groove → Warm-up → Groove',
    );
  });

  it('New chain and the pencil open the chain editor', () => {
    addBlocks();
    const chain = chains.add('Routine', [ids['Groove']]);
    render();
    const open = vi.spyOn(TestBed.inject(Dialog), 'open');

    el.querySelector<HTMLButtonElement>('.new-chain-btn')!.click();
    byLabel('Edit Routine').click();

    expect(open).toHaveBeenCalledTimes(2);
    expect(open.mock.calls[0][0]).toBe(ChainEditorComponent);
    expect(open.mock.calls[0][1]?.data).toEqual({ chainId: null });
    expect(open.mock.calls[1][1]?.data).toEqual({ chainId: chain.id });
  });

  it('emits toggle with the chain', () => {
    addBlocks();
    chains.add('Routine', [ids['Groove']]);
    render();

    const played: MetronomeChain[] = [];
    component.toggle.subscribe((c) => played.push(c));
    byLabel('Start Routine').click();

    expect(played.map((c) => c.name)).toEqual(['Routine']);
  });

  it('cannot play a chain whose blocks were all deleted', () => {
    addBlocks();
    chains.add('Empty', [ids['Groove']]);
    blocks.remove(ids['Groove']);
    render();

    expect(byLabel('Start Empty').disabled).toBe(true);
    expect(chainItems()[0].querySelector('.chain-summary')?.textContent).toBe('Its blocks were deleted');
  });

  it('shows the player controls only on the active chain', () => {
    addBlocks();
    const a = chains.add('A', [ids['Warm-up'], ids['Groove']]);
    chains.add('B', [ids['Groove']]);
    fixture.componentRef.setInput('activeChainId', a.id);
    fixture.componentRef.setInput('position', 1);
    fixture.componentRef.setInput('barLabel', 'Bar 2 / 2');
    fixture.componentRef.setInput('barPercent', 50);
    render();

    const [first, second] = chainItems();
    expect(first.classList).toContain('playing');
    expect(second.classList).not.toContain('playing');
    expect(first.querySelector('.status')?.textContent).toBe('Now playing · Block 2 of 2 · Groove');
    expect(first.querySelector('.chain-steps .current')?.textContent).toBe('Groove');
    expect(first.querySelector('.bar-label')?.textContent).toBe('Bar 2 / 2');
    expect(first.querySelector<HTMLElement>('.kit-progress span')!.style.width).toBe('50%');
    expect(byLabel('Pause A')).not.toBeNull();
    expect(second.querySelector('.now-playing')).toBeNull();

    const events: string[] = [];
    component.previous.subscribe(() => events.push('previous'));
    component.next.subscribe(() => events.push('next'));
    byLabel('Previous block').click();
    byLabel('Next block').click();
    expect(events).toEqual(['previous', 'next']);
  });

  it('labels a paused chain as paused, with a Resume button', () => {
    addBlocks();
    const a = chains.add('A', [ids['Warm-up']]);
    fixture.componentRef.setInput('activeChainId', a.id);
    fixture.componentRef.setInput('paused', true);
    render();

    expect(el.querySelector('.status')?.textContent).toBe('Paused · Block 1 of 1 · Warm-up');
    expect(byLabel('Resume A')).not.toBeNull();
  });

  it('reorders and deletes chains', () => {
    addBlocks();
    chains.add('A', [ids['Groove']]);
    chains.add('B', [ids['Groove']]);
    render();

    expect(byLabel('Move chain up', chainItems()[0]).disabled).toBe(true);
    expect(byLabel('Move chain down', chainItems()[1]).disabled).toBe(true);

    byLabel('Move chain down', chainItems()[0]).click();
    render();
    expect(chains.chains.map((c) => c.name)).toEqual(['B', 'A']);

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    byLabel('Delete B').click();
    render();
    expect(chains.chains.map((c) => c.name)).toEqual(['A']);
  });

  it('reorders chains with the drag handle (phones), by dragging or with the arrow keys', () => {
    addBlocks();
    ['A', 'B', 'C'].forEach((n) => chains.add(n, [ids['Groove']]));
    render();

    const handle = byLabel('Drag to reorder A');
    expect(handle.classList).toContain('cdk-drag-handle');

    component.onDrop({ previousIndex: 0, currentIndex: 2 } as never);
    render();
    expect(chains.chains.map((c) => c.name)).toEqual(['B', 'C', 'A']);

    byLabel('Drag to reorder A').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    render();
    expect(chains.chains.map((c) => c.name)).toEqual(['B', 'A', 'C']);
  });
});
