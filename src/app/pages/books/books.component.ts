import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { ContentService } from '../../content/content.service';
import { Book } from '../../content/content.types';
import { PdfCoverService } from '../../services/pdf-cover.service';
import { BookViewerComponent } from './book-viewer.component';

/**
 * Books: PDFs open to everyone, plus a "Teacher library" that only teachers
 * see. The list comes from Firestore (`books`); PDFs in Storage `teachers/`
 * can't be downloaded by anyone else, even with the link. "View" opens the
 * book window. Everyone, teachers included, sees the same "Books" section;
 * full teacher editions are separate items in the Teacher library.
 */
@Component({
  selector: 'app-books',
  imports: [NgTemplateOutlet, BookViewerComponent],
  templateUrl: './books.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './books.component.scss',
})
export class BooksComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  protected readonly content = inject(ContentService);
  private readonly pdfCovers = inject(PdfCoverService);

  query = '';

  /** The book open in the book window. */
  readonly viewing = signal<Book | null>(null);

  /** Link of each book's PDF for this person, by id: a URL, or 'error' when Storage refused or lacks the file. */
  readonly links = signal<Record<string, string>>({});
  /** First page of each book's PDF, by id, for books without a cover image ('' while drawing). */
  readonly covers = signal<Record<string, string>>({});

  constructor() {
    // Links are fetched up front (not on click), so the download opens right
    // away and isn't taken for a popup.
    effect(() => {
      const books = this.content.books();
      this.links.set({});
      for (const book of books) {
        this.content
          .fileUrl(book.pdfPath)
          .catch(() => 'error')
          .then((url) => {
            if (this.content.books() === books) this.links.update((links) => ({ ...links, [book.id]: url }));
          });
      }
    });

    // Draw covers once the PDF link is known.
    effect(() => {
      const known = this.covers();
      for (const book of this.content.books()) {
        const url = this.link(book);
        if (book.coverPath || !url || book.id in known) continue;
        this.covers.update((covers) => ({ ...covers, [book.id]: '' }));
        this.pdfCovers.cover(book.pdfPath, url).then((image) => {
          if (image) this.covers.update((covers) => ({ ...covers, [book.id]: image }));
        });
      }
    });
  }

  get books(): Book[] {
    return this.matching('everyone');
  }

  /** Teacher-only books; the list only has them for teachers. */
  get library(): Book[] {
    return this.account.isTeacher() ? this.matching('teacher') : [];
  }

  /** A whole book (not a sample). */
  isFull(book: Book): boolean {
    return !book.sample;
  }

  /** Link to the book's PDF; null while the link is loading or failed. */
  link(book: Book): string | null {
    const url = this.links()[book.id];
    return url && url !== 'error' ? url : null;
  }

  failed(book: Book): boolean {
    return this.links()[book.id] === 'error';
  }

  /** Cover image: the book's own, or its PDF's first page once drawn. */
  cover(book: Book): string | null {
    return book.coverPath ?? (this.covers()[book.id] || null);
  }

  private matching(access: Book['access']): Book[] {
    const q = this.query.trim().toLocaleLowerCase();
    return this.content
      .books()
      .filter(
        (b) =>
          b.access === access &&
          (!q || `${b.title} ${this.i18n.text(b.description)}`.toLocaleLowerCase().includes(q)),
      );
  }
}
