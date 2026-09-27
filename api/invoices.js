import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from './_lib/supabaseAdmin.js';
import { sendJson } from './_lib/helpers.js';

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

    // ── Lookup by id (UUID), secure_token, or invoice_number ─────────────────
    let invoiceSnap = null;

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(searchVal);

    if (isUUID) {
      // Try direct doc lookup first
      const directSnap = await db.collection('invoices').doc(searchVal).get();
      if (directSnap.exists) {
        invoiceSnap = directSnap;
      } else {
        // Try secure_token field
        const tokenSnap = await db.collection('invoices')
          .where('secure_token', '==', searchVal)
          .limit(1).get();
        invoiceSnap = tokenSnap.empty ? null : tokenSnap.docs[0];
      }
    } else if (searchVal.startsWith('inv_')) {
      // secure_token
      const tokenSnap = await db.collection('invoices')
        .where('secure_token', '==', searchVal)
        .limit(1).get();
      invoiceSnap = tokenSnap.empty ? null : tokenSnap.docs[0];
    } else {
      // invoice_number (e.g. FP-2026-000001)
      const numSnap = await db.collection('invoices')
        .where('invoice_number', '==', searchVal)
        .limit(1).get();
      invoiceSnap = numSnap.empty ? null : numSnap.docs[0];
    }

    if (!invoiceSnap) {
      return sendJson(res, 404, { error: 'Invoice not found.' });
    }

    const invoice = docToObj(invoiceSnap);

    // ── Fetch associated member, membership, settings ─────────────────────────
    const [profileSnap, membershipSnap, settingsSnap] = await Promise.all([
      db.collection('profiles').doc(invoice.user_id).get(),
      invoice.membership_id ? db.collection('memberships').doc(invoice.membership_id).get() : Promise.resolve(null),
      db.collection('gym_settings').doc('main').get()
    ]);

    const member = docToObj(profileSnap);
    const membership = membershipSnap ? docToObj(membershipSnap) : null;
    const settings = settingsSnap.exists ? docToObj(settingsSnap) : null;

    return sendJson(res, 200, {
      success: true,
      invoice: { ...invoice, member, membership },
      settings
    });
  } catch (err) {
    console.error('Invoice lookup exception:', err);
    return sendJson(res, 500, { error: 'Internal server error resolving invoice.' });
  }
}
