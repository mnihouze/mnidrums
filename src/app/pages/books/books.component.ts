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

  // Placeholder data — drop matching files into src/assets/books/ and update the paths.
  items: LibraryItem[] = [
    {
      title: 'Stick Control',
      description: {
        en: 'Classic technique book — cover and sample page.',
        'pt-BR': 'Livro clássico de técnica — capa e página de exemplo.',
      },
      imagePath: 'assets/books/stick-control.png',
      pdfPath: 'assets/books/Stick Control_ For the Snare Drummer -- George Lawrence Stone.pdf',
    }
  ];
}
