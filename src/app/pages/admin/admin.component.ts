import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { ContentCollection } from '../../account/account.types';
import { ContentService } from '../../content/content.service';
import { SEED } from '../../content/content.seed';

type ImportState = 'idle' | 'running' | 'done' | 'error';

/**
 * Admin page (/admin, not in the menu): imports the site's original lessons
 * and books into Firestore, once. Everything else is edited in the Firebase
 * console. Only e-mails in the `admins` collection can use it; the Firestore
 * rules refuse writes from anyone else.
 */
@Component({
  selector: 'app-admin',
  imports: [RouterLink],
  templateUrl: './admin.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './admin.component.scss',
})
export class AdminComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  private readonly content = inject(ContentService);

  readonly state = signal<ImportState>('idle');
  /** Documents written, and documents skipped because they already existed. */
  readonly result = signal({ written: 0, skipped: 0 });

  /** Writes the documents that don't exist yet; existing ones are left as they are. */
  async importContent(): Promise<void> {
    this.state.set('running');
    try {
      const client = await this.account.connect();
      let written = 0;
      let skipped = 0;
      for (const name of Object.keys(SEED) as ContentCollection[]) {
        for (const doc of SEED[name]) {
          if ((await client.readDoc(name, doc.id)) !== 'missing') {
            skipped++;
            continue;
          }
          await client.writeDoc(name, doc.id, doc.data);
          written++;
        }
      }
      this.result.set({ written, skipped });
      this.state.set('done');
      await this.content.reload();
    } catch (error) {
      console.warn('Import failed', error);
      this.state.set('error');
    }
  }
}
