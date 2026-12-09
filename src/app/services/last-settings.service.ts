import { Injectable, inject } from '@angular/core';

import { CloudSyncService } from '../account/cloud-sync.service';
import { sameJson } from '../account/merge';
import { MetronomeSettings } from '../models/metronome-settings';
import { parseBlock } from './metronome-blocks.service';

export const LAST_SETTINGS_STORAGE_KEY = 'mnidrums.metronome.last';

/**
 * The metronome settings last used on the Metronome page, so the page opens
 * the way the person left it. Kept in localStorage and in the account.
 */
@Injectable({ providedIn: 'root' })
export class LastSettingsService {
  private current: MetronomeSettings | null = load();
  private readonly restoreListeners = new Set<(settings: MetronomeSettings) => void>();
  private readonly synced: () => void;

  constructor() {
    this.synced = inject(CloudSyncService).register<MetronomeSettings | null>('lastSettings', {
      get: () => this.current,
      apply: (settings) => {
        this.store(settings);
        if (settings) this.restoreListeners.forEach((listener) => listener(settings));
      },
      parse: parseSettings,
      combine: (_local, remote) => remote,
    });
  }

  get settings(): MetronomeSettings | null {
    return this.current;
  }

  save(settings: MetronomeSettings): void {
    if (sameJson(settings, this.current)) return;
    this.store(settings);
    this.synced();
  }

  /**
   * Calls `listener` when settings arrive from the account (after sign-in).
   * Returns a function that stops listening.
   */
  onRestore(listener: (settings: MetronomeSettings) => void): () => void {
    this.restoreListeners.add(listener);
    return () => this.restoreListeners.delete(listener);
  }

  private store(settings: MetronomeSettings | null): void {
    this.current = settings ? { ...settings, accents: [...settings.accents] } : null;
    try {
      if (settings) localStorage.setItem(LAST_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      else localStorage.removeItem(LAST_SETTINGS_STORAGE_KEY);
    } catch {
      // Storage blocked: remembered for this visit only.
    }
  }
}

/** Validates stored settings with the same rules (and migrations) as saved blocks. */
function parseSettings(value: unknown): MetronomeSettings | null {
  return parseBlock({ id: 'last', name: 'last', settings: value })?.settings ?? null;
}

function load(): MetronomeSettings | null {
  try {
    const raw = localStorage.getItem(LAST_SETTINGS_STORAGE_KEY);
    return raw ? parseSettings(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
