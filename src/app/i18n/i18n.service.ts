import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';

import { CloudSyncService } from '../account/cloud-sync.service';
import { en, Translations } from './en';
import { ptBR } from './pt-BR';

export type Language = 'en' | 'pt-BR';

/** Languages offered in the header, in display order. */
export const LANGUAGES: readonly { code: Language; short: string; name: string }[] = [
  { code: 'pt-BR', short: 'PT', name: 'Português' },
  { code: 'en', short: 'EN', name: 'English' },
];

const DICTIONARIES: Record<Language, Translations> = { en, 'pt-BR': ptBR };

export const LANGUAGE_STORAGE_KEY = 'mnidrums.language';

/** A text written in each language, for content that lives outside the translation files. */
export type LocalizedText = string | Record<Language, string>;

/**
 * The site's current language and its texts. Templates read `i18n.t()`, so
 * they update as soon as the language changes. The choice is remembered in
 * localStorage; the first visit follows the browser language.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);
  private readonly language = signal<Language>(this.initialLanguage());

  /** Current language code. */
  readonly lang = this.language.asReadonly();
  /** Texts of the current language. */
  readonly t = computed(() => DICTIONARIES[this.language()]);

  /** Sends the language to the signed-in account, if any. */
  private readonly synced: () => void;

  constructor() {
    effect(() => {
      this.document.documentElement.lang = this.language();
    });
    this.synced = inject(CloudSyncService).register<Language>('language', {
      get: () => this.language(),
      apply: (language) => this.use(language),
      parse: (value) => (isLanguage(value) ? value : null),
      combine: (_local, remote) => remote,
    });
  }

  setLanguage(language: Language): void {
    this.use(language);
    this.synced();
  }

  /** Switches the language and remembers it in this browser. */
  private use(language: Language): void {
    this.language.set(language);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  }

  /** Picks the current language's version of a content text. */
  text(value: LocalizedText | undefined): string {
    if (value === undefined) return '';
    return typeof value === 'string' ? value : value[this.language()];
  }

  private initialLanguage(): Language {
    try {
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isLanguage(stored)) return stored;
    } catch {
      // Ignore blocked storage.
    }
    const browser = this.document.defaultView?.navigator.language ?? '';
    return browser.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en';
  }
}

function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'pt-BR';
}
