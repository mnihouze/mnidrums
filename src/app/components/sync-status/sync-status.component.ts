import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import { AccountService } from '../../account/account.service';
import { I18nService } from '../../i18n/i18n.service';

/**
 * Where the metronome data is kept: "Saved in your account", or "Saved in
 * this browser only" with a link to sign in. Hidden while sign-in is off.
 */
@Component({
  selector: 'app-sync-status',
  template: `
    @if (account.enabled) {
      @let a = i18n.t().account;
      <p class="sync-status">
        @if (account.status() === 'signed-in') {
          {{ a.savedInAccount }}
        } @else {
          {{ a.savedLocally }} ·
          <button type="button" class="link-btn" [disabled]="account.status() === 'loading'" (click)="account.signIn()">
            {{ a.signInToKeep }}
          </button>
        }
      </p>
    }
  `,
  styles: `
    .sync-status {
      margin: 0;
      padding: 8px 14px;
      border-radius: 999px;
      background: var(--t-tint);
      border: 1px solid var(--gold-deep);
      font-size: 13px;
      line-height: 1.4;
      color: var(--ink-soft);
    }
    .link-btn {
      padding: 0;
      border: 0;
      background: none;
      font: inherit;
      font-weight: 700;
      color: var(--ink);
      text-decoration: underline;
      cursor: pointer;
    }
    .link-btn:disabled { opacity: 0.6; cursor: default; }
    @media (max-width: 720px) { .sync-status { border-radius: 14px; } }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class SyncStatusComponent {
  protected readonly account = inject(AccountService);
  protected readonly i18n = inject(I18nService);
}
