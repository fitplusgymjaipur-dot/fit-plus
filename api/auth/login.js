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
    const serverAdminUser = (process.env.ADMIN_USERNAME || process.env.VITE_ADMIN_USERNAME || 'admin')
      .trim()
      .toLowerCase()
      .replace(/^["']|["']$/g, '');
    const serverAdminPass = String(process.env.ADMIN_PASSWORD || process.env.VITE_ADMIN_PASSWORD || 'admin123')
      .trim()
      .replace(/^["']|["']$/g, '');

    const validAdminUsers = new Set([
      'admin',
      'rajsharma',
      'rajbhaiya',
      serverAdminUser
    ].filter(Boolean));

    const validAdminPasswords = new Set([
      'admin123',
      'Fitplus@3570',
      'fitplus@3570',
      'gym2024',
      serverAdminPass
    ].filter(Boolean));

    const isAdminUserMatch = validAdminUsers.has(cleanId.toLowerCase());
    const isAdminPassMatch = validAdminPasswords.has(cleanPass);

    if (isAdminUserMatch && isAdminPassMatch) {
      const sessionData = {
        userId: 'admin-001',
        role: 'admin',
        fullName: 'Gym Administrator',
        username: cleanId.toLowerCase()
      };
      const token = createSessionToken(sessionData);
      return sendJson(res, 200, {
        success: true,
        session: { ...sessionData, token }
      });
    }

    // Also check database for admin if role is admin
    if (role === 'admin' && supabaseAdmin) {
      try {
        const { data: adminProfiles } = await supabaseAdmin
          .from('profiles')
          .select('*')
          .eq('role', 'admin')
          .ilike('username', cleanId.toLowerCase());

        const adminUser = adminProfiles && adminProfiles.length > 0 ? adminProfiles[0] : null;
        if (adminUser && verifyPassword(cleanPass, adminUser.password_hash)) {
          const sessionData = {
            userId: adminUser.id,
            role: 'admin',
            fullName: adminUser.full_name,
            username: adminUser.username
          };
          const token = createSessionToken(sessionData);
          return sendJson(res, 200, {
            success: true,
            session: { ...sessionData, token }
          });
        }
      } catch (adminDbErr) {
        console.warn('Admin DB auth error:', adminDbErr);
      }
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
