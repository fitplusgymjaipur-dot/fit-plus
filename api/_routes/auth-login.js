import { FieldValue } from 'firebase-admin/firestore';
import { db, isFirebaseAdminConfigured, docToObj } from '../_lib/firestore.js';
import {
  verifyPassword, createSessionToken, hashPassword,
  isLoginThrottled, recordLoginFailure, clearLoginFailures
} from '../_lib/security.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

/**
 * Flexible password verifier — handles both:
 *  1. scrypt hashed format: "salt:hash" (new format from security.js)
 *  2. Plain-text passwords (legacy members created before hashing was added)
 *  3. bcrypt format: "$2b$..." (if any old bcrypt hashes exist)
 */
function verifyPasswordFlexible(plain, stored) {
  if (!plain || !stored) return false;
  const plainStr = String(plain);
  const storedStr = String(stored);

  // Case 1: scrypt format "hexsalt:hexhash"
  if (storedStr.includes(':') && !storedStr.startsWith('$')) {
    return verifyPassword(plainStr, storedStr);
  }

  // Case 2: Plain-text match (legacy members)
  if (plainStr === storedStr) return true;

  // Case 3: No hash stored at all — reject
  return false;
}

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

    if (isLoginThrottled(req, cleanId)) {
      return sendJson(res, 429, { error: 'Too many failed attempts. Please wait 15 minutes and try again.' });
    }

    const fail = (status, error) => {
      recordLoginFailure(req, cleanId);
      return sendJson(res, status, { error });
    };
    const allowAdmin = role !== 'member';

    // ── 1. Env-based admin credentials check ─────────────────────────────────
    const serverAdminUser = (process.env.ADMIN_USERNAME || process.env.VITE_ADMIN_USERNAME || '')
      .trim().toLowerCase().replace(/^["']|["']$/g, '');
    const serverAdminPass = String(process.env.ADMIN_PASSWORD || process.env.VITE_ADMIN_PASSWORD || '')
      .trim().replace(/^["']|["']$/g, '');

    const isEnvAdminUser = Boolean(serverAdminUser && cleanId.toLowerCase() === serverAdminUser);
    const isEnvAdminPass = Boolean(
      serverAdminPass && (
        cleanPass === serverAdminPass ||
        cleanPass.toLowerCase() === serverAdminPass.toLowerCase()
      )
    );

    if (allowAdmin && isEnvAdminUser && isEnvAdminPass) {
      clearLoginFailures(req, cleanId);
      const sessionData = { userId: 'admin-001', role: 'admin', fullName: 'Gym Administrator', username: cleanId.toLowerCase() };
      const token = createSessionToken(sessionData);
      return sendJson(res, 200, { success: true, session: { ...sessionData, token } });
    }

    // ── 2. Firebase required for member auth ──────────────────────────────────
    if (!isFirebaseAdminConfigured || !db) {
      if (role === 'admin') {
        return sendJson(res, 401, { error: 'Invalid administrator credentials.' });
      }
      // Give a clear, actionable error instead of cryptic 500
      return sendJson(res, 503, {
        error: 'Authentication service is temporarily unavailable. Please try again in a moment or contact Fit Plus support.',
        code: 'FIREBASE_NOT_CONFIGURED'
      });
    }

    // ── 3. Check Firestore for admin with matching username ───────────────────
    if (allowAdmin) try {
      const adminSnap = await db.collection('profiles')
        .where('role', '==', 'admin')
        .where('username', '==', cleanId.toLowerCase())
        .limit(1)
        .get();

      if (!adminSnap.empty) {
        const adminUser = docToObj(adminSnap.docs[0]);
        const storedHash = adminUser.password_hash || adminUser.password || '';
        if (adminUser && verifyPasswordFlexible(cleanPass, storedHash)) {
          clearLoginFailures(req, cleanId);
          const sessionData = { userId: adminUser.id, role: 'admin', fullName: adminUser.full_name, username: adminUser.username };
          const token = createSessionToken(sessionData);
          return sendJson(res, 200, { success: true, session: { ...sessionData, token } });
        }
      }
    } catch (adminDbErr) {
      console.error('[Login] Admin Firestore query error:', adminDbErr.message);
      // Don't expose DB errors — continue to member auth
    }

    if (role === 'admin') {
      return fail(401, 'Invalid administrator credentials.');
    }

    // ── 4. Member authentication ──────────────────────────────────────────────
    const cleanUser = cleanId.toLowerCase().trim();
    const cleanDigits = cleanId.replace(/\D/g, '');

    let memberSnap = null;

    try {
      if (cleanDigits.length >= 10) {
        // Try mobile number formats: +91XXXXXXXXXX, 0XXXXXXXXXX, plain 10 digits
        const last10 = cleanDigits.slice(-10);
        const mobileFormats = [
          `+91${last10}`,
          `91${last10}`,
          `0${last10}`,
          last10
        ];

        // Also try username in case someone typed a username that looks numeric
        const [byUser, byMobile1, byMobile2] = await Promise.all([
          db.collection('profiles').where('role', '==', 'member')
            .where('username', '==', cleanUser).limit(1).get(),
          db.collection('profiles').where('role', '==', 'member')
            .where('mobile', '==', `+91${last10}`).limit(1).get(),
          db.collection('profiles').where('role', '==', 'member')
            .where('mobile', '==', last10).limit(1).get()
        ]);

        if (!byUser.empty) {
          memberSnap = byUser.docs[0];
        } else if (!byMobile1.empty) {
          memberSnap = byMobile1.docs[0];
        } else if (!byMobile2.empty) {
          memberSnap = byMobile2.docs[0];
        } else {
          // Last resort: fetch all members and find by phone suffix
          const allMembersSnap = await db.collection('profiles')
            .where('role', '==', 'member').get();
          const found = allMembersSnap.docs.find(d => {
            const mobile = String(d.data().mobile || '').replace(/\D/g, '');
            return mobile.endsWith(last10);
          });
          memberSnap = found || null;
        }
      } else {
        // Username-only search
        const byUser = await db.collection('profiles')
          .where('role', '==', 'member')
          .where('username', '==', cleanUser)
          .limit(1).get();
        memberSnap = byUser.empty ? null : byUser.docs[0];
      }
    } catch (memberDbErr) {
      console.error('[Login] Member Firestore query error:', memberDbErr.message);
      return sendJson(res, 500, {
        error: 'Unable to verify credentials right now. Please try again in a moment.'
      });
    }

    if (!memberSnap) {
      return fail(401, 'Invalid username/mobile or password.');
    }

    const member = docToObj(memberSnap);

    // Check password — support both new hashed format and legacy plain-text
    const storedPassword = member.password_hash || member.password || '';
    const isValid = verifyPasswordFlexible(cleanPass, storedPassword);

    if (!isValid) {
      return fail(401, 'Invalid username/mobile or password.');
    }

    if (member.is_active === false) {
      return sendJson(res, 403, { error: 'This account has been deactivated. Please contact Fit Plus.' });
    }
    clearLoginFailures(req, cleanId);

    // Upgrade legacy plain-text password to a secure hash (same password keeps working)
    if (!member.password_hash && member.password) {
      try {
        await db.collection('profiles').doc(member.id).update({
          password_hash: hashPassword(cleanPass),
          password: FieldValue.delete()
        });
      } catch (upgradeErr) {
        console.warn('[Login] Password hash upgrade skipped:', upgradeErr.message);
      }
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
    console.error('[Login] Unhandled exception:', err);
    return sendJson(res, 500, {
      error: 'Login is temporarily unavailable. Please try again in a moment.'
    });
  }
}
