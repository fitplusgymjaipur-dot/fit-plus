import { supabaseAdmin } from './_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from './_lib/helpers.js';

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
    const { userId, confirmedUsername } = body;

    if (!userId || !confirmedUsername) {
      return sendJson(res, 400, { error: 'User ID and username confirmation are required.' });
    }

    // 1. Fetch member profile
    const { data: profiles, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .limit(1);

    if (profErr || !profiles || profiles.length === 0) {
      return sendJson(res, 404, { error: 'Member not found.' });
    }

    const member = profiles[0];
    if (member.username.toLowerCase() !== String(confirmedUsername).trim().toLowerCase()) {
      return sendJson(res, 400, { error: 'Username confirmation did not match your account.' });
    }

    // 2. Fetch active membership
    const { data: memberships } = await supabaseAdmin
      .from('memberships')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('end_date', { ascending: false })
      .limit(1);

    const activeMem = memberships && memberships.length > 0 ? memberships[0] : null;
    if (!activeMem) {
      return sendJson(res, 400, { error: 'Active membership required to check in. Please contact front desk.' });
    }

    // Evaluate current date strictly in Indian Standard Time (Asia/Kolkata)
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const endDateStr = String(activeMem.end_date).slice(0, 10);
    if (endDateStr < todayStr) {
      return sendJson(res, 400, { error: 'Your membership has expired. Please renew to continue tracking attendance.' });
    }

    // 3. Check duplicate check-in today
    const { data: existingCheckin } = await supabaseAdmin
      .from('attendance')
      .select('*')
      .eq('user_id', userId)
      .eq('check_in_date', todayStr)
      .limit(1);

    if (existingCheckin && existingCheckin.length > 0) {
      return sendJson(res, 400, { error: 'You have already checked in today! See you tomorrow.' });
    }

    // 4. Determine day number
    const { count: pastCount } = await supabaseAdmin
      .from('attendance')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    const dayNumber = (pastCount || 0) + 1;
    const attId = generateUUID();

    const attendanceRow = {
      id: attId,
      user_id: userId,
      day_number: dayNumber,
      check_in_date: todayStr,
      check_in_time: new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    const { error: insertErr } = await supabaseAdmin
      .from('attendance')
      .insert([attendanceRow]);

    if (insertErr) {
      console.error('Attendance insert error:', insertErr);
      return sendJson(res, 500, { error: 'Failed to record attendance check-in.' });
    }

    return sendJson(res, 200, {
      success: true,
      attendance: attendanceRow,
      dayNumber
    });
  } catch (err) {
    console.error('Checkin handler exception:', err);
    return sendJson(res, 500, { error: 'Internal server error during check-in.' });
  }
}
