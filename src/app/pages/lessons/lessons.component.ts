import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { ContentService } from '../../content/content.service';
import { LESSON_CATEGORIES, LESSON_LEVELS, Lesson, LessonCategory, LessonLevel } from '../../content/content.types';

/** Icon of each category (SVG path data, 24×24). */
const CATEGORY_ICONS: Record<LessonCategory, string> = {
  rudiments: 'M4 20L16 8M8 4l12 12',
  reading: 'M9 18V5l10-2v13M6.5 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM16.5 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  grooves: 'M3 12h2M7 7v10M11 4v16M15 8v8M19 11h2',
  coordination: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  fills: 'M4 8h12l-3-3M20 16H8l3 3',
  technique: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
};

const LEVEL_DOTS: Record<LessonLevel, string> = { beginner: '●○○', intermediate: '●●○', advanced: '●●●' };

/**
 * Study materials (Lessons): category blocks with the number of materials,
 * level tabs, a "Practice at home only" switch and the list in rows. Only
 * lessons open to everyone are listed; teachers also get their own section
 * below.
 */
@Component({
  selector: 'app-lessons',
  imports: [RouterLink],
  templateUrl: './lessons.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './lessons.component.scss',
})
export class LessonsComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  protected readonly content = inject(ContentService);

  protected readonly categories = LESSON_CATEGORIES;
  protected readonly levels: (LessonLevel | null)[] = [null, ...LESSON_LEVELS];
  protected readonly icons = CATEGORY_ICONS;
  protected readonly dots = LEVEL_DOTS;

  query = '';
  level: LessonLevel | null = null;
  category: LessonCategory | null = null;
  homeOnly = false;

  /** Study materials matching every filter. */
  get items(): Lesson[] {
    return this.base().filter((l) => this.levelOk(l) && this.categoryOk(l));
  }

  /** Teacher-only lessons; empty for anyone who isn't a teacher. */
  get materials(): Lesson[] {
    return this.account.isTeacher() ? this.content.lessons().filter((l) => l.access === 'teacher') : [];
  }

  /** Materials in a category, with the other filters applied. */
  categoryCount(category: LessonCategory): number {
    return this.base().filter((l) => this.levelOk(l) && l.category === category).length;
  }

  /** Materials of a level (null: all levels), with the other filters applied. */
  levelCount(level: LessonLevel | null): number {
    return this.base().filter((l) => (level === null || l.level === level) && this.categoryOk(l)).length;
  }

  toggleCategory(category: LessonCategory): void {
    this.category = this.category === category ? null : category;
  }

  formatLabel(lesson: Lesson): string {
    return lesson.file ? this.i18n.t().library.lessons.formats[lesson.file.kind] : '';
  }

  /** Lessons open to everyone that match the search and the "at home" switch. */
  private base(): Lesson[] {
    const q = this.query.trim().toLocaleLowerCase();
    return this.content
      .lessons()
      .filter(
        (l) =>
          l.access === 'everyone' &&
          (!this.homeOnly || l.home) &&
          (!q || `${this.i18n.text(l.title)} ${this.i18n.text(l.description)}`.toLocaleLowerCase().includes(q)),
      );
  }

  private levelOk(l: Lesson): boolean {
    return this.level === null || l.level === this.level;
  }

  private categoryOk(l: Lesson): boolean {
    return this.category === null || l.category === this.category;
  }
}
