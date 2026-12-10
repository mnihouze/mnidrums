import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';

import { AccountUser, FirebaseClient } from './account.types';
import { FIREBASE_CONFIGURED } from './firebase.config';

/**
 * Set while someone is signed in on this browser; holds their uid. It tells
 * the next visit to load Firebase right away (people who never signed in
 * don't download it) and tells CloudSyncService whether this browser was
 * already synced with that account.
 */
export const ACCOUNT_FLAG_KEY = 'mnidrums.account';

export interface FirebaseClientLoader {
  /** False until the Firebase config is filled in; the login button is hidden. */
  enabled: boolean;
  load(): Promise<FirebaseClient>;
}

/** How Firebase is loaded; tests provide a fake client here. */
export const FIREBASE_CLIENT_LOADER = new InjectionToken<FirebaseClientLoader>('FIREBASE_CLIENT_LOADER', {
  providedIn: 'root',
  factory: () => ({
    enabled: FIREBASE_CONFIGURED,
    load: () => import('./firebase-client').then((m) => m.createFirebaseClient()),
  }),
});

export type AccountStatus = 'signed-out' | 'loading' | 'signed-in';

/**
 * Called when someone signs in or out. `returning` is true when this browser
 * was already synced with that same account before this visit.
 */
export type UserChangeListener = (user: AccountUser | null, returning: boolean) => void | Promise<void>;

/** Google sign-in. Firebase is only loaded once it is needed. */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly loader = inject(FIREBASE_CLIENT_LOADER);
  private client: Promise<FirebaseClient> | null = null;
  private readonly listeners: UserChangeListener[] = [];
  private readonly beforeSignOutHooks: (() => Promise<void>)[] = [];

  private readonly currentUser = signal<AccountUser | null>(null);
  private readonly currentStatus = signal<AccountStatus>('signed-out');
  private readonly failed = signal(false);
  private readonly teacher = signal(false);
  private readonly admin = signal(false);
  private readonly checkingTeacher = signal(false);

  /** Whether login is offered at all (Firebase configured). */
  readonly enabled = this.loader.enabled;
  readonly user = this.currentUser.asReadonly();
  readonly status = this.currentStatus.asReadonly();
  /** True after a sign-in attempt failed (not when the popup was just closed). */
  readonly error = this.failed.asReadonly();
  /** True when the signed-in Google e-mail is registered in the `teachers` collection. */
  readonly isTeacher = this.teacher.asReadonly();
  /** True when the signed-in Google e-mail is registered in the `admins` collection (can import content). */
  readonly isAdmin = this.admin.asReadonly();
  /** True while sign-in or the teacher check is still running: don't decide on access yet. */
  readonly settling = computed(() => this.currentStatus() === 'loading' || this.checkingTeacher());

  constructor() {
    if (this.enabled && readFlag()) {
      this.currentStatus.set('loading');
      this.connect().catch(() => this.currentStatus.set('signed-out'));
    }
  }

  /** Registers a listener for sign-in / sign-out. */
  onUserChange(listener: UserChangeListener): void {
    this.listeners.push(listener);
  }

  /** Registers work to finish before signing out (e.g. sending pending changes). */
  beforeSignOut(hook: () => Promise<void>): void {
    this.beforeSignOutHooks.push(hook);
  }

  async signIn(): Promise<void> {
    if (!this.enabled) return;
    this.failed.set(false);
    this.currentStatus.set('loading');
    try {
      const client = await this.connect();
      const done = await client.signIn();
      if (!done) this.currentStatus.set(this.currentUser() ? 'signed-in' : 'signed-out');
    } catch (error) {
      console.warn('Google sign-in failed', error);
      this.failed.set(true);
      this.currentStatus.set(this.currentUser() ? 'signed-in' : 'signed-out');
    }
  }

  async signOut(): Promise<void> {
    if (!this.client) return;
    for (const hook of this.beforeSignOutHooks) {
      await hook().catch(() => undefined);
    }
    const client = await this.client;
    await client.signOut();
  }

  /** Download link for a teacher file in Firebase Storage; the Storage rules check the teacher profile. */
  async fileUrl(path: string): Promise<string> {
    const client = await this.connect();
    return client.fileUrl(path);
  }

  /** The Firebase client, loading it if needed. */
  connect(): Promise<FirebaseClient> {
    this.client ??= this.loader.load().then((client) => {
      client.onUser((user) => this.handleUser(user));
      return client;
    });
    this.client.catch(() => (this.client = null));
    return this.client;
  }

  private handleUser(user: AccountUser | null): void {
    const returning = !!user && readFlag() === user.uid;
    writeFlag(user?.uid ?? null);
    this.currentUser.set(user);
    this.teacher.set(false);
    this.admin.set(false);
    if (user?.email) this.checkRoles(user);
    this.currentStatus.set(user ? 'signed-in' : 'signed-out');
    for (const listener of this.listeners) {
      Promise.resolve(listener(user, returning)).catch((error) => console.warn('Account listener failed', error));
    }
  }

  private checkRoles(user: AccountUser): void {
    this.checkingTeacher.set(true);
    this.connect()
      .then((client) => Promise.all([client.isTeacher(user.email), client.isAdmin(user.email)]))
      .catch(() => [false, false])
      .then(([teacher, admin]) => {
        // Ignore the answer if someone else signed in (or out) meanwhile.
        if (this.currentUser()?.uid === user.uid) {
          this.teacher.set(teacher);
          this.admin.set(admin);
        }
        this.checkingTeacher.set(false);
      });
  }
}

function readFlag(): string | null {
  try {
    return localStorage.getItem(ACCOUNT_FLAG_KEY);
  } catch {
    return null;
  }
}

function writeFlag(uid: string | null): void {
  try {
    if (uid) localStorage.setItem(ACCOUNT_FLAG_KEY, uid);
    else localStorage.removeItem(ACCOUNT_FLAG_KEY);
  } catch {
    // Storage blocked: Firebase just won't preload on the next visit.
  }
}
