import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { LessonsComponent } from './lessons.component';
import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { ContentService } from '../../content/content.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase, seedContent } from '../../../testing/fake-firebase-client';

describe('LessonsComponent', () => {
  let fixture: ComponentFixture<LessonsComponent>;
  let el: HTMLElement;
  let client: FakeFirebaseClient;

  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      await fixture.whenStable();
      fixture.detectChanges();
    }
  };
  const titles = (section: string) =>
    Array.from(el.querySelectorAll(`[aria-labelledby="${section}"] h3`)).map((h) => h.textContent?.trim());
  const search = async (text: string) => {
    const input = el.querySelector<HTMLInputElement>('.search input')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await settle();
  };

  beforeEach(async () => {
    localStorage.clear();
    client = new FakeFirebaseClient();
    seedContent(client);
    TestBed.configureTestingModule({
      imports: [LessonsComponent],
      providers: [provideRouter([]), provideFakeFirebase(client)],
    });
    TestBed.inject(I18nService).setLanguage('en');
    fixture = TestBed.createComponent(LessonsComponent);
    el = fixture.nativeElement;
    await settle();
  });

  afterEach(() => localStorage.clear());

  const click = async (selector: string, text: string) => {
    const button = Array.from(el.querySelectorAll<HTMLButtonElement>(selector)).find((b) => b.textContent?.includes(text))!;
    button.click();
    await settle();
  };

  it('shows the exercises to everyone, without the class materials', () => {
    expect(titles('exercises-title')).toEqual([
      'Lesson 1 — Basic Rock Beat',
      'Lesson 2 — Paradiddles',
      'Lesson 3 — Groove Variations',
    ]);
    expect(el.querySelector('[aria-labelledby="materials-title"]')).toBeNull();
    expect(el.querySelector('.teacher-banner')).toBeNull();
    expect(el.textContent).not.toContain('Class plan');

    const open = el.querySelector<HTMLAnchorElement>('.open-btn')!;
    expect(open.getAttribute('href')).toBe('/lessons/basic-rock-beat');
    expect(el.querySelector('.tag-format')?.textContent?.trim()).toBe('PDF');
    expect(el.querySelector('#exercises-title')?.textContent?.trim()).toBe('3 materials');
    expect(el.querySelector('.row-meta')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('●○○Beginner·Grooves');
    expect(el.querySelector('.tip')?.textContent?.trim()).toBe('Try this: Loop 8 bars without stopping.');
  });

  it('filters by category, level and practice at home, with the counts', async () => {
    const tileCount = (name: string) =>
      Array.from(el.querySelectorAll('.tile')).find((t) => t.textContent?.includes(name))!.querySelector('.tile-count')!.textContent;
    expect(tileCount('Grooves')).toBe('2');
    expect(tileCount('Rudiments')).toBe('1');
    expect(tileCount('Fills')).toBe('0');

    await click('.tile', 'Grooves');
    expect(titles('exercises-title')).toEqual(['Lesson 1 — Basic Rock Beat', 'Lesson 3 — Groove Variations']);
    expect(el.querySelector('.tile.on')?.getAttribute('aria-pressed')).toBe('true');

    await click('.level', 'Intermediate');
    expect(titles('exercises-title')).toEqual(['Lesson 3 — Groove Variations']);
    expect(tileCount('Grooves')).toBe('1');

    await click('.level', 'All levels');
    await click('.home-toggle', 'Practice at home only');
    expect(titles('exercises-title')).toEqual(['Lesson 1 — Basic Rock Beat']);

    await click('.tile', 'Grooves');
    expect(titles('exercises-title')).toEqual(['Lesson 1 — Basic Rock Beat', 'Lesson 2 — Paradiddles']);

    await click('.tile', 'Fills');
    expect(el.querySelector('.no-results')?.textContent?.trim()).toBe('No materials match these filters.');
  });

  it('keeps the class materials hidden from a student who signed in', async () => {
    await TestBed.inject(AccountService).signIn();
    await settle();

    expect(el.querySelector('[aria-labelledby="materials-title"]')).toBeNull();
    expect(el.querySelector('.teacher-banner')).toBeNull();
  });

  it('shows the class materials and the teacher mode notice to a teacher, until sign-out', async () => {
    client.teachers.add(TEST_USER.email);
    const account = TestBed.inject(AccountService);
    await account.signIn();
    await settle();

    expect(titles('materials-title')).toEqual([
      'Class plan 1 — Basic Rock Beat',
      'Class plan 2 — Paradiddles',
      'Class plan 3 — Groove Variations',
    ]);
    expect(el.querySelectorAll('[aria-labelledby="materials-title"] .tag-teacher').length).toBe(1);
    expect(titles('exercises-title').length).toBe(3);

    await account.signOut();
    await settle();
    expect(el.querySelector('[aria-labelledby="materials-title"]')).toBeNull();
  });

  it('searches titles and descriptions', async () => {
    await search('sticking');
    expect(titles('exercises-title')).toEqual(['Lesson 2 — Paradiddles']);

    await search('xyz');
    expect(el.querySelector('.no-results')?.textContent?.trim()).toBe('No materials match these filters.');
  });

  it('shows the page in Portuguese', async () => {
    TestBed.inject(I18nService).setLanguage('pt-BR');
    await settle();
    expect(titles('exercises-title')[0]).toBe('Aula 1 — Levada básica de rock');
    expect(el.querySelector('.open-btn')?.textContent?.trim()).toBe('Abrir');
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Materiais de estudo');
  });

  it('follows the order field and picks up changes made in Firestore', async () => {
    client.content.lessons.get('groove-variations')!['order'] = 1;
    client.content.lessons.set('new-one', { order: 25, access: 'everyone', title: { pt: 'Nova', en: 'New one' } });
    await TestBed.inject(ContentService).reload();
    await settle();

    expect(titles('exercises-title')).toEqual([
      'Lesson 3 — Groove Variations',
      'Lesson 1 — Basic Rock Beat',
      'Lesson 2 — Paradiddles',
      'New one',
    ]);
  });

  it('says so when the content cannot be loaded', async () => {
    vi.spyOn(client, 'listDocs').mockRejectedValue(new Error('offline'));
    await TestBed.inject(ContentService).reload();
    await settle();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Couldn’t load');
  });
});
