import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { MetronomeComponent } from '../../components/metronome/metronome.component';
import { MetronomeBlocksComponent } from '../../components/metronome-blocks/metronome-blocks.component';
import { I18nService } from '../../i18n/i18n.service';

@Component({
    selector: 'app-metronome-page',
    imports: [MetronomeComponent, MetronomeBlocksComponent],
    changeDetection: ChangeDetectionStrategy.Eager,
    templateUrl: './metronome-page.component.html'
})
export class MetronomePageComponent {
  protected readonly i18n = inject(I18nService);
}
