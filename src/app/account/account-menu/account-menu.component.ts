import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject } from '@angular/core';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../account.service';

/**
 * Header control for the Google account: a "Sign in" button, or the
 * person's photo opening a menu with their name, email and "Sign out".
 * Shows nothing while Firebase is not configured.
 */
@Component({
  selector: 'app-account-menu',
  templateUrl: './account-menu.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './account-menu.component.scss',
})
export class AccountMenuComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  accountMenuOpen = false;

  /** First letter of the name, shown when the account has no photo. */
  initial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?';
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
