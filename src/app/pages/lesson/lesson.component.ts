import { ChangeDetectionStrategy, Component, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { MetronomeBarComponent } from '../../components/metronome-bar/metronome-bar.component';
import { LESSON_CATALOG, Lesson } from '../lessons/lessons.data';
import { LessonLockedComponent } from './lesson-locked.component';

/** What the page shows for the lesson in the address. */
export type LessonView = 'open' | 'checking' | 'locked' | 'not-found';

/** Download links of a lesson's files, once resolved (teacher files come from Firebase Storage). */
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
  private readonly catalog = inject(LESSON_CATALOG);

  @ViewChild(MetronomeBarComponent) metronome?: MetronomeBarComponent;

  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('id'))), {
    initialValue: null,
  });

  readonly lesson = computed(() => this.catalog.find((l) => l.id === this.id()) ?? null);

  readonly view = computed<LessonView>(() => {
    const lesson = this.lesson();
    if (!lesson) return 'not-found';
    if (lesson.access === 'everyone' || this.account.isTeacher()) return 'open';
    return this.account.settling() ? 'checking' : 'locked';
  });

  readonly links = signal<LessonLinks>(NO_LINKS);

  /** Previous and next lesson of the same kind (exercises, or class materials). */
  readonly neighbours = computed(() => {
    const lesson = this.lesson();
    if (!lesson) return { previous: null, next: null };
    const group = this.catalog.filter((l) => l.access === lesson.access);
    const i = group.indexOf(lesson);
    return { previous: group[i - 1] ?? null, next: group[i + 1] ?? null };
  });

  constructor() {
    effect(() => {
      const lesson = this.lesson();
      const open = this.view() === 'open';
      const teacher = this.account.isTeacher();
      this.links.set(NO_LINKS);
      if (lesson && open) this.resolveLinks(lesson, teacher);
    });
  }

  setSuggestedTempo(bpm: number): void {
    this.metronome?.onBpmChange(bpm);
  }

  private async resolveLinks(lesson: Lesson, teacher: boolean): Promise<void> {
    // Public files are served with the site; teacher files need a Storage link.
    const resolve = (path: string | undefined, fromStorage: boolean) =>
      !path ? Promise.resolve(null) : fromStorage ? this.account.fileUrl(path) : Promise.resolve(path);
    const stored = lesson.access === 'teacher';
    try {
      const [file, preview] = await Promise.all([
        resolve(lesson.file?.path, stored),
        resolve(lesson.file?.previewPath, stored),
      ]);
      const plan = teacher ? await resolve(lesson.teacherNotes?.planPath, true).catch(() => null) : null;
      if (this.lesson() === lesson) this.links.set({ file, preview, plan, failed: false });
    } catch {
      if (this.lesson() === lesson) this.links.set({ ...NO_LINKS, failed: true });
    }
  }
}
