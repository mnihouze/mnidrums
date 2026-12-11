import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { I18nService } from '../../i18n/i18n.service';
import { Book } from '../../content/content.types';
import { PdfCoverService, PdfReader } from '../../services/pdf-cover.service';

/** Widest the page is drawn, in CSS pixels. */
const MAX_PAGE_WIDTH = 560;

/**
 * The book window opened by "View": the PDF's pages on the left, with page
 * buttons, and the book's details and actions on the right. A sample offers
 * "Buy the book"; a full book offers "Download PDF" (and "Buy the printed
 * book" when it has a link). A native <dialog>, so Esc and focus work.
 */
@Component({
  selector: 'app-book-viewer',
  templateUrl: './book-viewer.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './book-viewer.component.scss',
})
export class BookViewerComponent {
  protected readonly i18n = inject(I18nService);
  private readonly pdf = inject(PdfCoverService);

  readonly book = input.required<Book>();
  /** Whether this is the whole book (else a sample). */
  readonly full = input.required<boolean>();
  /** Link to the PDF being read; null while it loads or when it failed. */
  readonly url = input<string | null>(null);
  /** True when the link could not be had (file missing or not allowed). */
  readonly failed = input(false);
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  private readonly opening = signal<'loading' | 'ready' | 'error'>('loading');
  readonly page = signal(1);
  readonly pages = signal(0);
  private readonly reader = signal<PdfReader | null>(null);

  constructor() {
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    });

    // Open the PDF once its link is known.
    let opened = '';
    effect(() => {
      const url = this.url();
      if (!url || url === opened) return;
      opened = url;
      this.pdf
        .open(url)
        .then((reader) => {
          void this.reader()?.destroy();
          this.reader.set(reader);
          this.pages.set(reader.pages);
          this.opening.set('ready');
        })
        .catch((error) => {
          console.warn('Could not open the PDF', error);
          this.opening.set('error');
        });
    });

    // Draw the current page.
    effect(() => {
      const reader = this.reader();
      const canvas = this.canvas()?.nativeElement;
      const page = this.page();
      if (!reader || !canvas) return;
      const width = Math.min(canvas.parentElement?.clientWidth || MAX_PAGE_WIDTH, MAX_PAGE_WIDTH);
      reader.render(page, canvas, width).catch((error) => {
        console.warn('Could not draw the page', error);
        this.opening.set('error');
      });
    });

    inject(DestroyRef).onDestroy(() => void this.reader()?.destroy());
  }

  state(): 'loading' | 'ready' | 'error' {
    return this.failed() ? 'error' : this.opening();
  }

  turn(step: number): void {
    this.page.update((page) => Math.min(Math.max(page + step, 1), this.pages()));
  }

  close(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open && typeof dialog.close === 'function') dialog.close();
    else this.closed.emit();
  }

  /** A click on the dark area around the window closes it. */
  backdropClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }
}
