import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LessonsComponent } from './lessons.component';
import { I18nService } from '../../i18n/i18n.service';
import { LESSONS_DONE_STORAGE_KEY } from '../../services/lesson-progress.service';

describe('LessonsComponent', () => {
  let fixture: ComponentFixture<LessonsComponent>;
  let el: HTMLElement;

  const render = () => fixture.detectChanges();
  const titles = () => Array.from(el.querySelectorAll('.lesson-card h2')).map((h) => h.textContent?.trim());
  const filters = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.filter-btn'));
  const doneButtons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.done-btn'));

  function create(): void {
    fixture = TestBed.createComponent(LessonsComponent);
    el = fixture.nativeElement;
    render();
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [LessonsComponent] });
    TestBed.inject(I18nService).setLanguage('en');
    create();
  });

  afterEach(() => localStorage.clear());

  it('lists each lesson with its level, time and PDF links', () => {
    expect(titles()).toEqual([
      'Lesson 1 — Basic Rock Beat',
      'Lesson 2 — Paradiddles',
      'Lesson 3 — Groove Variations',
    ]);
    const first = el.querySelector('.lesson-card')!;
    expect(Array.from(first.querySelectorAll('.chip')).map((c) => c.textContent?.trim())).toEqual(['Beginner', '10 min']);

    const open = first.querySelector<HTMLAnchorElement>('.open-btn')!;
    expect(open.getAttribute('href')).toBe('assets/lessons/lesson-1.pdf');
    expect(open.target).toBe('_blank');
    expect(open.textContent?.trim()).toBe('Open PDF');

    const download = first.querySelector<HTMLAnchorElement>('.download-btn')!;
    expect(download.hasAttribute('download')).toBe(true);
    expect(download.getAttribute('aria-label')).toBe('Download the PDF of Lesson 1 — Basic Rock Beat');
  });

  it('filters by level, with a count on each filter', () => {
    expect(filters().map((b) => b.textContent?.trim())).toEqual(['All · 3', 'Beginner · 2', 'Intermediate · 1']);
    expect(filters()[0].getAttribute('aria-pressed')).toBe('true');

    filters()[2].click();
    render();
    expect(titles()).toEqual(['Lesson 3 — Groove Variations']);
    expect(filters()[2].getAttribute('aria-pressed')).toBe('true');

    filters()[0].click();
    render();
    expect(titles().length).toBe(3);
  });

  it('marks lessons as done, updates the progress and remembers it', () => {
    expect(el.querySelector('.progress-text')?.textContent).toBe('0 of 3 lessons done');

    doneButtons()[1].click();
    render();

    expect(doneButtons()[1].getAttribute('aria-pressed')).toBe('true');
    expect(doneButtons()[1].textContent?.trim()).toBe('Done');
    expect(el.querySelector('.progress-text')?.textContent).toBe('1 of 3 lessons done');
    expect(el.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('33');
    expect(JSON.parse(localStorage.getItem(LESSONS_DONE_STORAGE_KEY)!)).toEqual(['lesson-2']);

    doneButtons()[1].click();
    render();
    expect(doneButtons()[1].textContent?.trim()).toBe('Mark as done');
    expect(el.querySelector('.progress-text')?.textContent).toBe('0 of 3 lessons done');
  });

  it('shows the page in Portuguese', () => {
    TestBed.inject(I18nService).setLanguage('pt-BR');
    render();
    expect(titles()[0]).toBe('Aula 1 — Levada básica de rock');
    expect(filters().map((b) => b.textContent?.trim())).toEqual(['Todas · 3', 'Iniciante · 2', 'Intermediário · 1']);
    expect(el.querySelector('.progress-text')?.textContent).toBe('0 de 3 aulas feitas');
    expect(doneButtons()[0].textContent?.trim()).toBe('Marcar como feita');
  });
});
