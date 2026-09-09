import { GymStore } from './storage.js';
import { GYM_NAME_FULL } from '../config/gym.config.js';

const SESSION_KEY = 'fitplus_auth_session';

const getEnvVar = (key, fallback = '') => {
  if (typeof import.meta !== 'undefined' && import.meta.env?.[key]) {
    return import.meta.env[key];
  }
  if (typeof process !== 'undefined' && process.env?.[key]) {
    return process.env[key];
  }
  return fallback;
};

const setAuthStorage = (key, value, rememberMe = false) => {
  if (typeof localStorage !== 'undefined' && typeof sessionStorage !== 'undefined') {
    if (rememberMe) {
      localStorage.setItem(key, value);
      sessionStorage.removeItem(key);
    } else {
      sessionStorage.setItem(key, value);
      localStorage.removeItem(key);
    }
  } else if (typeof globalThis !== 'undefined') {
    if (!globalThis.__fitplus_session) globalThis.__fitplus_session = {};
    globalThis.__fitplus_session[key] = value;
  }
};

const getAuthStorage = (key) => {
  if (typeof localStorage !== 'undefined' && typeof sessionStorage !== 'undefined') {
    return sessionStorage.getItem(key) || localStorage.getItem(key);
  } else if (typeof globalThis !== 'undefined' && globalThis.__fitplus_session) {
    return globalThis.__fitplus_session[key] || null;
  }
  return null;
};

const removeAuthStorage = (key) => {
  if (typeof localStorage !== 'undefined' && typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  } else if (typeof globalThis !== 'undefined' && globalThis.__fitplus_session) {
    delete globalThis.__fitplus_session[key];
  }
};

// Global reactive subscribers set
const authSubscribers = new Set();

function notifyAuthSubscribers(session) {
  authSubscribers.forEach((fn) => {
    try {
      fn(session);
    } catch (err) {
      console.error('Auth subscriber error', err);
    }
  });
}

export const AuthService = {
  // Subscribe to auth state changes
  subscribe(callback) {
    authSubscribers.add(callback);
    // Immediately call with current session
    callback(this.getSession());
    return () => {
      authSubscribers.delete(callback);
    };
  },

  // Login as member via secure server-side API
  async loginMember(identifier, password, rememberMe = false) {
    const clean = String(identifier || '').trim();
    const cleanPass = String(password || '');

    if (!clean || !cleanPass) {
      throw new Error('Please enter both mobile/username and password.');
    }

    if (typeof fetch !== 'undefined') {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: clean, password: cleanPass, role: 'member' })
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.session) {
            setAuthStorage(SESSION_KEY, JSON.stringify(data.session), rememberMe);
            notifyAuthSubscribers(data.session);
            if (GymStore.fetchMemberData) {
              await GymStore.fetchMemberData(data.session.userId);
            }
            return data.session;
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Invalid member credentials.');
        }
      } catch (err) {
        if (err.message && !err.message.includes('fetch')) {
          throw err;
        }
      }
    }

    // Offline / unit-test fallback
    const member = GymStore.findMemberByIdentifier(clean);
    if (!member) {
      throw new Error('Account not found. Member accounts are created by the gym.');
    }
    if (member.password && member.password !== cleanPass) {
      throw new Error('Incorrect password. Please verify your credentials.');
    }
    if (member.is_active === false) {
      throw new Error(`This account has been deactivated. Please contact ${GYM_NAME_FULL}.`);

    }

    const session = {
      userId: member.id,
      role: 'member',
      fullName: member.full_name,
      username: member.username,
      mobile: member.mobile
    };
    setAuthStorage(SESSION_KEY, JSON.stringify(session), rememberMe);
    notifyAuthSubscribers(session);
    return session;
  },

  // Login as admin via secure server-side API (secrets never client-exposed)
  async loginAdmin(identifier, password, rememberMe = false) {
    const clean = String(identifier || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!clean || !cleanPass) {
      throw new Error('Please enter both username and password.');
    }

    // Authenticate via secure server-side endpoint
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: clean, password: cleanPass, role: 'admin' })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && (data.user || data.session)) {
          const adminInfo = data.session || data.user;
          const storedAdmin = GymStore.findAdmin(clean);
          const session = {
            userId: storedAdmin?.id || adminInfo.id || 'admin-001',
            role: 'admin',
            fullName: storedAdmin?.full_name || adminInfo.fullName || 'Gym Administrator',
            username: clean,
            token: adminInfo.token
          };
          setAuthStorage(SESSION_KEY, JSON.stringify(session), rememberMe);
          notifyAuthSubscribers(session);
          return session;
        }
      } else if (res.status === 401) {
        throw new Error('Invalid administrator credentials.');
      }
    } catch (err) {
      if (err.message === 'Invalid administrator credentials.') {
        throw err;
      }
      console.warn('Server auth endpoint error:', err);
      throw new Error('Authentication service error. Please try again.');
    }

    throw new Error('Invalid administrator credentials.');
  },

  getSession() {
    try {
      const raw = getAuthStorage(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  logout() {
    removeAuthStorage(SESSION_KEY);
    notifyAuthSubscribers(null);
  },

  isMember() {
    const s = this.getSession();
    return s && s.role === 'member';
  },

  isAdmin() {
    const s = this.getSession();
    return s && s.role === 'admin';
  }
};
