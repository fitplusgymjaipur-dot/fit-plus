// ─── Firebase Admin SDK — Server-Side Firestore Client ───────────────────────
// Replaces the old Supabase Admin client for all api/ serverless functions.
// Initializes using service account env vars from Vercel / .env
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

let db = null;
let isFirebaseAdminConfigured = false;

try {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID || 'fitplus-af7a2';
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const rawKey = process.env.FIREBASE_PRIVATE_KEY;
    // Vercel stores newlines as \n literal — replace to actual newline
    const privateKey = rawKey ? rawKey.replace(/\\n/g, '\n') : undefined;

    if (clientEmail && privateKey) {
      initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
    } else {
      // Fallback: project-id only (requires open Firestore rules or local emulator)
      initializeApp({ projectId });
    }
  }

  db = getFirestore();
  // Disable Firestore timestamp conversion so data comes out as plain objects
  db.settings({ ignoreUndefinedProperties: true });
  isFirebaseAdminConfigured = true;
} catch (err) {
  console.error('[Firebase Admin] Init error:', err.message);
}

export { db, isFirebaseAdminConfigured };

// ── Helpers used by all api/ handlers ────────────────────────────────────────

/** Convert a Firestore DocumentSnapshot to a plain JS object with id field */
export function docToObj(snap) {
  if (!snap || !snap.exists) return null;
  const data = snap.data();
  // Convert Firestore Timestamps to ISO strings for JSON serialisation
  const clean = {};
  for (const [k, v] of Object.entries(data)) {
    if (v && typeof v.toDate === 'function') {
      clean[k] = v.toDate().toISOString();
    } else {
      clean[k] = v;
    }
  }
  return { id: snap.id, ...clean };
}

/** Convert a Firestore QuerySnapshot to array of plain objects */
export function snapToArray(querySnap) {
  return querySnap.docs.map(docToObj);
}

/** Generate an invoice number using an atomic Firestore counter transaction */
export async function generateInvoiceNumber(firestoreDb) {
  try {
    const counterRef = firestoreDb.collection('counters').doc('invoice_seq');
    const newSeq = await firestoreDb.runTransaction(async (t) => {
      const snap = await t.get(counterRef);
      const current = snap.exists ? (Number(snap.data().value) || 0) : 0;
      const next = current + 1;
      t.set(counterRef, { value: next }, { merge: true });
      return next;
    });
    const year = new Date().getFullYear();
    return `FP-${year}-${String(newSeq).padStart(6, '0')}`;
  } catch (err) {
    console.warn('[Invoice] Firestore counter transaction fallback:', err.message);
    const fallbackSeq = Math.floor(100000 + Math.random() * 900000);
    const year = new Date().getFullYear();
    return `FP-${year}-${String(fallbackSeq).padStart(6, '0')}`;
  }
}

