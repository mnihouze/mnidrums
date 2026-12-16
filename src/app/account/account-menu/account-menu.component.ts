import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../i18n/i18n.service';
import { KitIconComponent } from '../../settings/kit-icon.component';
import { FONT_SIZES, PreferencesService } from '../../settings/preferences.service';
import { KIT_THEMES } from '../../settings/themes';
import { AccountService } from '../account.service';

/**
 * Header control for the Google account: a "Sign in" button, or the
 * person's photo opening a menu with their name and email, the drum kit
 * theme, the font size, a link to all settings and "Sign out". On phones
 * the menu fills the screen and adds a few quick switches.
 * Shows nothing while Firebase is not configured.
 */
@Component({
  selector: 'app-account-menu',
  imports: [RouterLink, KitIconComponent],
  templateUrl: './account-menu.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './account-menu.component.scss',
})
export class AccountMenuComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  protected readonly preferences = inject(PreferencesService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly themes = KIT_THEMES;
  protected readonly fontSizes = FONT_SIZES;
  /** Switches shown in the menu on phones (the rest are on the Settings page). */
  protected readonly quickSwitches = ['flash', 'keepAwake', 'reduceMotion'] as const;

  accountMenuOpen = false;

  /** First letter of the name, shown when the account has no photo. */
  initial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?';
  }

  close(): void {
    this.accountMenuOpen = false;
  }

  signOut(): void {
    this.accountMenuOpen = false;
    void this.account.signOut();
  }

  /** Closes the menu on a click outside it. */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.accountMenuOpen && !this.host.nativeElement.contains(event.target as Node)) {
      this.accountMenuOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.accountMenuOpen = false;
  }
}
