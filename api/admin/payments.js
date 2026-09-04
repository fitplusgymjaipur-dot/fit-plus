import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const {
      membershipId,
      amount,
      paymentMethod = 'UPI',
      reference = '',
      notes = ''
    } = body;

    if (!membershipId) {
      return sendJson(res, 400, { error: 'Membership ID is required.' });
    }

    const paymentAmount = Number(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      return sendJson(res, 400, { error: 'Please enter a valid payment amount greater than zero.' });
    }

    // 1. Fetch current membership
    const { data: memberships, error: memErr } = await supabaseAdmin
      .from('memberships')
      .select('*')
      .eq('id', membershipId)
      .limit(1);

    if (memErr || !memberships || memberships.length === 0) {
      return sendJson(res, 404, { error: 'Membership record not found.' });
    }

    const mem = memberships[0];
    const currentBalance = Number(mem.balance_amount || 0);

    if (paymentAmount > currentBalance) {
      return sendJson(res, 400, {
        error: `Payment amount (₹${paymentAmount.toLocaleString()}) cannot exceed the current balance (₹${currentBalance.toLocaleString()}).`
      });
    }

    const newPaidTotal = Number(mem.paid_amount || 0) + paymentAmount;
    const newBalance = Math.max(0, currentBalance - paymentAmount);
    const newStatus = newBalance <= 0 ? 'paid' : 'partially_paid';

    // 2. Update membership
    await supabaseAdmin
      .from('memberships')
      .update({
        paid_amount: newPaidTotal,
        balance_amount: newBalance,
        payment_status: newStatus
      })
      .eq('id', membershipId);

    // 3. Update Invoice
    const { data: invoices } = await supabaseAdmin
      .from('invoices')
      .select('*')
      .eq('membership_id', membershipId)
      .limit(1);

    const inv = invoices && invoices.length > 0 ? invoices[0] : null;
    if (inv) {
      await supabaseAdmin
        .from('invoices')
        .update({
          paid_amount: newPaidTotal,
          balance_amount: newBalance,
          payment_status: newStatus
        })
        .eq('id', inv.id);
    }

    // 4. Insert Payment record
    const paymentId = `pay-${Date.now()}`;
    const paymentRow = {
      id: paymentId,
      membership_id: membershipId,
      invoice_id: inv ? inv.id : null,
      user_id: mem.user_id,
      amount: paymentAmount,
      status: 'paid',
      payment_method: paymentMethod || 'UPI',
      reference: String(reference || '').trim(),
      notes: String(notes || '').trim(),
      paid_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    await supabaseAdmin.from('payments').insert([paymentRow]);

    // 5. Insert notification
    const notifRow = {
      id: `notif-${Date.now()}-pay`,
      user_id: mem.user_id,
      type: 'payment',
      title: 'Payment Received',
      message: `We have received your payment of ₹${paymentAmount.toLocaleString()}. Thank you!`,
      read: false,
      created_at: new Date().toISOString()
    };
    await supabaseAdmin.from('notifications').insert([notifRow]);

    return sendJson(res, 200, {
      success: true,
      payment: paymentRow,
      membership: {
        ...mem,
        paid_amount: newPaidTotal,
        balance_amount: newBalance,
        payment_status: newStatus
      },
      invoice: inv ? {
        ...inv,
        paid_amount: newPaidTotal,
        balance_amount: newBalance,
        payment_status: newStatus
      } : null
    });
  } catch (err) {
    console.error('Payment collection error:', err);
    return sendJson(res, 500, { error: 'Internal server error recording payment.' });
  }
}
