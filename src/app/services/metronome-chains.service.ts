import { Injectable, inject } from '@angular/core';
import { MetronomeChain } from '../models/metronome-settings';
import { PersistedNamedList } from './persisted-named-list';
import { I18nService } from '../i18n/i18n.service';
import { CloudSyncService } from '../account/cloud-sync.service';

export const METRONOME_CHAINS_STORAGE_KEY = 'mnidrums.metronomePlus.chains';

/** The saved Metronome Plus chains, in order, persisted to localStorage. */
@Injectable({ providedIn: 'root' })
export class MetronomeChainsService extends PersistedNamedList<MetronomeChain> {
  constructor() {
    const i18n = inject(I18nService);
    super(METRONOME_CHAINS_STORAGE_KEY, (v) => (isValidChain(v) ? v : null), () => i18n.t().chains.defaultName);
    this.onSaved = inject(CloudSyncService).register('chains', this.syncAdapter());
  }

  get chains(): readonly MetronomeChain[] {
    return this.items;
  }

  add(name: string, blockIds: readonly string[], repeat = false): MetronomeChain {
    return this.append(name, { blockIds: [...blockIds], repeat });
  }

  updateSteps(id: string, blockIds: readonly string[]): void {
    this.replace(id, (c) => ({ ...c, blockIds: [...blockIds] }));
  }

  setRepeat(id: string, repeat: boolean): void {
    this.replace(id, (c) => ({ ...c, repeat }));
  }
}

function isValidChain(value: unknown): value is MetronomeChain {
  const c = value as MetronomeChain;
  return (
    typeof c?.id === 'string' &&
    typeof c.name === 'string' &&
    Array.isArray(c.blockIds) &&
    c.blockIds.every((id) => typeof id === 'string') &&
    (c.repeat === undefined || typeof c.repeat === 'boolean')
  );
}
