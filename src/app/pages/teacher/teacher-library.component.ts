import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { ContentService } from '../../content/content.service';
import {
  LESSON_CATEGORIES,
  LESSON_LEVELS,
  Lesson,
  LessonCategory,
  LessonLevel,
  TEACHER_CATEGORIES,
  TeacherCategory,
} from '../../content/content.types';
import { LessonLockedComponent } from '../lesson/lesson-locked.component';
import { TeacherTabsComponent } from './teacher-tabs.component';

type Category = LessonCategory | TeacherCategory;

const LEVEL_DOTS: Record<LessonLevel, string> = { beginner: '●○○', intermediate: '●●○', advanced: '●●●' };

/**
 * Teacher area → Library: every material, teacher-only ones first, filtered
 * by category and level, with a details panel. Teacher material shows its
 * goal, class time and the student materials to use; student material shows
 * what the student sees at home.
 */
@Component({
  selector: 'app-teacher-library',
  imports: [RouterLink, LessonLockedComponent, TeacherTabsComponent],
  templateUrl: './teacher-library.component.html',
  styleUrls: ['./teacher-area.scss', './teacher-library.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class TeacherLibraryComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  protected readonly content = inject(ContentService);

  protected readonly teacherCategories = TEACHER_CATEGORIES;
  protected readonly studentCategories = LESSON_CATEGORIES;
  protected readonly levels: (LessonLevel | null)[] = [null, ...LESSON_LEVELS];
  protected readonly dots = LEVEL_DOTS;

  query = '';
  level: LessonLevel | null = null;
  category: Category | null = null;
  selectedId: string | null = null;

  /** Materials matching the filters, teacher material first. */
  get items(): Lesson[] {
    return this.base().filter((l) => this.category === null || l.category === this.category);
  }

  /** The material shown in the details panel: the one picked, or the first. */
  get selected(): Lesson | null {
    const items = this.items;
    return items.find((l) => l.id === this.selectedId) ?? items[0] ?? null;
  }

  count(category: Category | null): number {
    return this.base().filter((l) => category === null || l.category === category).length;
  }

  pickCategory(category: Category | null): void {
    this.category = this.category === category ? null : category;
  }

  categoryName(category: Category | undefined): string {
    if (!category) return '';
    const t = this.i18n.t();
    return (TEACHER_CATEGORIES as readonly string[]).includes(category)
      ? t.teacher.categories[category as TeacherCategory]
      : t.library.lessons.study.categories[category as LessonCategory].name;
  }

  formatLabel(lesson: Lesson): string {
    return lesson.file ? this.i18n.t().library.lessons.formats[lesson.file.kind] : '';
  }

  /** Student lessons a teacher material links to. */
  uses(lesson: Lesson): Lesson[] {
    const all = this.content.lessons();
    return (lesson.uses ?? []).map((id) => all.find((l) => l.id === id)).filter((l): l is Lesson => !!l);
  }

  private base(): Lesson[] {
    const q = this.query.trim().toLocaleLowerCase();
    const list = this.content
      .lessons()
      .filter(
        (l) =>
          (this.level === null || l.level === this.level) &&
          (!q || `${this.i18n.text(l.title)} ${this.i18n.text(l.description)}`.toLocaleLowerCase().includes(q)),
      );
    return [...list.filter((l) => l.access === 'teacher'), ...list.filter((l) => l.access !== 'teacher')];
  }
}
