import { Provider } from '@angular/core';

import { FIREBASE_CLIENT_LOADER } from '../app/account/account.service';
import { AccountUser, FirebaseClient, UserDoc } from '../app/account/account.types';

export const TEST_USER: AccountUser = {
  uid: 'user-1',
  name: 'Ana Drummer',
  email: 'ana@example.test',
  photoUrl: null,
};

/**
 * In-memory stand-in for Firebase: `docs` plays the Firestore collection,
 * `signIn()` signs in `nextUser`. Writes merge like `setDoc(..., { merge: true })`.
 */
export class FakeFirebaseClient implements FirebaseClient {
  docs = new Map<string, UserDoc>();
  nextUser: AccountUser = TEST_USER;
  /** What the next signIn() does: sign in, or act as if the popup was closed / failed. */
  signInResult: 'ok' | 'cancelled' | 'error' = 'ok';
  /** When set, the initial auth state is this user (a session restored from a previous visit). */
  restoredUser: AccountUser | null = null;

  readonly writes: { uid: string; data: UserDoc }[] = [];
  private listener: ((user: AccountUser | null) => void) | null = null;

  async signIn(): Promise<boolean> {
    if (this.signInResult === 'error') throw new Error('auth/network-request-failed');
    if (this.signInResult === 'cancelled') return false;
    this.listener?.(this.nextUser);
    return true;
  }

  async signOut(): Promise<void> {
    this.listener?.(null);
  }

  onUser(listener: (user: AccountUser | null) => void): () => void {
    this.listener = listener;
    listener(this.restoredUser);
    return () => (this.listener = null);
  }

  async readUserDoc(uid: string): Promise<UserDoc | null> {
    const doc = this.docs.get(uid);
    return doc ? structuredClone(doc) : null;
  }

  /** E-mails registered in the fake `teachers` collection. */
  teachers = new Set<string>();
  /** Files in the fake Storage; fileUrl() of any other path fails like a denied read. */
  files = new Set<string>();

  async isTeacher(email: string): Promise<boolean> {
    return this.teachers.has(email.toLowerCase());
  }

  async fileUrl(path: string): Promise<string> {
    if (!this.files.has(path)) throw new Error('storage/unauthorized');
    return `https://storage.example.test/${path}`;
  }

  async writeUserDoc(uid: string, data: UserDoc): Promise<void> {
    this.writes.push({ uid, data: structuredClone(data) });
    this.docs.set(uid, { ...this.docs.get(uid), ...structuredClone(data) });
  }
}

/** Provides `client` in place of the real Firebase, with login enabled. */
export function provideFakeFirebase(client: FakeFirebaseClient): Provider {
  return { provide: FIREBASE_CLIENT_LOADER, useValue: { enabled: true, load: () => Promise.resolve(client) } };
}
