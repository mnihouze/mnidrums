import { ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MetronomeBlocksComponent, describeSettings } from './metronome-blocks.component';
import { MetronomeComponent } from '../metronome/metronome.component';
import { MetronomeSaveComponent } from '../metronome-save/metronome-save.component';
import { MetronomeChainsService } from '../../services/metronome-chains.service';
import { ptBR } from '../../i18n/pt-BR';
import { stubAudioContext } from '../../../testing/fake-audio-context';

@Component({
  // The tests set host fields directly, so it must not be OnPush (the v22 default).
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MetronomeComponent, MetronomeBlocksComponent, MetronomeSaveComponent],
  template: `
    <app-metronome #m><app-metronome-save [metronome]="m" [(loadedBlockId)]="loadedId" /></app-metronome>
    <app-metronome-blocks [metronome]="m" [playingBlockId]="playingId" [(loadedBlockId)]="loadedId"></app-metronome-blocks>
  `,
})
class HostComponent {
  @ViewChild(MetronomeComponent, { static: true }) metronome!: MetronomeComponent;
  @ViewChild(MetronomeBlocksComponent, { static: true }) blocks!: MetronomeBlocksComponent;
  @ViewChild(MetronomeSaveComponent, { static: true }) save!: MetronomeSaveComponent;
  playingId: string | null = null;
  loadedId: string | null = null;
}

describe('describeSettings', () => {
  it('summarises timed blocks', () => {
    expect(describeSettings({ bpm: 140, beatsPerBar: 3, subdivision: 2, accents: [], bars: 5 })).toBe(
      '140 BPM · 3/4 · ♫ · 5 bars',
    );
  });

  it('says nonstop for blocks without a bar count', () => {
    expect(describeSettings({ bpm: 90, beatsPerBar: 4, subdivision: 1, accents: [0], bars: 0 })).toBe(
      '90 BPM · 4/4 · ♩ · nonstop',
    );
  });

  it('can describe a block in Portuguese', () => {
    expect(
      describeSettings({ bpm: 140, beatsPerBar: 3, subdivision: 2, accents: [0, 2], bars: 1 }, ptBR.summary),
    ).toBe('140 BPM · 3/4 · ♫ · 1 compasso');
    expect(describeSettings({ bpm: 90, beatsPerBar: 4, subdivision: 4, accents: [], bars: 0 }, ptBR.summary)).toBe(
      '90 BPM · 4/4 · ♬ · sem parar',
    );
  });
});

