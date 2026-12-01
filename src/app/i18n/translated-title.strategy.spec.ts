import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter } from '@angular/router';

import { I18nService, LANGUAGE_STORAGE_KEY } from './i18n.service';
import { TranslatedTitleStrategy } from './translated-title.strategy';

@Component({ template: '' })
class PageComponent {}

describe('TranslatedTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'metronome', component: PageComponent, title: 'metronome' },
          { path: 'untitled', component: PageComponent },
        ]),
        { provide: TitleStrategy, useExisting: TranslatedTitleStrategy },
      ],
    });
    TestBed.inject(I18nService).setLanguage('en');
  });

  afterEach(() => localStorage.removeItem(LANGUAGE_STORAGE_KEY));

  it('shows the page label and the site name', async () => {
    await TestBed.inject(Router).navigateByUrl('/metronome');

    expect(TestBed.inject(Title).getTitle()).toBe('Metronome · MniDrums');
  });

  it('translates the title when the language changes', async () => {
    await TestBed.inject(Router).navigateByUrl('/metronome');

    TestBed.inject(I18nService).setLanguage('pt-BR');
    TestBed.tick();

    expect(TestBed.inject(Title).getTitle()).toBe('Metrônomo · MniDrums');
  });

  it('falls back to the site name for pages without a title', async () => {
    await TestBed.inject(Router).navigateByUrl('/untitled');

    expect(TestBed.inject(Title).getTitle()).toBe('MniDrums');
  });
});
