import { Component, ChangeDetectionStrategy, inject } from '@angular/core';

import { RouterLink, RouterLinkActive } from '@angular/router';
import { SITE_NAME } from '../../site-config';
import { I18nService, LANGUAGES } from '../../i18n/i18n.service';
import { PageKey } from '../../i18n/translated-title.strategy';
import { AccountMenuComponent } from '../../account/account-menu/account-menu.component';
import { AccountService } from '../../account/account.service';

@Component({
    selector: 'app-header',
    imports: [RouterLink, RouterLinkActive, AccountMenuComponent],
    templateUrl: './header.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './header.component.scss'
})
export class HeaderComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly languages = LANGUAGES;
  protected readonly account = inject(AccountService);

  siteName = SITE_NAME;
  menuOpen = false;

  readonly navItems: readonly { key: PageKey; path: string }[] = [
    { key: 'metronome', path: '/metronome' },
    { key: 'metronomePlus', path: '/metronome-plus' },
    { key: 'sheets', path: '/sheets' },
    { key: 'musics', path: '/musics' },
    { key: 'lessons', path: '/lessons' },
    { key: 'books', path: '/books' },
  ];
}
