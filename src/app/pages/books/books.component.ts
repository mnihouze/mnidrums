import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { I18nService } from '../../i18n/i18n.service';
import { FileListComponent } from '../../components/file-list/file-list.component';
import { LibraryItem } from '../../models/library-item';

@Component({
    selector: 'app-books',
    imports: [FileListComponent],
    templateUrl: './books.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './books.component.scss'
})
export class BooksComponent {
  protected readonly i18n = inject(I18nService);

  // Add books here (files under src/assets/books/). Only add books we have the right to share.
  items: LibraryItem[] = [];
}
