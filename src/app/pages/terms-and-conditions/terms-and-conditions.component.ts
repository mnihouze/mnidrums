import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CONTACT_EMAIL, SCHOOL_NAME, SITE_NAME } from '../../site-config';
import { I18nService } from '../../i18n/i18n.service';

@Component({
    selector: 'app-terms-and-conditions',
    imports: [],
    templateUrl: './terms-and-conditions.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './terms-and-conditions.component.scss'
})
export class TermsAndConditionsComponent {
  protected readonly i18n = inject(I18nService);

  SCHOOL_NAME = SCHOOL_NAME;
  SITE_NAME = SITE_NAME;
  CONTACT_EMAIL = CONTACT_EMAIL;
}
