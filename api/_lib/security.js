import crypto from 'node:crypto';

/**
 * Password hashing (scrypt) and signed session tokens (HMAC-SHA256).
 * No external dependencies.
 */

// Secret used to sign session tokens. Never falls back to a hardcoded value:
// if no secret is configured, no token can be issued or verified.
function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET
    || process.env.ADMIN_PASSWORD
    || process.env.FIREBASE_PRIVATE_KEY
    || '';
}

export function hashPassword(password) {
  const clean = String(password || '');
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(clean, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }
  try {
    const [salt, key] = storedHash.split(':');
    const keyBuffer = Buffer.from(key, 'hex');
    const derivedKey = crypto.scryptSync(String(password || ''), salt, 64);
    if (keyBuffer.length !== derivedKey.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}

function sign(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

export function createSessionToken(payload) {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('Session signing is not configured on the server.');
  }
  const data = Buffer.from(JSON.stringify({
    ...payload,
    iat: Date.now(),
    exp: Date.now() + (30 * 24 * 60 * 60 * 1000) // 30 days validity
  })).toString('base64url');

  return `${data}.${sign(data, secret)}`;
}

export function verifySessionToken(token) {
  const secret = getSessionSecret();
  if (!secret || !token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [data, signature] = parts;
  const expected = Buffer.from(sign(data, secret));
  const given = Buffer.from(String(signature));
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!payload || !payload.userId || !payload.role) return null;
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getAuthSession(req) {
  const authHeader = String(req.headers?.['authorization'] || req.headers?.['Authorization'] || '');
  let token = '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.headers?.['x-session-token']) {
    token = String(req.headers['x-session-token']);
  }
  return verifySessionToken(token);
}

export function isAdminSession(session) {
  return Boolean(session && session.role === 'admin');
}

export function isMemberSession(session) {
  return Boolean(session && session.role === 'member' && session.userId);
}

// ── Simple in-memory login throttle (per warm serverless instance) ─────────
const failedLogins = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

function throttleKey(req, identifier) {
  const fwd = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = fwd || req.socket?.remoteAddress || 'unknown';
  return `${ip}|${String(identifier || '').toLowerCase()}`;
}

export function isLoginThrottled(req, identifier) {
  const key = throttleKey(req, identifier);
  const entry = failedLogins.get(key);
  if (!entry) return false;
  if (Date.now() - entry.first > WINDOW_MS) {
    failedLogins.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function recordLoginFailure(req, identifier) {
  const key = throttleKey(req, identifier);
  const entry = failedLogins.get(key);
  if (!entry || Date.now() - entry.first > WINDOW_MS) {
    failedLogins.set(key, { count: 1, first: Date.now() });
  } else {
    entry.count += 1;
  }
  if (failedLogins.size > 5000) failedLogins.clear();
}

export function clearLoginFailures(req, identifier) {
  failedLogins.delete(throttleKey(req, identifier));
}

// Fields that must never leave the server
export function stripSecrets(profile) {
  if (!profile || typeof profile !== 'object') return profile;
  const { password_hash, password, ...rest } = profile;
  return rest;
}
