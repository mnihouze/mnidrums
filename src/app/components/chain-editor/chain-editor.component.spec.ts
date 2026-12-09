import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChainEditorComponent, ChainEditorData } from './chain-editor.component';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { MetronomeChainsService } from '../../services/metronome-chains.service';
import { MetronomeSettings } from '../../models/metronome-settings';

const settings = (bpm: number, bars: number): MetronomeSettings => ({
  bpm,
  beatsPerBar: 4,
  subdivision: 1,
  accents: [0],
  bars,
});

describe('ChainEditorComponent', () => {
  let fixture: ComponentFixture<ChainEditorComponent>;
  let component: ChainEditorComponent;
  let blocks: MetronomeBlocksService;
  let chains: MetronomeChainsService;
  let el: HTMLElement;
  let ids: Record<string, string>;
  let close: ReturnType<typeof vi.fn>;
  /** What the dialog is opened with; set by open() before the component is created. */
  const data: ChainEditorData = { chainId: null };

  const render = () => fixture.detectChanges();
  const stepNames = () => Array.from(el.querySelectorAll('.step-name')).map((n) => n.textContent?.trim());
  const click = (selector: string) => el.querySelector<HTMLButtonElement>(selector)!.click();

  beforeEach(() => {
    localStorage.clear();
    close = vi.fn();
    TestBed.configureTestingModule({
      imports: [ChainEditorComponent],
      providers: [
        { provide: DialogRef, useValue: { close } },
        { provide: DIALOG_DATA, useValue: data },
      ],
    });
    blocks = TestBed.inject(MetronomeBlocksService);
    chains = TestBed.inject(MetronomeChainsService);
    // Warm-up: 1 bar at 80 BPM = 3 s; Groove: 2 bars at 100 = 4.8 s; Cool-down: 3 bars at 120 = 6 s.
    ['Warm-up', 'Groove', 'Cool-down'].forEach((n, i) => blocks.add(n, settings(80 + i * 20, i + 1)));
    ids = Object.fromEntries(blocks.blocks.map((b) => [b.name, b.id]));
  });

  afterEach(() => vi.restoreAllMocks());

  function open(chainId: string | null): void {
    data.chainId = chainId;
    fixture = TestBed.createComponent(ChainEditorComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    render();
  }

  it('builds and saves a new chain, a block possibly more than once', () => {
    open(null);
    expect(el.querySelector('h2')?.textContent).toBe('New chain');
    expect(el.querySelector('.empty-steps')).not.toBeNull();
    expect(el.querySelector<HTMLButtonElement>('.save-btn')!.disabled).toBe(true);
    expect(el.querySelector('.delete-btn')).toBeNull();

    const name = el.querySelector<HTMLInputElement>('#chain-name')!;
    name.value = 'Daily';
    name.dispatchEvent(new Event('input'));

    for (const block of ['Groove', 'Warm-up', 'Groove']) {
      component.blockToAdd = ids[block];
      click('.add-btn');
    }
    render();

    expect(stepNames()).toEqual(['Groove', 'Warm-up', 'Groove']);
    expect(el.querySelector('.total-text')?.textContent).toContain('5 bars · about 15 s');
    expect(component.optionLabel(blocks.blocks[1])).toBe('Groove (in chain ×2)');

    click('.kit-switch');
    click('.save-btn');

    expect(chains.chains.map((c) => [c.name, c.blockIds, c.repeat])).toEqual([
      ['Daily', [ids['Groove'], ids['Warm-up'], ids['Groove']], true],
    ]);
    expect(close).toHaveBeenCalled();
  });

  it('uses a default name when none is given', () => {
    open(null);
    component.addStep(); // the first block is preselected
    component.save();
    expect(chains.chains[0].name).toBe('Chain 1');
  });

  it('shows the selected block’s settings under the picker', () => {
    open(null);
    expect(el.querySelector('.add-row + .kit-hint')?.textContent).toBe('80 BPM · 4/4 · ♩ · 1 bar');
  });

  it('edits an existing chain: name, removed step, repeat', () => {
    const chain = chains.add('Old', [ids['Warm-up'], ids['Groove']]);
    open(chain.id);
    expect(el.querySelector('h2')?.textContent).toBe('Edit chain');
    expect(stepNames()).toEqual(['Warm-up', 'Groove']);

    component.name = 'New';
    el.querySelector<HTMLButtonElement>('button[aria-label="Remove Warm-up from the chain"]')!.click();
    component.repeat = true;
    component.save();

    expect(chains.chains).toEqual([{ id: chain.id, name: 'New', blockIds: [ids['Groove']], repeat: true }]);
  });

  it('reorders steps by dragging', () => {
    const chain = chains.add('C', [ids['Warm-up'], ids['Groove'], ids['Cool-down']]);
    open(chain.id);

    component.onDrop({ previousIndex: 0, currentIndex: 2 } as never);
    render();
    expect(stepNames()).toEqual(['Groove', 'Cool-down', 'Warm-up']);
  });

  it('drops steps whose block was deleted', () => {
    const chain = chains.add('C', [ids['Warm-up'], ids['Groove']]);
    blocks.remove(ids['Groove']);
    open(chain.id);

    expect(stepNames()).toEqual(['Warm-up']);
    component.save();
    expect(chains.chains[0].blockIds).toEqual([ids['Warm-up']]);
  });

  it('cancel saves nothing', () => {
    const chain = chains.add('C', [ids['Warm-up']]);
    open(chain.id);
    component.name = 'Changed';
    click('.cancel-btn');

    expect(chains.chains[0].name).toBe('C');
    expect(close).toHaveBeenCalled();
  });

  it('deletes the chain after confirming', () => {
    const chain = chains.add('C', [ids['Warm-up']]);
    open(chain.id);
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    click('.delete-btn');

    expect(chains.chains).toEqual([]);
    expect(close).toHaveBeenCalled();
  });
});
