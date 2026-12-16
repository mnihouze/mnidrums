import { Component, DOCUMENT, OnDestroy, OnInit, ViewChild, inject, ChangeDetectionStrategy } from '@angular/core';

import { MetronomeComponent, MetronomeStopReason } from '../../components/metronome/metronome.component';
import { MetronomeBlocksComponent } from '../../components/metronome-blocks/metronome-blocks.component';
import { MetronomeChainsComponent } from '../../components/metronome-chains/metronome-chains.component';
import { MetronomeSaveComponent } from '../../components/metronome-save/metronome-save.component';
import { SyncStatusComponent } from '../../components/sync-status/sync-status.component';
import { HowItWorksDialogComponent } from '../../components/how-it-works-dialog/how-it-works-dialog.component';
import { MetronomeBlock, MetronomeChain } from '../../models/metronome-settings';
import { resolveSteps } from '../../models/chain-utils';
import { MetronomeBlocksService } from '../../services/metronome-blocks.service';
import { MetronomeChainsService } from '../../services/metronome-chains.service';
import { I18nService } from '../../i18n/i18n.service';
import { LastSettingsService } from '../../services/last-settings.service';

/**
 * The metronome page (`/metronome`): the metronome with "Save as block", the
 * saved blocks, and saved chains. It opens with the settings last used (in
 * this browser or, once signed in, the account).
 *
 * A chain plays its blocks one after another: each block runs for its
 * saved "play for X bars", then the next one starts automatically. A chain
 * can be paused (and resumed from the start of its current block), skipped
 * through, and set to repeat.
 */
@Component({
    selector: 'app-metronome-plus',
    imports: [
    MetronomeComponent,
    MetronomeBlocksComponent,
    MetronomeChainsComponent,
    MetronomeSaveComponent,
    SyncStatusComponent,
    HowItWorksDialogComponent,
],
    templateUrl: './metronome-plus.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './metronome-plus.component.scss'
})
export class MetronomePlusComponent implements OnInit, OnDestroy {
  @ViewChild(MetronomeComponent, { static: true }) metronome!: MetronomeComponent;

  private readonly blockStore = inject(MetronomeBlocksService);
  private readonly chainStore = inject(MetronomeChainsService);
  protected readonly i18n = inject(I18nService);
  private readonly lastSettings = inject(LastSettingsService);
  private readonly document = inject(DOCUMENT);

  /** True while the "How it works" dialog is open. */
  helpOpen = false;

  private stopRestoring: () => void = () => undefined;
  private readonly saveWhenHidden = () => {
    if (this.document.visibilityState === 'hidden') this.saveSettings();
  };
  private readonly saveNow = () => this.saveSettings();

  /** Block last played or saved in the metronome (shared by the save panel and the blocks list). */
  loadedBlockId: string | null = null;
  /** Chain being played or paused, or null when none is. */
  activeChainId: string | null = null;
  /** True while a chain is paused (the metronome is stopped, the position kept). */
  paused = false;
  /** Id of the block being played. */
  currentBlockId: string | null = null;
  /** Step being played; with currentBlockId it survives reordering and deletions. */
  private currentStep = 0;
  /** True while the player itself stops the metronome to switch blocks or pause. */
  private switching = false;

  /** Opens with the settings last used, and follows them when the account restores newer ones. */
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
  private saveSettings(): void {
    this.lastSettings.save(this.metronome.getSettings());
  }

  get blocks(): readonly MetronomeBlock[] {
    return this.blockStore.blocks;
  }

  get chains(): readonly MetronomeChain[] {
    return this.chainStore.chains;
  }

  get activeChain(): MetronomeChain | null {
    return this.chains.find((c) => c.id === this.activeChainId) ?? null;
  }

  /** True while a chain is sounding (not paused). */
  get chainRunning(): boolean {
    return !!this.activeChainId && !this.paused;
  }

  /** The active chain's blocks, in order (follows edits made while playing). */
  get sequence(): MetronomeBlock[] {
    const chain = this.activeChain;
    return chain ? resolveSteps(chain.blockIds, this.blocks) : [];
  }

