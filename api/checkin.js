import { db, isFirebaseAdminConfigured, docToObj } from './_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from './_lib/helpers.js';

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const { userId, confirmedUsername } = body;

    if (!userId || !confirmedUsername) {
      return sendJson(res, 400, { error: 'User ID and username confirmation are required.' });
    }

    // ── 0. Check if today is a closed day or leave day ────────────────────────
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const dayOfWeekFormatter = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long' });
    const todayName = dayOfWeekFormatter.format(new Date()).toLowerCase();

    const gymSnap = await db.collection('gym_settings').doc('main').get();
    const gymData = gymSnap.exists ? gymSnap.data() : {};
    const weeklyHours = gymData.weekly_hours || {};

    const todaySchedule = weeklyHours[todayName];
    const isSunday = todayName === 'sunday';
    const isClosedDay = (todaySchedule && todaySchedule.closed === true) || 
      (isSunday && gymData.sunday_status !== 'open' && todaySchedule?.closed !== false);

    if (isClosedDay) {
      return sendJson(res, 400, {
        error: 'Gym is closed today. No check-in allowed.',
        reason: 'closed_day'
      });
    }

    const leaveDays = gymData.leave_dates || [];
    if (leaveDays.includes(todayStr)) {
      return sendJson(res, 400, {
        error: 'Gym holiday today. No check-in allowed.',
        reason: 'admin_leave'
      });
    }

    // ── 1. Fetch member profile ───────────────────────────────────────────────
    const profileSnap = await db.collection('profiles').doc(userId).get();
    if (!profileSnap.exists) {
      return sendJson(res, 404, { error: 'Member not found.' });
    }
    const member = docToObj(profileSnap);

    if (member.username.toLowerCase() !== String(confirmedUsername).trim().toLowerCase()) {
      return sendJson(res, 400, { error: 'Username confirmation did not match your account.' });
    }

    // ── 2. Fetch active membership ────────────────────────────────────────────
    const memSnap = await db.collection('memberships')
      .where('user_id', '==', userId)
      .get();

    const userMems = memSnap.docs.map(docToObj).sort((a, b) => (b.end_date || '').localeCompare(a.end_date || ''));
    const activeMem = userMems.find(m => m.status === 'active') || userMems[0] || null;
    if (!activeMem) {
      return sendJson(res, 400, { error: 'Active membership required to check in. Please contact front desk.' });
    }

    // Validate membership hasn't expired (using IST)
    const endDateStr = String(activeMem.end_date).slice(0, 10);
    if (endDateStr < todayStr) {
      return sendJson(res, 400, { error: 'Your membership has expired. Please renew to continue tracking attendance.' });
    }

    // ── 3. Check duplicate check-in today ────────────────────────────────────
    const existingSnap = await db.collection('attendance')
      .where('user_id', '==', userId)
      .where('check_in_date', '==', todayStr)
      .limit(1)
      .get();

    if (!existingSnap.empty) {
      return sendJson(res, 400, { error: 'You have already checked in today! See you tomorrow.' });
    }

    // ── 4. Determine day number ───────────────────────────────────────────────
    const countSnap = await db.collection('attendance')
      .where('user_id', '==', userId)
      .count()
      .get();
    const dayNumber = (countSnap.data().count || 0) + 1;

    // ── 5. Insert attendance record ───────────────────────────────────────────
    const attId = generateUUID();
    const attendanceRow = {
      id: attId,
      user_id: userId,
      day_number: dayNumber,
      check_in_date: todayStr,
      check_in_time: new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    await db.collection('attendance').doc(attId).set(attendanceRow);

    return sendJson(res, 200, { success: true, attendance: attendanceRow, dayNumber });
  } catch (err) {
    console.error('Checkin handler exception:', err);
    return sendJson(res, 500, { error: 'Internal server error during check-in.' });
  }
}
