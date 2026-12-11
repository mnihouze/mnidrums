import { ChangeDetectionStrategy, Component, inject, input, model } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

import { MetronomeComponent } from '../metronome/metronome.component';
import { MetronomeBlock, MetronomeSettings, sameSettings } from '../../models/metronome-settings';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { I18nService } from '../../i18n/i18n.service';

/**
 * "Save as block", inside the metronome card: saves what the metronome is set
 * to as a new block, or, when a block is loaded and its settings were changed,
 * replaces that block with them.
 */
@Component({
  selector: 'app-metronome-save',
  imports: [FormsModule],
  templateUrl: './metronome-save.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './metronome-save.component.scss',
})
export class MetronomeSaveComponent {
  /** The metronome whose settings are saved. */
  readonly metronome = input.required<MetronomeComponent>();
  /** Block last played or saved; shared with the blocks list. */
  readonly loadedBlockId = model<string | null>(null);

  private readonly store = inject(MetronomeBlocksService);
  protected readonly i18n = inject(I18nService);

  newName = '';
  /** Confirmation of the last save, shown until the settings change again. */
  private message: { text: string; settings: MetronomeSettings } | null = null;

  get loadedBlock(): MetronomeBlock | null {
    const id = this.loadedBlockId();
    return this.store.blocks.find((b) => b.id === id) ?? null;
  }

  /** True when the metronome no longer matches the loaded block. */
  get modified(): boolean {
    const block = this.loadedBlock;
    return !!block && !sameSettings(block.settings, this.metronome().getSettings());
  }

  get messageText(): string | null {
    const m = this.message;
    // Hidden once the settings change or the block it speaks of is unloaded (e.g. deleted).
    return m && this.loadedBlock && sameSettings(m.settings, this.metronome().getSettings()) ? m.text : null;
  }

  saveNew(form?: NgForm): void {
    const settings = this.metronome().getSettings();
    const block = this.store.add(this.newName, settings);
    this.loadedBlockId.set(block.id);
    // Reset through the form so the field clears even when typing and submitting
    // land in the same change-detection pass.
    if (form) form.resetForm({ newBlockName: '' });
    else this.newName = '';
    this.message = { text: this.i18n.t().blockSave.savedNew(block.name), settings };
  }

  replaceLoaded(): void {
    const block = this.loadedBlock;
    if (!block || !this.modified) return;
    const settings = this.metronome().getSettings();
    this.store.updateSettings(block.id, settings);
    this.message = { text: this.i18n.t().blockSave.replaced(block.name), settings };
  }
}
