import { Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { SITE_NAME } from '../site-config';
import { Translations } from './en';
import { I18nService } from './i18n.service';

/** A menu entry whose label is also the page title. */
export type PageKey = keyof Translations['nav'];

/**
 * Page titles come from the menu labels: a route's `title` is a `PageKey`
 * (e.g. 'metronome'), shown as "Metronome · MniDrums" in the current
 * language. The tab title is updated again when the language changes.
 */
@Injectable({ providedIn: 'root' })
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18nService);
  private pageKey: string | undefined;

  constructor() {
    super();
    effect(() => {
      this.render(this.i18n.t());
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.pageKey = this.buildTitle(snapshot);
    this.render(this.i18n.t());
  }

  private render(t: Translations): void {
    const label = this.pageKey && t.nav[this.pageKey as PageKey];
    this.title.setTitle(label ? `${label} · ${SITE_NAME}` : SITE_NAME);
  }
}
