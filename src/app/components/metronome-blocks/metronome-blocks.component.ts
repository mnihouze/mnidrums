import { Component, ElementRef, Input, ViewChild, inject, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule, NgForm } from '@angular/forms';

import { MetronomeComponent } from '../metronome/metronome.component';
import { MetronomeBlock, MetronomeSettings } from '../../models/metronome-settings';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { en, Translations } from '../../i18n/en';
import { I18nService } from '../../i18n/i18n.service';

type SummaryTexts = Translations['summary'];

const SUBDIVISION_SYMBOLS: Record<number, string> = { 1: '♩', 2: '♫', 3: '♪₃', 4: '♬' };

/** One-line description of a block's settings, e.g. "120 BPM · 3/4 · ♫ · 8 bars". */
export function describeSettings(settings: MetronomeSettings, texts: SummaryTexts = en.summary): string {
  const parts = [
    `${settings.bpm} BPM`,
    `${settings.beatsPerBar}/4`,
    SUBDIVISION_SYMBOLS[settings.subdivision] ?? '',
    settings.bars > 0 ? texts.bars(settings.bars) : texts.nonstop,
  ];
  return parts.filter(Boolean).join(' · ');
}

/**
 * Saved metronome setups ("blocks"): save the current settings of `metronome`,
 * play them back, replace, rename, reorder and delete. Shared by the
 * Metronome and Metronome Plus pages, which see the same list.
 */
@Component({
    selector: 'app-metronome-blocks',
    imports: [FormsModule],
    templateUrl: './metronome-blocks.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './metronome-blocks.component.scss'
})
export class MetronomeBlocksComponent {
  /** The metronome whose settings are saved and played. */
  @Input({ required: true }) metronome!: MetronomeComponent;
  /** Block currently playing in a chain; it gets a "now playing" highlight. */
  @Input() playingBlockId: string | null = null;

  /** Focuses and selects the rename field as soon as it appears. */
  @ViewChild('renameInput') set renameInput(ref: ElementRef<HTMLInputElement> | undefined) {
    if (ref) {
      const input = ref.nativeElement;
      input.focus();
      // ngModel fills the field asynchronously; select once the name is in it
      // so typing replaces the old name instead of appending to it.
      setTimeout(() => input.select());
    }
  }

  private readonly store = inject(MetronomeBlocksService);
  protected readonly i18n = inject(I18nService);

  newBlockName = '';
  /** Block whose settings were last saved or played in the metronome. */
  activeBlockId: string | null = null;
  /** Block currently being renamed, and the draft name. */
  editingBlockId: string | null = null;
  editingName = '';

  get blocks(): readonly MetronomeBlock[] {
    return this.store.blocks;
  }

  summary(settings: MetronomeSettings): string {
    return describeSettings(settings, this.i18n.t().summary);
  }

  /** What "Replace with current" would save, e.g. "100 BPM · 4/4 · ♩ · nonstop". */
  get currentSummary(): string {
    return this.summary(this.metronome.getSettings());
  }

  /** Whether the block is sounding now, in a chain or on its own. */
  isPlaying(block: MetronomeBlock): boolean {
    return block.id === this.playingBlockId || (this.metronome.isPlaying && block.id === this.activeBlockId);
  }

  saveCurrent(form?: NgForm): void {
    const block = this.store.add(this.newBlockName, this.metronome.getSettings());
    this.activeBlockId = block.id;
    // Reset through the form so the input is cleared even when typing and
    // submitting land in the same (coalesced) change-detection pass.
    if (form) {
      form.resetForm({ newBlockName: '' });
    } else {
      this.newBlockName = '';
    }
  }

  /**
   * Plays the block from its first bar, or stops it if it is the one
   * playing. Stopping first ends any chain that was running.
   */
  togglePlay(block: MetronomeBlock): void {
    const wasPlaying = this.isPlaying(block);
    this.metronome.stop();
    if (wasPlaying) return;
    this.metronome.applySettings(block.settings);
    this.activeBlockId = block.id;
    this.metronome.start();
  }

  overwriteBlock(block: MetronomeBlock): void {
    this.store.updateSettings(block.id, this.metronome.getSettings());
    this.activeBlockId = block.id;
  }

  deleteBlock(block: MetronomeBlock): void {
    if (!window.confirm(this.i18n.t().blocks.confirmDelete(block.name))) return;
    this.store.remove(block.id);
    if (this.activeBlockId === block.id) this.activeBlockId = null;
    if (this.editingBlockId === block.id) this.cancelRename();
  }

  /** Moves the block at `index` one place up (-1) or down (+1). */
  moveBlock(index: number, delta: -1 | 1): void {
    this.store.move(index, index + delta);
  }

  startRename(block: MetronomeBlock): void {
    this.editingBlockId = block.id;
    this.editingName = block.name;
  }

  commitRename(): void {
    if (this.editingBlockId) {
      this.store.rename(this.editingBlockId, this.editingName);
    }
    this.cancelRename();
  }

  cancelRename(): void {
    this.editingBlockId = null;
    this.editingName = '';
  }

  trackById(_: number, block: MetronomeBlock): string {
    return block.id;
  }
}
