import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/firestore.js';
import { getAuthSession, stripSecrets } from '../_lib/security.js';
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
    // ── Authenticate from verified session token ───────────────────────────────
    const session = req.session || getAuthSession(req);
    if (!session) {
      return sendJson(res, 401, { error: 'Authentication session required.', code: 'UNAUTHORIZED' });
    }
    // Members can only ever read their own data; the owner can read anyone's.
    const targetUserId = (session.role === 'admin' && req.query?.userId)
      ? String(req.query.userId)
      : session.userId;

    // ── Fetch all member-specific records ─────────────────────────────────────
    const [
      profileSnap, membershipsSnap, invoicesSnap, paymentsSnap,
      attendanceSnap, notifSnap, splashesSnap, settingsSnap, pauseRequestsSnap
    ] = await Promise.all([
      db.collection('profiles').doc(targetUserId).get(),
      db.collection('memberships').where('user_id', '==', targetUserId).get(),
      db.collection('invoices').where('user_id', '==', targetUserId).get(),
      db.collection('payments').where('user_id', '==', targetUserId).get(),
      db.collection('attendance').where('user_id', '==', targetUserId).get(),
      db.collection('notifications').where('user_id', '==', targetUserId).get(),
      db.collection('member_splashes').where('user_id', '==', targetUserId).get(),
      db.collection('gym_settings').doc('main').get(),
      db.collection('pauseRequests').where('memberId', '==', targetUserId).get()
    ]);

    if (!profileSnap.exists) {
      return sendJson(res, 404, { error: 'Member not found.' });
    }

    const profile = stripSecrets(docToObj(profileSnap));
    if (profile.role === 'admin' && session.role !== 'admin') {
      return sendJson(res, 403, { error: 'Not a member account.' });
    }

    const rawMemberships = snapToArray(membershipsSnap);
    const memberships = rawMemberships.map(mem => ({
      ...mem,
      plan_name_snapshot: mem.plan_name_snapshot || mem.plan_name || 'Standard Plan',
      final_amount: mem.final_amount !== undefined ? Number(mem.final_amount) : (mem.amount_snapshot !== undefined ? Number(mem.amount_snapshot) : Number(mem.amount || 0)),
      amount_snapshot: mem.amount_snapshot !== undefined ? Number(mem.amount_snapshot) : (mem.final_amount !== undefined ? Number(mem.final_amount) : Number(mem.amount || 0)),
      paid_amount: mem.paid_amount !== undefined ? Number(mem.paid_amount) : (mem.payment_status === 'paid' ? Number(mem.final_amount || mem.amount || 0) : 0),
      balance_amount: mem.balance_amount !== undefined ? Number(mem.balance_amount) : 0
    })).sort((a, b) => (b.end_date || '').localeCompare(a.end_date || ''));

    if (!profile.journey_start_date) {
      profile.journey_start_date = memberships[0]?.start_date || profile.created_at;
    }

    const invoices = snapToArray(invoicesSnap).map(inv => ({
      ...inv,
      secure_token: inv.secure_token || inv.id,
      plan_name_snapshot: inv.plan_name_snapshot || inv.plan_name || memberships[0]?.plan_name_snapshot || 'Standard Plan',
      amount: Number(inv.amount || inv.final_amount || inv.total_amount || 0),
      generated_at: inv.generated_at || inv.created_at || new Date().toISOString()
    })).sort((a, b) => (b.generated_at || b.created_at || '').localeCompare(a.generated_at || a.created_at || ''));

    const payments = snapToArray(paymentsSnap).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    
    const attendance = snapToArray(attendanceSnap).map(a => ({
      ...a,
      check_in_date: a.check_in_date || a.date || (a.created_at ? a.created_at.split('T')[0] : '')
    })).sort((a, b) => (b.check_in_date || '').localeCompare(a.check_in_date || ''));

    const notifications = snapToArray(notifSnap).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const memberSplashes = snapToArray(splashesSnap).filter(s => !s.dismissed).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

    // Auto-resume check for paused memberships
    const today = new Date().toISOString().slice(0, 10);
    memberships.forEach(mem => {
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

    const currentMembership = memberships.length > 0 ? memberships[0] : null;
    const activeSplash = memberSplashes.length > 0 ? memberSplashes[0] : null;
    const settings = settingsSnap.exists ? docToObj(settingsSnap) : null;
    if (settings && session.role !== 'admin') delete settings.dailyAttendanceCode;
    const pauseRequests = snapToArray(pauseRequestsSnap).sort((a, b) => 
      (b.requestedAt || '').localeCompare(a.requestedAt || '')
    );

    return sendJson(res, 200, {
      success: true,
      data: {
        profile,
        membership: currentMembership,
        memberships,
        invoices,
        payments,
        attendance,
        notifications,
        activeSplash,
        settings,
        pauseRequests
      }
    });
  } catch (err) {
    console.error('Member data endpoint error:', err);
    return sendJson(res, 500, { error: 'Internal server error fetching member data.' });
  }
}
