import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeaderComponent } from './header.component';
import { SITE_NAME } from '../../site-config';
import { I18nService, LANGUAGE_STORAGE_KEY } from '../../i18n/i18n.service';
import { FIREBASE_CLIENT_LOADER } from '../../account/account.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase } from '../../../testing/fake-firebase-client';
import { PreferencesService } from '../../settings/preferences.service';

@Component({ template: '' })
class DummyPageComponent {}

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [provideRouter([{ path: '**', component: DummyPageComponent }])],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('shows the drum icon and the wordmark, named after the site', () => {
    const brand = el.querySelector<HTMLAnchorElement>('a.brand')!;
    expect(brand.getAttribute('aria-label')).toBe(SITE_NAME);
    expect(brand.getAttribute('href')).toBe('/metronome');
    expect(brand.querySelector('svg.brand-icon')).not.toBeNull();
    expect(brand.querySelector('.wordmark')?.textContent).toBe('MNIDRUMS');
  });

  it('leaves Terms and Conditions out of the menu (it is in the footer)', () => {
    const paths = Array.from(el.querySelectorAll('a.nav-link')).map((a) => a.getAttribute('href'));
    expect(paths).not.toContain('/terms-and-conditions');
  });

  it('shows one Metronome link and leaves Sheets and Musics out for now', () => {
    const paths = Array.from(el.querySelectorAll('a.nav-link')).map((a) => a.getAttribute('href'));
    expect(paths).toEqual(['/metronome', '/lessons', '/books']);
  });

  it('renders a link for every nav item', () => {
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('a.nav-link'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(
      fixture.componentInstance.navItems.map((i) => i.path),
    );
  });

  it('toggles the menu when the menu button is clicked', () => {
    const button = el.querySelector<HTMLButtonElement>('.menu-toggle')!;
    const nav = el.querySelector('.main-nav')!;

    button.click();
    fixture.detectChanges();
    expect(nav.classList).toContain('open');

    button.click();
    fixture.detectChanges();
    expect(nav.classList).not.toContain('open');
  });

  it('closes the menu when a nav link is clicked', () => {
    fixture.componentInstance.menuOpen = true;
    fixture.detectChanges();

    el.querySelector<HTMLAnchorElement>('a.nav-link')!.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.menuOpen).toBe(false);
  });

  describe('language switch', () => {
    const langButtons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.lang-btn'));
    const navLabels = () => Array.from(el.querySelectorAll('a.nav-link')).map((a) => a.textContent?.trim());

    beforeEach(() => {
      TestBed.inject(I18nService).setLanguage('en');
      fixture.detectChanges();
    });

    afterEach(() => localStorage.removeItem(LANGUAGE_STORAGE_KEY));

    it('offers Portuguese and English, marking the current one', () => {
      expect(langButtons().map((b) => b.textContent?.trim())).toEqual(['PT', 'EN']);
      expect(langButtons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    });

    it('translates the menu when Portuguese is chosen', () => {
      expect(navLabels()[0]).toBe('Metronome');

      langButtons()[0].click();
      fixture.detectChanges();

      expect(TestBed.inject(I18nService).lang()).toBe('pt-BR');
      expect(navLabels()).toEqual([
        'Metrônomo',
        'Aulas',
        'Livros',
      ]);
      expect(langButtons()[0].classList).toContain('active');
      expect(el.querySelector('.menu-toggle')?.getAttribute('aria-label')).toBe('Abrir ou fechar o menu');
    });
  });
});

