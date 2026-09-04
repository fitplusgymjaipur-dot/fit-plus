import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

function addMonthsToDate(dateStr, months) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetMonth = (m - 1) + months;
  const targetYear = y + Math.floor(targetMonth / 12);
  const adjustedMonth = ((targetMonth % 12) + 12) % 12;
  const daysInTargetMonth = new Date(targetYear, adjustedMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, daysInTargetMonth);
  const mm = String(adjustedMonth + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
}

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
      userId,
      planName,
      originalAmount,
      discountAmount = 0,
      durationMonths = 1,
      customStartDate,
      paymentStatus = 'paid',
      paidAmount = null,
      paymentMethod = 'UPI',
      reference = '',
      notes = ''
    } = body;

    if (!userId) {
      return sendJson(res, 400, { error: 'User ID is required for renewal.' });
    }

    // 1. Fetch user and current active membership to calculate start date
    const [{ data: profiles }, { data: existingMemberships }] = await Promise.all([
      supabaseAdmin.from('profiles').select('*').eq('id', userId).limit(1),
      supabaseAdmin.from('memberships').select('*').eq('user_id', userId).order('end_date', { ascending: false })
    ]);

    const profile = profiles && profiles.length > 0 ? profiles[0] : null;
    if (!profile) {
      return sendJson(res, 404, { error: 'Member not found.' });
    }

    const latestMem = existingMemberships && existingMemberships.length > 0 ? existingMemberships[0] : null;

    // Calculate start date
    const today = new Date().toISOString().slice(0, 10);
    let start = today;

    if (customStartDate) {
      start = String(customStartDate).slice(0, 10);
    } else if (latestMem && latestMem.end_date) {
      const curEndDate = String(latestMem.end_date).slice(0, 10);
      if (curEndDate >= today) {
        // Early renewal: start day after current end date
        const d = new Date(curEndDate);
        d.setDate(d.getDate() + 1);
        start = d.toISOString().slice(0, 10);
      }
    }

    const duration = Math.max(1, Number(durationMonths) || 1);
    const end = addMonthsToDate(start, duration);

    // Financial calculations
    const orig = Number(originalAmount) || 0;
    const disc = Number(discountAmount) || 0;
    const computedFinal = Math.max(0, orig - disc);

    let actualPaid = 0;
    let finalPaymentStatus = paymentStatus;

    if (paidAmount !== null && paidAmount !== undefined && paidAmount !== '') {
      const parsed = Number(paidAmount);
      actualPaid = isNaN(parsed) ? 0 : Math.max(0, parsed);
      if (actualPaid >= computedFinal) {
        actualPaid = computedFinal;
        finalPaymentStatus = 'paid';
      } else if (actualPaid > 0) {
        finalPaymentStatus = 'partially_paid';
      } else {
        finalPaymentStatus = 'pending';
      }
    } else {
      if (paymentStatus === 'paid') {
        actualPaid = computedFinal;
      } else {
        actualPaid = 0;
      }
    }
    const actualBalance = Math.max(0, computedFinal - actualPaid);

    // Generate IDs
    const membershipId = `mem-${Date.now()}`;
    const invoiceId = `inv-${Date.now()}`;
    const secureToken = 'inv_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);

    const { count: invoiceCount } = await supabaseAdmin
      .from('invoices')
      .select('*', { count: 'exact', head: true });
    const seqNum = (invoiceCount || 0) + 1;
    const currentYear = new Date().getFullYear();
    const invoiceNumber = `FP-${currentYear}-${String(seqNum).padStart(6, '0')}`;

    // Mark previous active memberships as 'renewed'
    if (latestMem && latestMem.status === 'active') {
      await supabaseAdmin
        .from('memberships')
        .update({ status: 'renewed' })
        .eq('id', latestMem.id);
    }

    // Insert new membership
    const membershipRow = {
      id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName || 'STANDARD',
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      amount_snapshot: computedFinal,
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date: start,
      end_date: end,
      status: 'active',
      payment_status: finalPaymentStatus,
      notes: String(notes || '').trim(),
      created_at: new Date().toISOString()
    };

    const { error: memErr } = await supabaseAdmin.from('memberships').insert([membershipRow]);
    if (memErr) {
      console.error('Membership renewal insert error:', memErr);
      return sendJson(res, 500, { error: `Renewal failed: ${memErr.message}` });
    }

    // Insert Invoice
    const invoiceRow = {
      id: invoiceId,
      secure_token: secureToken,
      invoice_number: invoiceNumber,
      membership_id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName || 'STANDARD',
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      amount: computedFinal,
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date_snapshot: start,
      end_date_snapshot: end,
      payment_status: finalPaymentStatus,
      payment_method: paymentMethod || 'UPI',
      notes: String(notes || '').trim(),
      generated_at: new Date().toISOString()
    };

    const { error: invErr } = await supabaseAdmin.from('invoices').insert([invoiceRow]);
    if (invErr) {
      console.error('Invoice insert error:', invErr);
    }

    // Insert Payment if paid
    let paymentRow = null;
    if (actualPaid > 0) {
      paymentRow = {
        id: `pay-${Date.now()}`,
        membership_id: membershipId,
        invoice_id: invoiceId,
        user_id: userId,
        amount: actualPaid,
        status: 'paid',
        payment_method: paymentMethod || 'UPI',
        reference: String(reference || '').trim(),
        notes: String(notes || '').trim(),
        paid_at: new Date().toISOString(),
        created_at: new Date().toISOString()
      };
      await supabaseAdmin.from('payments').insert([paymentRow]);
    }

    // Notification
    const notifRow = {
      id: `notif-${Date.now()}-renew`,
      user_id: userId,
      type: 'renewal_confirmation',
      title: 'Membership Renewed!',
      message: `Your membership has been renewed for ${planName} until ${end}. Thank you for continuing your journey!`,
      read: false,
      created_at: new Date().toISOString()
    };
    await supabaseAdmin.from('notifications').insert([notifRow]);

    return sendJson(res, 200, {
      success: true,
      membership: membershipRow,
      invoice: invoiceRow,
      payment: paymentRow
    });
  } catch (err) {
    console.error('Renewal transaction error:', err);
    return sendJson(res, 500, { error: 'Internal server error during renewal.' });
  }
}