  /** Block to highlight in the blocks list while a chain plays. */
  get playingBlockId(): string | null {
    return this.chainRunning ? this.currentBlockId : null;
  }

  get currentBlock(): MetronomeBlock | null {
    return this.blocks.find((b) => b.id === this.currentBlockId) ?? null;
  }

  /** Index of the playing step in the current sequence. */
  get currentPosition(): number {
    const seq = this.sequence;
    if (seq[this.currentStep]?.id === this.currentBlockId) return this.currentStep;
    const moved = seq.findIndex((b) => b.id === this.currentBlockId);
    // If the playing block was removed, the step after it now sits at currentStep.
    return moved >= 0 ? moved : Math.max(0, this.currentStep - 1);
  }

  /** e.g. "Bar 3 / 8", "Bar 3 · ∞" while playing; "Bar 1 / 8" while paused. */
  get barLabel(): string {
    const t = this.i18n.t().player;
    const bars = this.currentBlock?.settings.bars ?? 0;
    const bar = this.paused ? 1 : Math.max(1, this.metronome.currentBar);
    return bars > 0 ? t.barOf(bar, bars) : t.barUntimed(bar);
  }

  /** 0–100 through the current block, or null when it has no bar count. */
  get barPercent(): number | null {
    if (!this.currentBlock || this.currentBlock.settings.bars <= 0) return null;
    return this.paused ? 0 : this.metronome.barProgress;
  }

  /** Play, pause or resume a chain from its card. */
  toggleChain(chain: MetronomeChain): void {
    if (chain.id !== this.activeChainId) {
      this.startChain(chain.id);
    } else if (this.paused) {
      this.resume();
    } else {
      this.pause();
    }
  }

  /** Starts playing a saved chain from its first block. */
  startChain(chainId: string): void {
    if (!this.chains.some((c) => c.id === chainId)) return;
    this.activeChainId = chainId;
    if (!this.sequence.length) {
      this.activeChainId = null;
      return;
    }
    this.paused = false;
    this.playStep(0);
  }

  pause(): void {
    if (!this.chainRunning) return;
    this.paused = true;
    this.haltMetronome();
  }

  /** Plays the current block again from its first bar. */
  resume(): void {
    if (!this.activeChainId || !this.paused) return;
    this.paused = false;
    this.playStep(this.currentPosition);
  }

  stopChain(): void {
    this.endChain();
    this.haltMetronome();
  }

  skipNext(): void {
    if (this.activeChainId) {
      this.paused = false;
      this.advance();
    }
  }

  skipPrevious(): void {
    if (this.activeChainId) {
      this.paused = false;
      this.playStep(Math.max(0, this.currentPosition - 1));
    }
  }

  /** Called whenever the embedded metronome stops. */
  onMetronomeStopped(reason: MetronomeStopReason): void {
    if (this.switching) return;
    if (!this.chainRunning) {
      this.saveSettings();
      return;
    }
    if (reason === 'completed') {
      this.advance();
    } else {
      // Stopped from the metronome itself (Stop button, Space, a block's play): end the chain.
      this.endChain();
    }
  }

  private advance(): void {
    let next = this.currentPosition + 1;
    if (next >= this.sequence.length) {
      if (this.activeChain?.repeat && this.sequence.length) {
        next = 0;
      } else {
        this.stopChain();
        return;
      }
    }
    // Moving on inside a running chain: no count-in between blocks.
    this.playStep(next, false);
  }

  private playStep(index: number, countIn = true): void {
    const block = this.sequence[index];
    if (!block) {
      this.stopChain();
      return;
    }
    this.currentStep = index;
    this.currentBlockId = block.id;
    this.loadedBlockId = block.id;
    this.haltMetronome();
    this.metronome.applySettings(block.settings);
    this.metronome.start(countIn);
  }

  /** Stops the metronome without it counting as the user stopping the chain. */
  private haltMetronome(): void {
    this.switching = true;
    this.metronome.stop();
    this.switching = false;
  }

  private endChain(): void {
    this.activeChainId = null;
    this.paused = false;
    this.currentBlockId = null;
  }
}
