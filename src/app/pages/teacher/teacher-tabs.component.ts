import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { I18nService } from '../../i18n/i18n.service';

/** The tabs of the Teacher area: Library, Books and Student progress. */
@Component({
  selector: 'app-teacher-tabs',
  imports: [RouterLink, RouterLinkActive],
  template: `
    @let t = i18n.t().teacher;
    <nav class="tabs" [attr.aria-label]="t.area">
      <a routerLink="/teacher" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">{{ t.library }}</a>
      <a routerLink="/teacher/books" routerLinkActive="on" ariaCurrentWhenActive="page">{{ t.books }}</a>
      <a routerLink="/teacher/progress" routerLinkActive="on" ariaCurrentWhenActive="page">{{ t.progress }}</a>
    </nav>
  `,
  styles: `
    .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
    a {
      min-height: 44px; box-sizing: border-box; display: inline-flex; align-items: center; padding: 0 20px;
      border-radius: 999px; border: 2px solid var(--gold-deep); background: var(--paper); color: var(--ink);
      text-decoration: none; font-weight: 700; font-size: 15px;
      &.on { border-color: var(--ink); background: var(--ink); color: var(--t-on-dk); }
      &:focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class TeacherTabsComponent {
  protected readonly i18n = inject(I18nService);
}
