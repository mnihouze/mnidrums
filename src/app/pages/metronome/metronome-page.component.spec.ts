import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MetronomePageComponent } from './metronome-page.component';
import { MetronomeBlocksComponent } from '../../components/metronome-blocks/metronome-blocks.component';
import { MetronomeComponent } from '../../components/metronome/metronome.component';
import { By } from '@angular/platform-browser';
import { LAST_SETTINGS_STORAGE_KEY, LastSettingsService } from '../../services/last-settings.service';
import { MetronomeSettings } from '../../models/metronome-settings';

describe('MetronomePageComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MetronomePageComponent, NoopAnimationsModule],
    }).compileComponents();
  });

  it('shows the title, the metronome and the blocks below it, wired together', () => {
    const fixture = TestBed.createComponent(MetronomePageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('h1')?.textContent).toContain('Metronome');

    const metronomeEl = el.querySelector('app-metronome')!;
    const blocksEl = el.querySelector('app-metronome-blocks')!;
    expect(metronomeEl.compareDocumentPosition(blocksEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const metronome = fixture.debugElement.query(By.directive(MetronomeComponent)).componentInstance;
    const blocks = fixture.debugElement.query(By.directive(MetronomeBlocksComponent)).componentInstance;
    expect(blocks.metronome).toBe(metronome);
  });

  describe('last settings', () => {
    const saved: MetronomeSettings = { bpm: 137, beatsPerBar: 3, subdivision: 2, accents: [0, 2], bars: 8 };
    const metronomeOf = (fixture: { debugElement: any }) =>
      fixture.debugElement.query(By.directive(MetronomeComponent)).componentInstance as MetronomeComponent;

    it('opens with the settings last used', () => {
      localStorage.setItem(LAST_SETTINGS_STORAGE_KEY, JSON.stringify(saved));
      const fixture = TestBed.createComponent(MetronomePageComponent);
      fixture.detectChanges();

      expect(metronomeOf(fixture).getSettings()).toEqual(saved);
    });

    it('remembers the settings when leaving the page', () => {
      const fixture = TestBed.createComponent(MetronomePageComponent);
      fixture.detectChanges();
      metronomeOf(fixture).applySettings(saved);

      fixture.destroy();

      expect(TestBed.inject(LastSettingsService).settings).toEqual(saved);
      expect(JSON.parse(localStorage.getItem(LAST_SETTINGS_STORAGE_KEY)!)).toEqual(saved);
    });
  });
});
