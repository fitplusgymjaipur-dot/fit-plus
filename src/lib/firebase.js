// ─── Firebase Web SDK Client (browser) ───────────────────────────────────────
// Replaces src/lib/supabase.js — exports db for any direct Firestore use
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let _db = null;
if (isFirebaseConfigured) {
  const app = getApps().length === 0
    ? initializeApp(firebaseConfig)
    : getApps()[0];
  _db = getFirestore(app);
}

export const db = _db;
