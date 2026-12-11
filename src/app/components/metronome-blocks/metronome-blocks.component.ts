import { Component, ElementRef, Input, ViewChild, inject, ChangeDetectionStrategy, model } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';

import { MetronomeComponent } from '../metronome/metronome.component';
import { MetronomeBlock, MetronomeSettings } from '../../models/metronome-settings';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { MetronomeChainsService } from '../../services/metronome-chains.service';
import { BlockDeleteDialogComponent, ChainUse } from '../block-delete-dialog/block-delete-dialog.component';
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
 * Saved metronome setups ("blocks"): play them back in `metronome` (which
 * loads them), rename, reorder and delete. Saving lives in the metronome card
 * (app-metronome-save). Shared by the
 * Metronome and Metronome Plus pages, which see the same list.
 */
@Component({
    selector: 'app-metronome-blocks',
    imports: [FormsModule, DragDropModule, BlockDeleteDialogComponent],
    templateUrl: './metronome-blocks.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './metronome-blocks.component.scss'
})
export class MetronomeBlocksComponent {
  /** The metronome whose settings are saved and played. */
  @Input({ required: true }) metronome!: MetronomeComponent;
  /** Block currently playing in a chain; it gets a "now playing" highlight. */
  @Input() playingBlockId: string | null = null;
  /** Block last played or saved in the metronome; shared with the save panel. */
  readonly loadedBlockId = model<string | null>(null);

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
  private readonly chainStore = inject(MetronomeChainsService);
  protected readonly i18n = inject(I18nService);

  /** Block waiting for the delete confirmation. */
  deleting: MetronomeBlock | null = null;
  /** Block currently being renamed, and the draft name. */
  editingBlockId: string | null = null;
  editingName = '';

  get blocks(): readonly MetronomeBlock[] {
    return this.store.blocks;
  }

  summary(settings: MetronomeSettings): string {
    return describeSettings(settings, this.i18n.t().summary);
  }


  /** Whether the block is sounding now, in a chain or on its own. */
  isPlaying(block: MetronomeBlock): boolean {
    return block.id === this.playingBlockId || (this.metronome.isPlaying && block.id === this.loadedBlockId());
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
    this.loadedBlockId.set(block.id);
    this.metronome.start();
  }


  askDelete(block: MetronomeBlock): void {
    this.deleting = block;
  }

  /** Saved chains that use the block, with their length before and after removing it. */
  chainsUsing(block: MetronomeBlock): ChainUse[] {
    return this.chainStore.chains
      .filter((c) => c.blockIds.includes(block.id))
      .map((c) => ({
        name: c.name,
        before: c.blockIds.length,
        after: c.blockIds.filter((id) => id !== block.id).length,
      }));
  }

  /** Deletes the block waiting for confirmation and takes it out of every chain. */
  confirmDelete(): void {
    const block = this.deleting;
    this.deleting = null;
    if (!block) return;
    for (const chain of this.chainStore.chains.filter((c) => c.blockIds.includes(block.id))) {
      this.chainStore.updateSteps(chain.id, chain.blockIds.filter((id) => id !== block.id));
    }
    this.store.remove(block.id);
    if (this.loadedBlockId() === block.id) this.loadedBlockId.set(null);
    if (this.editingBlockId === block.id) this.cancelRename();
  }

  /** Moves the block at `index` one place up (-1) or down (+1). */
  moveBlock(index: number, delta: -1 | 1): void {
    this.store.move(index, index + delta);
  }

  /** Drop from the drag handle (phones). */
  onDrop(event: CdkDragDrop<unknown>): void {
    this.store.move(event.previousIndex, event.currentIndex);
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
