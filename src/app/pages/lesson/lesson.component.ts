import { ChangeDetectionStrategy, Component, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { MetronomeBarComponent } from '../../components/metronome-bar/metronome-bar.component';
import { ContentService } from '../../content/content.service';
import { Lesson, TeacherNotes } from '../../content/content.types';
import { LessonLockedComponent } from './lesson-locked.component';

/** What the page shows for the lesson in the address. */
export type LessonView = 'open' | 'checking' | 'locked' | 'not-found' | 'error';

/** Download links of a lesson's files, once resolved (Storage files need a link). */
interface LessonLinks {
  file: string | null;
  preview: string | null;
  plan: string | null;
  failed: boolean;
}

const NO_LINKS: LessonLinks = { file: null, preview: null, plan: null, failed: false };

/**
 * One lesson: a metronome bar under the header, the material (PDF or image),
 * how to play it, and, for teachers, their notes. Teacher-only lessons show a
 * "Teachers only" page to everyone else.
 */
@Component({
  selector: 'app-lesson',
  imports: [RouterLink, MetronomeBarComponent, LessonLockedComponent],
  templateUrl: './lesson.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './lesson.component.scss',
})
export class LessonComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  private readonly content = inject(ContentService);

  @ViewChild(MetronomeBarComponent) metronome?: MetronomeBarComponent;

  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('id'))), {
    initialValue: null,
  });

  readonly lesson = computed(() => this.content.lessons().find((l) => l.id === this.id()) ?? null);

  /** For a lesson missing from the list: whether it's hidden (teacher-only) or doesn't exist. Null while asking. */
  private readonly hidden = signal<boolean | null>(null);

  readonly view = computed<LessonView>(() => {
    const status = this.content.status();
    if (status === 'loading' || this.account.settling()) return 'checking';
    if (status === 'error') return 'error';
    if (this.lesson()) return 'open';
    const hidden = this.hidden();
    return hidden === null ? 'checking' : hidden ? 'locked' : 'not-found';
  });

  readonly links = signal<LessonLinks>(NO_LINKS);
  readonly notes = signal<TeacherNotes | null>(null);

  /** Previous and next lesson of the same kind (exercises, or class materials). */
  readonly neighbours = computed(() => {
    const lesson = this.lesson();
    if (!lesson) return { previous: null, next: null };
    const group = this.content.lessons().filter((l) => l.access === lesson.access);
    const i = group.indexOf(lesson);
    return { previous: group[i - 1] ?? null, next: group[i + 1] ?? null };
  });

  constructor() {
    effect(() => {
      const lesson = this.lesson();
      this.links.set(NO_LINKS);
      this.notes.set(null);
      if (lesson) this.loadFiles(lesson, this.account.isTeacher());
    });

    // A lesson that isn't listed: ask Firestore whether it exists but is for teachers.
    effect(() => {
      const id = this.id();
      const missing = this.content.status() === 'ready' && !this.account.settling() && !this.lesson();
      this.hidden.set(null);
      if (!id || !missing) return;
      if (this.account.isTeacher()) {
        this.hidden.set(false); // Teachers see everything: it really doesn't exist.
        return;
      }
      this.content
        .isHidden('lessons', id)
        .catch(() => false)
        .then((hidden) => {
          if (this.id() === id) this.hidden.set(hidden);
        });
    });
  }

  setSuggestedTempo(bpm: number): void {
    this.metronome?.onBpmChange(bpm);
  }

  private async loadFiles(lesson: Lesson, teacher: boolean): Promise<void> {
    const resolve = (path: string | undefined) => (path ? this.content.fileUrl(path) : Promise.resolve(null));
    try {
      const [file, preview] = await Promise.all([resolve(lesson.file?.path), resolve(lesson.file?.previewPath)]);
      const notes = teacher ? await this.content.teacherNotes(lesson.id) : null;
      const plan = notes?.planPath ? await resolve(notes.planPath).catch(() => null) : null;
      if (this.lesson() !== lesson) return;
      this.notes.set(notes);
      this.links.set({ file, preview, plan, failed: false });
    } catch {
      if (this.lesson() === lesson) this.links.set({ ...NO_LINKS, failed: true });
    }
  }
}
