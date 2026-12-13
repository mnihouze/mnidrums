import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { BooksComponent } from './books.component';
import { PdfCoverService } from '../../services/pdf-cover.service';
import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase } from '../../../testing/fake-firebase-client';

/** Firestore documents of the "books" collection, as typed in the console. */
const BOOKS: Record<string, Record<string, unknown>> = {
  open: {
    order: 1,
    access: 'everyone',
    title: 'Open Method',
    description: { en: 'A method anyone may download.', pt: 'Um método que todos podem baixar.' },
    pdf: 'assets/books/open.pdf',
    sample: true,
    buyUrl: 'https://shop.example.test/open',
    author: 'A. Author',
  },
  openFull: {
    order: 4,
    access: 'teacher',
    title: 'Open Method (full)',
    description: { en: 'The full book, for teachers.', pt: 'O livro completo, para professores.' },
    pdf: 'teachers/open-full.pdf',
    buyUrl: 'https://shop.example.test/open',
  },
  guide: {
    order: 2,
    access: 'teacher',
    title: 'Teaching Guide',
    description: { en: 'Teacher edition.', pt: 'Edição do professor.' },
    pdf: 'teachers/guide.pdf',
  },
  missing: {
    order: 3,
    access: 'teacher',
    title: 'Missing Guide',
    description: { en: 'Not uploaded yet.', pt: 'Ainda não enviado.' },
    pdf: 'teachers/missing.pdf',
  },
};

