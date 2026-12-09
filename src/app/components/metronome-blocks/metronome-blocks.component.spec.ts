import { ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MetronomeBlocksComponent, describeSettings } from './metronome-blocks.component';
import { MetronomeComponent } from '../metronome/metronome.component';
import { ptBR } from '../../i18n/pt-BR';
import { stubAudioContext } from '../../../testing/fake-audio-context';

@Component({
  // The tests set host fields directly, so it must not be OnPush (the v22 default).
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MetronomeComponent, MetronomeBlocksComponent],
  template: `
    <app-metronome #m></app-metronome>
    <app-metronome-blocks [metronome]="m" [playingBlockId]="playingId"></app-metronome-blocks>
  `,
})
class HostComponent {
  @ViewChild(MetronomeComponent, { static: true }) metronome!: MetronomeComponent;
  @ViewChild(MetronomeBlocksComponent, { static: true }) blocks!: MetronomeBlocksComponent;
  playingId: string | null = null;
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
    component.newBlockName = name;
    component.saveCurrent();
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

  it('saves the current metronome settings as a named block', () => {
    host.metronome.bpm = 140;
    host.metronome.beatsPerBar = 3;
    host.metronome.subdivision = 2;
    host.metronome.accents = [];
    host.metronome.barsToPlay = 5;

    const input = el.querySelector<HTMLInputElement>('input[name="newBlockName"]')!;
    input.value = 'Waltz';
    input.dispatchEvent(new Event('input'));
    el.querySelector<HTMLFormElement>('form.save-row')!.dispatchEvent(new Event('submit'));
    render();

    expect(blockNames()).toEqual(['Waltz']);
    expect(blockItems()[0].querySelector('.block-summary')?.textContent).toBe('140 BPM · 3/4 · ♫ · 5 bars');
    expect(el.querySelector('.count')?.textContent).toBe('1');
    expect(component.newBlockName).toBe('');
  });

  it('explains what Replace would save right now', () => {
    saveBlock('A', 80);
    host.metronome.bpm = 120;
    render();

    expect(el.querySelector('.kit-hint')?.textContent).toBe(
      'The refresh icon overwrites a block with what the metronome is set to now: 120 BPM · 4/4 · ♩ · nonstop.',
    );
  });

  it('clears the name field even when typing and submitting happen in one change-detection pass', async () => {
    const input = el.querySelector<HTMLInputElement>('input[name="newBlockName"]')!;
    const form = el.querySelector<HTMLFormElement>('form.save-row')!;

    // No detectChanges between typing and submitting.
    input.value = 'First';
    input.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    render();
    await fixture.whenStable();

    expect(input.value).toBe('');

    input.value = 'Second';
    input.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    render();

    expect(blockNames()).toEqual(['First', 'Second']);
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

  it('replaces a block with the current settings', () => {
    saveBlock('A', 80);
    host.metronome.bpm = 95;

    button(el, 'Replace A with the current metronome settings').click();
    render();

    expect(blockItems()[0].querySelector('.block-summary')?.textContent).toContain('95 BPM');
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

  it('shows each icon’s label as a tooltip, in the order of the design', () => {
    saveBlock('Groove', 80);
    const icons = Array.from(blockItems()[0].querySelectorAll<HTMLButtonElement>('.block-actions button'));
    expect(icons.map((b) => b.title)).toEqual([
      'Replace Groove with the current metronome settings',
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

  it('deletes a block after confirmation', () => {
    saveBlock('A', 80);
    saveBlock('B', 90);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);

    button(el, 'Delete B').click();
    render();

    expect(confirm).toHaveBeenCalledWith('Delete block "B"?');
    expect(blockNames()).toEqual(['A']);
    expect(component.activeBlockId).toBeNull();
  });

  it('keeps the block when deletion is cancelled', () => {
    saveBlock('A', 80);
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    button(el, 'Delete A').click();
    render();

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

