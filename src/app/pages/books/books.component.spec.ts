import { ComponentFixture, TestBed } from '@angular/core/testing';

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
  let covers: { cover: ReturnType<typeof vi.fn> };

  const settle = async () => {
    for (let i = 0; i < 4; i++) {
      await fixture.whenStable();
      fixture.detectChanges();
    }
  };
  const titles = (section: string) =>
    Array.from(el.querySelectorAll(`[aria-labelledby="${section}"] h3`)).map((h) => h.textContent?.trim());
  const card = (title: string) =>
    Array.from(el.querySelectorAll<HTMLElement>('.book-card')).find((c) => c.querySelector('h3')?.textContent?.trim() === title)!;

  beforeEach(async () => {
    localStorage.clear();
    client = new FakeFirebaseClient();
    covers = { cover: vi.fn((path: string) => Promise.resolve(path === 'teachers/missing.pdf' ? null : `data:image/jpeg;cover-of-${path}`)) };
    for (const [id, data] of Object.entries(BOOKS)) client.content.books.set(id, data);
    client.files.add('teachers/guide.pdf');
    TestBed.configureTestingModule({
      imports: [BooksComponent],
      providers: [
        provideFakeFirebase(client),
        { provide: PdfCoverService, useValue: covers },
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    fixture = TestBed.createComponent(BooksComponent);
    el = fixture.nativeElement;
    await settle();
  });

  afterEach(() => localStorage.clear());

  it('shows open books to everyone, with download and buy links, and no teacher library', () => {
    expect(titles('books-title')).toEqual(['Open Method']);
    const open = card('Open Method');
    expect(open.querySelector('.open-btn')?.getAttribute('href')).toBe('assets/books/open.pdf');
    expect(open.querySelector('.tag-sample')?.textContent?.trim()).toBe('Sample');
    expect(open.querySelector('.outline-btn')?.getAttribute('href')).toBe('https://shop.example.test/open');

    expect(el.querySelector('[aria-labelledby="library-title"]')).toBeNull();
    expect(el.textContent).not.toContain('Teaching Guide');
  });

  it('keeps the teacher library hidden from a student who signed in', async () => {
    await TestBed.inject(AccountService).signIn();
    await settle();
    expect(el.querySelector('[aria-labelledby="library-title"]')).toBeNull();
  });

  it('gives teachers the library with a Storage download link, until sign-out', async () => {
    client.teachers.add(TEST_USER.email);
    const account = TestBed.inject(AccountService);
    await account.signIn();
    await settle();

    expect(el.querySelector('.teacher-banner')).not.toBeNull();
    expect(titles('library-title')).toEqual(['Teaching Guide', 'Missing Guide']);
    expect(card('Teaching Guide').querySelector('.open-btn')?.getAttribute('href')).toBe(
      'https://storage.example.test/teachers/guide.pdf',
    );
    // A file missing from Storage shows an error instead of a broken link.
    expect(card('Missing Guide').querySelector('.open-btn')).toBeNull();
    expect(card('Missing Guide').querySelector('[role="alert"]')).not.toBeNull();

    await account.signOut();
    await settle();
    expect(el.querySelector('[aria-labelledby="library-title"]')).toBeNull();
  });

  it('searches titles and descriptions', async () => {
    const input = el.querySelector<HTMLInputElement>('.search input')!;
    input.value = 'xyz';
    input.dispatchEvent(new Event('input'));
    await settle();
    expect(el.querySelector('.no-results')?.textContent?.trim()).toBe('No books match your search.');
  });

  it('uses the first page of the PDF as the cover', async () => {
    expect(covers.cover).toHaveBeenCalledWith('assets/books/open.pdf', 'assets/books/open.pdf');
    expect(card('Open Method').querySelector('img.cover')?.getAttribute('src')).toBe('data:image/jpeg;cover-of-assets/books/open.pdf');
  });

  it('draws teacher covers from the Storage link, keyed by the file path', async () => {
    client.teachers.add(TEST_USER.email);
    await TestBed.inject(AccountService).signIn();
    await settle();

    expect(covers.cover).toHaveBeenCalledWith('teachers/guide.pdf', 'https://storage.example.test/teachers/guide.pdf');
    expect(card('Teaching Guide').querySelector('img.cover')?.getAttribute('src')).toBe('data:image/jpeg;cover-of-teachers/guide.pdf');
    // No link, no cover: the placeholder stays.
    expect(card('Missing Guide').querySelector('.cover.placeholder')).not.toBeNull();
  });
});
