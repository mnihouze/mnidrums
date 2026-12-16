import { ComponentFixture, TestBed } from '@angular/core/testing';

import { I18nService } from '../../i18n/i18n.service';
import { PreferencesService } from '../../settings/preferences.service';
import { FakeFirebaseClient, provideFakeFirebase } from '../../../testing/fake-firebase-client';
import { SettingsComponent } from './settings.component';

describe('SettingsComponent', () => {
  let fixture: ComponentFixture<SettingsComponent>;
  let el: HTMLElement;
  let prefs: PreferencesService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [provideFakeFirebase(new FakeFirebaseClient())],
    }).compileComponents();
    TestBed.inject(I18nService).setLanguage('en');
    prefs = TestBed.inject(PreferencesService);
    fixture = TestBed.createComponent(SettingsComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('style');
    document.documentElement.classList.remove('reduce-motion', 'high-contrast');
  });

  const themeCards = () => [...el.querySelectorAll<HTMLButtonElement>('.theme')];
  const click = (selector: string, text: string) => {
    const button = [...el.querySelectorAll<HTMLButtonElement>(selector)].find((b) => b.textContent?.trim() === text);
    if (!button) throw new Error(`No ${selector} "${text}"`);
    button.click();
    fixture.detectChanges();
  };

  it('lists the 8 kits, each drawn from above with the front view ready for hover', () => {
    expect(el.querySelector('h1')?.textContent).toBe('Settings');
    expect(themeCards().map((c) => c.querySelector('.name')?.textContent)).toEqual([
      'Walnut & Brass', 'Birch Forest', 'Deep Blue Sunburst', 'Garnet Fade',
      'Black Night Sparkle', 'Maple Natural', 'Racer White', 'Oyster Black Pearl',
    ]);
    for (const card of themeCards()) {
      expect(card.querySelector('app-kit-icon.top svg')).not.toBeNull();
      expect(card.querySelector('app-kit-icon.front svg')).not.toBeNull();
    }
    expect(themeCards()[0].getAttribute('aria-checked')).toBe('true');
  });

  it('picks a theme', () => {
    themeCards()[3].click();
    fixture.detectChanges();
    expect(prefs.prefs().theme).toBe('garnet');
    expect(themeCards()[3].getAttribute('aria-checked')).toBe('true');
    expect(el.querySelector('.current')?.textContent).toContain('Garnet Fade · Pearl Roadshow');
  });

  it('changes the font size, count-in and switches', () => {
    click('.size', 'Large');
    expect(prefs.prefs().fontSize).toBe('l');

    click('.kit-seg', '2 bars');
    expect(prefs.prefs().countIn).toBe(2);

    const highContrast = el.querySelector<HTMLButtonElement>('[role=switch][aria-label="High contrast"]')!;
    expect(highContrast.getAttribute('aria-checked')).toBe('false');
    highContrast.click();
    fixture.detectChanges();
    expect(prefs.prefs().highContrast).toBe(true);
    expect(highContrast.getAttribute('aria-checked')).toBe('true');
  });

  it('sets the click sound and volume', () => {
    const select = el.querySelector<HTMLSelectElement>('#click-sound')!;
    select.value = 'cowbell';
    select.dispatchEvent(new Event('change'));
    const volume = el.querySelector<HTMLInputElement>('#click-volume')!;
    volume.value = '40';
    volume.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(prefs.prefs()).toMatchObject({ clickSound: 'cowbell', volume: 40 });
    expect(el.querySelector('.volume-value')?.textContent).toBe('40%');
  });

  it('switches the language', () => {
    click('.kit-seg', 'PT');
    expect(el.querySelector('h1')?.textContent).toBe('Configurações');
  });
});
