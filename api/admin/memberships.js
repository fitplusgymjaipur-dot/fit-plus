import { db, isFirebaseAdminConfigured, docToObj, generateInvoiceNumber } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

function addMonthsToDate(dateStr, months) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetMonth = (m - 1) + months;
  const targetYear = y + Math.floor(targetMonth / 12);
  const adjustedMonth = ((targetMonth % 12) + 12) % 12;
  const daysInTarget = new Date(targetYear, adjustedMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, daysInTarget);
  return `${targetYear}-${String(adjustedMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method !== 'POST' && req.method !== 'PATCH') {
    res.setHeader('Allow', ['POST', 'PATCH']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);

    // ── Pause Membership Flow ────────────────────────────────────────────────
    if (body.action === 'pause') {
      const { membershipId, pauseDays } = body;
      if (!membershipId || !pauseDays) {
        return sendJson(res, 400, { error: 'Membership ID and pause duration (days) are required.' });
      }
      const memDocRef = db.collection('memberships').doc(membershipId);
      const memSnap = await memDocRef.get();
      if (!memSnap.exists) {
        return sendJson(res, 404, { error: 'Membership record not found.' });
      }
      const mem = docToObj(memSnap);
      const days = parseInt(pauseDays, 10);
      if (isNaN(days) || days <= 0) {
        return sendJson(res, 400, { error: 'Pause days must be greater than 0.' });
      }

      const today = new Date().toISOString().slice(0, 10);
      const autoResumeDateObj = new Date(today);
      autoResumeDateObj.setDate(autoResumeDateObj.getDate() + days);
      const autoResumeDate = autoResumeDateObj.toISOString().slice(0, 10);

      // Extend expiry date by pause duration
      const currentExpiry = mem.end_date || today;
      const newExpiryObj = new Date(currentExpiry);
      newExpiryObj.setDate(newExpiryObj.getDate() + days);
      const newExpiryDate = newExpiryObj.toISOString().slice(0, 10);

      const updates = {
        membershipStatus: 'paused',
        status: 'paused',
        pausedOn: today,
        pauseDurationDays: days,
        autoResumeDate: autoResumeDate,
        originalExpiryDate: mem.originalExpiryDate || mem.end_date,
        end_date: newExpiryDate,
        updated_at: new Date().toISOString()
      };

      await memDocRef.set(updates, { merge: true });
      const updatedMem = { ...mem, ...updates };

      return sendJson(res, 200, { success: true, membership: updatedMem });
    }

    // ── Resume Membership Flow ───────────────────────────────────────────────
    if (body.action === 'resume') {
      const { membershipId } = body;
      if (!membershipId) {
        return sendJson(res, 400, { error: 'Membership ID is required to resume.' });
      }
      const memDocRef = db.collection('memberships').doc(membershipId);
      const memSnap = await memDocRef.get();
      if (!memSnap.exists) {
        return sendJson(res, 404, { error: 'Membership record not found.' });
      }
      const mem = docToObj(memSnap);

      const updates = {
        membershipStatus: 'active',
        status: 'active',
        pausedOn: null,
        pauseDurationDays: null,
        autoResumeDate: null,
        updated_at: new Date().toISOString()
      };

      await memDocRef.set(updates, { merge: true });
      const updatedMem = { ...mem, ...updates };

      return sendJson(res, 200, { success: true, membership: updatedMem });
    }

    const {
      userId, planName, originalAmount, discountAmount = 0,
      durationMonths = 1, customStartDate, custom_start_date, startDate, start_date,
      paymentStatus = 'paid',
      paidAmount = null, paymentMethod = 'UPI', reference = '', notes = ''
    } = body;

    if (!userId) return sendJson(res, 400, { error: 'User ID is required for renewal.' });

    // ── 1. Fetch member and current memberships ───────────────────────────────
    const [profileSnap, existingMemSnap] = await Promise.all([
      db.collection('profiles').doc(userId).get(),
      db.collection('memberships').where('user_id', '==', userId).get()
    ]);

    if (!profileSnap.exists) return sendJson(res, 404, { error: 'Member not found.' });

    const memberships = existingMemSnap.docs.map(docToObj).sort((a, b) => (b.end_date || '').localeCompare(a.end_date || ''));
    const latestMem = memberships.length > 0 ? memberships[0] : null;

    // ── 2. Calculate start date ───────────────────────────────────────────────
    const today = new Date().toISOString().slice(0, 10);
    let start = today;
    const rawStart = customStartDate || custom_start_date || startDate || start_date;
    if (rawStart) {
      start = String(rawStart).slice(0, 10);
    } else if (latestMem?.end_date) {
      const curEnd = String(latestMem.end_date).slice(0, 10);
      if (curEnd >= today) {
        const d = new Date(curEnd);
        d.setDate(d.getDate() + 1);
        start = d.toISOString().slice(0, 10);
      }
    }

    const duration = Math.max(1, Number(durationMonths) || 1);
    const end = addMonthsToDate(start, duration);

    // ── 3. Financial calculations ─────────────────────────────────────────────
    const orig = Number(originalAmount) || 0;
    const disc = Number(discountAmount) || 0;
    const computedFinal = Math.max(0, orig - disc);

    let actualPaid = 0;
    let finalPaymentStatus = paymentStatus;
    if (paidAmount !== null && paidAmount !== undefined && paidAmount !== '') {
      const parsed = Number(paidAmount);
      actualPaid = isNaN(parsed) ? 0 : Math.max(0, parsed);
      if (actualPaid >= computedFinal) { actualPaid = computedFinal; finalPaymentStatus = 'paid'; }
      else if (actualPaid > 0) { finalPaymentStatus = 'partially_paid'; }
      else { finalPaymentStatus = 'pending'; }
    } else {
      actualPaid = paymentStatus === 'paid' ? computedFinal : 0;
    }
    const actualBalance = Math.max(0, computedFinal - actualPaid);

    // ── 4. IDs ────────────────────────────────────────────────────────────────
    const membershipId = generateUUID();
    const invoiceId = generateUUID();
    const secureToken = 'inv_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    const invoiceNumber = await generateInvoiceNumber(db);

    // ── 5. Batch write ────────────────────────────────────────────────────────
    const batch = db.batch();

    // Mark previous active as 'renewed'
    if (latestMem && latestMem.status === 'active') {
      batch.update(db.collection('memberships').doc(latestMem.id), { status: 'renewed' });
    }

    const membershipRow = {
      id: membershipId, user_id: userId,
      plan_name_snapshot: planName || 'STANDARD',
      original_amount: orig, discount_amount: disc,
      final_amount: computedFinal, amount_snapshot: computedFinal,
      paid_amount: actualPaid, balance_amount: actualBalance,
      duration_months: duration, start_date: start, end_date: end,
      status: 'active', payment_status: finalPaymentStatus,
      notes: String(notes || '').trim(), created_at: new Date().toISOString()
    };
    batch.set(db.collection('memberships').doc(membershipId), membershipRow);

    const invoiceRow = {
      id: invoiceId, secure_token: secureToken, invoice_number: invoiceNumber,
      membership_id: membershipId, user_id: userId,
      plan_name_snapshot: planName || 'STANDARD',
      original_amount: orig, discount_amount: disc,
      final_amount: computedFinal, amount: computedFinal,
      paid_amount: actualPaid, balance_amount: actualBalance,
      duration_months: duration, start_date_snapshot: start, end_date_snapshot: end,
      payment_status: finalPaymentStatus, payment_method: paymentMethod || 'UPI',
      notes: String(notes || '').trim(),
      generated_at: new Date().toISOString(), created_at: new Date().toISOString()
    };
    batch.set(db.collection('invoices').doc(invoiceId), invoiceRow);

    let paymentRow = null;
    if (actualPaid > 0) {
      paymentRow = {
        id: generateUUID(), membership_id: membershipId, invoice_id: invoiceId,
        user_id: userId, amount: actualPaid, status: 'paid',
        payment_method: paymentMethod || 'UPI',
        reference: String(reference || '').trim(), notes: String(notes || '').trim(),
        paid_at: new Date().toISOString(), created_at: new Date().toISOString()
      };
      batch.set(db.collection('payments').doc(paymentRow.id), paymentRow);
    }

    const notifRow = {
      id: generateUUID(), user_id: userId, type: 'renewal_confirmation',
      title: 'Membership Renewed!',
      message: `Your membership has been renewed for ${planName} until ${end}. Thank you for continuing your journey!`,
      read: false, created_at: new Date().toISOString()
    };
    batch.set(db.collection('notifications').doc(notifRow.id), notifRow);

    await batch.commit();

    return sendJson(res, 200, {
      success: true, membership: membershipRow, invoice: invoiceRow, payment: paymentRow
    });
  } catch (err) {
    console.error('Renewal transaction error:', err);
    return sendJson(res, 500, { error: 'Internal server error during renewal.' });
  }
}
