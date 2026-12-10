import { InjectionToken } from '@angular/core';

import { LocalizedText } from '../../i18n/i18n.service';

/**
 * A book on the Books page.
 * - `everyone`: listed for all visitors; the PDF lives in src/assets/books/.
 *   Only add books we have the right to share.
 * - `teacher`: listed only for teachers; the PDF lives in Firebase Storage
 *   (folder `teachers/`), whose rules only serve it to teachers.
 */
export interface Book {
  id: string;
  access: 'everyone' | 'teacher';
  title: string;
  description: LocalizedText;
  /** `assets/books/...` for everyone; a Storage path such as `teachers/book.pdf` for teachers. */
  pdfPath: string;
  /** Cover image under assets/; without it a placeholder cover is drawn. */
  coverPath?: string;
  /** The PDF is only a sample of the book ("Sample" label + "Buy the book"). */
  sample?: boolean;
  buyUrl?: string;
}

export const BOOKS: readonly Book[] = [
  {
    id: 'stick-control',
    access: 'teacher',
    title: 'Stick Control',
    description: {
      en: 'For the Snare Drummer — George Lawrence Stone. Classic technique book.',
      'pt-BR': 'For the Snare Drummer — George Lawrence Stone. Livro clássico de técnica.',
    },
    pdfPath: 'teachers/Stick Control_ For the Snare Drummer - George Lawrence Stone.pdf',
  },
];

/** The books shown on the site; tests provide their own list. */
export const BOOK_CATALOG = new InjectionToken<readonly Book[]>('BOOK_CATALOG', {
  providedIn: 'root',
  factory: () => BOOKS,
});
