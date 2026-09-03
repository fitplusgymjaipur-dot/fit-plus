import { GymStore } from './storage.js';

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

const setSessionStorage = (key, value) => {
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem(key, value);
  } else if (typeof globalThis !== 'undefined') {
    if (!globalThis.__fitplus_session) globalThis.__fitplus_session = {};
    globalThis.__fitplus_session[key] = value;
  }
};

const getSessionStorage = (key) => {
  if (typeof sessionStorage !== 'undefined') {
    return sessionStorage.getItem(key);
  } else if (typeof globalThis !== 'undefined' && globalThis.__fitplus_session) {
    return globalThis.__fitplus_session[key] || null;
  }
  return null;
};

const removeSessionStorage = (key) => {
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(key);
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

  // Login as member
  loginMember(identifier, password) {
    const member = GymStore.findMemberByIdentifier(identifier);
    if (!member) {
      throw new Error('Account not found. Member accounts are created by the gym.');
    }
    if (member.password !== password) {
      throw new Error('Incorrect password. Please verify your credentials.');
    }
    if (!member.is_active) {
      throw new Error('This account has been deactivated. Please contact Fit Plus.');
    }

    const session = {
      userId: member.id,
      role: 'member',
      fullName: member.full_name,
      username: member.username,
      mobile: member.mobile
    };
    setSessionStorage(SESSION_KEY, JSON.stringify(session));
    notifyAuthSubscribers(session);
    return session;
  },

  // Login as admin with env vars VITE_ADMIN_USERNAME & VITE_ADMIN_PASSWORD
  loginAdmin(identifier, password) {
    const envAdminUser = getEnvVar('VITE_ADMIN_USERNAME', 'admin').trim().toLowerCase();
    const envAdminPass = String(getEnvVar('VITE_ADMIN_PASSWORD', 'admin123'));

    const clean = String(identifier || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    const isEnvMatch = clean === envAdminUser && cleanPass === envAdminPass;
    const storedAdmin = GymStore.findAdmin(clean, cleanPass);

    if (!isEnvMatch && !storedAdmin) {
      throw new Error('Invalid administrator credentials.');
    }

    const session = {
      userId: storedAdmin?.id || 'admin-001',
      role: 'admin',
      fullName: storedAdmin?.full_name || 'Gym Administrator',
      username: clean
    };
    setSessionStorage(SESSION_KEY, JSON.stringify(session));
    notifyAuthSubscribers(session);
    return session;
  },

  getSession() {
    try {
      const raw = getSessionStorage(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  logout() {
    removeSessionStorage(SESSION_KEY);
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