describe('HeaderComponent account', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let el: HTMLElement;
  let client: FakeFirebaseClient;

  const signInButton = () => el.querySelector<HTMLButtonElement>('.sign-in-btn');
  const avatar = () => el.querySelector<HTMLButtonElement>('.avatar-btn');
  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const create = async (enabled = true) => {
    TestBed.resetTestingModule();
    client = new FakeFirebaseClient();
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([{ path: '**', component: DummyPageComponent }]),
        enabled
          ? provideFakeFirebase(client)
          : { provide: FIREBASE_CLIENT_LOADER, useValue: { enabled: false, load: () => Promise.resolve(client) } },
      ],
    }).compileComponents();
    TestBed.inject(I18nService).setLanguage('pt-BR');
    fixture = TestBed.createComponent(HeaderComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('shows the Teacher area link only to teachers', async () => {
    await create();
    const teacherLink = () => el.querySelector('a.teacher-link');
    expect(teacherLink()).toBeNull();

    client.teachers.add(TEST_USER.email);
    signInButton()!.click();
    for (let i = 0; i < 3; i++) await settle();
    expect(teacherLink()?.getAttribute('href')).toBe('/teacher');
    expect(teacherLink()?.textContent?.trim()).toBe('Área do professor');
  });

  it('hides login while Firebase is not configured', async () => {
    await create(false);
    expect(el.querySelector('.account')).toBeNull();
  });

  it('offers "Entrar com Google", in English too', async () => {
    await create();
    expect(signInButton()?.getAttribute('aria-label')).toBe('Entrar com Google');
    expect(signInButton()?.textContent?.trim()).toBe('Entrar');

    TestBed.inject(I18nService).setLanguage('en');
    fixture.detectChanges();
    expect(signInButton()?.getAttribute('aria-label')).toBe('Sign in with Google');
  });

  it('shows the account after signing in, with a menu to sign out', async () => {
    await create();
    signInButton()!.click();
    await settle();

    expect(signInButton()).toBeNull();
    expect(avatar()?.getAttribute('aria-label')).toBe(`Conta de ${TEST_USER.name}`);
    expect(avatar()?.textContent?.trim()).toBe('A');

    avatar()!.click();
    fixture.detectChanges();
    expect(el.querySelector('.account-email')?.textContent).toContain(TEST_USER.email);

    const signOut = el.querySelector<HTMLButtonElement>('.sign-out-btn')!;
    expect(signOut.textContent?.trim()).toBe('Sair');
    signOut.click();
    await settle();

    expect(avatar()).toBeNull();
    expect(signInButton()).not.toBeNull();
  });

  it('picks the drum kit theme and font size from the account menu, and links to all settings', async () => {
    await create();
    client.teachers.add(TEST_USER.email);
    signInButton()!.click();
    for (let i = 0; i < 3; i++) await settle();
    avatar()!.click();
    fixture.detectChanges();

    expect(el.querySelector('.teacher-badge')?.textContent?.trim()).toBe('Professor');
    const swatches = [...el.querySelectorAll<HTMLButtonElement>('.swatch')];
    expect(swatches.length).toBe(8);
    expect(el.querySelector('.pref-value')?.textContent).toBe('Walnut & Brass');

    swatches[2].click();
    fixture.detectChanges();
    expect(TestBed.inject(PreferencesService).prefs().theme).toBe('blue');
    expect(el.querySelector('.pref-value')?.textContent).toBe('Deep Blue Sunburst');
    expect(swatches[2].getAttribute('aria-checked')).toBe('true');

    const sizes = [...el.querySelectorAll<HTMLButtonElement>('.size')];
    expect(sizes.map((b) => b.getAttribute('aria-label'))).toEqual(['Pequena', 'Média', 'Grande', 'Muito grande']);
    sizes[3].click();
    fixture.detectChanges();
    expect(TestBed.inject(PreferencesService).prefs().fontSize).toBe('xl');

    const allSettings = el.querySelector<HTMLAnchorElement>('a.all-settings')!;
    expect(allSettings.getAttribute('href')).toBe('/settings');
    expect(allSettings.textContent).toContain('Todas as configurações');
    allSettings.click();
    fixture.detectChanges();
    expect(el.querySelector('.account-menu')).toBeNull();
    document.documentElement.removeAttribute('style');
  });

  it('closes the account menu on a click outside it', async () => {
    await create();
    signInButton()!.click();
    await settle();
    avatar()!.click();
    fixture.detectChanges();

    document.body.click();
    fixture.detectChanges();
    expect(el.querySelector('.account-menu')).toBeNull();
  });

  it('says when signing in failed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await create();
    client.signInResult = 'error';
    signInButton()!.click();
    await settle();

    expect(el.querySelector('.account-error')?.textContent).toContain('Não foi possível entrar');
    vi.restoreAllMocks();
  });
});
