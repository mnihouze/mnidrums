import { Injectable, inject, signal } from '@angular/core';

import { CloudSyncService } from '../account/cloud-sync.service';

export const LESSONS_DONE_STORAGE_KEY = 'mnidrums.lessons.done';

/**
 * Which lessons the person marked as done. Kept in localStorage and, when
 * signed in, in the account.
 */
@Injectable({ providedIn: 'root' })
export class LessonProgressService {
  private readonly ids = signal<readonly string[]>(load());
  private readonly synced: () => void;

  constructor() {
    this.synced = inject(CloudSyncService).register<readonly string[]>('lessonsDone', {
      get: () => this.ids(),
      apply: (ids) => this.store(ids),
      parse: parseIds,
      // First sign-in: a lesson done on either side stays done.
      combine: (local, remote) => [...new Set([...remote, ...local])],
    });
  }

  isDone(id: string): boolean {
    return this.ids().includes(id);
  }

  toggle(id: string): void {
    const ids = this.ids();
    this.store(ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]);
    this.synced();
  }

  private store(ids: readonly string[]): void {
    this.ids.set([...ids]);
    try {
      localStorage.setItem(LESSONS_DONE_STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Storage blocked: remembered for this visit only.
    }
  }
}

function parseIds(value: unknown): readonly string[] | null {
  return Array.isArray(value) && value.every((v) => typeof v === 'string') ? [...new Set(value)] : null;
}

function load(): readonly string[] {
  try {
    const raw = localStorage.getItem(LESSONS_DONE_STORAGE_KEY);
    return (raw && parseIds(JSON.parse(raw))) || [];
  } catch {
    return [];
  }
}
