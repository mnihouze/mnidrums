import { TestBed } from '@angular/core/testing';
import { LESSONS_DONE_STORAGE_KEY, LessonProgressService } from './lesson-progress.service';

describe('LessonProgressService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('toggles a lesson and keeps it for the next visit', () => {
    const service = TestBed.inject(LessonProgressService);
    service.toggle('lesson-1');
    expect(service.isDone('lesson-1')).toBe(true);

    TestBed.resetTestingModule();
    expect(TestBed.inject(LessonProgressService).isDone('lesson-1')).toBe(true);
  });

  it('ignores unusable stored data', () => {
    localStorage.setItem(LESSONS_DONE_STORAGE_KEY, '{"oops":1}');
    expect(TestBed.inject(LessonProgressService).isDone('oops')).toBe(false);
  });
});
