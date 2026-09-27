import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/supabaseAdmin.js';
import { getAuthSession } from '../_lib/security.js';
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
    const session = getAuthSession(req);
    let targetUserId = null;

    if (session) {
      if (session.role === 'admin' && req.query?.userId) {
        targetUserId = req.query.userId;
      } else {
        targetUserId = session.userId;
      }
    } else if (req.query?.userId) {
      targetUserId = req.query.userId;
    } else {
      return sendJson(res, 401, { error: 'Authentication session required.' });
    }

    // ── Fetch all member-specific records ─────────────────────────────────────
    const [
      profileSnap, membershipsSnap, invoicesSnap, paymentsSnap,
      attendanceSnap, notifSnap, splashesSnap, settingsSnap
    ] = await Promise.all([
      db.collection('profiles').doc(targetUserId).get(),
      db.collection('memberships').where('user_id', '==', targetUserId).get(),
      db.collection('invoices').where('user_id', '==', targetUserId).get(),
      db.collection('payments').where('user_id', '==', targetUserId).get(),
      db.collection('attendance').where('user_id', '==', targetUserId).get(),
      db.collection('notifications').where('user_id', '==', targetUserId).get(),
      db.collection('member_splashes').where('user_id', '==', targetUserId).get(),
      db.collection('gym_settings').doc('main').get()
    ]);

    if (!profileSnap.exists) {
      return sendJson(res, 404, { error: 'Member not found.' });
    }

    const profile = docToObj(profileSnap);
    // Never send password_hash to client
    delete profile.password_hash;

    const memberships = snapToArray(membershipsSnap).sort((a, b) => (b.end_date || '').localeCompare(a.end_date || ''));
    const invoices = snapToArray(invoicesSnap).sort((a, b) => (b.generated_at || b.created_at || '').localeCompare(a.generated_at || a.created_at || ''));
    const payments = snapToArray(paymentsSnap).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const attendance = snapToArray(attendanceSnap).sort((a, b) => (b.check_in_date || b.date || '').localeCompare(a.check_in_date || a.date || ''));
    const notifications = snapToArray(notifSnap).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const memberSplashes = snapToArray(splashesSnap).filter(s => !s.dismissed).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

    const currentMembership = memberships.length > 0 ? memberships[0] : null;
    const activeSplash = memberSplashes.length > 0 ? memberSplashes[0] : null;
    const settings = settingsSnap.exists ? docToObj(settingsSnap) : null;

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
        settings
      }
    });
  } catch (err) {
    console.error('Member data endpoint error:', err);
    return sendJson(res, 500, { error: 'Internal server error fetching member data.' });
  }
}
