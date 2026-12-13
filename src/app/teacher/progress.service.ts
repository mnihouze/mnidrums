import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';

import { AccountService } from '../account/account.service';
import { Grade, LoggedLesson, Student } from './progress.types';
import { parseGrade, parseStudent, storedHistory } from './progress.parse';

export type ProgressStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Graduations and students for the teacher's "Student progress" screen,
 * read from and saved to Firestore (collections `grades` and `students`,
 * see progress.types.ts). Only loads for teachers; cleared on sign-out.
 */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly account = inject(AccountService);
  private readonly gradeList = signal<Grade[]>([]);
  private readonly studentList = signal<Student[]>([]);
  private readonly state = signal<ProgressStatus>('idle');
  private loadId = 0;

  readonly grades = this.gradeList.asReadonly();
  readonly students = this.studentList.asReadonly();
  readonly status = this.state.asReadonly();
  /** Set when a change could not be saved. */
  readonly saveError = signal(false);

  readonly firstGrade = computed(() => this.gradeList()[0] ?? null);

  constructor() {
    effect(() => {
      if (this.account.settling()) return;
      const teacher = this.account.isTeacher();
      untracked(() => (teacher ? this.load() : this.clear()));
    });
  }

  grade(id: string): Grade | null {
    return this.gradeList().find((g) => g.id === id) ?? null;
  }

  /** The graduation after `id`, or null at the top. */
  nextGrade(id: string): Grade | null {
    const list = this.gradeList();
    const i = list.findIndex((g) => g.id === id);
    return i >= 0 ? (list[i + 1] ?? null) : null;
  }

  async load(): Promise<void> {
    const id = ++this.loadId;
    this.state.set('loading');
    try {
      const client = await this.account.connect();
      const [grades, students] = await Promise.all([client.listTeacherDocs('grades'), client.listTeacherDocs('students')]);
      if (id !== this.loadId) return;
      this.gradeList.set(
        grades
          .map(parseGrade)
          .filter((g): g is Grade => !!g)
          .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)),
      );
      this.studentList.set(
        students.map(parseStudent).filter((s): s is Student => !!s).sort((a, b) => a.name.localeCompare(b.name)),
      );
      this.state.set('ready');
    } catch (error) {
      console.warn('Could not load the students', error);
      if (id === this.loadId) this.state.set('error');
    }
  }

  /** Creates a student; returns the new id, or null if it could not be saved. */
  async addStudent(name: string, gradeId: string, since: string): Promise<string | null> {
    const data = { name: name.trim(), grade: gradeId, since, achieved: [], history: [] };
    try {
      const client = await this.account.connect();
      const id = await client.createDoc('students', data);
      this.studentList.update((list) =>
        [...list, { id, name: data.name, gradeId, since, achieved: [], history: [] }].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      );
      this.saveError.set(false);
      return id;
    } catch (error) {
      console.warn('Could not add the student', error);
      this.saveError.set(true);
      return null;
    }
  }

  /** Ticks or unticks an achievement of the student's current graduation. */
  toggleAchievement(student: Student, index: number): Promise<boolean> {
    const achieved = student.achieved.includes(index)
      ? student.achieved.filter((n) => n !== index)
      : [...student.achieved, index].sort((a, b) => a - b);
    return this.change(student, { achieved }, { achieved });
  }

  /** Moves the student up to the next graduation, with no achievements reached yet. */
  promote(student: Student): Promise<boolean> {
    const next = this.nextGrade(student.gradeId);
    if (!next) return Promise.resolve(false);
    return this.change(student, { gradeId: next.id, achieved: [] }, { grade: next.id, achieved: [] });
  }

  /** Adds a lesson to the student's history. */
  saveLesson(student: Student, lesson: LoggedLesson): Promise<boolean> {
    const history = [...student.history, lesson];
    return this.change(student, { history }, { history: storedHistory(history) });
  }

  /** Updates the student on screen at once, then saves; undoes it if saving fails. */
  private async change(student: Student, patch: Partial<Student>, stored: Record<string, unknown>): Promise<boolean> {
    const before = this.studentList();
    this.studentList.set(before.map((s) => (s.id === student.id ? { ...s, ...patch } : s)));
    try {
      const client = await this.account.connect();
      await client.mergeDoc('students', student.id, stored);
      this.saveError.set(false);
      return true;
    } catch (error) {
      console.warn('Could not save the student', error);
      this.studentList.set(before);
      this.saveError.set(true);
      return false;
    }
  }

  private clear(): void {
    this.loadId++;
    this.gradeList.set([]);
    this.studentList.set([]);
    this.state.set('idle');
    this.saveError.set(false);
  }
}
