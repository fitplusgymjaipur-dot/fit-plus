import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  // ─── GET: Fetch payments (all or by user/membership) ────────────────────────
  if (req.method === 'GET') {
    try {
      const { userId, membershipId } = req.query || {};

      // Fetch all payments without orderBy to ensure legacy records without created_at are included
      const [paymentsSnap, membershipsSnap] = await Promise.all([
        db.collection('payments').get(),
        db.collection('memberships').get()
      ]);

      const rawPayments = snapToArray(paymentsSnap);
      const rawMemberships = snapToArray(membershipsSnap);

      const memMap = new Map();
      rawMemberships.forEach(m => {
        if (m.id && m.user_id) memMap.set(m.id, m.user_id);
      });

      let payments = rawPayments.map(p => {
        const resolvedUserId = p.user_id || (p.membership_id ? memMap.get(p.membership_id) : null) || null;
        return {
          id: p.id,
          membership_id: p.membership_id || null,
          invoice_id: p.invoice_id || null,
          user_id: resolvedUserId,
          amount: Number(p.amount) || 0,
          status: p.status || 'paid',
          payment_method: p.payment_method || p.method || 'UPI',
          reference: p.reference || '',
          notes: p.notes || '',
          paid_at: p.paid_at || p.created_at || p.date || new Date().toISOString(),
          created_at: p.created_at || p.paid_at || p.date || new Date().toISOString()
        };
      });

      if (userId) {
        payments = payments.filter(p => p.user_id === userId);
      }
      if (membershipId) {
        payments = payments.filter(p => p.membership_id === membershipId);
      }

      payments.sort((a, b) => (b.paid_at || b.created_at || '').localeCompare(a.paid_at || a.created_at || ''));

      return sendJson(res, 200, { success: true, payments, data: payments });
    } catch (err) {
      console.error('[Payments] GET error:', err);
      return sendJson(res, 500, { error: 'Failed to fetch payments.' });
    }
  }

  // ─── POST: Record a payment ────────────────────────────────────────────────
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const { membershipId, amount, paymentMethod = 'UPI', reference = '', notes = '' } = body;

      if (!membershipId) return sendJson(res, 400, { error: 'Membership ID is required.' });

      const paymentAmount = Number(amount);
      if (isNaN(paymentAmount) || paymentAmount <= 0) {
        return sendJson(res, 400, { error: 'Please enter a valid payment amount greater than zero.' });
      }

      // ── 1. Fetch membership ───────────────────────────────────────────────────
      const memSnap = await db.collection('memberships').doc(membershipId).get();
      if (!memSnap.exists) return sendJson(res, 404, { error: 'Membership record not found.' });

      const mem = docToObj(memSnap);
      const currentBalance = Number(mem.balance_amount || 0);

      if (paymentAmount > currentBalance) {
        return sendJson(res, 400, {
          error: `Payment amount (₹${paymentAmount.toLocaleString()}) cannot exceed the current balance (₹${currentBalance.toLocaleString()}).`
        });
      }

      const newPaidTotal = Number(mem.paid_amount || 0) + paymentAmount;
      const newBalance = Math.max(0, currentBalance - paymentAmount);
      const newStatus = newBalance <= 0 ? 'paid' : 'partially_paid';

      // ── 2. Find related invoice ───────────────────────────────────────────────
      const invSnap = await db.collection('invoices')
        .where('membership_id', '==', membershipId).limit(1).get();
      const inv = invSnap.empty ? null : docToObj(invSnap.docs[0]);

      // ── 3. Build payment record ───────────────────────────────────────────────
      const paymentId = generateUUID();
      const paymentRow = {
        id: paymentId, membership_id: membershipId,
        invoice_id: inv ? inv.id : null, user_id: mem.user_id,
        amount: paymentAmount, status: 'paid',
        payment_method: paymentMethod || 'UPI',
        reference: String(reference || '').trim(),
        notes: String(notes || '').trim(),
        paid_at: new Date().toISOString(), created_at: new Date().toISOString()
      };

      const notifRow = {
        id: generateUUID(), user_id: mem.user_id, type: 'payment',
        title: 'Payment Received',
        message: `We have received your payment of ₹${paymentAmount.toLocaleString()}. Thank you!`,
        read: false, created_at: new Date().toISOString()
      };

      // ── 4. Atomic batch update ────────────────────────────────────────────────
      const batch = db.batch();
      batch.update(db.collection('memberships').doc(membershipId), {
        paid_amount: newPaidTotal, balance_amount: newBalance, payment_status: newStatus
      });
      if (inv) {
        batch.update(db.collection('invoices').doc(inv.id), {
          paid_amount: newPaidTotal, balance_amount: newBalance, payment_status: newStatus
        });
      }
      batch.set(db.collection('payments').doc(paymentId), paymentRow);
      batch.set(db.collection('notifications').doc(notifRow.id), notifRow);
      await batch.commit();

      return sendJson(res, 200, {
        success: true,
        payment: paymentRow,
        membership: { ...mem, paid_amount: newPaidTotal, balance_amount: newBalance, payment_status: newStatus },
        invoice: inv ? { ...inv, paid_amount: newPaidTotal, balance_amount: newBalance, payment_status: newStatus } : null
      });
    } catch (err) {
      console.error('Payment collection error:', err);
      return sendJson(res, 500, { error: 'Internal server error recording payment.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
