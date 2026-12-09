/**
 * Web app config from the Firebase console (Project settings → Your apps).
 * These values identify the project and are public by design; access to the
 * data is controlled by the Firestore security rules.
 *
 * While `apiKey` is empty the login button is hidden and the site works
 * exactly as before (everything saved in this browser only).
 */
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const FIREBASE_CONFIGURED = FIREBASE_CONFIG.apiKey !== '';
