import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { I18nService } from '../../i18n/i18n.service';

@Component({
    selector: 'app-sheets',
    imports: [],
    templateUrl: './sheets.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './sheets.component.scss'
})
export class SheetsComponent {
  protected readonly i18n = inject(I18nService);
}
