import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, inject, input, output, viewChild } from '@angular/core';

import { I18nService } from '../../i18n/i18n.service';

/** A saved chain that uses the block, with its length before and after the block is taken out. */
export interface ChainUse {
  name: string;
  before: number;
  after: number;
}

/**
 * Asks before deleting a block, listing the saved chains it would be removed
 * from. A native <dialog>, so Esc and focus work.
 */
@Component({
  selector: 'app-block-delete-dialog',
  templateUrl: './block-delete-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './block-delete-dialog.component.scss',
})
export class BlockDeleteDialogComponent {
  readonly name = input.required<string>();
  readonly chains = input.required<readonly ChainUse[]>();
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly i18n = inject(I18nService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    });
  }

  /** Esc and the Cancel button both close the dialog without deleting. */
  onCancel(event?: Event): void {
    event?.preventDefault();
    this.cancelled.emit();
  }

  /** A click on the dark area around the dialog cancels. */
  onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.onCancel();
  }
}
