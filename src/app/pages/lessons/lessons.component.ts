import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { ContentService } from '../../content/content.service';
import { Lesson } from '../../content/content.types';

/**
 * Lessons list: exercises open to everyone, plus a "Class materials" section
 * that only teachers see (students and visitors don't get it at all).
 */
@Component({
  selector: 'app-lessons',
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './lessons.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './lessons.component.scss',
})
export class LessonsComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  protected readonly content = inject(ContentService);

  query = '';

  get exercises(): Lesson[] {
    return this.matching('everyone');
  }

  /** Teacher-only lessons; empty for anyone who isn't a teacher. */
  get materials(): Lesson[] {
    return this.account.isTeacher() ? this.matching('teacher') : [];
  }

  formatLabel(lesson: Lesson): string {
    return lesson.file ? this.i18n.t().library.lessons.formats[lesson.file.kind] : '';
  }

  private matching(access: Lesson['access']): Lesson[] {
    const q = this.query.trim().toLocaleLowerCase();
    return this.content.lessons().filter(
      (l) =>
        l.access === access &&
        (!q || `${this.i18n.text(l.title)} ${this.i18n.text(l.description)}`.toLocaleLowerCase().includes(q)),
    );
  }
}
