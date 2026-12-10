import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';

/**
 * Shown instead of a teacher-only lesson to anyone without the teacher
 * profile (e.g. someone who got a direct link). Nothing of the lesson is shown.
 */
@Component({
  selector: 'app-lesson-locked',
  imports: [RouterLink],
  templateUrl: './lesson-locked.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './lesson-locked.component.scss',
})
export class LessonLockedComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
}
