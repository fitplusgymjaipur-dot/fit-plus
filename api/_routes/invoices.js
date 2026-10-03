import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/supabaseAdmin.js';
import { sendJson } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const { id } = req.query || {};
    const searchVal = String(id || '').trim();

    if (!searchVal) {
      return sendJson(res, 400, { error: 'Invoice identifier is required.' });
    }

    // ── One-time backfill: add secure_token to old invoices missing it ────────
    // This runs in background without blocking the response
    async function backfillMissingSecureTokens() {
      try {
        const allInvoices = await db.collection('invoices').get();
        const batch = db.batch();
        let needsUpdate = false;
        allInvoices.docs.forEach(doc => {
          const data = doc.data();
          if (!data.secure_token) {
            batch.update(doc.ref, { secure_token: doc.id });
            needsUpdate = true;
          }
        });
        if (needsUpdate) {
          await batch.commit();
          console.log('[Invoices] Backfilled secure_token on old invoice documents.');
        }
      } catch (err) {
        console.warn('[Invoices] secure_token backfill error:', err.message);
      }
    }

    // Run backfill in background (don't await — don't block response)
    backfillMissingSecureTokens().catch(() => {});

    // ── Lookup by multiple fields: secure_token, doc ID, invoice_number, id ──
    async function findInvoice(identifier) {
      if (!identifier) return null;

      // Try by secure_token first
      let snap = await db.collection('invoices')
        .where('secure_token', '==', identifier).limit(1).get();
      if (!snap.empty) return docToObj(snap.docs[0]);

      // Try by document ID directly
      const docSnap = await db.collection('invoices').doc(identifier).get();
      if (docSnap.exists) return docToObj(docSnap);

      // Try by invoice_number
      snap = await db.collection('invoices')
        .where('invoice_number', '==', identifier).limit(1).get();
      if (!snap.empty) return docToObj(snap.docs[0]);

      // Try by id field (stored inside document)
      snap = await db.collection('invoices')
        .where('id', '==', identifier).limit(1).get();
      if (!snap.empty) return docToObj(snap.docs[0]);

      return null;
    }

    const invoice = await findInvoice(searchVal);

    if (!invoice) {
      return sendJson(res, 404, { error: 'Invoice not found. Please check the invoice link or contact Fit Plus.' });
    }

    // ── Fetch associated member, membership, settings ─────────────────────────
    const [profileSnap, membershipSnap, settingsSnap] = await Promise.all([
      invoice.user_id ? db.collection('profiles').doc(invoice.user_id).get() : Promise.resolve(null),
      invoice.membership_id ? db.collection('memberships').doc(invoice.membership_id).get() : Promise.resolve(null),
      db.collection('gym_settings').doc('main').get()
    ]);

    const member = profileSnap && profileSnap.exists ? docToObj(profileSnap) : null;
    const membership = membershipSnap && membershipSnap.exists ? docToObj(membershipSnap) : null;
    const settings = settingsSnap && settingsSnap.exists ? docToObj(settingsSnap) : null;

    // Strip password_hash from member before returning
    if (member) {
      delete member.password_hash;
      delete member.password;
    }

    return sendJson(res, 200, {
      success: true,
      invoice: { ...invoice, member, membership },
      settings
    });
  } catch (err) {
    console.error('[Invoices] Exception:', err);
    return sendJson(res, 500, { error: 'Internal server error resolving invoice.' });
  }
}
