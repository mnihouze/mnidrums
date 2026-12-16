import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';

import { CloudSyncService } from '../account/cloud-sync.service';
import { DEFAULT_THEME_ID, KIT_THEMES, findTheme, themeVariables } from './themes';

export const PREFERENCES_STORAGE_KEY = 'mnidrums.preferences';

export type FontSize = 's' | 'm' | 'l' | 'xl';
export type ClickSound = 'wood' | 'rim' | 'cowbell' | 'beep';

/** Sizes offered in the menu and Settings, smallest first, with how much they scale the site. */
export const FONT_SIZES: readonly { id: FontSize; scale: number }[] = [
  { id: 's', scale: 0.9 },
  { id: 'm', scale: 1 },
  { id: 'l', scale: 1.15 },
  { id: 'xl', scale: 1.3 },
];

export const CLICK_SOUNDS: readonly ClickSound[] = ['wood', 'rim', 'cowbell', 'beep'];
export const COUNT_IN_OPTIONS = [0, 1, 2] as const;

/** Everything the person sets in the account menu and on the Settings page. */
export interface Preferences {
  theme: string;
  fontSize: FontSize;
  clickSound: ClickSound;
  /** Click volume, 0–100. */
  volume: number;
  /** Bars of clicks before a block or chain starts (0 = none). */
  countIn: number;
  /** Light up the beat dots while it plays. */
  flash: boolean;
  /** Ask the device not to dim the screen while the metronome plays. */
  keepAwake: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  theme: DEFAULT_THEME_ID,
  fontSize: 'm',
  clickSound: 'wood',
  volume: 100,
  countIn: 0,
  flash: true,
  keepAwake: false,
  reduceMotion: false,
  highContrast: false,
};

/**
 * The person's display and metronome preferences. Applied to the whole page
 * (theme colours, text size, motion, contrast) and read by the metronome.
 * Kept in localStorage and, when signed in, in the account.
 */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly document = inject(DOCUMENT);
  private readonly state = signal<Preferences>(load());
  private readonly synced: () => void;

  readonly prefs = this.state.asReadonly();
  readonly theme = computed(() => findTheme(this.state().theme));

  constructor() {
    effect(() => this.applyToPage(this.state()));
    this.synced = inject(CloudSyncService).register<Preferences>('preferences', {
      get: () => this.state(),
      apply: (prefs) => this.store(prefs),
      parse: parsePreferences,
      combine: (_local, remote) => remote,
    });
  }

  set<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
    const next = parsePreferences({ ...this.state(), [key]: value });
    if (!next || next[key] === this.state()[key]) return;
    this.store(next);
    this.synced();
  }

  toggle(key: 'flash' | 'keepAwake' | 'reduceMotion' | 'highContrast'): void {
    this.set(key, !this.state()[key]);
  }

  private store(prefs: Preferences): void {
    this.state.set(prefs);
    try {
      localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Storage blocked: kept for this visit only.
    }
  }

  private applyToPage(prefs: Preferences): void {
    const root = this.document.documentElement;
    const vars = themeVariables(findTheme(prefs.theme));
    if (prefs.highContrast) {
      // Stronger borders and darker text: secondary colours take the main ones.
      vars['--t-soft'] = vars['--t-text'];
      vars['--t-line'] = vars['--t-acc-dk'];
      vars['--t-on-dk-sub'] = vars['--t-on-dk'];
      vars['--t-link'] = vars['--t-text'];
    }
    for (const [name, value] of Object.entries(vars)) {
      root.style.setProperty(name, value);
    }
    const scale = FONT_SIZES.find((size) => size.id === prefs.fontSize)?.scale ?? 1;
    root.style.setProperty('--font-scale', String(scale));
    root.dataset['theme'] = prefs.theme;
    root.classList.toggle('reduce-motion', prefs.reduceMotion);
    root.classList.toggle('high-contrast', prefs.highContrast);
  }
}

function load(): Preferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    return (raw && parsePreferences(JSON.parse(raw))) || { ...DEFAULT_PREFERENCES };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

/** Reads saved preferences, keeping the default for anything missing or invalid; null if not an object. */
export function parsePreferences(value: unknown): Preferences | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const d = DEFAULT_PREFERENCES;
  const bool = (x: unknown, fallback: boolean) => (typeof x === 'boolean' ? x : fallback);
  return {
    theme: KIT_THEMES.some((t) => t.id === v['theme']) ? (v['theme'] as string) : d.theme,
    fontSize: FONT_SIZES.some((s) => s.id === v['fontSize']) ? (v['fontSize'] as FontSize) : d.fontSize,
    clickSound: CLICK_SOUNDS.includes(v['clickSound'] as ClickSound) ? (v['clickSound'] as ClickSound) : d.clickSound,
    volume:
      typeof v['volume'] === 'number' && Number.isFinite(v['volume'])
        ? Math.min(100, Math.max(0, Math.round(v['volume'])))
        : d.volume,
    countIn: COUNT_IN_OPTIONS.includes(v['countIn'] as 0) ? (v['countIn'] as number) : d.countIn,
    flash: bool(v['flash'], d.flash),
    keepAwake: bool(v['keepAwake'], d.keepAwake),
    reduceMotion: bool(v['reduceMotion'], d.reduceMotion),
    highContrast: bool(v['highContrast'], d.highContrast),
  };
}
