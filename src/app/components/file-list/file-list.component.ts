import { Component, Input, ChangeDetectionStrategy, inject } from '@angular/core';

import { LibraryItem } from '../../models/library-item';
import { SafeUrlPipe } from '../../pipes/safe-url.pipe';
import { I18nService } from '../../i18n/i18n.service';

@Component({
    selector: 'app-file-list',
    imports: [SafeUrlPipe],
    templateUrl: './file-list.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './file-list.component.scss'
})
export class FileListComponent {
  protected readonly i18n = inject(I18nService);

  @Input() items: LibraryItem[] = [];
  /** Shown when there are no items; defaults to a generic "nothing here yet". */
  @Input() emptyMessage?: string;

  brokenImages = new Set<string>();

  onImageError(path: string): void {
    this.brokenImages.add(path);
  }

  hasWorkingImage(item: LibraryItem): boolean {
    return !!item.imagePath && !this.brokenImages.has(item.imagePath) && !item.embedded;
  }
}
