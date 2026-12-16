import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AccountService } from '../../account/account.service';
import { I18nService, LANGUAGES } from '../../i18n/i18n.service';
import { KitIconComponent } from '../../settings/kit-icon.component';
import { CLICK_SOUNDS, COUNT_IN_OPTIONS, ClickSound, FONT_SIZES, PreferencesService } from '../../settings/preferences.service';
import { KIT_THEMES } from '../../settings/themes';

/**
 * All settings on one page: drum kit theme and font size, metronome sound
 * and behaviour, accessibility and the account. Changes apply at once and
 * are saved (to the account when signed in).
 */
@Component({
  selector: 'app-settings',
  imports: [KitIconComponent],
  templateUrl: './settings.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly account = inject(AccountService);
  protected readonly preferences = inject(PreferencesService);

  protected readonly themes = KIT_THEMES;
  protected readonly fontSizes = FONT_SIZES;
  protected readonly sounds = CLICK_SOUNDS;
  protected readonly countIns = COUNT_IN_OPTIONS;
  protected readonly languages = LANGUAGES;
  protected readonly metronomeSwitches = ['flash', 'keepAwake'] as const;
  protected readonly accessibilitySwitches = ['reduceMotion', 'highContrast'] as const;

  protected switchText(key: 'flash' | 'keepAwake' | 'reduceMotion' | 'highContrast'): { label: string; hint: string } {
    const st = this.i18n.t().settings;
    return { label: st[key], hint: st[`${key}Hint`] };
  }

  protected setSound(value: string): void {
    this.preferences.set('clickSound', value as ClickSound);
  }

  protected setVolume(value: string): void {
    this.preferences.set('volume', Number(value));
  }
}
