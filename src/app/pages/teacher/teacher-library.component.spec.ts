import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { TeacherLibraryComponent } from './teacher-library.component';
import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase, seedContent } from '../../../testing/fake-firebase-client';

describe('TeacherLibraryComponent', () => {
  let fixture: ComponentFixture<TeacherLibraryComponent>;
  let el: HTMLElement;
  let client: FakeFirebaseClient;

  const settle = async () => {
    for (let i = 0; i < 4; i++) {
      await fixture.whenStable();
      fixture.detectChanges();
    }
  };
  const titles = () => Array.from(el.querySelectorAll('.item-title')).map((t) => t.textContent?.trim());
  const button = (text: string, selector: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>(selector)).find((b) => b.textContent?.includes(text))!;

  beforeEach(async () => {
    localStorage.clear();
    client = new FakeFirebaseClient();
    seedContent(client);
    Object.assign(client.content.lessons.get('class-plan-2')!, {
      category: 'classPlans',
      goal: { pt: 'Tocar paradiddles iguais.', en: 'Play even paradiddles.' },
      minutes: 50,
      uses: ['paradiddles', 'gone'],
    });
    TestBed.configureTestingModule({
      imports: [TeacherLibraryComponent],
      providers: [provideRouter([]), provideFakeFirebase(client)],
    });
    TestBed.inject(I18nService).setLanguage('en');
    fixture = TestBed.createComponent(TeacherLibraryComponent);
    el = fixture.nativeElement;
    await settle();
  });

  afterEach(() => localStorage.clear());

  it('is locked for anyone who is not a teacher', () => {
    expect(el.querySelector('app-lesson-locked')).not.toBeNull();
    expect(el.querySelector('.library-grid')).toBeNull();
  });

  it('lists teacher material first, filters by category and shows the details', async () => {
    client.teachers.add(TEST_USER.email);
    await TestBed.inject(AccountService).signIn();
    await settle();

    expect(el.querySelector('app-teacher-tabs a[href="/teacher/progress"]')?.textContent?.trim()).toBe('Student progress');
    expect(titles()).toEqual([
      'Class plan 1 — Basic Rock Beat',
      'Class plan 2 — Paradiddles',
      'Class plan 3 — Groove Variations',
      'Lesson 1 — Basic Rock Beat',
      'Lesson 2 — Paradiddles',
      'Lesson 3 — Groove Variations',
    ]);

    button('Class plans', '.cat').click();
    await settle();
    expect(titles()).toEqual(['Class plan 2 — Paradiddles']);
    const details = el.querySelector('.details')!;
    expect(details.querySelector('.teaching')?.textContent).toContain('Goal: Play even paradiddles.');
    expect(details.querySelector('.teaching')?.textContent).toContain('Class time: 50 min');
    expect(Array.from(details.querySelectorAll('.uses a')).map((a) => a.textContent)).toEqual(['Lesson 2 — Paradiddles']);

    button('Grooves', '.cat').click();
    await settle();
    button('Lesson 3', '.item').click();
    await settle();
    expect(el.querySelector('.details h2')?.textContent).toBe('Lesson 3 — Groove Variations');
    expect(el.querySelector('.details .home-line')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Start at 80 BPM');
    expect(el.querySelectorAll('.details li').length).toBe(3);
    expect(el.querySelector('.details .open-btn')?.getAttribute('href')).toBe('/lessons/groove-variations');
  });
});
