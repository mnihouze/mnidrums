import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { LessonComponent } from './lesson.component';
import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase, seedContent } from '../../../testing/fake-firebase-client';

describe('LessonComponent', () => {
  let client: FakeFirebaseClient;
  let harness: RouterTestingHarness;

  const el = () => harness.routeNativeElement as HTMLElement;
  const open = async (id: string) => {
    await harness.navigateByUrl(`/lessons/${id}`, LessonComponent);
    await settle();
  };
  const settle = async () => {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      harness.detectChanges();
    }
  };
  const signInAsTeacher = async () => {
    client.teachers.add(TEST_USER.email);
    await TestBed.inject(AccountService).signIn();
  };

  beforeEach(async () => {
    localStorage.clear();
    client = new FakeFirebaseClient();
    seedContent(client);
    client.files.add('teachers/class-plan-1.pdf').add('teachers/class-plan-2.pdf');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'lessons/:id', component: LessonComponent }]),
        provideFakeFirebase(client),
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => localStorage.clear());

  it('opens an exercise with the metronome bar, how to play it and the material', async () => {
    await open('paradiddles');

    expect(el().querySelector('app-metronome-bar')).not.toBeNull();
    expect(el().querySelector('h1')?.textContent?.trim()).toBe('Lesson 2 — Paradiddles');
    expect(el().querySelector('.tag-everyone')?.textContent?.trim()).toBe('Everyone');
    expect(el().querySelectorAll('.how-to li').length).toBe(3);
    const links = Array.from(el().querySelectorAll<HTMLAnchorElement>('.file-actions a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['assets/lessons/lesson-2.pdf', 'assets/lessons/lesson-2.pdf']);
    expect(links[1].hasAttribute('download')).toBe(true);
    // Teacher notes stay hidden from visitors.
    expect(el().querySelector('.notes')).toBeNull();
  });

  it('sets the metronome to the suggested tempo', async () => {
    await open('paradiddles');
    const button = el().querySelector<HTMLButtonElement>('.suggested button')!;
    expect(button.textContent?.trim()).toBe('Set metronome to 60');

    button.click();
    harness.detectChanges();
    expect(el().querySelector('.bpm-number')?.textContent).toBe('60');
  });

  it('links to the previous and next exercise', async () => {
    await open('paradiddles');
    const hrefs = Array.from(el().querySelectorAll('.neighbour')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/lessons/basic-rock-beat', '/lessons/groove-variations']);
  });

  it('shows the "Teachers only" page, with sign-in, to a visitor opening a class material', async () => {
    await open('class-plan-1');

    expect(el().querySelector('h1')?.textContent?.trim()).toBe('Teachers only page');
    expect(el().textContent).not.toContain('Class plan 1');
    expect(el().querySelector('app-metronome-bar')).toBeNull();
    expect(el().querySelector('.locked .primary-btn')?.textContent?.trim()).toBe('Sign in with Google');
  });

  it('tells a student that their account is not a teacher one', async () => {
    await TestBed.inject(AccountService).signIn();
    await open('class-plan-1');

    expect(el().querySelector('h1')?.textContent?.trim()).toBe('Teachers only page');
    expect(el().querySelector('.locked-text')?.textContent).toContain('isn’t registered as a teacher');
    expect(el().querySelector('.locked .primary-btn')).toBeNull();
  });

  it('opens a class material for a teacher with a Storage link', async () => {
    await signInAsTeacher();
    await open('class-plan-1');

    expect(el().querySelector('h1')?.textContent?.trim()).toBe('Class plan 1 — Basic Rock Beat');
    expect(el().querySelector('.title-row .tag-teacher')).not.toBeNull();
    expect(el().querySelector('.file-actions a')?.getAttribute('href')).toBe(
      'https://storage.example.test/teachers/class-plan-1.pdf',
    );
  });

  it('shows an error when a teacher file is missing from Storage', async () => {
    await signInAsTeacher();
    await open('class-plan-3');
    expect(el().querySelector('[role="alert"]')?.textContent).toContain('Couldn’t load this file');
  });

  it('shows the teacher notes and class plan to a teacher', async () => {
    await signInAsTeacher();
    await open('paradiddles');

    expect(el().querySelector('.notes h2')?.textContent?.trim()).toBe('Teacher notes');
    expect(el().querySelector('.notes a')?.getAttribute('href')).toBe('https://storage.example.test/teachers/class-plan-2.pdf');
  });

  it('says when a lesson does not exist', async () => {
    await open('nope');
    expect(el().textContent).toContain('This lesson doesn’t exist (anymore).');
  });
});
