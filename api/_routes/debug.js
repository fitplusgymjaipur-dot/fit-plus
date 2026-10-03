/**
 * Debug endpoint — shows Firebase config status without exposing secrets
 * GET /api/debug → returns env var status and Firebase connectivity
 * DELETE after confirming login works
 */
import { db, isFirebaseAdminConfigured } from '../_lib/supabaseAdmin.js';
import { sendJson } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  const status = {
    timestamp: new Date().toISOString(),
    firebaseConfigured: isFirebaseAdminConfigured,
    envVars: {
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID ? '✅ SET' : '❌ MISSING',
      FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL ? '✅ SET' : '❌ MISSING',
      FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY ? `✅ SET (length: ${process.env.FIREBASE_PRIVATE_KEY.length})` : '❌ MISSING',
      ADMIN_USERNAME: process.env.ADMIN_USERNAME ? '✅ SET' : '❌ MISSING',
      ADMIN_PASSWORD: process.env.ADMIN_PASSWORD ? '✅ SET' : '❌ MISSING',
    },
    dbConnected: false,
    profileCount: 0,
    error: null
  };

  if (isFirebaseAdminConfigured && db) {
    try {
      const profilesSnap = await db.collection('profiles').limit(5).get();
      status.dbConnected = true;
      status.profileCount = profilesSnap.size;
      status.profileIds = profilesSnap.docs.map(d => ({
        id: d.id,
        username: d.data().username,
        role: d.data().role,
        hasPasswordHash: !!d.data().password_hash,
        hasPassword: !!d.data().password
      }));

      // Check invoice counter
      const counterSnap = await db.collection('counters').doc('invoice_seq').get();
      status.invoiceCounter = counterSnap.exists ? counterSnap.data().value : 'NOT_CREATED_YET';
    } catch (err) {
      status.dbConnected = false;
      status.error = err.message;
    }
  }

  return sendJson(res, 200, status);
}
