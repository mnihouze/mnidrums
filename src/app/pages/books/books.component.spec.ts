import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BooksComponent } from './books.component';
import { BOOK_CATALOG, Book } from './books.data';
import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase } from '../../../testing/fake-firebase-client';

const CATALOG: Book[] = [
  {
    id: 'open',
    access: 'everyone',
    title: 'Open Method',
    description: { en: 'A method anyone may download.', 'pt-BR': 'Um método que todos podem baixar.' },
    pdfPath: 'assets/books/open.pdf',
    sample: true,
    buyUrl: 'https://shop.example.test/open',
  },
  {
    id: 'guide',
    access: 'teacher',
    title: 'Teaching Guide',
    description: { en: 'Teacher edition.', 'pt-BR': 'Edição do professor.' },
    pdfPath: 'teachers/guide.pdf',
  },
  {
    id: 'missing',
    access: 'teacher',
    title: 'Missing Guide',
    description: { en: 'Not uploaded yet.', 'pt-BR': 'Ainda não enviado.' },
    pdfPath: 'teachers/missing.pdf',
  },
];

describe('BooksComponent', () => {
  let fixture: ComponentFixture<BooksComponent>;
  let el: HTMLElement;
  let client: FakeFirebaseClient;

  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const titles = (section: string) =>
    Array.from(el.querySelectorAll(`[aria-labelledby="${section}"] h3`)).map((h) => h.textContent?.trim());
  const card = (title: string) =>
    Array.from(el.querySelectorAll<HTMLElement>('.book-card')).find((c) => c.querySelector('h3')?.textContent?.trim() === title)!;

  beforeEach(async () => {
    localStorage.clear();
    client = new FakeFirebaseClient();
    client.files.add('teachers/guide.pdf');
    TestBed.configureTestingModule({
      imports: [BooksComponent],
      providers: [provideFakeFirebase(client), { provide: BOOK_CATALOG, useValue: CATALOG }],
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
});
