/** The signed-in Google account, as shown in the header. */
export interface AccountUser {
  uid: string;
  name: string;
  email: string;
  photoUrl: string | null;
}

/** The user's document in Firestore (`users/{uid}`). Values are validated before use. */
export interface UserDoc {
  blocks?: unknown;
  chains?: unknown;
  lastSettings?: unknown;
  language?: unknown;
  updatedAt?: number;
}

/** What the app needs from Firebase. The real one lives in firebase-client.ts. */
export interface FirebaseClient {
  /** Opens the Google popup; resolves false if the person closed it. */
  signIn(): Promise<boolean>;
  signOut(): Promise<void>;
  /** Calls `listener` with the current user now and on every change. Returns an unsubscribe function. */
  onUser(listener: (user: AccountUser | null) => void): () => void;
  readUserDoc(uid: string): Promise<UserDoc | null>;
  /** Merges `data` into the user's document. */
  writeUserDoc(uid: string, data: UserDoc): Promise<void>;
  /** Whether `email` is registered as a teacher (a document in the `teachers` collection). */
  isTeacher(email: string): Promise<boolean>;
  /** Whether `email` is registered as an admin (a document in the `admins` collection). */
  isAdmin(email: string): Promise<boolean>;
  /**
   * Documents of a content collection (`lessons`, `books`). With `everyoneOnly`,
   * only those with `access == 'everyone'`: the only query the rules allow to
   * people who aren't teachers.
   */
  listDocs(collection: ContentCollection, everyoneOnly: boolean): Promise<ContentDoc[]>;
  /** One document; 'missing' if it doesn't exist, 'denied' if the rules hide it from this person. */
  readDoc(collection: ContentCollection, id: string): Promise<ContentDoc | 'missing' | 'denied'>;
  /** Creates or replaces a document (admins only). */
  writeDoc(collection: ContentCollection, id: string, data: Record<string, unknown>): Promise<void>;
  /** A short-lived download link for a file in Firebase Storage (e.g. `teachers/plan-1.pdf`). */
  fileUrl(path: string): Promise<string>;
}

/** Firestore collections with site content, edited in the Firebase console. */
export type ContentCollection = 'lessons' | 'books' | 'teacherNotes';

/** A content document as stored: its id and raw fields (validated before use). */
export interface ContentDoc {
  id: string;
  data: Record<string, unknown>;
}
