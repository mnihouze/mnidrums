import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';

import { AccountService } from '../account/account.service';
import { ContentCollection } from '../account/account.types';
import { Book, FilePath, Lesson, TeacherNotes } from './content.types';
import { byOrder, parseBook, parseLesson, parseTeacherNotes } from './content.parse';

export type ContentStatus = 'loading' | 'ready' | 'error';

interface ContentState {
  status: ContentStatus;
  lessons: Lesson[];
  books: Book[];
}

/**
 * Lessons and books, read from Firestore (collections `lessons` and `books`),
 * so they can be added, changed and removed in the Firebase console without a
 * new version of the site (see content.types.ts for the document format). Teachers get everything; everyone else only items
 * with `access: 'everyone'`. Reloads when the teacher profile changes.
 */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly account = inject(AccountService);
  private readonly state = signal<ContentState>({ status: 'loading', lessons: [], books: [] });
  private loadId = 0;

  readonly status = computed(() => this.state().status);
  readonly lessons = computed(() => this.state().lessons);
  readonly books = computed(() => this.state().books);

  constructor() {
    effect(() => {
      // Wait until we know whether the person is a teacher: the query depends on it.
      if (this.account.settling()) return;
      const teacher = this.account.isTeacher();
      untracked(() => this.load(teacher));
    });
  }

  /** Loads everything again. */
  reload(): Promise<void> {
    return this.load(this.account.isTeacher());
  }

  /** A link for a file: bundled files as they are, Storage files through a download link. */
  async fileUrl(path: FilePath): Promise<string> {
    if (/^(assets\/|https?:\/\/)/.test(path)) return path;
    return this.account.fileUrl(path);
  }

  /**
   * Whether a lesson that isn't in the list exists but is hidden from this
   * person (a teacher-only lesson), as opposed to not existing at all.
   */
  async isHidden(collection: ContentCollection, id: string): Promise<boolean> {
    const client = await this.account.connect();
    return (await client.readDoc(collection, id)) === 'denied';
  }

  /** Teacher notes of a lesson; null for non-teachers or when there are none. */
  async teacherNotes(lessonId: string): Promise<TeacherNotes | null> {
    if (!this.account.isTeacher()) return null;
    const client = await this.account.connect();
    const doc = await client.readDoc('teacherNotes', lessonId).catch(() => 'missing' as const);
    return typeof doc === 'object' ? parseTeacherNotes(doc) : null;
  }

  private async load(teacher: boolean): Promise<void> {
    const id = ++this.loadId;
    this.state.update((s) => ({ ...s, status: 'loading' }));
    try {
      const client = await this.account.connect();
      const [lessons, books] = await Promise.all([
        client.listDocs('lessons', !teacher),
        client.listDocs('books', !teacher),
      ]);
      if (id !== this.loadId) return;
      this.state.set({
        status: 'ready',
        lessons: lessons.map(parseLesson).filter((l): l is Lesson => !!l).sort(byOrder),
        books: books.map(parseBook).filter((b): b is Book => !!b).sort(byOrder),
      });
    } catch (error) {
      console.warn('Could not load the lessons and books', error);
      if (id === this.loadId) this.state.set({ status: 'error', lessons: [], books: [] });
    }
  }
}
