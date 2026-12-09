/**
 * Web app config from the Firebase console (Project settings → Your apps).
 * These values identify the project and are public by design; access to the
 * data is controlled by the Firestore security rules.
 *
 * While `apiKey` is empty the login button is hidden and the site works
 * exactly as before (everything saved in this browser only).
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAiX_AY03Z7031DT1TzOmP7x0UMsccupiE',
  authDomain: 'mnidrums.firebaseapp.com',
  projectId: 'mnidrums',
  storageBucket: 'mnidrums.firebasestorage.app',
  messagingSenderId: '640470353067',
  appId: '1:640470353067:web:e8d3d5d11d75a3295963ee',
  measurementId: 'G-JXW97B7B61',
};

export const FIREBASE_CONFIGURED = FIREBASE_CONFIG.apiKey !== '';
