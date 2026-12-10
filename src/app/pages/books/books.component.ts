import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { BOOK_CATALOG, Book } from './books.data';

/**
 * Books: PDFs open to everyone, plus a "Teacher library" that only teachers
 * see. Teacher PDFs come from Firebase Storage, so they can't be downloaded
 * by anyone else even with the link.
 */
@Component({
  selector: 'app-books',
  imports: [NgTemplateOutlet],
  templateUrl: './books.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './books.component.scss',
})
export class BooksComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  private readonly catalog = inject(BOOK_CATALOG);

  query = '';

  /** Download links of teacher books, by id: a URL, or 'error' when Storage refused or lacks the file. */
  readonly teacherLinks = signal<Record<string, string>>({});

  constructor() {
    // Storage links are fetched up front (not on click), so the download
    // opens right away and isn't taken for a popup.
    effect(() => {
      this.teacherLinks.set({});
      if (!this.account.isTeacher()) return;
      for (const book of this.catalog.filter((b) => b.access === 'teacher')) {
        this.account
          .fileUrl(book.pdfPath)
          .catch(() => 'error')
          .then((url) => {
            if (this.account.isTeacher()) this.teacherLinks.update((links) => ({ ...links, [book.id]: url }));
          });
      }
    });
  }

  get books(): Book[] {
    return this.matching('everyone');
  }

  /** Teacher-only books; empty for anyone who isn't a teacher. */
  get library(): Book[] {
    return this.account.isTeacher() ? this.matching('teacher') : [];
  }

  /** Where "Download PDF" points; null while a teacher link is loading or failed. */
  link(book: Book): string | null {
    if (book.access === 'everyone') return book.pdfPath;
    const url = this.teacherLinks()[book.id];
    return url && url !== 'error' ? url : null;
  }

  failed(book: Book): boolean {
    return this.teacherLinks()[book.id] === 'error';
  }

  private matching(access: Book['access']): Book[] {
    const q = this.query.trim().toLocaleLowerCase();
    return this.catalog.filter(
      (b) =>
        b.access === access &&
        (!q || `${b.title} ${this.i18n.text(b.description)}`.toLocaleLowerCase().includes(q)),
    );
  }
}
