import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

import { MetronomeBlock } from '../../models/metronome-settings';
import { formatTotal, resolveSteps } from '../../models/chain-utils';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { MetronomeChainsService } from '../../services/metronome-chains.service';
import { I18nService } from '../../i18n/i18n.service';
import { describeSettings } from '../metronome-blocks/metronome-blocks.component';

/** Which chain the editor opens: an existing one, or null for a new chain. */
export interface ChainEditorData {
  chainId: string | null;
}

/**
 * Dialog to create or edit a chain: its name, the blocks in play order
 * (drag to reorder), and whether it repeats. Saves straight to the store.
 */
@Component({
  selector: 'app-chain-editor',
  imports: [FormsModule, DragDropModule],
  templateUrl: './chain-editor.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './chain-editor.component.scss',
})
export class ChainEditorComponent {
  private readonly blockStore = inject(MetronomeBlocksService);
  private readonly chainStore = inject(MetronomeChainsService);
  private readonly dialogRef = inject(DialogRef);
  protected readonly i18n = inject(I18nService);

  readonly chainId: string | null;
  name = '';
  /** Block ids in play order; a block may appear more than once. */
  blockIds: string[] = [];
  repeat = false;
  /** Block chosen in the "Add a block" picker. */
  blockToAdd: string | null;

  constructor() {
    const { chainId } = inject<ChainEditorData>(DIALOG_DATA);
    const chain = this.chainStore.chains.find((c) => c.id === chainId);
    this.chainId = chain?.id ?? null;
    if (chain) {
      this.name = chain.name;
      // Drop steps whose block no longer exists.
      this.blockIds = resolveSteps(chain.blockIds, this.blocks).map((b) => b.id);
      this.repeat = !!chain.repeat;
    }
    this.blockToAdd = this.blocks[0]?.id ?? null;
  }

  get blocks(): readonly MetronomeBlock[] {
    return this.blockStore.blocks;
  }

  get steps(): MetronomeBlock[] {
    return resolveSteps(this.blockIds, this.blocks);
  }

  get total(): string {
    return formatTotal(this.steps, this.i18n.t().summary);
  }

  get selectedSummary(): string {
    const block = this.blocks.find((b) => b.id === this.blockToAdd);
    return block ? this.describe(block) : '';
  }

  describe(block: MetronomeBlock): string {
    return describeSettings(block.settings, this.i18n.t().summary);
  }

  /** Picker label, e.g. "Warm-up (in chain ×2)". */
  optionLabel(block: MetronomeBlock): string {
    const count = this.blockIds.filter((id) => id === block.id).length;
    return count ? this.i18n.t().chains.inChain(block.name, count) : block.name;
  }

  addStep(): void {
    if (this.blockToAdd && this.blocks.some((b) => b.id === this.blockToAdd)) {
      this.blockIds = [...this.blockIds, this.blockToAdd];
    }
  }

  removeStep(index: number): void {
    this.blockIds = this.blockIds.filter((_, i) => i !== index);
  }

  onDrop(event: CdkDragDrop<MetronomeBlock[]>): void {
    const ids = [...this.blockIds];
    moveItemInArray(ids, event.previousIndex, event.currentIndex);
    this.blockIds = ids;
  }

  save(): void {
    const blockIds = this.steps.map((b) => b.id);
    if (!blockIds.length) return;
    if (this.chainId) {
      this.chainStore.updateSteps(this.chainId, blockIds);
      this.chainStore.rename(this.chainId, this.name);
      this.chainStore.setRepeat(this.chainId, this.repeat);
    } else {
      this.chainStore.add(this.name, blockIds, this.repeat);
    }
    this.close();
  }

  deleteChain(): void {
    if (!this.chainId || !window.confirm(this.i18n.t().chains.confirmDelete(this.name))) return;
    this.chainStore.remove(this.chainId);
    this.close();
  }

  close(): void {
    this.dialogRef.close();
  }
}
