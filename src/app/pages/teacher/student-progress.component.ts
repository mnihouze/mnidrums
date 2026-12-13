import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { ContentService } from '../../content/content.service';
import { Lesson } from '../../content/content.types';
import { ProgressService } from '../../teacher/progress.service';
import { Grade, LoggedExercise, Student } from '../../teacher/progress.types';
import { LessonLockedComponent } from '../lesson/lesson-locked.component';
import { TeacherTabsComponent } from './teacher-tabs.component';

/** Today as "YYYY-MM-DD", in the local time zone. */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** An exercise in the history, with the BPM change since the last time it was played. */
interface HistoryItem extends LoggedExercise {
  delta: number | null;
}

/**
 * Teacher area → Student progress: the list of students, the current
 * graduation with the achievements needed to move up, a form to log a lesson
 * (exercises from the library with BPM, completed or not, and notes) and the
 * lesson history with the BPM change since the last time.
 */
@Component({
  selector: 'app-student-progress',
  imports: [FormsModule, LessonLockedComponent, TeacherTabsComponent],
  templateUrl: './student-progress.component.html',
  styleUrls: ['./teacher-area.scss', './student-progress.component.scss', './progress-panels.scss', './progress-history.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class StudentProgressComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  protected readonly content = inject(ContentService);
  protected readonly progress = inject(ProgressService);

  selectedId: string | null = null;
  message = '';

  // "+ Add" form
  adding = false;
  newName = '';
  newGradeId = '';
  newSince = today();

  // "Log a lesson" form
  date = today();
  exerciseId = '';
  bpm: number | null = null;
  done = true;
  note = '';
  draft: LoggedExercise[] = [];

  get student(): Student | null {
    const list = this.progress.students();
    return list.find((s) => s.id === this.selectedId) ?? list[0] ?? null;
  }

  /** Exercises that can be logged: the library's lessons. */
  get exercises(): Lesson[] {
    return this.content.lessons();
  }

  grade(student: Student): Grade | null {
    return this.progress.grade(student.gradeId);
  }

  gradeName(student: Student): string {
    const grade = this.grade(student);
    return grade ? this.i18n.text(grade.name) : '—';
  }

  achievementTotal(student: Student): number {
    return this.grade(student)?.achievements.length ?? 0;
  }

  /** Achievements reached that still exist in the graduation's list. */
  achievedCount(student: Student): number {
    const total = this.achievementTotal(student);
    return student.achieved.filter((n) => n < total).length;
  }

  percent(student: Student): number {
    const total = this.achievementTotal(student);
    return total ? Math.round((this.achievedCount(student) / total) * 100) : 100;
  }

  canPromote(student: Student): boolean {
    const total = this.achievementTotal(student);
    return !!this.progress.nextGrade(student.gradeId) && total > 0 && this.achievedCount(student) === total;
  }

  pick(student: Student): void {
    this.selectedId = student.id;
    this.draft = [];
    this.message = '';
    this.bpm = null;
    this.note = '';
  }

  openAdd(): void {
    this.adding = true;
    this.newName = '';
    this.newGradeId = this.progress.firstGrade()?.id ?? '';
    this.newSince = today();
  }

  async addStudent(): Promise<void> {
    if (!this.newName.trim() || !this.newGradeId) return;
    const id = await this.progress.addStudent(this.newName, this.newGradeId, this.newSince || today());
    if (!id) return;
    this.adding = false;
    this.selectedId = id;
    this.draft = [];
    this.message = '';
  }

  async toggle(student: Student, index: number): Promise<void> {
    this.message = '';
    await this.progress.toggleAchievement(student, index);
  }

  async promote(student: Student): Promise<void> {
    if (!this.canPromote(student)) return;
    const next = this.progress.nextGrade(student.gradeId)!;
    if (await this.progress.promote(student)) {
      this.message = this.i18n.t().teacher.promoted(student.name, this.i18n.text(next.name));
    }
  }

  addExercise(): void {
    const lesson = this.exercises.find((l) => l.id === (this.exerciseId || this.exercises[0]?.id));
    if (!lesson) return;
    const bpm = Math.round(Number(this.bpm));
    this.draft = [
      ...this.draft,
      { lessonId: lesson.id, title: lesson.title, bpm: bpm > 0 ? bpm : 60, done: this.done, note: this.note.trim() },
    ];
    this.bpm = null;
    this.note = '';
    this.done = true;
    this.message = '';
  }

  removeExercise(index: number): void {
    this.draft = this.draft.filter((_, i) => i !== index);
  }

  async saveLesson(student: Student): Promise<void> {
    if (!this.draft.length) return;
    const date = this.date || today();
    if (await this.progress.saveLesson(student, { date, items: this.draft })) {
      this.draft = [];
      this.message = this.i18n.t().teacher.saved(this.formatDate(date), student.name);
    }
  }

  /** Lessons newest first, each exercise with the BPM change since it was last played. */
  history(student: Student): { date: string; items: HistoryItem[] }[] {
    const sorted = [...student.history].sort((a, b) => b.date.localeCompare(a.date));
    return sorted.map((lesson, i) => ({
      date: lesson.date,
      items: lesson.items.map((item) => {
        const before = sorted
          .slice(i + 1)
          .map((older) => older.items.find((x) => x.lessonId === item.lessonId))
          .find((x) => !!x);
        return { ...item, delta: before ? item.bpm - before.bpm : null };
      }),
    }));
  }

  doneCount(items: LoggedExercise[]): number {
    return items.filter((i) => i.done).length;
  }

  formatDate(iso: string): string {
    return new Date(`${iso}T12:00:00`).toLocaleDateString(this.locale(), {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  formatMonth(iso: string): string {
    return iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(this.locale(), { month: 'short', year: 'numeric' }) : '';
  }

  private locale(): string {
    return this.i18n.lang() === 'pt-BR' ? 'pt-BR' : 'en-US';
  }
}
