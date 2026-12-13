/**
 * The only file that imports Firebase. It is loaded with `import()` by
 * AccountService, so Firebase stays out of the initial bundle and is only
 * downloaded by people who sign in.
 */
import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, getDocs, getFirestore, query, setDoc, where } from 'firebase/firestore/lite';

import { AccountUser, ContentDoc, FirebaseClient, UserDoc } from './account.types';
import { FIREBASE_CONFIG } from './firebase.config';

/** Popup errors that just mean "the person gave up", not a failure. */
const CANCELLED_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled']);

export function createFirebaseClient(): FirebaseClient {
  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const userDoc = (uid: string) => doc(db, 'users', uid);
  /** Whether `email` has a document in `name` (the rules only let people read their own). */
  const listed = async (name: 'teachers', email: string) => {
    try {
      return (await getDoc(doc(db, name, email.toLowerCase()))).exists();
    } catch {
      return false;
    }
  };

  return {
    async signIn() {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        await signInWithPopup(auth, provider);
        return true;
      } catch (error) {
        const code = (error as { code?: string })?.code ?? '';
        if (CANCELLED_CODES.has(code)) return false;
        throw error;
      }
    },

    signOut: () => signOut(auth),

    onUser: (listener) =>
      onAuthStateChanged(auth, (user) => {
        const account: AccountUser | null = user
          ? { uid: user.uid, name: user.displayName ?? '', email: user.email ?? '', photoUrl: user.photoURL }
          : null;
        listener(account);
      }),

    async readUserDoc(uid) {
      const snapshot = await getDoc(userDoc(uid));
      return snapshot.exists() ? (snapshot.data() as UserDoc) : null;
    },

    writeUserDoc: (uid, data) => setDoc(userDoc(uid), data, { merge: true }),

    isTeacher: (email) => listed('teachers', email),

    async listDocs(name, everyoneOnly) {
      const ref = collection(db, name);
      const snapshot = await getDocs(everyoneOnly ? query(ref, where('access', '==', 'everyone')) : ref);
      return snapshot.docs.map((d): ContentDoc => ({ id: d.id, data: d.data() }));
    },

    async readDoc(name, id) {
      try {
        const snapshot = await getDoc(doc(db, name, id));
        return snapshot.exists() ? { id, data: snapshot.data() } : 'missing';
      } catch (error) {
        if ((error as { code?: string })?.code === 'permission-denied') return 'denied';
        throw error;
      }
    },

    async fileUrl(path) {
      // Storage is a separate chunk, only downloaded when a teacher opens a file.
      const { getDownloadURL, getStorage, ref } = await import('firebase/storage');
      return getDownloadURL(ref(getStorage(app), path));
    },

    async listTeacherDocs(name) {
      const snapshot = await getDocs(collection(db, name));
      return snapshot.docs.map((d): ContentDoc => ({ id: d.id, data: d.data() }));
    },

    async createDoc(name, data) {
      return (await addDoc(collection(db, name), data)).id;
    },

    mergeDoc: (name, id, data) => setDoc(doc(db, name, id), data, { merge: true }),
  };
}
