import { Component, EventEmitter, Input, Output, inject, ChangeDetectionStrategy } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';

import { MetronomeBlock, MetronomeChain } from '../../models/metronome-settings';
import { describeSequence, resolveSteps } from '../../models/chain-utils';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { MetronomeChainsService } from '../../services/metronome-chains.service';
import { I18nService } from '../../i18n/i18n.service';
import { ChainEditorComponent, ChainEditorData } from '../chain-editor/chain-editor.component';

/**
 * Lists the saved chains. Each one can be played, edited (in a dialog),
 * reordered and deleted; the chain being played also shows its progress,
 * previous/next buttons and the repeat switch.
 */
@Component({
    selector: 'app-metronome-chains',
    imports: [DragDropModule],
    templateUrl: './metronome-chains.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './metronome-chains.component.scss'
})
export class MetronomeChainsComponent {
  /** Chain being played or paused, or null. */
  @Input() activeChainId: string | null = null;
  @Input() paused = false;
  /** Index of the playing step within the active chain. */
  @Input() position = 0;
  /** e.g. "Bar 3 / 8". */
  @Input() barLabel = '';
  /** 0–100 through the current block, or null when it has no bar count. */
  @Input() barPercent: number | null = null;

  /** Play/Pause/Resume pressed on a chain. */
  @Output() toggle = new EventEmitter<MetronomeChain>();
  @Output() previous = new EventEmitter<void>();
  @Output() next = new EventEmitter<void>();

  private readonly blockStore = inject(MetronomeBlocksService);
  private readonly chainStore = inject(MetronomeChainsService);
  private readonly dialog = inject(Dialog);
  protected readonly i18n = inject(I18nService);

  get chains(): readonly MetronomeChain[] {
    return this.chainStore.chains;
  }

  get blocks(): readonly MetronomeBlock[] {
    return this.blockStore.blocks;
  }

  stepsOf(chain: MetronomeChain): MetronomeBlock[] {
    return resolveSteps(chain.blockIds, this.blocks);
  }

  summary(chain: MetronomeChain): string {
    return describeSequence(this.stepsOf(chain), this.i18n.t().summary);
  }

  isActive(chain: MetronomeChain): boolean {
    return chain.id === this.activeChainId;
  }

  /** e.g. "NOW PLAYING · BLOCK 2 OF 3 · LINEAR GROOVE". */
  status(chain: MetronomeChain): string {
    const steps = this.stepsOf(chain);
    const t = this.i18n.t().player;
    const name = steps[this.position]?.name ?? '';
    return `${this.paused ? t.paused : t.nowPlaying} · ${t.blockOf(this.position + 1, steps.length)} · ${name}`;
  }

  playLabel(chain: MetronomeChain): string {
    const t = this.i18n.t().chains;
    if (!this.isActive(chain)) return t.play(chain.name);
    return this.paused ? t.resume(chain.name) : t.pause(chain.name);
  }

  playChain(chain: MetronomeChain): void {
    if (this.stepsOf(chain).length) this.toggle.emit(chain);
  }

  toggleRepeat(chain: MetronomeChain): void {
    this.chainStore.setRepeat(chain.id, !chain.repeat);
  }

  moveChain(index: number, delta: number): void {
    this.chainStore.move(index, index + delta);
  }

  /** Drop from the drag handle (phones). */
  onDrop(event: CdkDragDrop<unknown>): void {
    this.chainStore.move(event.previousIndex, event.currentIndex);
  }

  deleteChain(chain: MetronomeChain): void {
    if (!window.confirm(this.i18n.t().chains.confirmDelete(chain.name))) return;
    this.chainStore.remove(chain.id);
  }

  /** Opens the chain editor for `chain`, or for a new chain. */
  openEditor(chain: MetronomeChain | null = null): void {
    this.dialog.open<void, ChainEditorData>(ChainEditorComponent, {
      data: { chainId: chain?.id ?? null },
      ariaLabelledBy: 'chain-editor-title',
      autoFocus: '#chain-name',
      backdropClass: 'kit-backdrop',
      width: '680px',
      maxWidth: 'calc(100vw - 32px)',
    });
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }
}
