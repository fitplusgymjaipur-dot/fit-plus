import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/supabaseAdmin.js';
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

    // ── 1. Env-based admin credentials check ─────────────────────────────────
    const serverAdminUser = (process.env.ADMIN_USERNAME || process.env.VITE_ADMIN_USERNAME || '')
      .trim().toLowerCase().replace(/^[\"']|[\"']$/g, '');
    const serverAdminPass = String(process.env.ADMIN_PASSWORD || process.env.VITE_ADMIN_PASSWORD || '')
      .trim().replace(/^[\"']|[\"']$/g, '');

    const isEnvAdminUser = Boolean(serverAdminUser && cleanId.toLowerCase() === serverAdminUser);
    const isEnvAdminPass = Boolean(
      serverAdminPass && (
        cleanPass === serverAdminPass ||
        cleanPass.toLowerCase() === serverAdminPass.toLowerCase()
      )
    );

    if (isEnvAdminUser && isEnvAdminPass) {
      const sessionData = { userId: 'admin-001', role: 'admin', fullName: 'Gym Administrator', username: cleanId.toLowerCase() };
      const token = createSessionToken(sessionData);
      return sendJson(res, 200, { success: true, session: { ...sessionData, token } });
    }

    // ── 2. Database admin check via Firestore ─────────────────────────────────
    if (!isFirebaseAdminConfigured) {
      if (role === 'admin') return sendJson(res, 401, { error: 'Invalid administrator credentials.' });
      return sendJson(res, 500, { error: 'Backend database service is not configured.' });
    }

    // Check Firestore for admin with matching username
    const adminSnap = await db.collection('profiles')
      .where('role', '==', 'admin')
      .where('username', '==', cleanId.toLowerCase())
      .limit(1)
      .get();

    if (!adminSnap.empty) {
      const adminUser = docToObj(adminSnap.docs[0]);
      if (adminUser && verifyPassword(cleanPass, adminUser.password_hash)) {
        const sessionData = { userId: adminUser.id, role: 'admin', fullName: adminUser.full_name, username: adminUser.username };
        const token = createSessionToken(sessionData);
        return sendJson(res, 200, { success: true, session: { ...sessionData, token } });
      }
    }

    if (role === 'admin') {
      return sendJson(res, 401, { error: 'Invalid administrator credentials.' });
    }

    // ── 3. Member authentication ──────────────────────────────────────────────
    const cleanUser = cleanId.toLowerCase();
    const cleanDigits = cleanId.replace(/\D/g, '');

    let memberSnap = null;

    if (cleanDigits.length >= 10) {
      // Search by mobile (last 10 digits) or by username
      const [byPhone, byUser] = await Promise.all([
        db.collection('profiles').where('role', '==', 'member')
          .where('mobile', '>=', `+91${cleanDigits.slice(-10)}`)
          .limit(5).get(),
        db.collection('profiles').where('role', '==', 'member')
          .where('username', '==', cleanUser).limit(1).get()
      ]);
      // Prefer username match, fall back to phone match
      if (!byUser.empty) {
        memberSnap = byUser.docs[0];
      } else if (!byPhone.empty) {
        // Find the exact phone match in results
        const phoneMatch = byPhone.docs.find(d => {
          const mobile = d.data().mobile || '';
          return mobile.replace(/\D/g, '').endsWith(cleanDigits.slice(-10));
        });
        memberSnap = phoneMatch || null;
      }
    } else {
      const byUser = await db.collection('profiles')
        .where('role', '==', 'member')
        .where('username', '==', cleanUser)
        .limit(1).get();
      memberSnap = byUser.empty ? null : byUser.docs[0];
    }

    if (!memberSnap) {
      return sendJson(res, 401, { error: 'Account not found. Member accounts are created by the gym.' });
    }

    const member = docToObj(memberSnap);

    if (!member.is_active) {
      return sendJson(res, 403, { error: 'This account has been deactivated. Please contact Fit Plus.' });
    }

    const isValid = verifyPassword(cleanPass, member.password_hash);
    if (!isValid) {
      return sendJson(res, 401, { error: 'Incorrect password. Please verify your credentials.' });
    }

    const memberSession = {
      userId: member.id,
      role: 'member',
      fullName: member.full_name,
      username: member.username,
      mobile: member.mobile
    };
    const token = createSessionToken(memberSession);

    return sendJson(res, 200, { success: true, session: { ...memberSession, token } });
  } catch (err) {
    console.error('Login handler exception:', err);
    return sendJson(res, 500, { error: 'Internal server error during authentication.' });
  }
}
