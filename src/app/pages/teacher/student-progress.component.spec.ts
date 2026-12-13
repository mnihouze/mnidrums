import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { StudentProgressComponent } from './student-progress.component';
import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase, seedContent } from '../../../testing/fake-firebase-client';

describe('StudentProgressComponent', () => {
  let fixture: ComponentFixture<StudentProgressComponent>;
  let el: HTMLElement;
  let client: FakeFirebaseClient;

  const settle = async () => {
    for (let i = 0; i < 4; i++) {
      await fixture.whenStable();
      fixture.detectChanges();
    }
  };
  const button = (text: string, selector = 'button') =>
    Array.from(el.querySelectorAll<HTMLButtonElement>(selector)).find((b) => b.textContent?.includes(text))!;
  const type = async (selector: string, value: string) => {
    const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
    await settle();
  };
  const stored = (id: string) => client.teacherDocs.students.get(id)!;

  beforeEach(async () => {
    localStorage.clear();
    client = new FakeFirebaseClient();
    seedContent(client);
    client.teacherDocs.grades.set('g1', { order: 1, name: { pt: 'Graduação 1', en: 'Grade 1' }, achievements: ['Grip', 'Single strokes'] });
    client.teacherDocs.grades.set('g2', { order: 2, name: { pt: 'Graduação 2', en: 'Grade 2' }, achievements: ['Paradiddles'] });
    client.teacherDocs.students.set('maria', {
      name: 'Maria Souza',
      grade: 'g1',
      since: '2026-03-01',
      achieved: [0],
      history: [
        { date: '2026-11-29', items: [{ lesson: 'paradiddles', title: { pt: 'Paradiddles', en: 'Paradiddles' }, bpm: 70, done: false, note: 'Rushing.' }] },
      ],
    });
    TestBed.configureTestingModule({
      imports: [StudentProgressComponent],
      providers: [provideRouter([]), provideFakeFirebase(client)],
    });
    TestBed.inject(I18nService).setLanguage('en');
    fixture = TestBed.createComponent(StudentProgressComponent);
    el = fixture.nativeElement;
    await settle();
  });

  afterEach(() => localStorage.clear());

  const signInAsTeacher = async () => {
    client.teachers.add(TEST_USER.email);
    await TestBed.inject(AccountService).signIn();
    await settle();
  };

  it('is locked for visitors and students', async () => {
    expect(el.querySelector('app-lesson-locked')).not.toBeNull();
    await TestBed.inject(AccountService).signIn();
    await settle();
    expect(el.querySelector('app-lesson-locked')).not.toBeNull();
    expect(el.textContent).not.toContain('Maria');
  });

  it('shows the student, the graduation and the achievements; promotes when all are ticked', async () => {
    await signInAsTeacher();
    expect(el.querySelector('.student-name')?.textContent).toBe('Maria Souza');
    expect(el.querySelector('.student .sub')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Grade 1 · 1/2');
    expect(el.querySelector('.grade-tag')?.textContent).toBe('Current graduation: Grade 1');
    expect(el.querySelector('.head-tags .sub')?.textContent).toBe('Student since Mar 2026');
    expect(el.querySelector('.count-label')?.textContent).toBe('1 of 2 achievements');

    const promote = el.querySelector<HTMLButtonElement>('.promote')!;
    expect(promote.textContent?.trim()).toBe('Complete all achievements to promote');
    promote.click();
    await settle();
    expect(stored('maria')['grade']).toBe('g1');

    button('Single strokes', '.achievement').click();
    await settle();
    expect(stored('maria')['achieved']).toEqual([0, 1]);
    expect(el.querySelector('.promote')?.textContent?.trim()).toBe('Promote to Grade 2');

    el.querySelector<HTMLButtonElement>('.promote')!.click();
    await settle();
    expect(stored('maria')).toMatchObject({ grade: 'g2', achieved: [] });
    expect(el.querySelector('.grade-tag')?.textContent).toBe('Current graduation: Grade 2');
    expect(el.querySelector('.message')?.textContent).toBe('Maria Souza is now Grade 2.');
    expect(el.querySelector('.grade-tag.top')?.textContent).toBe('Top graduation');
  });

  it('logs a lesson with exercises and shows the change in BPM since last time', async () => {
    await signInAsTeacher();
    await type('input[type="date"]:not([name])', '2026-12-06');
    await type('.add-box select', 'paradiddles');
    await type('.kit-input.bpm', '76');
    await type('.kit-input.notes', 'Even sticking.');
    button('+ Add to this lesson').click();
    await settle();

    await type('.add-box select', 'basic-rock-beat');
    await type('.kit-input.bpm', '80');
    button('Completed', '.status-toggle').click();
    await settle();
    button('+ Add to this lesson').click();
    await settle();
    expect(el.querySelectorAll('.draft-item').length).toBe(2);
    expect(el.querySelector('.draft-item')?.textContent).toContain('Lesson 2 — Paradiddles · 76 BPM · Completed');

    button('Save lesson').click();
    await settle();
    const history = stored('maria')['history'] as { date: string; items: unknown[] }[];
    expect(history[1]).toEqual({
      date: '2026-12-06',
      items: [
        { lesson: 'paradiddles', title: { pt: 'Aula 2 — Paradiddles', en: 'Lesson 2 — Paradiddles' }, bpm: 76, done: true, note: 'Even sticking.' },
        { lesson: 'basic-rock-beat', title: { pt: 'Aula 1 — Levada básica de rock', en: 'Lesson 1 — Basic Rock Beat' }, bpm: 80, done: false, note: '' },
      ],
    });
    expect(el.querySelector('.message')?.textContent).toBe('Lesson of Sun, Dec 6, 2026 saved for Maria Souza.');
    expect(el.querySelector('.draft')).toBeNull();

    const first = el.querySelector('.lesson')!;
    expect(first.querySelector('.lesson-date')?.textContent).toBe('Sun, Dec 6, 2026');
    expect(first.querySelector('.lesson-head .sub')?.textContent).toBe('2 exercises · 1 completed');
    expect(first.querySelector('.delta')?.textContent).toBe('▲ +6 vs last time');
    expect(first.querySelectorAll('.delta').length).toBe(1);
  });

  it('adds a student with "+ Add"', async () => {
    await signInAsTeacher();
    button('+ Add').click();
    await settle();
    await type('.add-form input[name="name"]', 'João Lima');
    await type('.add-form select', 'g2');
    el.querySelector<HTMLFormElement>('.add-form')!.dispatchEvent(new Event('submit'));
    await settle();

    const added = [...client.teacherDocs.students.values()].find((s) => s['name'] === 'João Lima');
    expect(added).toMatchObject({ grade: 'g2', achieved: [], history: [] });
    expect(el.querySelector('.head-text h1')?.textContent).toBe('João Lima');
    expect(el.querySelector('.add-form')).toBeNull();
  });

  it('puts a change back and says so when it cannot be saved', async () => {
    await signInAsTeacher();
    vi.spyOn(client, 'mergeDoc').mockRejectedValue(new Error('offline'));
    button('Single strokes', '.achievement').click();
    await settle();
    expect(el.querySelector('.save-error')?.textContent).toContain('Couldn’t save');
    expect(el.querySelector('.count-label')?.textContent).toBe('1 of 2 achievements');
  });
});
