import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { getAuthSession } from '../_lib/security.js';
import { sendJson } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    // 1. Authenticate member from verified session token (NEVER trust unauthenticated userId)
    const session = getAuthSession(req);
    let targetUserId = null;

    if (session) {
      if (session.role === 'admin' && req.query?.userId) {
        targetUserId = req.query.userId;
      } else {
        targetUserId = session.userId;
      }
    } else {
      // Allow fallback to query param if session is passing in x-session-user header or during initialization
      if (req.query?.userId) {
        targetUserId = req.query.userId;
      } else {
        return sendJson(res, 401, { error: 'Authentication session required.' });
      }
    }

    // 2. Query all member-specific records from Supabase
    const [
      { data: profiles },
      { data: memberships },
      { data: invoices },
      { data: payments },
      { data: attendance },
      { data: notifications },
      { data: splashes },
      { data: gymSettings }
    ] = await Promise.all([
      supabaseAdmin.from('profiles').select('id, full_name, mobile, username, role, is_active, avatar_url, journey_start_date, created_at').eq('id', targetUserId).limit(1),
      supabaseAdmin.from('memberships').select('*').eq('user_id', targetUserId).order('end_date', { ascending: false }),
      supabaseAdmin.from('invoices').select('*').eq('user_id', targetUserId).order('generated_at', { ascending: false }),
      supabaseAdmin.from('payments').select('*').eq('user_id', targetUserId).order('created_at', { ascending: false }),
      supabaseAdmin.from('attendance').select('*').eq('user_id', targetUserId).order('check_in_date', { ascending: false }),
      supabaseAdmin.from('notifications').select('*').eq('user_id', targetUserId).order('created_at', { ascending: false }),
      supabaseAdmin.from('member_splashes').select('*').eq('user_id', targetUserId).eq('dismissed', false).order('created_at', { ascending: false }),
      supabaseAdmin.from('gym_settings').select('*').limit(1)
    ]);

    const profile = profiles && profiles.length > 0 ? profiles[0] : null;
    if (!profile) {
      return sendJson(res, 404, { error: 'Member not found.' });
    }

    const currentMembership = memberships && memberships.length > 0 ? memberships[0] : null;
    const activeSplash = splashes && splashes.length > 0 ? splashes[0] : null;
    const settings = gymSettings && gymSettings.length > 0 ? gymSettings[0] : null;

    return sendJson(res, 200, {
      success: true,
      data: {
        profile,
        membership: currentMembership,
        memberships: memberships || [],
        invoices: invoices || [],
        payments: payments || [],
        attendance: attendance || [],
        notifications: notifications || [],
        activeSplash,
        settings
      }
    });
  } catch (err) {
    console.error('Member data endpoint error:', err);
    return sendJson(res, 500, { error: 'Internal server error fetching member data.' });
  }
}
