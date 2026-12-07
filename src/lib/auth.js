import { GymStore } from './storage.js';
import { GYM_NAME_FULL } from '../config/gym.config.js';

const MEMBER_SESSION_KEY = 'fitplus_member_session';
const ADMIN_SESSION_KEY = 'fitplus_admin_session';
const LEGACY_SESSION_KEY = 'fitplus_auth_session';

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

    let res;
    try {
      res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: clean, password: cleanPass, role: 'member' })
      });
    } catch {
      throw new Error('Unable to reach the server. Please check your internet connection and try again.');
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success || !data.session || data.session.role !== 'member' || !data.session.token) {
      if (res.status === 401) {
        throw new Error('Invalid credentials. Please check your username/mobile and password.');
      }
      throw new Error(data.error || 'Invalid credentials. Please check your username/mobile and password.');
    }

    // Clear any stale member session before storing the new one
    removeAuthStorage(MEMBER_SESSION_KEY);
    setAuthStorage(MEMBER_SESSION_KEY, JSON.stringify(data.session), rememberMe);
    removeAuthStorage(LEGACY_SESSION_KEY);
    notifyAuthSubscribers(data.session);
    if (GymStore.fetchMemberData) {
      await GymStore.fetchMemberData(data.session.userId);
    }
    return data.session;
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
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: clean, password: cleanPass, role: 'admin' })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.session && data.session.role === 'admin' && data.session.token) {
          const adminInfo = data.session;
          const storedAdmin = GymStore.findAdmin(clean);
          const session = {
            userId: adminInfo.userId || storedAdmin?.id || 'admin-001',
            role: 'admin',
            fullName: storedAdmin?.full_name || adminInfo.fullName || 'Gym Administrator',
            username: clean,
            token: adminInfo.token
          };
          setAuthStorage(ADMIN_SESSION_KEY, JSON.stringify(session), rememberMe);
          removeAuthStorage(LEGACY_SESSION_KEY);
          notifyAuthSubscribers(session);
          GymStore.init();
          return session;
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Invalid administrator credentials.');
      }
    } catch (err) {
      throw err;
    }

    throw new Error('Invalid administrator credentials.');
  },

  // Member session retrieval (isolated)
  getMemberSession() {
    try {
      const raw = getAuthStorage(MEMBER_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Sessions without a signed token (or admin tokens stored by mistake) are invalid
        if (parsed?.role === 'member' && parsed.token && parsed.userId) return parsed;
        removeAuthStorage(MEMBER_SESSION_KEY);
      }
      return null;
    } catch {
      return null;
    }
  },

  // Admin session retrieval (isolated)
  getAdminSession() {
    try {
      const raw = getAuthStorage(ADMIN_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Sessions without a signed token are not valid any more
        if (parsed?.role === 'admin' && parsed.token) return parsed;
        removeAuthStorage(ADMIN_SESSION_KEY);
      }
      return null;
    } catch {
      return null;
    }
  },

  // Context-aware session retrieval
  getSession() {
    try {
      if (typeof window !== 'undefined') {
        const path = window.location.pathname.toLowerCase();
        if (path.includes('admin')) {
          return this.getAdminSession();
        }
        if (path.includes('dashboard')) {
          return this.getMemberSession();
        }
      }
      return this.getMemberSession() || this.getAdminSession();
    } catch {
      return null;
    }
  },

  logoutMember() {
    removeAuthStorage(MEMBER_SESSION_KEY);
    notifyAuthSubscribers(this.getSession());
  },

  logoutAdmin() {
    removeAuthStorage(ADMIN_SESSION_KEY);
    notifyAuthSubscribers(this.getSession());
  },

  logout(role) {
    if (role === 'admin') {
      this.logoutAdmin();
    } else if (role === 'member') {
      this.logoutMember();
    } else {
      removeAuthStorage(MEMBER_SESSION_KEY);
      removeAuthStorage(ADMIN_SESSION_KEY);
      removeAuthStorage(LEGACY_SESSION_KEY);
      notifyAuthSubscribers(null);
    }
  },

  isMember() {
    return Boolean(this.getMemberSession());
  },

  isAdmin() {
    return Boolean(this.getAdminSession());
  }
};
