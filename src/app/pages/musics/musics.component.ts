import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { I18nService } from '../../i18n/i18n.service';
import { FileListComponent } from '../../components/file-list/file-list.component';
import { LibraryItem } from '../../models/library-item';

const LISTEN = { en: 'Listen / Watch', 'pt-BR': 'Ouvir / Assistir' };
const TRANSCRIPTION = {
  en: 'Drum transcription with reference recording.',
  'pt-BR': 'Transcrição para bateria com gravação de referência.',
};

@Component({
    selector: 'app-musics',
    imports: [FileListComponent],
    templateUrl: './musics.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './musics.component.scss'
})
export class MusicsComponent {
  protected readonly i18n = inject(I18nService);

  // Placeholder data — replace pdfPath/linkUrl with your real files and links.
  items: LibraryItem[] = [
    {
      title: 'Boulevard of Broken Dreams',
      description: {
        en: 'Drum transcription of Boulevard of Broken Dreams by Green Day.',
        'pt-BR': 'Transcrição da música Boulevard of Broken Dreams da banda Green Day para bateria.',
      },
      pdfPath: 'assets/musics/song-one.pdf',
      linkUrl: 'https://www.youtube.com/embed/hBvJyi3fbtA?si=dXO4NSHTzuK_WtQD',
      linkLabel: LISTEN,
      embedded: true,
    },
    {
      title: { en: 'Song Title Two', 'pt-BR': 'Título da Música Dois' },
      description: TRANSCRIPTION,
      pdfPath: 'assets/musics/song-two.pdf',
      linkUrl: 'https://www.youtube.com/',
      linkLabel: LISTEN,
      embedded: false,
    },
    {
      title: { en: 'Song Title Three', 'pt-BR': 'Título da Música Três' },
      description: TRANSCRIPTION,
      pdfPath: 'assets/musics/song-three.pdf',
      linkUrl: 'https://www.youtube.com/',
      linkLabel: LISTEN,
      embedded: false,
    },
  ];
}
