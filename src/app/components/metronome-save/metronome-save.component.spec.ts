import { ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MetronomeSaveComponent } from './metronome-save.component';
import { MetronomeComponent } from '../metronome/metronome.component';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { stubAudioContext } from '../../../testing/fake-audio-context';

@Component({
  // The tests set host fields directly, so it must not be OnPush (the v22 default).
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MetronomeComponent, MetronomeSaveComponent],
  template: `<app-metronome #m><app-metronome-save [metronome]="m" [(loadedBlockId)]="loadedId" /></app-metronome>`,
})
class HostComponent {
  @ViewChild(MetronomeComponent, { static: true }) metronome!: MetronomeComponent;
  loadedId: string | null = null;
}

describe('MetronomeSaveComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let el: HTMLElement;
  let store: MetronomeBlocksService;

  const render = () => fixture.detectChanges();
  const nameInput = () => el.querySelector<HTMLInputElement>('input[name="newBlockName"]')!;
  const form = () => el.querySelector<HTMLFormElement>('form.save-row')!;
  const replaceBtn = () => el.querySelector<HTMLButtonElement>('button.replace');

  function type(value: string): void {
    nameInput().value = value;
    nameInput().dispatchEvent(new Event('input'));
  }

  beforeEach(async () => {
    localStorage.clear();
    stubAudioContext();
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    el = fixture.nativeElement;
    store = TestBed.inject(MetronomeBlocksService);
    render();
  });

  afterEach(() => {
    host.metronome.stop();
    vi.unstubAllGlobals();
  });

  it('sits inside the metronome card', () => {
    expect(el.querySelector('.metronome-card app-metronome-save')).not.toBeNull();
    expect(el.querySelector('.kit-label#save-title')?.textContent).toBe('Save as block');
  });

  it('saves the current settings as a new named block and loads it', () => {
    host.metronome.bpm = 140;
    host.metronome.beatsPerBar = 3;
    host.metronome.subdivision = 2;
    host.metronome.accents = [];
    host.metronome.barsToPlay = 5;

    type('Waltz');
    form().dispatchEvent(new Event('submit'));
    render();

    expect(store.blocks.map((b) => b.name)).toEqual(['Waltz']);
    expect(store.blocks[0].settings).toEqual({ bpm: 140, beatsPerBar: 3, subdivision: 2, accents: [], bars: 5 });
    expect(host.loadedId).toBe(store.blocks[0].id);
    expect(nameInput().value).toBe('');
    expect(el.querySelector('[role="status"]')?.textContent).toBe('Saved “Waltz” as a new block.');
    expect(el.querySelector('.loaded b')?.textContent).toBe('Waltz');
  });

  it('shows no replace option until a block is loaded', () => {
    expect(replaceBtn()).toBeNull();
    expect(el.querySelector('.loaded')).toBeNull();
  });

  it('offers to replace the loaded block once its settings change', () => {
    const block = store.add('Groove', host.metronome.getSettings());
    host.loadedId = block.id;
    render();

    expect(replaceBtn()?.textContent?.trim()).toBe('Replace “Groove” with these settings');
    expect(replaceBtn()?.disabled).toBe(true);
    expect(el.querySelector('.changed')).toBeNull();

    host.metronome.bpm = 133;
    render();
    expect(el.querySelector('.changed')?.textContent).toBe('Settings changed');
    expect(replaceBtn()?.disabled).toBe(false);

    replaceBtn()!.click();
    render();

    expect(store.blocks).toHaveLength(1);
    expect(store.blocks[0].settings.bpm).toBe(133);
    expect(replaceBtn()?.disabled).toBe(true);
    expect(el.querySelector('[role="status"]')?.textContent).toBe('Replaced “Groove” with the current settings.');
  });

  it('can save changed settings as a new block instead, keeping the loaded one', () => {
    const block = store.add('Groove', host.metronome.getSettings());
    host.loadedId = block.id;
    host.metronome.bpm = 150;
    render();

    type('Groove fast');
    form().dispatchEvent(new Event('submit'));
    render();

    expect(store.blocks.map((b) => [b.name, b.settings.bpm])).toEqual([
      ['Groove', 100],
      ['Groove fast', 150],
    ]);
    expect(host.loadedId).toBe(store.blocks[1].id);
  });

  it('hides the confirmation once the settings change again', () => {
    type('A');
    form().dispatchEvent(new Event('submit'));
    render();
    expect(el.querySelector('[role="status"]')).not.toBeNull();

    host.metronome.bpm = 90;
    render();
    expect(el.querySelector('[role="status"]')).toBeNull();
  });
});
