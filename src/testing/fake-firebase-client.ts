import { Provider } from '@angular/core';

import { FIREBASE_CLIENT_LOADER } from '../app/account/account.service';
import {
  AccountUser,
  ContentCollection,
  ContentDoc,
  FirebaseClient,
  TeacherCollection,
  UserDoc,
} from '../app/account/account.types';
import { CONTENT_FIXTURE } from './content-fixture';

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
    this.currentUser = this.nextUser;
    this.listener?.(this.nextUser);
    return true;
  }

  async signOut(): Promise<void> {
    this.currentUser = null;
    this.listener?.(null);
  }

  onUser(listener: (user: AccountUser | null) => void): () => void {
    this.listener = listener;
    this.currentUser = this.restoredUser;
    listener(this.restoredUser);
    return () => (this.listener = null);
  }

  async readUserDoc(uid: string): Promise<UserDoc | null> {
    const doc = this.docs.get(uid);
    return doc ? structuredClone(doc) : null;
  }

  /** E-mails registered in the fake `teachers` collection. */
  teachers = new Set<string>();
  /** Fake content collections, by name then id. */
  content: Record<ContentCollection, Map<string, Record<string, unknown>>> = {
    lessons: new Map(),
    books: new Map(),
    teacherNotes: new Map(),
  };
  private currentUser: AccountUser | null = null;

  /** Mimics the Firestore rules: teacher items (and notes) only for teachers. */
  private canRead(name: ContentCollection, data: Record<string, unknown>): boolean {
    const teacher = !!this.currentUser && this.teachers.has(this.currentUser.email);
    return teacher || (name !== 'teacherNotes' && data['access'] === 'everyone');
  }

  async listDocs(name: ContentCollection, everyoneOnly: boolean): Promise<ContentDoc[]> {
    const docs = [...this.content[name]].map(([id, data]) => ({ id, data: structuredClone(data) }));
    const found = everyoneOnly ? docs.filter((d) => d.data['access'] === 'everyone') : docs;
    if (found.some((d) => !this.canRead(name, d.data))) throw Object.assign(new Error('denied'), { code: 'permission-denied' });
    return found;
  }

  async readDoc(name: ContentCollection, id: string): Promise<ContentDoc | 'missing' | 'denied'> {
    const data = this.content[name].get(id);
    if (!data) return 'missing';
    return this.canRead(name, data) ? { id, data: structuredClone(data) } : 'denied';
  }
  /** Files in the fake Storage; fileUrl() of any other path fails like a denied read. */
  files = new Set<string>();

  async isTeacher(email: string): Promise<boolean> {
    return this.teachers.has(email.toLowerCase());
  }

  async fileUrl(path: string): Promise<string> {
    if (!this.files.has(path)) throw new Error('storage/unauthorized');
    return `https://storage.example.test/${path}`;
  }

  /** Fake teacher-only collections (graduations, students), by name then id. */
  teacherDocs: Record<TeacherCollection, Map<string, Record<string, unknown>>> = { grades: new Map(), students: new Map() };
  private nextId = 1;

  private teacherOnly(): void {
    if (!this.currentUser || !this.teachers.has(this.currentUser.email)) {
      throw Object.assign(new Error('denied'), { code: 'permission-denied' });
    }
  }

  async listTeacherDocs(name: TeacherCollection): Promise<ContentDoc[]> {
    this.teacherOnly();
    return [...this.teacherDocs[name]].map(([id, data]) => ({ id, data: structuredClone(data) }));
  }

  async createDoc(name: TeacherCollection, data: Record<string, unknown>): Promise<string> {
    this.teacherOnly();
    const id = `${name}-${this.nextId++}`;
    this.teacherDocs[name].set(id, structuredClone(data));
    return id;
  }

  async mergeDoc(name: TeacherCollection, id: string, data: Record<string, unknown>): Promise<void> {
    this.teacherOnly();
    this.teacherDocs[name].set(id, { ...this.teacherDocs[name].get(id), ...structuredClone(data) });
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

/** Fills the fake Firestore with the site's original content (lessons, teacher notes, books). */
export function seedContent(client: FakeFirebaseClient): void {
  for (const name of Object.keys(CONTENT_FIXTURE) as ContentCollection[]) {
    for (const doc of CONTENT_FIXTURE[name]) client.content[name].set(doc.id, structuredClone(doc.data));
  }
}
