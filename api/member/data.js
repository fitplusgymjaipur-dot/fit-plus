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
      db.collection('memberships').where('user_id', '==', targetUserId).orderBy('end_date', 'desc').get(),
      db.collection('invoices').where('user_id', '==', targetUserId).orderBy('generated_at', 'desc').get(),
      db.collection('payments').where('user_id', '==', targetUserId).orderBy('created_at', 'desc').get(),
      db.collection('attendance').where('user_id', '==', targetUserId).orderBy('check_in_date', 'desc').get(),
      db.collection('notifications').where('user_id', '==', targetUserId).orderBy('created_at', 'desc').get(),
      db.collection('member_splashes').where('user_id', '==', targetUserId).where('dismissed', '==', false).orderBy('created_at', 'desc').get(),
      db.collection('gym_settings').doc('main').get()
    ]);

    if (!profileSnap.exists) {
      return sendJson(res, 404, { error: 'Member not found.' });
    }

    const profile = docToObj(profileSnap);
    // Never send password_hash to client
    delete profile.password_hash;

    const memberships = snapToArray(membershipsSnap);
    const currentMembership = memberships.length > 0 ? memberships[0] : null;
    const activeSplash = splashesSnap.empty ? null : docToObj(splashesSnap.docs[0]);
    const settings = settingsSnap.exists ? docToObj(settingsSnap) : null;

    return sendJson(res, 200, {
      success: true,
      data: {
        profile,
        membership: currentMembership,
        memberships,
        invoices: snapToArray(invoicesSnap),
        payments: snapToArray(paymentsSnap),
        attendance: snapToArray(attendanceSnap),
        notifications: snapToArray(notifSnap),
        activeSplash,
        settings
      }
    });
  } catch (err) {
    console.error('Member data endpoint error:', err);
    return sendJson(res, 500, { error: 'Internal server error fetching member data.' });
  }
}
