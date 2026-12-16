import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, inject, output, viewChild } from '@angular/core';

import { I18nService } from '../../i18n/i18n.service';

/**
 * "How it works" for the metronome page: four short steps, from setting the
 * metronome to playing a chain. A native <dialog>, so Esc and focus work.
 */
@Component({
  selector: 'app-how-it-works-dialog',
  template: `
    @let t = i18n.t().metronomePage.help;
    <dialog #dialog aria-labelledby="help-title" (cancel)="onClose($event)" (click)="onBackdrop($event)">
      <div class="box">
        <h2 id="help-title">{{ t.title }}</h2>
        <ol>
          @for (step of t.steps; track $index) {
            <li>
              <span class="n" aria-hidden="true">{{ $index + 1 }}</span>
              <span class="step"><b>{{ step.title }}</b><span>{{ step.text }}</span></span>
            </li>
          }
        </ol>
        <p class="note">{{ t.note }}</p>
        <button type="button" class="kit-pill close" (click)="onClose()">{{ t.close }}</button>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      width: calc(100% - 32px); max-width: 520px; padding: 0; border: 0; background: transparent; color: var(--ink);
      &::backdrop { background: rgba(42, 26, 18, 0.72); }
    }
    .box {
      background: var(--paper); border: 2px solid var(--gold-deep); border-radius: 22px; padding: 26px;
      box-shadow: 0 8px 24px rgba(42, 26, 18, 0.25); display: flex; flex-direction: column; gap: 16px;
    }
    h2 { margin: 0; font-family: var(--font-heading); font-weight: 600; font-size: 24px; line-height: 1.25; }
    ol { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 14px; }
    li { display: flex; gap: 12px; align-items: flex-start; }
    .n {
      flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--ink); color: var(--gold);
      font-weight: 700; font-size: 14px; display: inline-flex; align-items: center; justify-content: center;
    }
    .step { display: flex; flex-direction: column; gap: 2px; b { font-size: 16px; } span { font-size: 14px; line-height: 1.5; color: var(--ink-soft); } }
    .note { margin: 0; font-size: 13px; line-height: 1.5; color: var(--ink-soft); }
    .close { align-self: flex-end; padding: 0 24px; font-size: 15px; font-weight: 700; background: linear-gradient(var(--gold), var(--gold-deep)); }
    @media (max-width: 520px) { .box { padding: 20px; } }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class HowItWorksDialogComponent {
  readonly closed = output<void>();

  protected readonly i18n = inject(I18nService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    });
  }

  /** Esc and "Got it" both close it. */
  onClose(event?: Event): void {
    event?.preventDefault();
    this.closed.emit();
  }

  /** A click on the dark area around the dialog closes it. */
  onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.onClose();
  }
}
