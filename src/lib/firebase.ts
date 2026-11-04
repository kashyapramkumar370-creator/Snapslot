import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendEmailVerification, 
  signOut, 
  onAuthStateChanged,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  Auth
} from 'firebase/auth';

const metaEnv = typeof process !== 'undefined' && process.env 
  ? process.env 
  : ((globalThis as any).importMetaEnv || (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {})) as any;

const firebaseConfig = {
  apiKey: metaEnv.VITE_FIREBASE_API_KEY || '',
  authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: metaEnv.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: metaEnv.VITE_FIREBASE_APP_ID || ''
};

export const isLiveFirebase = Boolean(
  metaEnv.VITE_FIREBASE_API_KEY && 
  metaEnv.VITE_FIREBASE_PROJECT_ID
);

// Initialize Firebase App singleton safely
export const app: FirebaseApp = getApps().length > 0 
  ? getApp() 
  : initializeApp(isLiveFirebase ? firebaseConfig : { apiKey: 'AIzaSyDemoDummyKeyForSnapslot1234567890', projectId: 'snapslot-demo' });

export const auth: Auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithPopup
};
