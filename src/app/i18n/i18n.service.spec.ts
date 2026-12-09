import { TestBed } from '@angular/core/testing';

import { I18nService, LANGUAGE_STORAGE_KEY } from './i18n.service';
import { en } from './en';
import { ptBR } from './pt-BR';

describe('I18nService', () => {
  const create = () => TestBed.inject(I18nService);

  afterEach(() => {
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    vi.restoreAllMocks();
  });

  it('follows an English browser on the first visit', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US');

    expect(create().lang()).toBe('en');
  });

  it('follows a Portuguese browser on the first visit', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('pt-PT');

    expect(create().lang()).toBe('pt-BR');
  });

  it('prefers the language saved on a previous visit', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US');
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'pt-BR');

    expect(create().lang()).toBe('pt-BR');
  });

  it('ignores an invalid saved value', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US');
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr');

    expect(create().lang()).toBe('en');
  });

  it('switches the texts, saves the choice and sets <html lang>', () => {
    const i18n = create();

    i18n.setLanguage('pt-BR');
    TestBed.tick();

    expect(i18n.t()).toBe(ptBR);
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('pt-BR');
    expect(document.documentElement.lang).toBe('pt-BR');

    i18n.setLanguage('en');
    TestBed.tick();
    expect(i18n.t()).toBe(en);
    expect(document.documentElement.lang).toBe('en');
  });

  it('picks the right version of bilingual content', () => {
    const i18n = create();
    i18n.setLanguage('pt-BR');

    expect(i18n.text({ en: 'Lesson', 'pt-BR': 'Aula' })).toBe('Aula');
    expect(i18n.text('Stick Control')).toBe('Stick Control');
    expect(i18n.text(undefined)).toBe('');
  });

  it('has a Portuguese text wherever there is an English one', () => {
    const keys = (value: object, prefix = ''): string[] =>
      Object.entries(value).flatMap(([key, child]) =>
        child && typeof child === 'object' ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`],
      );

    expect(keys(ptBR).sort()).toEqual(keys(en).sort());
  });
});
