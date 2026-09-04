import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { verifyPassword, createSessionToken } from '../_lib/security.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const { identifier, password, role = 'any' } = await parseBody(req);
    const cleanId = String(identifier || '').trim();
    const cleanPass = String(password || '');

    if (!cleanId || !cleanPass) {
      return sendJson(res, 400, { error: 'Please enter your username/mobile and password.' });
    }

    // 1. Check if Admin authentication requested or matching server credentials
    const serverAdminUser = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
    const serverAdminPass = String(process.env.ADMIN_PASSWORD || 'admin123');

    if (
      cleanId.toLowerCase() === serverAdminUser &&
      cleanPass === serverAdminPass
    ) {
      const sessionData = {
        userId: 'admin-001',
        role: 'admin',
        fullName: 'Gym Administrator',
        username: serverAdminUser
      };
      const token = createSessionToken(sessionData);
      return sendJson(res, 200, {
        success: true,
        session: { ...sessionData, token }
      });
    }

    if (role === 'admin') {
      return sendJson(res, 401, { error: 'Invalid administrator credentials.' });
    }

    // 2. Member Authentication against Supabase
    if (!supabaseAdmin) {
      return sendJson(res, 500, { error: 'Backend database service is not configured.' });
    }

    // Normalize identifier: could be username or phone digits
    const cleanUser = cleanId.toLowerCase();
    const cleanDigits = cleanId.replace(/\D/g, '');

    let query = supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('role', 'member');

    if (cleanDigits.length >= 10) {
      // Look up by mobile or username
      query = query.or(`mobile.ilike.%${cleanDigits.slice(-10)}%,username.ilike.${cleanUser}`);
    } else {
      query = query.ilike('username', cleanUser);
    }

    const { data: profiles, error: queryErr } = await query;
    if (queryErr) {
      console.error('Supabase member login query error:', queryErr);
      return sendJson(res, 500, { error: 'Failed to authenticate member.' });
    }

    const member = profiles && profiles.length > 0 ? profiles[0] : null;
    if (!member) {
      return sendJson(res, 401, { error: 'Account not found. Member accounts are created by the gym.' });
    }

    if (!member.is_active) {
      return sendJson(res, 403, { error: 'This account has been deactivated. Please contact Fit Plus.' });
    }

    // Verify Password
    const isValid = verifyPassword(cleanPass, member.password_hash);
    if (!isValid) {
      return sendJson(res, 401, { error: 'Incorrect password. Please verify your credentials.' });
    }

    // Create session token
    const memberSession = {
      userId: member.id,
      role: 'member',
      fullName: member.full_name,
      username: member.username,
      mobile: member.mobile
    };
    const token = createSessionToken(memberSession);

    return sendJson(res, 200, {
      success: true,
      session: { ...memberSession, token }
    });
  } catch (err) {
    console.error('Login handler exception:', err);
    return sendJson(res, 500, { error: 'Internal server error during authentication.' });
  }
}