describe('MetronomeBlocksComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let component: MetronomeBlocksComponent;
  let el: HTMLElement;

  const render = () => fixture.detectChanges();
  const blockItems = () => Array.from(el.querySelectorAll<HTMLElement>('.block-item'));
  const blockNames = () => blockItems().map((li) => li.querySelector('.block-name')?.textContent?.trim());
  const button = (root: ParentNode, label: string) =>
    root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;

  function saveBlock(name: string, bpm: number): void {
    host.metronome.bpm = bpm;
    host.save.newName = name;
    host.save.saveNew();
    render();
  }

  beforeEach(async () => {
    localStorage.clear();
    stubAudioContext();

    await TestBed.configureTestingModule({
      imports: [HostComponent, NoopAnimationsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    component = host.blocks;
    el = fixture.nativeElement;
    render();
  });

  afterEach(() => {
    host.metronome.stop();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows an empty message when there are no blocks', () => {
    expect(el.querySelector('.empty-msg')).not.toBeNull();
    expect(el.querySelector('.count')).toBeNull();
    expect(blockItems().length).toBe(0);
  });

  it('Play loads a block into the metronome and starts it; pressing again stops it', () => {
    saveBlock('Slow', 60);
    saveBlock('Fast', 180);
    host.metronome.bpm = 100;

    button(el, 'Play Slow').click();
    render();

    expect(host.metronome.bpm).toBe(60);
    expect(host.metronome.isPlaying).toBe(true);
    expect(blockItems()[0].classList).toContain('playing');
    expect(blockItems()[1].classList).not.toContain('playing');
    expect(blockItems()[0].classList).toContain('loaded');
    expect(blockItems()[0].querySelector('.loaded-badge')?.textContent?.trim()).toBe('Loaded');
    expect(host.loadedId).toBe(component.blocks[0].id);

    button(el, 'Stop Slow').click();
    render();
    expect(host.metronome.isPlaying).toBe(false);
    expect(blockItems()[0].classList).not.toContain('playing');
  });

  it('Play on another block switches to it', () => {
    saveBlock('Slow', 60);
    saveBlock('Fast', 180);
    button(el, 'Play Slow').click();

    button(el, 'Play Fast').click();
    render();

    expect(host.metronome.bpm).toBe(180);
    expect(host.metronome.isPlaying).toBe(true);
    expect(blockItems()[1].classList).toContain('playing');
  });

  it('highlights the block a chain is playing', () => {
    saveBlock('A', 80);
    saveBlock('B', 90);
    host.playingId = component.blocks[1].id;
    render();

    expect(blockItems()[0].classList).not.toContain('playing');
    expect(blockItems()[1].classList).toContain('playing');
    expect(button(el, 'Stop B')).not.toBeNull();
  });

  it('reorders blocks with the up and down icons', () => {
    saveBlock('A', 80);
    saveBlock('B', 90);
    saveBlock('C', 100);

    expect(button(blockItems()[0], 'Move block up').disabled).toBe(true);
    expect(button(blockItems()[2], 'Move block down').disabled).toBe(true);

    button(blockItems()[0], 'Move block down').click();
    render();
    expect(blockNames()).toEqual(['B', 'A', 'C']);

    button(blockItems()[2], 'Move block up').click();
    render();
    expect(blockNames()).toEqual(['B', 'C', 'A']);
  });

  it('reorders blocks with the drag handle (phones), by dragging or with the arrow keys', () => {
    saveBlock('A', 80);
    saveBlock('B', 90);
    saveBlock('C', 100);

    const handle = button(blockItems()[0], 'Drag to reorder A');
    expect(handle.classList).toContain('cdk-drag-handle');

    component.onDrop({ previousIndex: 0, currentIndex: 2 } as never);
    render();
    expect(blockNames()).toEqual(['B', 'C', 'A']);

    button(el, 'Drag to reorder A').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    render();
    expect(blockNames()).toEqual(['B', 'A', 'C']);
  });

  it('shows each icon’s label as a tooltip, in the order of the design', () => {
    saveBlock('Groove', 80);
    const icons = Array.from(blockItems()[0].querySelectorAll<HTMLButtonElement>('.block-actions button'));
    expect(icons.map((b) => b.title)).toEqual([
      'Rename Groove',
      'Move block up',
      'Move block down',
      'Delete Groove',
    ]);
    expect(icons.every((b) => b.title === b.getAttribute('aria-label'))).toBe(true);
  });

  it('renames a block inline with Enter', async () => {
    saveBlock('Old', 80);

    button(el, 'Rename Old').click();
    render();
    await new Promise((r) => setTimeout(r));

    const input = el.querySelector<HTMLInputElement>('.rename-input')!;
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('Old');
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 3]);

    input.value = 'New name';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    render();

    expect(el.querySelector('.rename-input')).toBeNull();
    expect(blockNames()).toEqual(['New name']);
  });

  it('renames with the Save button, and Cancel keeps the old name', () => {
    saveBlock('Keep', 80);
    component.startRename(component.blocks[0]);
    render();

    let input = el.querySelector<HTMLInputElement>('.rename-input')!;
    input.value = 'Discard';
    input.dispatchEvent(new Event('input'));
    el.querySelector<HTMLButtonElement>('.rename-row .cancel-btn')!.click();
    render();
    expect(blockNames()).toEqual(['Keep']);

    component.startRename(component.blocks[0]);
    render();
    input = el.querySelector<HTMLInputElement>('.rename-input')!;
    input.value = 'Renamed';
    input.dispatchEvent(new Event('input'));
    el.querySelector<HTMLButtonElement>('.rename-row .kit-gold')!.click();
    render();
    expect(blockNames()).toEqual(['Renamed']);
  });

  it('cancels a rename with Escape', () => {
    saveBlock('Keep', 80);
    component.startRename(component.blocks[0]);
    render();

    const input = el.querySelector<HTMLInputElement>('.rename-input')!;
    input.value = 'Discard';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    render();

    expect(blockNames()).toEqual(['Keep']);
  });

  it('asks before deleting a block that no chain uses', () => {
    saveBlock('A', 80);
    saveBlock('B', 90);

    button(el, 'Delete B').click();
    render();

    const dialog = el.querySelector<HTMLElement>('app-block-delete-dialog')!;
    expect(dialog.querySelector('h2')?.textContent).toBe('Delete “B”?');
    expect(dialog.querySelector('.unused')?.textContent).toBe('This block is not used in any saved chain.');
    expect(blockNames()).toEqual(['A', 'B']);

    dialog.querySelector<HTMLButtonElement>('.confirm')!.click();
    render();

    expect(el.querySelector('app-block-delete-dialog')).toBeNull();
    expect(blockNames()).toEqual(['A']);
    expect(host.loadedId).toBeNull();
  });

  it('lists the chains that use the block and removes it from them', () => {
    saveBlock('A', 80);
    saveBlock('B', 90);
    const [a, b] = component.blocks;
    const chains = TestBed.inject(MetronomeChainsService);
    chains.add('Warm-up', [a.id, b.id, a.id]);
    chains.add('Only B', [b.id]);

    button(el, 'Delete A').click();
    render();

    const dialog = el.querySelector<HTMLElement>('app-block-delete-dialog')!;
    expect(dialog.querySelector('.used strong')?.textContent).toBe('This block is used in 1 saved chain:');
    expect(Array.from(dialog.querySelectorAll('li')).map((li) => li.textContent)).toEqual(['Warm-up (3 → 1 block)']);
    expect(dialog.querySelector('.confirm')?.textContent?.trim()).toBe('Delete and remove from chains');

    dialog.querySelector<HTMLButtonElement>('.confirm')!.click();
    render();

    expect(blockNames()).toEqual(['B']);
    expect(chains.chains.map((c) => c.blockIds)).toEqual([[b.id], [b.id]]);
  });

  it('keeps the block when deletion is cancelled', () => {
    saveBlock('A', 80);

    button(el, 'Delete A').click();
    render();
    el.querySelector<HTMLButtonElement>('app-block-delete-dialog .cancel')!.click();
    render();

    expect(el.querySelector('app-block-delete-dialog')).toBeNull();
    expect(blockNames()).toEqual(['A']);
  });

  it('shows blocks saved in a previous visit', () => {
    saveBlock('Persisted', 110);

    const second = TestBed.createComponent(HostComponent);
    second.detectChanges();

    const names = Array.from((second.nativeElement as HTMLElement).querySelectorAll('.block-name')).map((n) =>
      n.textContent?.trim(),
    );
    expect(names).toEqual(['Persisted']);
  });
});

