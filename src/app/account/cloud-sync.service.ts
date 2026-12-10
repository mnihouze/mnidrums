import { DOCUMENT, DestroyRef, Injectable, inject } from '@angular/core';

import { AccountService } from './account.service';
import { AccountUser, FirebaseClient, UserDoc } from './account.types';
import { resolveField, sameJson } from './merge';

/** The fields of the user's document that the site keeps in sync. */
export type SyncKey = 'blocks' | 'chains' | 'lastSettings' | 'language' | 'lessonsDone';

/** How one piece of local data is read, written and combined with the account's copy. */
export interface SyncAdapter<T> {
  /** The current local value. */
  get(): T;
  /** Replaces the local value with one that came from the account. */
  apply(value: T): void;
  /** Validates (and migrates) a value read from the account; null if unusable. */
  parse(value: unknown): T | null;
  /** First sign-in on this browser: combines the local and the account values. */
  combine(local: T, remote: T): T;
}

interface Session {
  uid: string;
  client: FirebaseClient;
  returning: boolean;
  /** The account's document as last read or written. */
  remote: UserDoc;
}

/** Changes are grouped and sent this long after the last one. */
export const SYNC_DELAY_MS = 1000;

/**
 * Keeps local data (blocks, chains, last settings, language) in the signed-in
 * person's Firestore document `users/{uid}`. Each piece of data registers an
 * adapter; on sign-in the account's copy is combined with the local one, and
 * after that every local change is sent, grouped into one write.
 * Signed out, nothing happens: the data stays in this browser only.
 */
@Injectable({ providedIn: 'root' })
export class CloudSyncService {
  private readonly account = inject(AccountService);
  private readonly adapters = new Map<SyncKey, SyncAdapter<unknown>>();
  private session: Session | null = null;
  private pending: UserDoc = {};
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** True while applying the account's data, so that doesn't count as a local change. */
  private applying = false;

  constructor() {
    this.account.onUserChange((user, returning) => this.startSession(user, returning));
    this.account.beforeSignOut(() => this.flush());

    // Send pending changes when the tab is hidden or closed.
    const document = inject(DOCUMENT);
    const window = document.defaultView;
    const flushNow = () => void this.flush();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window?.addEventListener('pagehide', flushNow);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', onVisibility);
      window?.removeEventListener('pagehide', flushNow);
    });
  }

  /**
   * Starts syncing `key`. Returns the function to call after every local
   * change. Data registered after sign-in is combined right away.
   */
  register<T>(key: SyncKey, adapter: SyncAdapter<T>): () => void {
    this.adapters.set(key, adapter as SyncAdapter<unknown>);
    if (this.session) this.syncField(key);
    return () => this.changed(key);
  }

  /** Sends the pending changes now. */
  async flush(): Promise<void> {
    this.clearTimer();
    const session = this.session;
    if (!session || !Object.keys(this.pending).length) return;

    const data: UserDoc = { ...this.pending, updatedAt: Date.now() };
    this.pending = {};
    Object.assign(session.remote, data);
    try {
      await session.client.writeUserDoc(session.uid, data);
    } catch (error) {
      console.warn('Could not save to the account', error);
    }
  }

  private async startSession(user: AccountUser | null, returning: boolean): Promise<void> {
    this.clearTimer();
    this.pending = {};
    this.session = null;
    if (!user) return;

    const client = await this.account.connect();
    const remote = await client.readUserDoc(user.uid);
    if (this.account.user()?.uid !== user.uid) return; // Signed out or switched meanwhile.

    this.session = { uid: user.uid, client, returning, remote: remote ?? {} };
    for (const key of this.adapters.keys()) this.syncField(key);
  }

  /** Combines the local and account values of `key`, applying and uploading as needed. */
  private syncField(key: SyncKey): void {
    const session = this.session;
    const adapter = this.adapters.get(key);
    if (!session || !adapter) return;

    const stored = session.remote[key];
    const remote = stored === undefined ? null : adapter.parse(stored);
    const local = adapter.get();
    const value = resolveField(local, remote, session.returning, adapter.combine);

    if (!sameJson(value, local)) {
      this.applying = true;
      try {
        adapter.apply(value);
      } finally {
        this.applying = false;
      }
    }
    if (!sameJson(value, remote)) this.queue(key, value);
  }

  private changed(key: SyncKey): void {
    const adapter = this.adapters.get(key);
    if (this.applying || !this.session || !adapter) return;
    this.queue(key, adapter.get());
  }

  private queue(key: SyncKey, value: unknown): void {
    // Plain JSON copy: Firestore rejects `undefined` fields.
    this.pending[key] = value === undefined ? null : JSON.parse(JSON.stringify(value));
    this.clearTimer();
    this.timer = setTimeout(() => void this.flush(), SYNC_DELAY_MS);
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
