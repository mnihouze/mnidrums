import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { I18nService, LocalizedText } from '../../i18n/i18n.service';
import { LessonProgressService } from '../../services/lesson-progress.service';

export type LessonLevel = 'beginner' | 'intermediate';

export interface Lesson {
  /** Stable id; the "done" marks are saved under it. */
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  level: LessonLevel;
  /** Suggested practice time. */
  minutes: number;
  /** PDF under /assets, or a full URL. */
  pdfPath: string;
}

type Filter = 'all' | LessonLevel;

/** Lessons with their PDFs, a level filter and "done" marks with a progress bar. */
@Component({
  selector: 'app-lessons',
  templateUrl: './lessons.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './lessons.component.scss',
})
export class LessonsComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly progress = inject(LessonProgressService);

  readonly lessons: readonly Lesson[] = [
    {
      id: 'lesson-1',
      title: { en: 'Lesson 1 — Basic Rock Beat', 'pt-BR': 'Aula 1 — Levada básica de rock' },
      description: { en: 'Hands and feet coordination exercise.', 'pt-BR': 'Exercício de coordenação de mãos e pés.' },
      level: 'beginner',
      minutes: 10,
      pdfPath: 'assets/lessons/lesson-1.pdf',
    },
    {
      id: 'lesson-2',
      title: { en: 'Lesson 2 — Paradiddles', 'pt-BR': 'Aula 2 — Paradiddles' },
      description: { en: 'Sticking pattern warm-up.', 'pt-BR': 'Aquecimento com padrões de manulação.' },
      level: 'beginner',
      minutes: 15,
      pdfPath: 'assets/lessons/lesson-2.pdf',
    },
    {
      id: 'lesson-3',
      title: { en: 'Lesson 3 — Groove Variations', 'pt-BR': 'Aula 3 — Variações de groove' },
      description: {
        en: 'Combining hi-hat patterns with fills.',
        'pt-BR': 'Combinando padrões de chimbal com viradas.',
      },
      level: 'intermediate',
      minutes: 20,
      pdfPath: 'assets/lessons/lesson-3.pdf',
    },
  ];

  readonly filters: readonly Filter[] = ['all', 'beginner', 'intermediate'];
  filter: Filter = 'all';

  get visible(): readonly Lesson[] {
    return this.lessons.filter((l) => this.filter === 'all' || l.level === this.filter);
  }

  count(filter: Filter): number {
    return this.lessons.filter((l) => filter === 'all' || l.level === filter).length;
  }

  filterLabel(filter: Filter): string {
    const t = this.i18n.t().library.lessons;
    return filter === 'all' ? t.all : t.levels[filter];
  }

  get doneCount(): number {
    return this.lessons.filter((l) => this.progress.isDone(l.id)).length;
  }

  get donePercent(): number {
    return this.lessons.length ? Math.round((this.doneCount / this.lessons.length) * 100) : 0;
  }
}
