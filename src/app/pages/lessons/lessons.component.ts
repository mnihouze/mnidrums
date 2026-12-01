import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { I18nService } from '../../i18n/i18n.service';
import { FileListComponent } from '../../components/file-list/file-list.component';
import { LibraryItem } from '../../models/library-item';

@Component({
    selector: 'app-lessons',
    imports: [FileListComponent],
    templateUrl: './lessons.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './lessons.component.scss'
})
export class LessonsComponent {
  protected readonly i18n = inject(I18nService);

  // Placeholder data — drop matching files into src/assets/lessons/ and update the paths.
  items: LibraryItem[] = [
    {
      title: { en: 'Lesson 1 — Basic Rock Beat', 'pt-BR': 'Aula 1 — Levada básica de rock' },
      description: { en: 'Hands and feet coordination exercise.', 'pt-BR': 'Exercício de coordenação de mãos e pés.' },
      imagePath: 'assets/lessons/lesson-1.png',
      pdfPath: 'assets/lessons/lesson-1.pdf',
    },
    {
      title: { en: 'Lesson 2 — Paradiddles', 'pt-BR': 'Aula 2 — Paradiddles' },
      description: { en: 'Sticking pattern warm-up.', 'pt-BR': 'Aquecimento com padrões de manulação.' },
      imagePath: 'assets/lessons/lesson-2.png',
      pdfPath: 'assets/lessons/lesson-2.pdf',
    },
    {
      title: { en: 'Lesson 3 — Groove Variations', 'pt-BR': 'Aula 3 — Variações de groove' },
      description: {
        en: 'Combining hi-hat patterns with fills.',
        'pt-BR': 'Combinando padrões de chimbal com viradas.',
      },
      imagePath: 'assets/lessons/lesson-3.png',
      pdfPath: 'assets/lessons/lesson-3.pdf',
    },
  ];
}
