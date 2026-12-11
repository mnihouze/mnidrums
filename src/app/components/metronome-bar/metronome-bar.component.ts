import { AfterViewInit, ChangeDetectionStrategy, Component, DOCUMENT, OnDestroy, inject, signal } from '@angular/core';

import { MetronomeComponent } from '../metronome/metronome.component';

/**
 * Compact metronome shown as a bar under the header on a lesson page. Same
 * engine as the metronome card (sound, tap tempo, Space and ↑/↓ shortcuts);
 * only the layout differs. It sticks right below the header while scrolling;
 * on phones it is a smaller dark bar fixed to the bottom of the screen
 * (tempo, play/stop and a beat strip).
 */
@Component({
  selector: 'app-metronome-bar',
  templateUrl: './metronome-bar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './metronome-bar.component.scss',
  host: { role: 'region', '[attr.aria-label]': 'i18n.t().metronome.title', '[style.top.px]': 'stickTop()' },
})
export class MetronomeBarComponent extends MetronomeComponent implements AfterViewInit, OnDestroy {
  private readonly document = inject(DOCUMENT);
  private observer: ResizeObserver | null = null;
  /** Height of the (sticky) site header, so the bar sticks just below it. */
  protected readonly stickTop = signal(0);

  ngAfterViewInit(): void {
    const header = this.document.querySelector('app-header header');
    if (!header || typeof ResizeObserver === 'undefined') return;
    this.observer = new ResizeObserver(() => this.stickTop.set(header.getBoundingClientRect().height));
    this.observer.observe(header);
  }

  override ngOnDestroy(): void {
    this.observer?.disconnect();
    super.ngOnDestroy();
  }
}
