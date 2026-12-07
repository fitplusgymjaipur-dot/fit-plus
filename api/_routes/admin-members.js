import { db, isFirebaseAdminConfigured, docToObj, snapToArray, generateInvoiceNumber } from '../_lib/firestore.js';
import { hashPassword, stripSecrets } from '../_lib/security.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

function normalizePhone(raw) {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return digits ? `+${digits}` : '';
}

function normalizeUsername(raw) {
  if (!raw) return '';
  return String(raw).toLowerCase().trim()
    .replace(/\s+/g, '.').replace(/[^a-z0-9._-]/g, '').slice(0, 30);
}

function addMonthsToDate(dateStr, months) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetMonth = (m - 1) + months;
  const targetYear = y + Math.floor(targetMonth / 12);
  const adjustedMonth = ((targetMonth % 12) + 12) % 12;
  const daysInTarget = new Date(targetYear, adjustedMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, daysInTarget);
  return `${targetYear}-${String(adjustedMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function formatSettingsRow(data) {
  if (!data) return {};
  return {
    ...data,
    gym_name: data.gym_name || 'FIT PLUS',
    gym_tagline: data.gym_tagline || data.tagline || 'DO IT ACCORDING TO YOU',
    tagline: data.tagline || data.gym_tagline || 'DO IT ACCORDING TO YOU',
    gym_phone: data.gym_phone || data.phone || '+91 8078 624 048',
    phone: data.phone || data.gym_phone || '+91 8078 624 048',
    gym_whatsapp: data.gym_whatsapp || data.whatsapp || '918078624048',
    whatsapp: data.whatsapp || data.gym_whatsapp || '918078624048',
    gym_email: data.gym_email || data.email || '',
    email: data.email || data.gym_email || '',
    gym_address: data.gym_address || data.address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    address: data.address || data.gym_address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    currency: data.currency || '₹',
    sunday_status: data.sunday_status || 'closed',
    owner_name: data.owner_name || '',
  };
}

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  // ─── GET: Fetch all shared gym data ─────────────────────────────────────────
  if (req.method === 'GET') {
    try {
      const [
        profilesSnap, membershipsSnap, invoicesSnap, paymentsSnap,
        attendanceSnap, plansSnap, settingsSnap, notifSnap,
        splashesSnap, enquiriesSnap, sectionsSnap, pauseRequestsSnap
      ] = await Promise.all([
        db.collection('profiles').orderBy('created_at', 'desc').get(),
        db.collection('memberships').get(),
        db.collection('invoices').get(),
        db.collection('payments').get(),
        db.collection('attendance').get(),
        db.collection('membership_plans').orderBy('display_order', 'asc').get(),
        db.collection('gym_settings').doc('main').get(),
        db.collection('notifications').get(),
        db.collection('member_splashes').get(),
        db.collection('membership_enquiries').get(),
        db.collection('homepage_sections').orderBy('display_order', 'asc').get(),
        db.collection('pauseRequests').get()
      ]);

      const rawSettings = settingsSnap.exists ? docToObj(settingsSnap) : null;
      const rawMemberships = snapToArray(membershipsSnap).sort((a, b) => 
        (b.created_at || b.start_date || '').localeCompare(a.created_at || a.start_date || '')
      );

      const memMap = new Map();
      const correctedMemberships = rawMemberships.map(mem => {
        if (mem.id && mem.user_id) memMap.set(mem.id, mem.user_id);
        const planName = mem.plan_name_snapshot || mem.plan_name || 'Standard Plan';
        const finalAmt = mem.final_amount !== undefined ? Number(mem.final_amount) : (mem.amount_snapshot !== undefined ? Number(mem.amount_snapshot) : Number(mem.amount || 0));
        let updatedMem = {
          ...mem,
          plan_name_snapshot: planName,
          final_amount: finalAmt,
          amount_snapshot: finalAmt,
          paid_amount: mem.paid_amount !== undefined ? Number(mem.paid_amount) : (mem.payment_status === 'paid' ? finalAmt : 0),
          balance_amount: mem.balance_amount !== undefined ? Number(mem.balance_amount) : 0
        };
        // Never "correct" a membership whose expiry was extended by a pause
        const wasPaused = Boolean(mem.originalExpiryDate || mem.pausedOn || mem.pauseDurationDays || mem.status === 'paused' || mem.membershipStatus === 'paused');
        if (!wasPaused && mem.start_date && mem.duration_months) {
          const expectedEnd = addMonthsToDate(mem.start_date, mem.duration_months);
          if (mem.end_date !== expectedEnd) {
            db.collection('memberships').doc(mem.id).update({ end_date: expectedEnd }).catch(() => {});
            updatedMem.end_date = expectedEnd;
          }
        }
        return updatedMem;
      });

      // Normalize profiles to ensure journey_start_date and membership fields are populated
      const normalizedProfiles = snapToArray(profilesSnap).map(stripSecrets).map(p => {
        const mem = correctedMemberships.find(m => m.user_id === p.id);
        return {
          ...p,
          name: p.name || p.full_name,
          phone: p.phone || p.mobile,
          planType: p.planType || mem?.planType || (mem?.plan_name_snapshot?.toUpperCase().includes('CUSTOM') ? 'custom' : 'standard'),
          planDuration: p.planDuration || mem?.duration_months || mem?.planDuration || 1,
          planLabel: p.planLabel || mem?.plan_name_snapshot || mem?.plan_name || 'Standard Plan',
          startDate: p.startDate || p.start_date || mem?.start_date || p.created_at,
          expiryDate: p.expiryDate || p.end_date || mem?.end_date || null,
          start_date: p.start_date || p.startDate || mem?.start_date || p.created_at,
          end_date: p.end_date || p.expiryDate || mem?.end_date || null,
          membershipStatus: p.membershipStatus || mem?.status || 'active',
          journey_start_date: p.journey_start_date || mem?.start_date || p.created_at
        };
      });

      // Normalize payments to ensure old/legacy records have user_id and dates
      const rawPayments = snapToArray(paymentsSnap);
      const normalizedPayments = rawPayments.map(p => {
        const resolvedUserId = p.user_id || (p.membership_id ? memMap.get(p.membership_id) : null) || null;
        return {
          ...p,
          user_id: resolvedUserId,
          amount: Number(p.amount) || 0,
          status: p.status || 'paid',
          paid_at: p.paid_at || p.created_at || p.date || new Date().toISOString(),
          created_at: p.created_at || p.paid_at || p.date || new Date().toISOString()
        };
      }).sort((a, b) => (b.paid_at || b.created_at || '').localeCompare(a.paid_at || a.created_at || ''));

      // Normalize invoices to ensure user_id and dates
      const rawInvoices = snapToArray(invoicesSnap);
      const normalizedInvoices = rawInvoices.map(inv => {
        const resolvedUserId = inv.user_id || (inv.membership_id ? memMap.get(inv.membership_id) : null) || null;
        const matchingMem = correctedMemberships.find(m => m.id === inv.membership_id || m.user_id === resolvedUserId);
        return {
          ...inv,
          user_id: resolvedUserId,
          secure_token: inv.secure_token || inv.id,
          plan_name_snapshot: inv.plan_name_snapshot || inv.plan_name || matchingMem?.plan_name_snapshot || 'Standard Plan',
          amount: Number(inv.amount || inv.final_amount || inv.total_amount) || 0,
          generated_at: inv.generated_at || inv.created_at || new Date().toISOString(),
          created_at: inv.created_at || inv.generated_at || new Date().toISOString()
        };
      }).sort((a, b) => (b.generated_at || b.created_at || '').localeCompare(a.generated_at || a.created_at || ''));

      // Sort attendance safely
      const normalizedAttendance = snapToArray(attendanceSnap).map(a => ({
        ...a,
        check_in_date: a.check_in_date || a.date || (a.created_at ? a.created_at.split('T')[0] : '')
      })).sort((a, b) => 
        (b.check_in_date || '').localeCompare(a.check_in_date || '')
      );

      // Sort notifications safely
      const normalizedNotifs = snapToArray(notifSnap).sort((a, b) => 
        (b.created_at || '').localeCompare(a.created_at || '')
      );

      // Sort splashes safely
      const normalizedSplashes = snapToArray(splashesSnap).sort((a, b) => 
        (b.created_at || '').localeCompare(a.created_at || '')
      );

      // Sort enquiries safely
      const normalizedEnquiries = snapToArray(enquiriesSnap).sort((a, b) => 
        (b.created_at || '').localeCompare(a.created_at || '')
      );

      // Check auto-resume for expired pauses
      const today = new Date().toISOString().slice(0, 10);
      correctedMemberships.forEach(mem => {
        if ((mem.status === 'paused' || mem.membershipStatus === 'paused') && mem.autoResumeDate && mem.autoResumeDate <= today) {
          mem.status = 'active';
          mem.membershipStatus = 'active';
          mem.pausedOn = null;
          mem.pauseDurationDays = null;
          mem.autoResumeDate = null;
          db.collection('memberships').doc(mem.id).update({
            status: 'active',
            membershipStatus: 'active',
            pausedOn: null,
            pauseDurationDays: null,
            autoResumeDate: null,
            updated_at: new Date().toISOString()
          }).catch(err => console.warn('Auto-resume update notice:', err));
        }
      });

      const normalizedPauseRequests = snapToArray(pauseRequestsSnap).sort((a, b) => 
        (b.requestedAt || '').localeCompare(a.requestedAt || '')
      );

      return sendJson(res, 200, {
        success: true,
        data: {
          profiles: normalizedProfiles,
          memberships: correctedMemberships,
          invoices: normalizedInvoices,
          payments: normalizedPayments,
          attendance: normalizedAttendance,
          plans: snapToArray(plansSnap),
          settings: rawSettings ? formatSettingsRow(rawSettings) : null,
          notifications: normalizedNotifs,
          splashes: normalizedSplashes,
          enquiries: normalizedEnquiries,
          homepage_sections: snapToArray(sectionsSnap),
          pause_requests: normalizedPauseRequests
        }
      });
    } catch (err) {
      console.error('Error fetching admin members data:', err);
      return sendJson(res, 500, { error: 'Failed to fetch gym records from database.' });
    }
  }

  // ─── POST: Create New Member ─────────────────────────────────────────────────
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const {
        fullName, full_name, name, email, mobile, phone, username, password,
        planName, plan_name, planLabel, plan_label, planType, plan_type,
        planDuration, plan_duration, durationMonths = 1, duration_months,
        originalAmount = 0, original_amount, discountAmount = 0, discount_amount,
        startDate, start_date, expiryDate, expiry_date,
        paymentStatus = 'paid', payment_status,
        paidAmount = null, paid_amount, paymentMethod = 'UPI', payment_method,
        reference = '', notes = '', avatarUrl = null, avatar_url = null
      } = body;

      const resolvedName = (fullName || full_name || name || '').trim();
      if (!resolvedName) {
        return sendJson(res, 400, { error: 'Member full name is required.' });
      }
      const cleanPhone = normalizePhone(mobile || phone);
      if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
        return sendJson(res, 400, { error: 'Valid 10-digit mobile number is required.' });
      }
      const phoneDigits = cleanPhone.replace(/\D/g, '').slice(-10);
      let cleanUser = normalizeUsername(username);
      if (!cleanUser || cleanUser.length < 3) cleanUser = `m${phoneDigits}`;

      if (!password || String(password).trim().length < 4) {
        return sendJson(res, 400, { error: 'Member portal password is required (minimum 4 characters).' });
      }
      const resolvedPassword = String(password).trim();

      // Check if member with this phone already exists (Idempotent creation)
      const phoneSnap = await db.collection('profiles').where('mobile', '==', cleanPhone).limit(1).get();
      let userId = null;
      let existingProfile = null;

      if (!phoneSnap.empty) {
        // Member already exists — make creation idempotent (update profile & create new membership)
        existingProfile = phoneSnap.docs[0];
        userId = existingProfile.id;
        cleanUser = existingProfile.data().username || cleanUser;
      } else {
        // New member: ensure unique username
        const userSnap = await db.collection('profiles').where('username', '==', cleanUser).limit(1).get();
        if (!userSnap.empty) {
          cleanUser = `${cleanUser}_${Date.now().toString().slice(-4)}`;
        }
        userId = generateUUID();
      }

      // ── Plan & Duration resolution & validation ─────────────────────────────
      const duration = Math.max(1, parseInt(planDuration || plan_duration || duration_months || durationMonths, 10) || 1);
      const rawPlan = planLabel || plan_label || planName || plan_name || 'STANDARD';
      const isCustomPlan = (String(rawPlan).toUpperCase().includes('CUSTOM') || planType === 'custom' || plan_type === 'custom');
      const customTag = `${duration} Month Plan`;
      const finalPlanSnapshot = isCustomPlan ? customTag : rawPlan;
      const finalPlanType = isCustomPlan ? 'custom' : (planType || plan_type || 'standard');
      const finalPlanLabel = isCustomPlan ? customTag : (planLabel || plan_label || finalPlanSnapshot);

      if (!finalPlanType) {
        return sendJson(res, 400, { error: 'Plan type is required.' });
      }
      if (!duration) {
        return sendJson(res, 400, { error: 'Plan duration is required.' });
      }

      // ── Financial calculations ──────────────────────────────────────────────
      const orig = Number(original_amount !== undefined ? original_amount : originalAmount) || 0;
      const disc = Number(discount_amount !== undefined ? discount_amount : discountAmount) || 0;
      if (disc < 0 || orig < 0) return sendJson(res, 400, { error: 'Amounts cannot be negative.' });
      if (disc > orig) return sendJson(res, 400, { error: 'Discount cannot exceed original plan price.' });
      const computedFinal = Math.max(0, orig - disc);

      let actualPaid = 0;
      let finalPaymentStatus = payment_status || paymentStatus;
      const rawPaid = paid_amount !== undefined ? paid_amount : paidAmount;
      if (rawPaid !== null && rawPaid !== undefined && rawPaid !== '') {
        const parsed = Number(rawPaid);
        actualPaid = isNaN(parsed) ? 0 : Math.max(0, parsed);
        if (actualPaid >= computedFinal) { actualPaid = computedFinal; finalPaymentStatus = 'paid'; }
        else if (actualPaid > 0) { finalPaymentStatus = 'partially_paid'; }
        else { finalPaymentStatus = 'pending'; }
      } else {
        actualPaid = finalPaymentStatus === 'paid' ? computedFinal : 0;
      }
      const actualBalance = Math.max(0, computedFinal - actualPaid);

      const rawStart = startDate || start_date || body.start_date || body.startDate;
      let start = '';
      if (rawStart) {
        if (typeof rawStart === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawStart)) {
          start = rawStart.slice(0, 10);
        } else {
          const parsedD = new Date(rawStart);
          if (!isNaN(parsedD.getTime())) {
            start = parsedD.toISOString().slice(0, 10);
          }
        }
      }
      if (!start) {
        start = new Date().toISOString().slice(0, 10);
      }

      // Exact end_date / expiryDate calculation from selected start_date
      let end = expiryDate || expiry_date;
      if (!end) {
        const [y, m, d] = start.split('-').map(Number);
        const targetMonth = (m - 1) + duration;
        const targetYear = y + Math.floor(targetMonth / 12);
        const adjustedMonth = ((targetMonth % 12) + 12) % 12;
        const daysInTarget = new Date(targetYear, adjustedMonth + 1, 0).getDate();
        const clampedDay = Math.min(d, daysInTarget);
        end = `${targetYear}-${String(adjustedMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
      }
      const daysTotal = Math.round(duration * 30.44);

      // ── IDs & invoice number ────────────────────────────────────────────────
      const membershipId = generateUUID();
      const invoiceId = generateUUID();
      const secureToken = 'inv_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
      const invoiceNumber = await generateInvoiceNumber(db);
      const passwordHash = hashPassword(resolvedPassword);

      // ── Build all rows ──────────────────────────────────────────────────────
      const existingData = existingProfile ? existingProfile.data() : {};
      const profileRow = {
        id: userId,
        full_name: resolvedName,
        name: resolvedName,
        mobile: cleanPhone,
        phone: cleanPhone,
        username: cleanUser,
        password_hash: passwordHash,
        role: 'member',
        is_active: true,
        avatar_url: avatarUrl || avatar_url || existingData.avatar_url || null,
        planType: finalPlanType,
        planDuration: duration,
        planLabel: finalPlanLabel,
        startDate: start,
        expiryDate: end,
        start_date: start,
        end_date: end,
        daysTotal: daysTotal,
        membershipStatus: 'active',
        journey_start_date: existingData.journey_start_date || start,
        created_at: existingData.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const membershipRow = {
        id: membershipId,
        user_id: userId,
        plan_name_snapshot: finalPlanSnapshot,
        plan_name: finalPlanSnapshot,
        planLabel: finalPlanLabel,
        planType: finalPlanType,
        planDuration: duration,
        original_amount: orig,
        discount_amount: disc,
        final_amount: computedFinal,
        amount_snapshot: computedFinal,
        paid_amount: actualPaid,
        balance_amount: actualBalance,
        duration_months: duration,
        start_date: start,
        end_date: end,
        startDate: start,
        expiryDate: end,
        daysTotal: daysTotal,
        status: 'active',
        membershipStatus: 'active',
        payment_status: finalPaymentStatus,
        notes: String(notes || '').trim(),
        created_at: new Date().toISOString()
      };

      const invoiceRow = {
        id: invoiceId,
        secure_token: secureToken,
        invoice_number: invoiceNumber,
        membership_id: membershipId,
        user_id: userId,
        plan_name_snapshot: finalPlanSnapshot,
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
        generated_at: new Date().toISOString(),
        created_at: new Date().toISOString()
      };

      let paymentRow = null;
      if (actualPaid > 0) {
        paymentRow = {
          id: generateUUID(),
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
      }

      const notifRow = {
        id: generateUUID(),
        user_id: userId,
        type: 'welcome',
        title: 'Welcome to Fit Plus!',
        message: `Your ${finalPlanSnapshot} membership has been activated. Start building your athletic streak today!`,
        read: false,
        created_at: new Date().toISOString()
      };

      // ── Atomic batch write ──────────────────────────────────────────────────
      const batch = db.batch();
      batch.set(db.collection('profiles').doc(userId), profileRow, { merge: true });
      batch.set(db.collection('memberships').doc(membershipId), membershipRow);
      batch.set(db.collection('invoices').doc(invoiceId), invoiceRow);
      if (paymentRow) batch.set(db.collection('payments').doc(paymentRow.id), paymentRow);
      batch.set(db.collection('notifications').doc(notifRow.id), notifRow);
      await batch.commit();

      // Return sanitised profile (no password_hash)
      const sanitizedProfile = {
        id: profileRow.id,
        full_name: profileRow.full_name,
        name: profileRow.full_name,
        mobile: profileRow.mobile,
        phone: profileRow.mobile,
        username: profileRow.username,
        role: profileRow.role,
        is_active: profileRow.is_active,
        avatar_url: profileRow.avatar_url,
        planType: profileRow.planType,
        planDuration: profileRow.planDuration,
        planLabel: profileRow.planLabel,
        startDate: profileRow.startDate,
        expiryDate: profileRow.expiryDate,
        daysTotal: profileRow.daysTotal,
        membershipStatus: profileRow.membershipStatus,
        journey_start_date: profileRow.journey_start_date,
        created_at: profileRow.created_at
      };

      const responsePayload = {
        success: true,
        member: sanitizedProfile,
        profile: sanitizedProfile,
        membership: membershipRow,
        invoice: invoiceRow,
        payment: paymentRow
      };

      if (typeof res.status === 'function' && typeof res.json === 'function') {
        return res.status(200).json(responsePayload);
      }
      return sendJson(res, 200, responsePayload);
    } catch (err) {
      console.error('Member creation error:', err);
      const errPayload = { success: false, error: err.message || 'Internal server error creating member.' };
      if (typeof res.status === 'function' && typeof res.json === 'function') {
        return res.status(500).json(errPayload);
      }
      return sendJson(res, 500, errPayload);
    }
  }

  // ─── PATCH: Update Member Profile ────────────────────────────────────────────
  if (req.method === 'PATCH') {
    try {
      const body = await parseBody(req);
      const { id, userId, avatar_url, avatarUrl, fullName, full_name, mobile } = body;
      const memberId = id || userId;

      if (!memberId) return sendJson(res, 400, { error: 'Member ID is required.' });

      // Renewal/expiry reminder tracking ("Messaged" badge)
      if (body.action === 'mark_messaged') {
        const now = new Date().toISOString();
        const reminder = {
          last_reminder_at: now,
          last_reminder_end_date: String(body.endDate || '').slice(0, 10) || null,
          last_reminder_type: String(body.type || 'renewal').slice(0, 40),
          updated_at: now
        };
        await db.collection('profiles').doc(memberId).set(reminder, { merge: true });
        return sendJson(res, 200, { success: true, reminder });
      }

      const updates = { updated_at: new Date().toISOString() };
      if (avatar_url !== undefined || avatarUrl !== undefined) {
        updates.avatar_url = avatar_url !== undefined ? avatar_url : avatarUrl;
      }
      if (fullName || full_name) updates.full_name = String(fullName || full_name).trim();
      if (mobile) updates.mobile = normalizePhone(mobile);

      await db.collection('profiles').doc(memberId).update(updates);

      const updatedSnap = await db.collection('profiles').doc(memberId).get();
      const updated = stripSecrets(docToObj(updatedSnap));
      return sendJson(res, 200, { success: true, profile: updated });
    } catch (err) {
      console.error('Member PATCH error:', err);
      return sendJson(res, 500, { error: 'Internal server error updating member profile.' });
    }
  }

  // ─── DELETE: Delete Member ───────────────────────────────────────────────────
  if (req.method === 'DELETE') {
    try {
      const host = req.headers?.host || 'localhost';
      const url = req.url ? new URL(req.url, `https://${host}`) : null;
      const body = await parseBody(req).catch(() => ({}));
      const id = req.query?.id || url?.searchParams.get('id') || body.id || body.userId;

      if (!id) return sendJson(res, 400, { error: 'Member ID is required.' });

      // Prevent deleting admin accounts (BUG 8)
      const profileSnap = await db.collection('profiles').doc(id).get();
      if (profileSnap.exists && profileSnap.data()?.role === 'admin') {
        if (typeof res.status === 'function' && typeof res.json === 'function') {
          return res.status(403).json({ error: 'Cannot delete admin accounts' });
        }
        return sendJson(res, 403, { error: 'Cannot delete admin accounts' });
      }
      const collections = [
        'attendance', 'notifications', 'member_splashes', 
        'payments', 'invoices', 'memberships'
      ];

      const batch1 = db.batch();
      for (const col of collections) {
        const snap = await db.collection(col).where('user_id', '==', id).get();
        snap.docs.forEach(doc => batch1.delete(doc.ref));
      }
      await batch1.commit();

      // Finally delete profile
      await db.collection('profiles').doc(id).delete();

      return sendJson(res, 200, { success: true, message: 'Member deleted successfully.' });
    } catch (err) {
      console.error('Member DELETE error:', err);
      return sendJson(res, 500, { error: 'Failed to delete member.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'DELETE']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
