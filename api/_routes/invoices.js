import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/firestore.js';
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
    const searchVal = String(id || '').trim().slice(0, 120);

    if (!searchVal) {
      return sendJson(res, 400, { error: 'Invoice identifier is required.' });
    }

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

      // Sequential invoice numbers are guessable — owner only
      if (req.session?.role === 'admin') {
        snap = await db.collection('invoices')
          .where('invoice_number', '==', identifier).limit(1).get();
        if (!snap.empty) return docToObj(snap.docs[0]);
      }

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

    const rawMember = profileSnap && profileSnap.exists ? docToObj(profileSnap) : null;
    const rawMembership = membershipSnap && membershipSnap.exists ? docToObj(membershipSnap) : null;
    const settings = settingsSnap && settingsSnap.exists ? docToObj(settingsSnap) : null;
    if (settings) delete settings.dailyAttendanceCode;

    // Public invoice page only needs what is printed on the invoice
    const member = rawMember ? {
      id: rawMember.id,
      full_name: rawMember.full_name || rawMember.name || '',
      name: rawMember.full_name || rawMember.name || '',
      username: rawMember.username || '',
      mobile: rawMember.mobile || rawMember.phone || '',
      role: 'member'
    } : null;
    const membership = rawMembership ? {
      id: rawMembership.id,
      user_id: rawMembership.user_id,
      plan_name_snapshot: rawMembership.plan_name_snapshot || rawMembership.plan_name || '',
      plan_name: rawMembership.plan_name || rawMembership.plan_name_snapshot || '',
      duration_months: rawMembership.duration_months,
      start_date: rawMembership.start_date,
      end_date: rawMembership.end_date,
      original_amount: rawMembership.original_amount,
      discount_amount: rawMembership.discount_amount,
      final_amount: rawMembership.final_amount,
      paid_amount: rawMembership.paid_amount,
      balance_amount: rawMembership.balance_amount,
      payment_status: rawMembership.payment_status,
      status: rawMembership.status
    } : null;

    return sendJson(res, 200, {
      success: true,
      invoice: { ...invoice, secure_token: invoice.secure_token || invoice.id, member, membership },
      settings
    });
  } catch (err) {
    console.error('[Invoices] Exception:', err);
    return sendJson(res, 500, { error: 'Internal server error resolving invoice.' });
  }
}
