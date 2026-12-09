import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { SCHOOL_NAME, SITE_NAME } from '../../site-config';
import { I18nService } from '../../i18n/i18n.service';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  protected readonly i18n = inject(I18nService);
  siteName = SITE_NAME;
  schoolName = SCHOOL_NAME;
  year = new Date().getFullYear();
}