describe('BooksComponent', () => {
  let fixture: ComponentFixture<BooksComponent>;
  let el: HTMLElement;
  let client: FakeFirebaseClient;
  let covers: { cover: ReturnType<typeof vi.fn>; open: ReturnType<typeof vi.fn> };
  let render: ReturnType<typeof vi.fn>;
  let teacherTab = false;

  const settle = async () => {
    for (let i = 0; i < 4; i++) {
      await fixture.whenStable();
      fixture.detectChanges();
    }
  };
  const titles = () => Array.from(el.querySelectorAll('[aria-labelledby="books-title"] h3')).map((h) => h.textContent?.trim());
  const card = (title: string) =>
    Array.from(el.querySelectorAll<HTMLElement>('.book-card')).find((c) => c.querySelector('h3')?.textContent?.trim() === title)!;

  beforeEach(() => {
    localStorage.clear();
    client = new FakeFirebaseClient();
    render = vi.fn(() => Promise.resolve());
    covers = {
      open: vi.fn(() => Promise.resolve({ pages: 3, render, destroy: () => Promise.resolve() })),
      cover: vi.fn((path: string) => Promise.resolve(path === 'teachers/missing.pdf' ? null : `data:image/jpeg;cover-of-${path}`)),
    };
    for (const [id, data] of Object.entries(BOOKS)) client.content.books.set(id, data);
    client.files.add('teachers/guide.pdf');
    client.files.add('teachers/open-full.pdf');
    teacherTab = false;
    TestBed.configureTestingModule({
      imports: [BooksComponent],
      providers: [
        provideRouter([]),
        provideFakeFirebase(client),
        { provide: PdfCoverService, useValue: covers },
        { provide: ActivatedRoute, useFactory: () => ({ snapshot: { data: { teacher: teacherTab } } }) },
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
  });

  afterEach(() => localStorage.clear());

  /** Opens /books, or the Teacher area Books tab. */
  const openPage = async (teacher = false) => {
    teacherTab = teacher;
    fixture = TestBed.createComponent(BooksComponent);
    el = fixture.nativeElement;
    await settle();
  };
  const signInAsTeacher = async () => {
    client.teachers.add(TEST_USER.email);
    await TestBed.inject(AccountService).signIn();
    await settle();
  };
  const view = async (title: string) => {
    card(title).querySelector<HTMLButtonElement>('.open-btn')!.click();
    await settle();
    return el.querySelector<HTMLElement>('dialog.viewer')!;
  };

  describe('Books page', () => {
    it('shows open books to everyone, a sample with "Buy the book" in its window', async () => {
      await openPage();
      expect(titles()).toEqual(['Open Method']);
      const open = card('Open Method');
      expect(open.querySelector('.tag-sample')?.textContent?.trim()).toBe('Sample');

      const dialog = await view('Open Method');
      expect(dialog.querySelector('h2')?.textContent?.trim()).toBe('Open Method');
      expect(covers.open).toHaveBeenCalledWith('assets/books/open.pdf');
      expect(dialog.textContent).toContain('Page 1 of 3');
      expect(dialog.textContent).toContain('A. Author');
      expect(dialog.textContent).toContain('This is a sample only.');
      expect(dialog.querySelector('.buy')?.getAttribute('href')).toBe('https://shop.example.test/open');
      expect(dialog.querySelector('.download')).toBeNull();

      dialog.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!.click();
      await settle();
      expect(dialog.textContent).toContain('Page 2 of 3');
      expect(render).toHaveBeenLastCalledWith(2, expect.any(HTMLCanvasElement), expect.any(Number));

      [...dialog.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Close')!.click();
      await settle();
      expect(el.querySelector('dialog.viewer')).toBeNull();
      expect(el.textContent).not.toContain('Teaching Guide');
    });

    it('shows teachers only the open books too; teacher books live in the Teacher area', async () => {
      await openPage();
      await signInAsTeacher();
      expect(titles()).toEqual(['Open Method']);
      expect(el.textContent).not.toContain('Teaching Guide');
      expect(el.querySelector('app-teacher-tabs')).toBeNull();
      expect(covers.cover).not.toHaveBeenCalledWith('teachers/guide.pdf', expect.anything());
    });

    it('searches titles and descriptions', async () => {
      await openPage();
      const input = el.querySelector<HTMLInputElement>('.search input')!;
      input.value = 'xyz';
      input.dispatchEvent(new Event('input'));
      await settle();
      expect(el.querySelector('.no-results')?.textContent?.trim()).toBe('No books match your search.');
    });

    it('uses the first page of the PDF as the cover', async () => {
      await openPage();
      expect(covers.cover).toHaveBeenCalledWith('assets/books/open.pdf', 'assets/books/open.pdf');
      expect(card('Open Method').querySelector('img.cover')?.getAttribute('src')).toBe('data:image/jpeg;cover-of-assets/books/open.pdf');
    });
  });

  describe('Teacher area Books tab', () => {
    it('is locked for visitors and students', async () => {
      await openPage(true);
      expect(el.querySelector('app-lesson-locked')).not.toBeNull();
      expect(el.textContent).not.toContain('Teaching Guide');

      await TestBed.inject(AccountService).signIn();
      await settle();
      expect(el.querySelector('app-lesson-locked')).not.toBeNull();
      expect(el.querySelector('.book-card')).toBeNull();
    });

    it('lists only the teacher books, with tabs and a Storage download link, until sign-out', async () => {
      await openPage(true);
      await signInAsTeacher();

      expect(el.querySelector('app-teacher-tabs')).not.toBeNull();
      expect(el.querySelector('h1')?.textContent?.trim()).toBe('Teacher books');
      expect(titles()).toEqual(['Teaching Guide', 'Missing Guide', 'Open Method (full)']);
      const guide = await view('Teaching Guide');
      expect(guide.querySelector('.tag-full')?.textContent?.trim()).toBe('Full book');
      expect(guide.querySelector('.download')?.getAttribute('href')).toBe('https://storage.example.test/teachers/guide.pdf');
      expect(guide.querySelector('.buy')).toBeNull();
      guide.querySelector<HTMLButtonElement>('[aria-label="Close"]')!.click();
      await settle();

      // A file missing from Storage shows an error instead of a broken link.
      expect(card('Missing Guide').querySelector('[role="alert"]')).not.toBeNull();
      const missing = await view('Missing Guide');
      expect(missing.querySelector('.download')).toBeNull();
      expect(missing.querySelector('.sheet [role="alert"]')).not.toBeNull();
      missing.querySelector<HTMLButtonElement>('[aria-label="Close"]')!.click();
      await settle();

      await TestBed.inject(AccountService).signOut();
      await settle();
      expect(el.querySelector('.book-card')).toBeNull();
      expect(el.querySelector('app-lesson-locked')).not.toBeNull();
    });

    it('offers the full edition with "Buy the printed book"', async () => {
      await openPage(true);
      await signInAsTeacher();
      const dialog = await view('Open Method (full)');
      expect(dialog.querySelector('.tag-full')?.textContent?.trim()).toBe('Full book');
      expect(dialog.querySelector('.download')?.getAttribute('href')).toBe('https://storage.example.test/teachers/open-full.pdf');
      expect(dialog.querySelector('.buy')?.textContent?.trim()).toBe('Buy the printed book');
      expect(dialog.textContent).toContain('Complete book. Free to read and download.');
    });

    it('draws teacher covers from the Storage link, keyed by the file path', async () => {
      await openPage(true);
      await signInAsTeacher();
      expect(covers.cover).toHaveBeenCalledWith('teachers/guide.pdf', 'https://storage.example.test/teachers/guide.pdf');
      expect(card('Teaching Guide').querySelector('img.cover')?.getAttribute('src')).toBe('data:image/jpeg;cover-of-teachers/guide.pdf');
      // No link, no cover: the placeholder stays.
      expect(card('Missing Guide').querySelector('.cover.placeholder')).not.toBeNull();
    });
  });
});
