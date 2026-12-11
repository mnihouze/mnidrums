import { Component, ChangeDetectionStrategy, DOCUMENT, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { MetronomeComponent } from '../../components/metronome/metronome.component';
import { MetronomeBlocksComponent } from '../../components/metronome-blocks/metronome-blocks.component';
import { MetronomeSaveComponent } from '../../components/metronome-save/metronome-save.component';
import { SyncStatusComponent } from '../../components/sync-status/sync-status.component';
import { I18nService } from '../../i18n/i18n.service';
import { LastSettingsService } from '../../services/last-settings.service';

@Component({
    selector: 'app-metronome-page',
    imports: [MetronomeComponent, MetronomeBlocksComponent, MetronomeSaveComponent, SyncStatusComponent],
    changeDetection: ChangeDetectionStrategy.Eager,
    templateUrl: './metronome-page.component.html'
})
export class MetronomePageComponent implements OnInit, OnDestroy {
  /** Block last played or saved in the metronome (shared by the save panel and the blocks list). */
  loadedBlockId: string | null = null;
  protected readonly i18n = inject(I18nService);
  private readonly lastSettings = inject(LastSettingsService);
  private readonly document = inject(DOCUMENT);

  @ViewChild('metronome', { static: true }) private metronome!: MetronomeComponent;

  private stopRestoring: () => void = () => undefined;
  private readonly saveWhenHidden = () => {
    if (this.document.visibilityState === 'hidden') this.saveSettings();
  };
  private readonly saveNow = () => this.saveSettings();

  /** Opens with the settings last used here (in this browser or, once signed in, the account). */
  ngOnInit(): void {
    const saved = this.lastSettings.settings;
    if (saved) this.metronome.applySettings(saved);

    this.stopRestoring = this.lastSettings.onRestore((settings) => {
      if (!this.metronome.isPlaying) this.metronome.applySettings(settings);
    });
    this.document.addEventListener('visibilitychange', this.saveWhenHidden);
    this.document.defaultView?.addEventListener('pagehide', this.saveNow);
  }

  ngOnDestroy(): void {
    this.saveSettings();
    this.stopRestoring();
    this.document.removeEventListener('visibilitychange', this.saveWhenHidden);
    this.document.defaultView?.removeEventListener('pagehide', this.saveNow);
  }

  /** Remembers the metronome's current settings. */
  protected saveSettings(): void {
    this.lastSettings.save(this.metronome.getSettings());
  }
}
