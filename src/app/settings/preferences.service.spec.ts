import { TestBed } from '@angular/core/testing';

import { AccountService } from '../account/account.service';
import { SYNC_DELAY_MS } from '../account/cloud-sync.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase } from '../../testing/fake-firebase-client';
import { DEFAULT_PREFERENCES, PREFERENCES_STORAGE_KEY, PreferencesService, parsePreferences } from './preferences.service';

describe('PreferencesService', () => {
  let client: FakeFirebaseClient;
  const root = () => document.documentElement;

  const setUp = () => {
    TestBed.configureTestingModule({ providers: [provideFakeFirebase(client)] });
    const prefs = TestBed.inject(PreferencesService);
    TestBed.tick();
    return prefs;
  };

  beforeEach(() => {
    localStorage.clear();
    client = new FakeFirebaseClient();
  });

  afterEach(() => {
    localStorage.clear();
    root().removeAttribute('style');
    root().classList.remove('reduce-motion', 'high-contrast');
  });

  it('starts with Walnut & Brass and medium text', () => {
    const prefs = setUp();
    expect(prefs.prefs()).toEqual(DEFAULT_PREFERENCES);
    expect(prefs.theme().name).toBe('Walnut & Brass');
    expect(root().style.getPropertyValue('--t-acc')).toBe('#c9973f');
    expect(root().style.getPropertyValue('--font-scale')).toBe('1');
  });

  it('applies a theme, the text size and the accessibility options to the page, and remembers them', () => {
    const prefs = setUp();
    prefs.set('theme', 'blue');
    prefs.set('fontSize', 'xl');
    prefs.toggle('reduceMotion');
    TestBed.tick();

    expect(root().style.getPropertyValue('--t-acc')).toBe('#4f8fe6');
    expect(root().style.getPropertyValue('--font-scale')).toBe('1.3');
    expect(root().classList.contains('reduce-motion')).toBe(true);
    expect(JSON.parse(localStorage.getItem(PREFERENCES_STORAGE_KEY)!)).toMatchObject({ theme: 'blue', fontSize: 'xl', reduceMotion: true });
  });

  it('uses the main colours for secondary text and lines in high contrast', () => {
    const prefs = setUp();
    prefs.toggle('highContrast');
    TestBed.tick();
    expect(root().classList.contains('high-contrast')).toBe(true);
    expect(root().style.getPropertyValue('--t-soft')).toBe('#2a1a12');
    expect(root().style.getPropertyValue('--t-line')).toBe('#a8761f');
  });

  it('opens with the saved preferences', () => {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify({ theme: 'garnet', volume: 40 }));
    const prefs = setUp();
    expect(prefs.prefs()).toMatchObject({ theme: 'garnet', volume: 40, fontSize: 'm' });
  });

  it('ignores unknown or invalid values', () => {
    expect(parsePreferences('x')).toBeNull();
    expect(parsePreferences({ theme: 'nope', fontSize: 'huge', volume: 250, countIn: 5, flash: 'yes' })).toEqual({
      ...DEFAULT_PREFERENCES,
      volume: 100,
    });
  });

  it('saves the preferences to the account when signed in', async () => {
    vi.useFakeTimers();
    try {
      const prefs = setUp();
      await TestBed.inject(AccountService).signIn();
      await vi.advanceTimersByTimeAsync(0);

      prefs.set('theme', 'maple');
      await vi.advanceTimersByTimeAsync(SYNC_DELAY_MS);
      expect(client.docs.get(TEST_USER.uid)?.preferences).toMatchObject({ theme: 'maple' });
    } finally {
      vi.useRealTimers();
    }
  });
});
