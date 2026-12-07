// All data flows through the /api/* routes (Firestore on the server)
import { getDaysRemaining, toISODateString, addMonths, formatDate, suggestEarlyRenewalStart, parseLocalDate } from './dates.js';
import { normalizePhone } from './phone.js';
import { normalizeUsername } from './username.js';
import { generateInvoiceNumber, formatCurrency } from './invoice.js';
import { GYM_NAME, GYM_NAME_FULL, GYM_PHONE, GYM_WHATSAPP, GYM_EMAIL, GYM_ADDRESS, MORNING_OPEN, MORNING_CLOSE, EVENING_OPEN, EVENING_CLOSE, DEFAULT_MEMBER_PASSWORD, STORAGE_KEY, DEFAULT_MEMBER_ANNOUNCEMENT, DEFAULT_HOMEPAGE_SPLASH_HEADLINE, DEFAULT_HOMEPAGE_SPLASH_SUBTITLE, DEFAULT_MEMBER_SPLASH_HEADLINE, DEFAULT_MEMBER_SPLASH_SUBTITLE } from '../config/gym.config.js';


// Shared consistent benefits across all gym membership plans
export const STANDARD_PLAN_BENEFITS = [
  'Full Gym Access',
  'Strength & Cardio Equipment',
  'Flexible Training Access',
  'Fitness Support'
];

export const DEFAULT_WEEKLY_HOURS = {
  monday: { morning: { open: MORNING_OPEN, close: MORNING_CLOSE, start: MORNING_OPEN, end: MORNING_CLOSE, enabled: true }, evening: { open: EVENING_OPEN, close: EVENING_CLOSE, start: EVENING_OPEN, end: EVENING_CLOSE, enabled: true }, closed: false },
  tuesday: { morning: { open: MORNING_OPEN, close: MORNING_CLOSE, start: MORNING_OPEN, end: MORNING_CLOSE, enabled: true }, evening: { open: EVENING_OPEN, close: EVENING_CLOSE, start: EVENING_OPEN, end: EVENING_CLOSE, enabled: true }, closed: false },
  wednesday: { morning: { open: MORNING_OPEN, close: MORNING_CLOSE, start: MORNING_OPEN, end: MORNING_CLOSE, enabled: true }, evening: { open: EVENING_OPEN, close: EVENING_CLOSE, start: EVENING_OPEN, end: EVENING_CLOSE, enabled: true }, closed: false },
  thursday: { morning: { open: MORNING_OPEN, close: MORNING_CLOSE, start: MORNING_OPEN, end: MORNING_CLOSE, enabled: true }, evening: { open: EVENING_OPEN, close: EVENING_CLOSE, start: EVENING_OPEN, end: EVENING_CLOSE, enabled: true }, closed: false },
  friday: { morning: { open: MORNING_OPEN, close: MORNING_CLOSE, start: MORNING_OPEN, end: MORNING_CLOSE, enabled: true }, evening: { open: EVENING_OPEN, close: EVENING_CLOSE, start: EVENING_OPEN, end: EVENING_CLOSE, enabled: true }, closed: false },
  saturday: { morning: { open: MORNING_OPEN, close: MORNING_CLOSE, start: MORNING_OPEN, end: MORNING_CLOSE, enabled: true }, evening: { open: EVENING_OPEN, close: EVENING_CLOSE, start: EVENING_OPEN, end: EVENING_CLOSE, enabled: true }, closed: false },
  sunday: { morning: { open: MORNING_OPEN, close: MORNING_CLOSE, start: MORNING_OPEN, end: MORNING_CLOSE, enabled: false }, evening: { open: EVENING_OPEN, close: EVENING_CLOSE, start: EVENING_OPEN, end: EVENING_CLOSE, enabled: false }, closed: true }
};

export function formatTime24to12(timeStr) {
  if (!timeStr) return '';
  const parts = String(timeStr).split(':');
  if (parts.length < 2) return timeStr;
  let h = parseInt(parts[0], 10);
  const m = parts[1];
  if (isNaN(h)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

export const OPENING_HOURS_SUMMARY = "Mon-Sat: 5:00 AM - 10:00 AM & 4:30 PM - 10:30 PM | Sunday: Closed";

export function getOpeningHoursSummary(weeklyHours) {
  try {
    if (!weeklyHours) {
      return "Mon-Sat: 5:00 AM - 10:00 AM & 4:30 PM - 10:30 PM | Sunday: Closed";
    }
    const today = getTodayOperatingHours(weeklyHours);
    if (today && !today.isClosed) {
      return `Morning: ${today.morningText} · Evening: ${today.eveningText} (Mon – Sat)`;
    }
    return "Mon-Sat: 5:00 AM - 10:00 AM & 4:30 PM - 10:30 PM | Sunday: Closed";
  } catch (e) {
    return "Mon-Sat: 5:00 AM - 10:00 AM & 4:30 PM - 10:30 PM | Sunday: Closed";
  }
}

export function getTodayOperatingHours(settingsOrHours) {
  let weekly = null;
  if (settingsOrHours && settingsOrHours.monday) {
    weekly = settingsOrHours;
  } else if (settingsOrHours?.weekly_hours) {
    weekly = settingsOrHours.weekly_hours;
  }
  if (!weekly) {
    weekly = DEFAULT_WEEKLY_HOURS;
  }

  // Determine current day of week in Indian Standard Time (Asia/Kolkata)
  const now = new Date();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  let dayKey = 'monday';
  try {
    const formatter = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long' });
    dayKey = formatter.format(now).toLowerCase();
  } catch {
    dayKey = dayNames[now.getDay()];
  }

  const daySched = weekly[dayKey] || { closed: dayKey === 'sunday' };
  const capitalizedDay = dayKey.charAt(0).toUpperCase() + dayKey.slice(1);

  if (daySched.closed || (dayKey === 'sunday' && daySched.closed !== false)) {
    return {
      isClosed: true,
      dayKey,
      dayName: capitalizedDay,
      statusText: 'CLOSED / HOLIDAY',
      morningText: 'Closed',
      eveningText: 'Closed',
      badgeText: `${capitalizedDay.toUpperCase()} — CLOSED / HOLIDAY`,
      summary: `${capitalizedDay}: Closed / Holiday`
    };
  }

  const mOpen = formatTime24to12(daySched.morning?.start || daySched.morning?.open || '06:00');
  const mClose = formatTime24to12(daySched.morning?.end || daySched.morning?.close || '11:00');
  const eOpen = formatTime24to12(daySched.evening?.start || daySched.evening?.open || '17:00');
  const eClose = formatTime24to12(daySched.evening?.end || daySched.evening?.close || '22:00');

  const morningSlot = daySched.morning?.enabled !== false ? `${mOpen} – ${mClose}` : 'Closed';
  const eveningSlot = daySched.evening?.enabled !== false ? `${eOpen} – ${eClose}` : 'Closed';

  let summary = '';
  if (morningSlot !== 'Closed' && eveningSlot !== 'Closed') {
    summary = `Morning: ${morningSlot} · Evening: ${eveningSlot}`;
  } else if (morningSlot !== 'Closed') {
    summary = `Morning: ${morningSlot}`;
  } else if (eveningSlot !== 'Closed') {
    summary = `Evening: ${eveningSlot}`;
  } else {
    summary = 'Closed';
  }

  return {
    isClosed: summary === 'Closed',
    dayKey,
    dayName: capitalizedDay,
    statusText: 'OPEN TODAY',
    morningText: morningSlot,
    eveningText: eveningSlot,
    badgeText: `Open today · ${summary}`,
    summary
  };
}

// Initial baseline seed state
const INITIAL_DATA = {
  profiles: [
    {
      id: 'admin-001',
      full_name: 'Fit Plus Admin',
      mobile: '+918078624048',
      username: 'fitplus',
      role: 'admin',
      is_active: true,
      created_at: new Date().toISOString()
    }
  ],
  plans: [
    {
      id: 'plan-1',
      name: '1 MONTH',
      original_amount: 1200,
      amount: 1000,
      discount_amount: 200,
      duration_months: 1,
      tag: 'Best for everyday athletes',
      description: 'Ideal for establishing routine with complete gym privileges for 30 days.',
      features: [...STANDARD_PLAN_BENEFITS],
      active: true,
      featured: false,
      display_order: 1
    },
    {
      id: 'plan-2',
      name: '3 MONTHS',
      original_amount: 3000,
      amount: 2500,
      discount_amount: 500,
      duration_months: 3,
      tag: 'MOST POPULAR',
      description: 'Our most popular quarterly commitment for real conditioning and lasting momentum.',
      features: [...STANDARD_PLAN_BENEFITS],
      active: true,
      featured: true,
      display_order: 2
    },
    {
      id: 'plan-3',
      name: '6 MONTHS',
      original_amount: 5500,
      amount: 4500,
      discount_amount: 1000,
      duration_months: 6,
      tag: 'BEST VALUE',
      description: 'Half-year dedicated transformation with comprehensive training access.',
      features: [...STANDARD_PLAN_BENEFITS],
      active: true,
      featured: false,
      display_order: 3
    },
    {
      id: 'plan-4',
      name: 'CUSTOM PLAN',
      original_amount: 0,
      amount: 0,
      discount_amount: 0,
      duration_months: 0,
      tag: 'TAILORED',
      description: 'Tailored specifically around your timeline, conditioning targets, and schedule.',
      features: [...STANDARD_PLAN_BENEFITS],
      active: true,
      featured: false,
      display_order: 4
    }
  ],
  memberships: [],
  attendance: [],
  invoices: [],
  payments: [],
  enquiries: [],
  milestones_celebrated: {},
  settings: {
    gym_name: GYM_NAME_FULL || '',
    owner_name: '',
    phone: GYM_PHONE || '',
    whatsapp: GYM_WHATSAPP || '',
    email: GYM_EMAIL || '',
    address: GYM_ADDRESS || '',
    opening_hours: '',

    sunday_status: 'closed',
    currency: '₹',
    reminder_days_threshold: 7,
    pending_payment_reminder_days: 5,
    member_announcement: DEFAULT_MEMBER_ANNOUNCEMENT,
    announcement_active: true,
    weekly_hours: { ...DEFAULT_WEEKLY_HOURS },
    homepage_splash: {
      enabled: false,
      image_url: '',
      headline: DEFAULT_HOMEPAGE_SPLASH_HEADLINE,
      subtitle: DEFAULT_HOMEPAGE_SPLASH_SUBTITLE,
      duration_seconds: 7,
      button_text: 'Explore Memberships',
      button_url: '#memberships'
    },
    member_splash: {
      enabled: false,
      image_url: '',
      headline: DEFAULT_MEMBER_SPLASH_HEADLINE,
      subtitle: DEFAULT_MEMBER_SPLASH_SUBTITLE,
      duration_seconds: 7,
      button_text: 'View Journey',
      button_url: '#journey'
    },
    membershipPauseEnabled: false,
    dailyAttendanceCode: null
  },
  homepage_sections: [],
  notifications: [],
  member_splashes: [],
  pause_requests: [],
  invoice_counter: 1
};

// Global reactive subscribers
const storageSubscribers = new Set();

function notifyStorageSubscribers() {
  storageSubscribers.forEach((fn) => {
    try {
      fn();
    } catch (err) {
      console.error('Storage subscriber error', err);
    }
  });
}

// In-Memory Shared Cache (NO localStorage for persistent business records)
function getLocalData() {
  if (!globalThis.__fitplus_mem_data) {
    globalThis.__fitplus_mem_data = JSON.parse(JSON.stringify(INITIAL_DATA));
  }
  return globalThis.__fitplus_mem_data;
}

function saveLocalData(data) {
  globalThis.__fitplus_mem_data = data;
  notifyStorageSubscribers();
}

// Generates a unique secure token for public invoice links
function generateSecureToken() {
  return 'inv_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

export function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export function makeSyncPromise(syncData, apiPromise) {
  const promise = (apiPromise || Promise.resolve()).then((res) => {
    return (res && typeof res === 'object') ? res : syncData;
  });
  if (syncData && typeof syncData === 'object') {
    Object.assign(promise, syncData);
  }
  return promise;
}

const isBrowser = typeof window !== 'undefined';

// ── Authenticated API access ────────────────────────────────────────────────
// Every request carries the signed session token of the portal being used
// (owner console → admin token, member portal → member token).
const MEMBER_SESSION_KEYS = ['fitplus_member_session'];
const ADMIN_SESSION_KEYS = ['fitplus_admin_session'];

function readStoredSession(keys) {
  if (!isBrowser) return null;
  for (const key of keys) {
    try {
      const raw = sessionStorage.getItem(key) || localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      /* ignore malformed storage */
    }
  }
  return null;
}

function isAdminContext() {
  return isBrowser && window.location.pathname.toLowerCase().includes('admin');
}

const MEMBER_PORTAL_ENDPOINTS = ['/api/checkin', '/api/member/', '/api/admin/pause-requests', '/api/admin/notifications'];

function getSessionForRequest(url) {
  const admin = readStoredSession(ADMIN_SESSION_KEYS);
  const member = readStoredSession(MEMBER_SESSION_KEYS);
  const validAdmin = admin?.role === 'admin' && admin.token ? admin : null;
  const validMember = member?.role === 'member' && member.token ? member : null;
  if (isAdminContext()) return validAdmin || validMember;
  const isMemberEndpoint = MEMBER_PORTAL_ENDPOINTS.some((p) => String(url).startsWith(p));
  return isMemberEndpoint ? (validMember || validAdmin) : (validAdmin || validMember);
}

export function hasAdminSession() {
  return Boolean(readStoredSession(ADMIN_SESSION_KEYS)?.token);
}

let sessionExpiryHandled = false;
function handleExpiredSession(session) {
  if (!isBrowser || sessionExpiryHandled || !session) return;
  sessionExpiryHandled = true;
  const keys = session.role === 'admin' ? ADMIN_SESSION_KEYS : MEMBER_SESSION_KEYS;
  keys.concat(['fitplus_auth_session']).forEach((k) => {
    try { sessionStorage.removeItem(k); localStorage.removeItem(k); } catch { /* noop */ }
  });
  window.location.replace(session.role === 'admin' ? '/admin' : '/login');
}

export async function apiFetch(url, options = {}) {
  const session = getSessionForRequest(url);
  const headers = { ...(options.headers || {}) };
  if (session?.token) {
    headers['Authorization'] = `Bearer ${session.token}`;
  }
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401 && session) {
    handleExpiredSession(session);
  }
  return res;
}

export const GymStore = {
  // Reactive subscription
  subscribe(callback) {
    storageSubscribers.add(callback);
    return () => {
      storageSubscribers.delete(callback);
    };
  },

  notifySubscribers() {
    notifyStorageSubscribers();
  },

  // Backend initialization.
  // Public visitors and members only load public data (settings, plans, homepage).
  // The full gym database is loaded only inside the owner console with a valid admin token.
  init() {
    if (!isBrowser || typeof fetch === 'undefined') return Promise.resolve(getLocalData());
    const wantAdmin = isAdminContext() && hasAdminSession();
    const key = wantAdmin ? 'admin' : 'public';
    if (this._initPromise && this._initKey === key) return this._initPromise;
    this._initKey = key;
    this._initPromise = (wantAdmin ? this._loadAdminData() : this._loadPublicData())
      .catch((err) => {
        console.warn('GymStore init error:', err);
        return getLocalData();
      })
      .finally(() => {
        // allow a later refresh (e.g. after login / navigation)
        setTimeout(() => { this._initPromise = null; }, 0);
      });
    return this._initPromise;
  },

  async _loadPublicData() {
    await this.fetchSettings().catch(() => null);
    const [plansRes, sectionsRes] = await Promise.all([
      apiFetch('/api/admin/plans').catch(() => null),
      apiFetch('/api/admin/homepage-sections').catch(() => null)
    ]);
    const data = getLocalData();
    if (plansRes && plansRes.ok) {
      const json = await plansRes.json().catch(() => ({}));
      if (Array.isArray(json.plans) && json.plans.length > 0) data.plans = json.plans;
    }
    if (sectionsRes && sectionsRes.ok) {
      const json = await sectionsRes.json().catch(() => ({}));
      if (Array.isArray(json.sections)) data.homepage_sections = json.sections;
    }
    data.__publicLoaded = true;
    notifyStorageSubscribers();
    return data;
  },

  async _loadAdminData() {
    const res = await apiFetch('/api/admin/members');
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const data = getLocalData();
        data.profiles = json.data.profiles || [];
        data.memberships = json.data.memberships || [];
        data.invoices = json.data.invoices || [];
        data.payments = json.data.payments || [];
        data.attendance = json.data.attendance || [];
        if (json.data.plans && json.data.plans.length > 0) {
          data.plans = json.data.plans;
        }
        if (json.data.settings) {
          data.settings = { ...data.settings, ...json.data.settings };
        }
        if (json.data.homepage_sections) {
          data.homepage_sections = json.data.homepage_sections;
        }
        data.notifications = json.data.notifications || [];
        data.member_splashes = json.data.splashes || [];
        data.enquiries = json.data.enquiries || [];
        data.pause_requests = json.data.pause_requests || [];
        data.__adminLoaded = true;
        notifyStorageSubscribers();
        return data;
      }
    }
    return getLocalData();
  },

  isAdminDataLoaded() {
    return Boolean(getLocalData().__adminLoaded);
  },

  // Fetch real-time member data from the backend for Member Dashboard
  async fetchMemberData(userId) {
    if (!isBrowser || typeof fetch === 'undefined' || !userId) return null;
    try {
      const res = await apiFetch(`/api/member/data?userId=${encodeURIComponent(userId)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const data = getLocalData();
          const { profile, memberships, invoices, payments, attendance, notifications, activeSplash, settings } = json.data;
          
          if (profile) {
            const idx = data.profiles.findIndex(p => p.id === profile.id);
            if (idx >= 0) data.profiles[idx] = profile;
            else data.profiles.push(profile);
          }
          if (memberships) {
            memberships.forEach(m => {
              const idx = data.memberships.findIndex(x => x.id === m.id);
              if (idx >= 0) data.memberships[idx] = m;
              else data.memberships.push(m);
            });
          }
          if (invoices) {
            invoices.forEach(i => {
              const idx = data.invoices.findIndex(x => x.id === i.id);
              if (idx >= 0) data.invoices[idx] = i;
              else data.invoices.push(i);
            });
          }
          if (payments) {
            payments.forEach(p => {
              const idx = data.payments.findIndex(x => x.id === p.id);
              if (idx >= 0) data.payments[idx] = p;
              else data.payments.push(p);
            });
          }
          if (attendance) {
            attendance.forEach(a => {
              const idx = data.attendance.findIndex(x => x.id === a.id);
              if (idx >= 0) data.attendance[idx] = a;
              else data.attendance.push(a);
            });
          }
          if (notifications) {
            data.notifications = notifications;
          }
          if (activeSplash) {
            const idx = data.member_splashes.findIndex(s => s.id === activeSplash.id);
            if (idx >= 0) data.member_splashes[idx] = activeSplash;
            else data.member_splashes.unshift(activeSplash);
          }
          if (settings) {
            data.settings = { ...data.settings, ...settings };
          }
          if (json.data.pauseRequests) {
            data.pause_requests = json.data.pauseRequests;
          }
          notifyStorageSubscribers();
          return json.data;
        }
      }
    } catch (err) {
      console.warn('Error fetching member data from API:', err);
    }
    return null;
  },

  // Cross-device invoice fetcher
  async fetchInvoiceById(idOrToken) {
    const data = getLocalData();
    const existing = data.invoices.find(i => i.id === idOrToken || i.secure_token === idOrToken || i.invoice_number === idOrToken);

    if (isBrowser && typeof fetch !== 'undefined' && idOrToken) {
      try {
        const res = await apiFetch(`/api/invoices?id=${encodeURIComponent(idOrToken)}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.invoice) {
            const fetched = json.invoice;
            const idx = data.invoices.findIndex(i => i.id === fetched.id);
            if (idx >= 0) data.invoices[idx] = fetched;
            else data.invoices.push(fetched);
            if (json.settings) {
              data.settings = { ...data.settings, ...json.settings };
            }
            if (fetched.member) {
              const pIdx = data.profiles.findIndex(p => p.id === fetched.member.id);
              if (pIdx >= 0) data.profiles[pIdx] = fetched.member;
              else data.profiles.push(fetched.member);
            }
            notifyStorageSubscribers();
            return fetched;
          }
        }
      } catch (err) {
        console.warn('API invoice fetch error:', err);
      }
    }
    return existing || null;
  },

  getLocalData() {
    return getLocalData();
  },

  // 1. Settings
  // Fetches gym settings via the API route (Firebase Firestore backend)
  async fetchSettings() {
    if (isBrowser && typeof fetch !== 'undefined') {
      try {
        const res = await apiFetch('/api/admin/settings');
        if (res.ok) {
          const json = await res.json().catch(() => ({}));
          if (json.success && json.settings) {
            const s = json.settings;
            const formatted = {
              ...s,
              phone: s.gym_phone || s.phone || '',
              gym_phone: s.gym_phone || s.phone || '',
              whatsapp: s.gym_whatsapp || s.whatsapp || '',
              gym_whatsapp: s.gym_whatsapp || s.whatsapp || '',
              email: s.gym_email || s.email || '',
              gym_email: s.gym_email || s.email || '',
              address: s.gym_address || s.address || '',
              gym_address: s.gym_address || s.address || '',
              tagline: s.gym_tagline || s.tagline || '',
              gym_tagline: s.gym_tagline || s.tagline || ''
            };
            const cur = getLocalData();
            cur.settings = { ...cur.settings, ...formatted };
            globalThis.__fitplus_mem_data = cur;
            return cur.settings;
          }
        }
      } catch (e) {
        console.warn('Settings fetch skipped:', e);
      }
    }
    return getLocalData().settings;
  },

  getSettings() {
    return getLocalData().settings;
  },

  // Settings are written to the backend first, then local state is updated.
  // This prevents stale data in other browsers/devices after admin changes.
  async updateSettings(newSettings) {
    if (isBrowser && typeof fetch !== 'undefined') {
      const currentData = getLocalData();
      const mergedSettings = { ...currentData.settings, ...newSettings };
      try {
        const res = await apiFetch('/api/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(mergedSettings)
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to update settings in database.');
        }
        // Only update local state AFTER confirmed backend write
        const data = getLocalData();
        const returnedSettings = json.settings || newSettings;
        const finalEmail = returnedSettings.email !== undefined ? returnedSettings.email : (returnedSettings.gym_email || '');
        const finalPhone = returnedSettings.phone !== undefined ? returnedSettings.phone : (returnedSettings.gym_phone || '');
        const finalWhatsapp = returnedSettings.whatsapp !== undefined ? returnedSettings.whatsapp : (returnedSettings.gym_whatsapp || '');
        const finalAddress = returnedSettings.address !== undefined ? returnedSettings.address : (returnedSettings.gym_address || '');
        data.settings = {
          ...data.settings,
          ...returnedSettings,
          email: finalEmail,
          gym_email: finalEmail,
          phone: finalPhone,
          gym_phone: finalPhone,
          whatsapp: finalWhatsapp,
          gym_whatsapp: finalWhatsapp,
          address: finalAddress,
          gym_address: finalAddress
        };
        saveLocalData(data);
        return data.settings;
      } catch (err) {
        throw err;
      }
    } else {
      // Offline/SSR fallback only
      const data = getLocalData();
      data.settings = { ...data.settings, ...newSettings };
      saveLocalData(data);
      return data.settings;
    }
  },

  // 2. Plans
  getPlans() {
    const plans = getLocalData().plans.filter(p => p.active !== false);
    return plans.sort((a, b) => {
      const ordA = a.display_order ?? 99;
      const ordB = b.display_order ?? 99;
      if (ordA !== ordB) return ordA - ordB;
      return Number(a.amount || 0) - Number(b.amount || 0);
    });
  },

  getAllPlans() {
    const plans = [...getLocalData().plans];
    return plans.sort((a, b) => {
      const ordA = a.display_order ?? 99;
      const ordB = b.display_order ?? 99;
      if (ordA !== ordB) return ordA - ordB;
      return Number(a.amount || 0) - Number(b.amount || 0);
    });
  },

  updatePlan(id, updates) {
    const data = getLocalData();
    data.plans = data.plans.map(p => {
      if (p.id === id) {
        return {
          ...p,
          ...updates,
          features: updates.features ? updates.features.filter(f => !f.toLowerCase().includes('locker')) : p.features
        };
      }
      return p;
    });
    saveLocalData(data);

    const updatedPlan = data.plans.find(p => p.id === id);
    let apiPromise = Promise.resolve(updatedPlan);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/plans', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...updates })
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to update plan in database.');
        }
        return json.plan || updatedPlan;
      });
    }

    return makeSyncPromise({ ...updatedPlan, plans: data.plans }, apiPromise);
  },

  addPlan(plan) {
    const data = getLocalData();
    const cleanFeatures = (plan.features || STANDARD_PLAN_BENEFITS).filter(f => !f.toLowerCase().includes('locker'));
    const newPlan = {
      id: plan.id || generateUUID(),
      name: (plan.name || 'NEW PLAN').trim().toUpperCase(),
      original_amount: Number(plan.original_amount || plan.amount || 0),
      amount: Number(plan.amount || 0),
      discount_amount: Number(plan.discount_amount || 0),
      duration_months: Number(plan.duration_months || 1),
      tag: (plan.tag || 'Best for everyday athletes').trim(),
      description: (plan.description || 'Full training floor privileges.').trim(),
      features: cleanFeatures.length > 0 ? cleanFeatures : [...STANDARD_PLAN_BENEFITS],
      active: plan.active !== false,
      featured: Boolean(plan.featured),
      display_order: Number(plan.display_order) || 1
    };
    data.plans.push(newPlan);
    saveLocalData(data);

    let apiPromise = Promise.resolve(newPlan);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPlan)
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to create plan in database.');
        }
        if (json.plan) {
          const curData = getLocalData();
          const pIdx = curData.plans.findIndex(p => p.id === newPlan.id);
          if (pIdx >= 0) curData.plans[pIdx] = json.plan;
          saveLocalData(curData);
          return json.plan;
        }
        return newPlan;
      });
    }

    return makeSyncPromise(newPlan, apiPromise);
  },

  deletePlan(id) {
    const data = getLocalData();
    data.plans = data.plans.filter(p => p.id !== id);
    saveLocalData(data);

    let apiPromise = Promise.resolve({ success: true, plans: data.plans });
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/plans', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to delete plan from database.');
        }
        return { success: true, plans: data.plans };
      });
    }

    return makeSyncPromise({ success: true, plans: data.plans }, apiPromise);
  },

  // 3. Homepage Custom Sections
  getHomepageSections() {
    const sections = getLocalData().homepage_sections || [];
    return sections.filter(s => s.is_active !== false).sort((a, b) => (a.display_order ?? 2) - (b.display_order ?? 2));
  },

  getAllHomepageSections() {
    const sections = getLocalData().homepage_sections || [];
    return [...sections].sort((a, b) => (a.display_order ?? 2) - (b.display_order ?? 2));
  },

  addHomepageSection(sec) {
    const data = getLocalData();
    if (!data.homepage_sections) data.homepage_sections = [];
    const newSec = { id: sec.id || generateUUID(), ...sec };
    data.homepage_sections.push(newSec);
    saveLocalData(data);

    let apiPromise = Promise.resolve(newSec);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/homepage-sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSec)
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to create section in database.');
        }
        if (json.section) {
          const curData = getLocalData();
          const sIdx = curData.homepage_sections.findIndex(s => s.id === newSec.id);
          if (sIdx >= 0) curData.homepage_sections[sIdx] = json.section;
          saveLocalData(curData);
          return json.section;
        }
        return newSec;
      });
    }

    return makeSyncPromise(newSec, apiPromise);
  },

  updateHomepageSection(id, updates) {
    const data = getLocalData();
    data.homepage_sections = (data.homepage_sections || []).map(s => s.id === id ? { ...s, ...updates } : s);
    saveLocalData(data);

    let apiPromise = Promise.resolve(data.homepage_sections);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/homepage-sections', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...updates })
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to update section in database.');
        }
        return data.homepage_sections;
      });
    }

    return makeSyncPromise({ sections: data.homepage_sections }, apiPromise);
  },

  deleteHomepageSection(id) {
    const data = getLocalData();
    data.homepage_sections = (data.homepage_sections || []).filter(s => s.id !== id);
    saveLocalData(data);

    let apiPromise = Promise.resolve(data.homepage_sections);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/homepage-sections', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to delete section from database.');
        }
        return data.homepage_sections;
      });
    }

    return makeSyncPromise({ sections: data.homepage_sections }, apiPromise);
  },

  // 4. Dynamic Operating Hours Helpers
  getTodayOperatingHours() {
    const settings = this.getSettings();
    return getTodayOperatingHours(settings);
  },

  getOpeningHoursSummary(weeklyHours) {
    try {
      if (weeklyHours) {
        return getOpeningHoursSummary(weeklyHours);
      }
      const settings = this.getSettings();
      const today = this.getTodayOperatingHours();
      if (today && !today.isClosed) {
        return `Morning: ${today.morningText} · Evening: ${today.eveningText} (Mon – Sat)`;
      }
      return settings?.opening_hours || "Mon-Sat: 5:00 AM - 10:00 AM & 4:30 PM - 10:30 PM | Sunday: Closed";
    } catch (e) {
      return "Mon-Sat: 5:00 AM - 10:00 AM & 4:30 PM - 10:30 PM | Sunday: Closed";
    }
  },

  // 3. Enquiries (Public Website)
  async addEnquiry({ name, mobile, plan_name, notes }) {
    const data = getLocalData();
    const enquiry = {
      id: generateUUID(),
      name: name.trim(),
      mobile: normalizePhone(mobile),
      plan_name,
      notes: notes || '',
      status: 'new', // 'new', 'contacted', 'converted', 'rejected'
      created_at: new Date().toISOString()
    };
    data.enquiries.unshift(enquiry);
    saveLocalData(data);

    if (isBrowser && typeof fetch !== 'undefined') {
      try {
        await apiFetch('/api/admin/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: enquiry.name,
            full_name: enquiry.name,
            mobile: enquiry.mobile,
            planName: enquiry.plan_name,
            plan_name: enquiry.plan_name,
            notes: enquiry.notes
          })
        });
      } catch (e) {
        console.warn('Enquiry API sync skipped', e);
      }
    }
    notifyStorageSubscribers();
    return enquiry;
  },

  getEnquiries() {
    return getLocalData().enquiries || [];
  },

  async fetchEnquiries() {
    if (!isBrowser || typeof fetch === 'undefined') return this.getEnquiries();
    try {
      const res = await apiFetch('/api/admin/enquiries');
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.enquiries) {
          const data = getLocalData();
          data.enquiries = json.enquiries;
          saveLocalData(data);
          notifyStorageSubscribers();
          return json.enquiries;
        }
      }
    } catch (e) {
      console.warn('Fetch enquiries error:', e);
    }
    return this.getEnquiries();
  },

  updateEnquiryStatus(id, status) {
    const data = getLocalData();
    data.enquiries = (data.enquiries || []).map(e => e.id === id ? { ...e, status } : e);
    saveLocalData(data);
    notifyStorageSubscribers();

    if (isBrowser && typeof fetch !== 'undefined') {
      apiFetch('/api/admin/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update', id, status })
      }).catch(e => console.warn('Update enquiry API error:', e));
    }
    return data.enquiries;
  },

  // 4. Member Management (Admin only)
  findMemberByIdentifier(identifier) {
    const data = getLocalData();
    const clean = String(identifier).trim().toLowerCase();
    const cleanPhone = normalizePhone(identifier);

    return data.profiles.find(p => 
      p.role === 'member' && (
        p.username.toLowerCase() === clean ||
        p.mobile === cleanPhone ||
        p.mobile.replace(/\D/g, '') === clean.replace(/\D/g, '')
      )
    );
  },

  findProfileById(id) {
    const data = getLocalData();
    return data.profiles.find(p => p.id === id);
  },

  getUserByUsername(username) {
    const data = getLocalData();
    const clean = String(username || '').trim().toLowerCase();
    return (data.profiles || []).find(p => p.username?.toLowerCase() === clean) || null;
  },

  findAdmin(identifier) {
    const data = getLocalData();
    const clean = String(identifier || '').trim().toLowerCase();
    return data.profiles.find(p => 
      p.role === 'admin' &&
      (p.username?.toLowerCase() === clean || p.mobile === clean)
    );
  },

  getMembers() {
    const data = getLocalData();
    return data.profiles.filter(p => p.role === 'member');
  },

  getMemberships() {
    return getLocalData().memberships;
  },

  getUserMemberships(userId) {
    const data = getLocalData();
    return data.memberships
      .filter(m => m.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  getCurrentMembershipForUser(userId) {
    const mems = this.getUserMemberships(userId);
    if (mems.length) {
      const activeOne = mems.find(m => m.status === 'active' || m.status === 'paused' || m.membershipStatus === 'paused');
      return activeOne || mems[0];
    }
    // Fallback: Synthesize membership from member profile if available
    const profile = getLocalData().profiles.find(p => p.id === userId);
    if (profile && (profile.expiryDate || profile.end_date)) {
      const dur = Number(profile.planDuration || profile.duration_months || 1);
      const pLabel = profile.planLabel || profile.plan_name || `${dur} Month Plan`;
      return {
        id: `mem-${profile.id}`,
        user_id: profile.id,
        plan_name: pLabel,
        plan_name_snapshot: pLabel,
        planLabel: pLabel,
        planType: profile.planType || 'standard',
        planDuration: dur,
        duration_months: dur,
        start_date: profile.startDate || profile.start_date || toISODateString(new Date()),
        end_date: profile.expiryDate || profile.end_date,
        startDate: profile.startDate || profile.start_date || toISODateString(new Date()),
        expiryDate: profile.expiryDate || profile.end_date,
        status: profile.membershipStatus || 'active',
        membershipStatus: profile.membershipStatus || 'active'
      };
    }
    return null;
  },

  // ── Single source of truth for a member's membership state ──────────────
  // status: 'active' | 'expiring_soon' | 'expired' | 'paused' | 'none'
  // A membership with 0 days remaining counts as EXPIRED.
  getMemberStatus(memberId) {
    const threshold = Number(getLocalData().settings?.reminder_days_threshold) || 7;
    const mem = this.getCurrentMembershipForUser(memberId);
    if (!mem) return { mem: null, days: 0, status: 'none', threshold };
    const isPaused = mem.status === 'paused' || mem.membershipStatus === 'paused';
    const days = getDaysRemaining(mem.end_date || mem.expiryDate);
    let status = 'active';
    if (isPaused) status = 'paused';
    else if (days <= 0) status = 'expired';
    else if (days <= threshold) status = 'expiring_soon';
    return { mem, days, status, threshold };
  },

  // Filters shared by the dashboard cards and the Members page
  memberMatchesFilter(memberId, filter = 'ALL') {
    const f = String(filter || 'ALL');
    if (f === 'ALL') return true;
    const { mem, days, status } = this.getMemberStatus(memberId);
    switch (f) {
      case 'ACTIVE': return status === 'active' || status === 'paused';
      case 'EXPIRING': return status === 'expiring_soon';
      case 'EXPIRED':
      case 'expired': return status === 'expired';
      case 'exp3': return status === 'expiring_soon' && days >= 1 && days <= 3;
      case 'PENDING': return Number(mem?.balance_amount || 0) > 0;
      case 'PAUSED': return status === 'paused';
      default: return true;
    }
  },

  // Renewal price for reminders: always the current price saved in Plans CMS
  getRenewalQuote(mem) {
    const fallbackName = mem ? (mem.plan_name_snapshot || mem.planLabel || mem.plan_name || 'Membership') : 'Membership';
    const fallbackAmount = Number(mem?.final_amount ?? mem?.amount_snapshot ?? mem?.amount ?? 0) || 0;
    if (!mem) return { planName: fallbackName, amount: fallbackAmount, fromCms: false };
    const dur = Number(mem.duration_months || mem.planDuration || 0);
    const plans = this.getPlans().filter(p => !String(p.name || '').toUpperCase().includes('CUSTOM') && Number(p.amount) > 0);
    const memName = String(mem.plan_name_snapshot || mem.plan_name || mem.planLabel || '').trim().toUpperCase();
    const byName = memName ? plans.find(p => String(p.name || '').trim().toUpperCase() === memName) : null;
    const byDuration = dur > 0 ? plans.find(p => Number(p.duration_months) === dur) : null;
    const plan = byName || byDuration;
    if (plan) return { planName: plan.name, amount: Number(plan.amount) || 0, fromCms: true };
    return { planName: fallbackName, amount: fallbackAmount, fromCms: false };
  },

  // "Already messaged" tracking for renewal / expiry reminders.
  // Only valid for the current expiry date (resets automatically after renewal).
  getReminderInfo(memberOrId) {
    const member = typeof memberOrId === 'string'
      ? getLocalData().profiles.find(p => p.id === memberOrId)
      : memberOrId;
    if (!member || !member.last_reminder_at) return { messaged: false, at: null };
    const mem = this.getCurrentMembershipForUser(member.id);
    const currentEnd = String(mem?.end_date || '').slice(0, 10);
    const sentFor = String(member.last_reminder_end_date || '').slice(0, 10);
    if (sentFor && currentEnd && sentFor !== currentEnd) return { messaged: false, at: null };
    return { messaged: true, at: member.last_reminder_at, type: member.last_reminder_type || 'renewal' };
  },

  markMemberMessaged(memberId, type = 'renewal') {
    if (!memberId) return Promise.resolve(null);
    const data = getLocalData();
    const mem = this.getCurrentMembershipForUser(memberId);
    const endDate = String(mem?.end_date || '').slice(0, 10) || null;
    const now = new Date().toISOString();
    const profile = data.profiles.find(p => p.id === memberId);
    if (profile) {
      profile.last_reminder_at = now;
      profile.last_reminder_end_date = endDate;
      profile.last_reminder_type = type;
      saveLocalData(data);
    }
    if (!isBrowser || typeof fetch === 'undefined') return Promise.resolve(null);
    return apiFetch('/api/admin/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: memberId, action: 'mark_messaged', endDate, type })
    }).catch((err) => console.warn('markMemberMessaged sync error:', err));
  },

  getUserInvoices(userId) {
    const data = getLocalData();
    return data.invoices
      .filter(i => i.user_id === userId)
      .sort((a, b) => new Date(b.generated_at) - new Date(a.generated_at));
  },

  getUserPayments(userId) {
    const data = getLocalData();
    return data.payments
      .filter(p => p.user_id === userId)
      .sort((a, b) => new Date(b.created_at || b.paid_at) - new Date(a.created_at || a.paid_at));
  },

  getAllMembershipsWithDetails() {
    const data = getLocalData();
    return data.memberships.map(mem => {
      const profile = data.profiles.find(p => p.id === mem.user_id);
      return {
        ...mem,
        member_name: profile?.full_name || 'Unknown Member',
        member_username: profile?.username || 'unknown',
        member_mobile: profile?.mobile || '—'
      };
    }).sort((a, b) => new Date(b.created_at || b.start_date) - new Date(a.created_at || a.start_date));
  },

  getAllInvoices() {
    const data = getLocalData();
    return data.invoices.sort((a, b) => new Date(b.generated_at) - new Date(a.generated_at));
  },

  getAllInvoicesWithDetails() {
    const data = getLocalData();
    return data.invoices.map(inv => {
      const profile = data.profiles.find(p => p.id === inv.user_id);
      return {
        ...inv,
        member_name: profile?.full_name || 'Unknown Member',
        member_username: profile?.username || 'unknown',
        member_mobile: profile?.mobile || '—'
      };
    }).sort((a, b) => new Date(b.generated_at) - new Date(a.generated_at));
  },

  getInvoiceById(idOrToken) {
    const data = getLocalData();
    return data.invoices.find(i => i.id === idOrToken || i.secure_token === idOrToken || i.invoice_number === idOrToken);
  },

  getUserAttendance(userId) {
    const data = getLocalData();
    return data.attendance
      .filter(a => a.user_id === userId)
      .sort((a, b) => new Date(b.check_in_date) - new Date(a.check_in_date));
  },

  getAllAttendance() {
    const data = getLocalData();
    return data.attendance.sort((a, b) => new Date(b.check_in_time) - new Date(a.check_in_time));
  },

  getAllAttendanceWithDetails() {
    const data = getLocalData();
    return data.attendance.map(att => {
      const profile = data.profiles.find(p => p.id === att.user_id);
      return {
        ...att,
        member_name: profile?.full_name || 'Unknown Member',
        member_username: profile?.username || 'unknown'
      };
    }).sort((a, b) => new Date(b.check_in_time || b.created_at) - new Date(a.check_in_time || a.created_at));
  },

  getCelebratedMilestones(userId) {
    const data = getLocalData();
    return (data.milestones_celebrated && data.milestones_celebrated[userId]) || [];
  },

  recordMilestoneCelebrated(userId, milestoneKey) {
    const data = getLocalData();
    if (!data.milestones_celebrated) data.milestones_celebrated = {};
    if (!data.milestones_celebrated[userId]) data.milestones_celebrated[userId] = [];
    if (!data.milestones_celebrated[userId].includes(milestoneKey)) {
      data.milestones_celebrated[userId].push(milestoneKey);
      saveLocalData(data);
    }
  },

  getPendingPayments() {
    const data = getLocalData();
    const members = data.profiles.filter(p => p.role === 'member');
    const pendingList = [];

    members.forEach(member => {
      const activeMem = this.getCurrentMembershipForUser(member.id);
      if (activeMem && Number(activeMem.balance_amount || 0) > 0) {
        const inv = data.invoices.find(i => i.membership_id === activeMem.id) || null;
        const payments = data.payments.filter(p => p.membership_id === activeMem.id);
        const lastPayment = payments.length > 0 ? payments[payments.length - 1] : null;

        pendingList.push({
          member,
          membership: activeMem,
          invoice: inv,
          payments,
          lastPayment
        });
      }
    });

    return pendingList;
  },

  addMember({
    fullName,
    full_name,
    name,
    email = '',
    mobile,
    phone,
    username,
    password,
    planName,
    planLabel,
    planType,
    planDuration,
    originalAmount,
    discountAmount = 0,
    durationMonths,
    startDate,
    expiryDate,
    paymentStatus = 'paid',
    paidAmount = null,
    paymentMethod = 'UPI',
    reference = '',
    notes = '',
    avatarUrl = null,
    avatar_url = null,
    pausedOn = null,
    pauseDurationDays = null,
    autoResumeDate = null,
    originalExpiryDate = null
  }) {
    const data = getLocalData();
    const resolvedFullName = (fullName || full_name || name || '').trim();
    if (!resolvedFullName) {
      throw new Error('Full name is required.');
    }

    // Validations
    const cleanPhone = normalizePhone(mobile || phone);
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
      throw new Error('Valid 10-digit mobile number is required.');
    }
    const phoneDigits = cleanPhone.replace(/\D/g, '').slice(-10);
    const cleanUser = normalizeUsername(username) || `m${phoneDigits}`;

    const duration = Math.max(1, parseInt(planDuration || durationMonths, 10) || 1);
    const isCustom = (planType === 'custom') || (planName && String(planName).toUpperCase().includes('CUSTOM'));
    const resolvedPlanType = isCustom ? 'custom' : (planType || 'standard');
    const resolvedPlanLabel = planLabel || (isCustom ? `${duration} Month Plan` : (planName || `${duration} Month Plan`));

    if (!resolvedPlanType) {
      throw new Error('Plan type is required.');
    }
    if (!duration) {
      throw new Error('Plan duration is required.');
    }

    // Idempotent retry logic: if member already exists, update instead of throwing
    let userId = null;
    let existingIndex = data.profiles.findIndex(p => p.mobile === cleanPhone);
    if (existingIndex >= 0) {
      userId = data.profiles[existingIndex].id;
    } else {
      userId = generateUUID();
    }

    const orig = Number(originalAmount) || 0;
    const disc = Number(discountAmount) || 0;
    if (disc < 0) throw new Error('Discount amount cannot be negative.');
    if (orig < 0) throw new Error('Original amount cannot be negative.');
    if (disc > orig) throw new Error('Discount cannot exceed the original plan price.');

    const computedFinal = Math.max(0, orig - disc);

    let actualPaid = 0;
    if (paymentStatus === 'paid') {
      actualPaid = computedFinal;
    } else if (paymentStatus === 'pending') {
      actualPaid = 0;
    } else {
      actualPaid = Number(paidAmount) || 0;
    }

    if (actualPaid < 0) throw new Error('Paid amount cannot be negative.');
    if (actualPaid > computedFinal) throw new Error('Paid amount cannot exceed the agreed final price.');

    const actualBalance = computedFinal - actualPaid;

    let finalPaymentStatus = 'paid';
    if (actualBalance <= 0 && computedFinal > 0) {
      finalPaymentStatus = 'paid';
    } else if (actualPaid > 0) {
      finalPaymentStatus = 'partially_paid';
    } else {
      finalPaymentStatus = 'pending';
    }

    // Exact dates calculation
    const rawStart = startDate || new Date();
    const start = parseLocalDate(rawStart);
    const end = new Date(start);
    end.setMonth(end.getMonth() + parseInt(duration, 10));
    const startIso = toISODateString(start);
    const endIso = toISODateString(end);
    const daysTotal = Math.round(duration * 30.44);

    const finalAvatar = avatarUrl || avatar_url || null;
    const newProfile = {
      id: userId,
      full_name: resolvedFullName,
      name: resolvedFullName,
      mobile: cleanPhone,
      phone: cleanPhone,
      username: cleanUser,
      password: password || '',
      role: 'member',
      is_active: true,
      avatar_url: finalAvatar,
      planType: resolvedPlanType,
      planDuration: duration,
      planLabel: resolvedPlanLabel,
      startDate: startIso,
      expiryDate: endIso,
      start_date: startIso,
      end_date: endIso,
      daysTotal: daysTotal,
      membershipStatus: 'active',
      pausedOn: null,
      pauseDurationDays: null,
      autoResumeDate: null,
      originalExpiryDate: null,
      journey_start_date: startIso,
      created_at: existingIndex >= 0 ? data.profiles[existingIndex].created_at : new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      data.profiles[existingIndex] = { ...data.profiles[existingIndex], ...newProfile };
    } else {
      data.profiles.push(newProfile);
    }

    // Membership creation
    const membershipId = generateUUID();
    const membership = {
      id: membershipId,
      user_id: userId,
      plan_name_snapshot: resolvedPlanLabel,
      plan_name: resolvedPlanLabel,
      planLabel: resolvedPlanLabel,
      planType: resolvedPlanType,
      planDuration: duration,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date: startIso,
      end_date: endIso,
      startDate: startIso,
      expiryDate: endIso,
      daysTotal: daysTotal,
      payment_status: finalPaymentStatus,
      status: 'active',
      membershipStatus: 'active',
      notes: (notes || '').trim(),
      pausedOn: null,
      pauseDurationDays: null,
      autoResumeDate: null,
      originalExpiryDate: null,
      created_at: new Date().toISOString()
    };
    data.memberships.push(membership);

    // Invoice
    const invoiceNumber = generateInvoiceNumber(data.invoice_counter++);
    const invoiceId = generateUUID();
    const secureToken = generateSecureToken();

    const invoice = {
      id: invoiceId,
      secure_token: secureToken,
      invoice_number: invoiceNumber,
      membership_id: membershipId,
      user_id: userId,
      plan_name_snapshot: resolvedPlanLabel,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      amount: computedFinal,
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date_snapshot: startIso,
      end_date_snapshot: endIso,
      payment_status: finalPaymentStatus,
      payment_method: paymentMethod,
      generated_at: new Date().toISOString(),
      notes: (notes || '').trim()
    };
    data.invoices.push(invoice);

    if (actualPaid > 0) {
      data.payments.push({
        id: generateUUID(),
        membership_id: membershipId,
        invoice_id: invoiceId,
        user_id: userId,
        amount: actualPaid,
        status: 'paid',
        paid_at: new Date().toISOString(),
        payment_method: paymentMethod,
        reference: reference || '',
        notes: (notes || '').trim(),
        created_at: new Date().toISOString()
      });
    }

    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: generateUUID(),
      user_id: userId,
      type: 'welcome',
      title: `Welcome to ${GYM_NAME}!`,
      message: `Your ${resolvedPlanLabel} membership has been activated. Start building your athletic streak today!`,
      created_at: new Date().toISOString(),
      read: false
    });

    saveLocalData(data);

    const syncData = {
      member: newProfile,
      profile: newProfile,
      membership,
      invoice
    };

    let apiPromise = Promise.resolve(syncData);
    if (isBrowser && typeof fetch !== 'undefined') {
      const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = abortCtrl ? setTimeout(() => abortCtrl.abort(), 12000) : null;

      apiPromise = apiFetch('/api/admin/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortCtrl ? abortCtrl.signal : undefined,
        body: JSON.stringify({
          fullName: resolvedFullName,
          name: resolvedFullName,
          email,
          mobile: cleanPhone,
          phone: cleanPhone,
          username: cleanUser,
          password: password || '',
          planName: resolvedPlanLabel,
          planLabel: resolvedPlanLabel,
          planType: resolvedPlanType,
          planDuration: duration,
          durationMonths: duration,
          originalAmount: orig,
          discountAmount: disc,
          startDate: startIso,
          expiryDate: endIso,
          start_date: startIso,
          end_date: endIso,
          daysTotal: daysTotal,
          paymentStatus: finalPaymentStatus,
          paidAmount: actualPaid,
          paymentMethod,
          reference,
          notes,
          avatarUrl: finalAvatar
        })
      }).then(async (res) => {
        if (timeoutId) clearTimeout(timeoutId);
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          if (res.status === 404) {
            // Local / preview mode: Keep local optimistic record
            return syncData;
          }
          // Rollback local optimistic insert on server rejection
          const curData = getLocalData();
          if (existingIndex < 0) {
            curData.profiles = curData.profiles.filter(p => p.id !== newProfile.id);
          }
          curData.memberships = curData.memberships.filter(m => m.id !== membership.id);
          curData.invoices = curData.invoices.filter(i => i.id !== invoice.id);
          saveLocalData(curData);
          throw new Error(json.error || 'Failed to create member in database.');
        }
        // Update local records with authoritative server response
        const curData = getLocalData();
        if (json.member) {
          const pIdx = curData.profiles.findIndex(p => p.id === newProfile.id);
          if (pIdx >= 0) curData.profiles[pIdx] = json.member;
          syncData.member = json.member;
          syncData.profile = json.member;
        }
        if (json.membership) {
          const mIdx = curData.memberships.findIndex(m => m.id === membership.id);
          if (mIdx >= 0) curData.memberships[mIdx] = json.membership;
          syncData.membership = json.membership;
        }
        if (json.invoice) {
          const iIdx = curData.invoices.findIndex(i => i.id === invoice.id);
          if (iIdx >= 0) curData.invoices[iIdx] = json.invoice;
          syncData.invoice = json.invoice;
        }
        if (json.payment) {
          const payIdx = curData.payments.findIndex(p => p.membership_id === membership.id);
          if (payIdx >= 0) curData.payments[payIdx] = json.payment;
          else curData.payments.push(json.payment);
        }
        saveLocalData(curData);
        return syncData;
      }).catch((err) => {
        if (timeoutId) clearTimeout(timeoutId);
        if (err.name === 'AbortError') {
          console.warn('Member creation request timed out after 12s, keeping local record.');
          return syncData;
        }
        throw err;
      });
    }

    return makeSyncPromise(syncData, apiPromise);
  },

  updateMemberProfile(userId, updates) {
    const data = getLocalData();
    const pIdx = data.profiles.findIndex(p => p.id === userId);
    let updatedProfile = null;
    if (pIdx >= 0) {
      data.profiles[pIdx] = {
        ...data.profiles[pIdx],
        ...updates,
        updated_at: new Date().toISOString()
      };
      updatedProfile = data.profiles[pIdx];
      saveLocalData(data);
    }

    let apiPromise = Promise.resolve(updatedProfile);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/members', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, ...updates })
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to update member profile in database.');
        }
        if (json.profile) {
          const curData = getLocalData();
          const idx = curData.profiles.findIndex(p => p.id === userId);
          if (idx >= 0) curData.profiles[idx] = json.profile;
          saveLocalData(curData);
          return json.profile;
        }
        return updatedProfile;
      });
    }

    return makeSyncPromise({ ...updatedProfile, profile: updatedProfile }, apiPromise);
  },

  deleteMember(userId) {
    const data = getLocalData();
    const target = (data.profiles || []).find(p => p.id === userId);
    if (target?.role === 'admin') {
      throw new Error('Cannot delete admin accounts');
    }
    data.profiles = (data.profiles || []).filter(p => p.id !== userId);
    data.memberships = (data.memberships || []).filter(m => m.user_id !== userId);
    data.invoices = (data.invoices || []).filter(i => i.user_id !== userId);
    data.payments = (data.payments || []).filter(p => p.user_id !== userId);
    data.attendance = (data.attendance || []).filter(a => a.user_id !== userId);
    data.notifications = (data.notifications || []).filter(n => n.user_id !== userId);
    data.splashes = (data.splashes || []).filter(s => s.user_id !== userId);
    data.member_splashes = (data.member_splashes || []).filter(s => s.user_id !== userId);
    saveLocalData(data);
    notifyStorageSubscribers();

    let apiPromise = Promise.resolve({ success: true });
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch(`/api/admin/members?id=${userId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      }).then(async res => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to delete member from database.');
        }
        return json;
      });
    }

    return makeSyncPromise({ success: true }, apiPromise);
  },

  collectPayment({
    membershipId,
    amount,
    paymentMethod = 'UPI',
    reference = '',
    notes = ''
  }) {
    const data = getLocalData();
    const mem = data.memberships.find(m => m.id === membershipId);
    if (!mem) throw new Error('Membership record not found.');

    const paymentAmount = Number(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      throw new Error('Please enter a valid payment amount greater than zero.');
    }

    const currentBalance = Number(mem.balance_amount || 0);
    if (paymentAmount > currentBalance) {
      throw new Error(`Payment amount (₹${paymentAmount.toLocaleString()}) cannot exceed the current balance (₹${currentBalance.toLocaleString()}).`);
    }

    const newPaidTotal = Number(mem.paid_amount || 0) + paymentAmount;
    const newBalance = currentBalance - paymentAmount;
    const newStatus = newBalance <= 0 ? 'paid' : 'partially_paid';

    mem.paid_amount = newPaidTotal;
    mem.balance_amount = newBalance;
    mem.payment_status = newStatus;

    const inv = data.invoices.find(i => i.membership_id === membershipId);
    if (inv) {
      inv.paid_amount = newPaidTotal;
      inv.balance_amount = newBalance;
      inv.payment_status = newStatus;
    }

    const paymentRecord = {
      id: generateUUID(),
      membership_id: membershipId,
      invoice_id: inv ? inv.id : null,
      user_id: mem.user_id,
      amount: paymentAmount,
      status: 'paid',
      paid_at: new Date().toISOString(),
      payment_method: paymentMethod,
      reference: reference.trim(),
      notes: notes.trim(),
      created_at: new Date().toISOString()
    };
    data.payments.push(paymentRecord);

    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: generateUUID(),
      user_id: mem.user_id,
      type: 'payment',
      title: 'Payment Received',
      message: `Payment of ${formatCurrency(paymentAmount)} received via ${paymentMethod}. Remaining balance: ${formatCurrency(newBalance)}.`,
      created_at: new Date().toISOString(),
      read: false
    });

    saveLocalData(data);

    const syncData = {
      membership: mem,
      invoice: inv,
      payment: paymentRecord,
      isFullyPaid: newBalance <= 0
    };

    let apiPromise = Promise.resolve(syncData);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipId,
          amount: paymentAmount,
          paymentMethod,
          reference,
          notes
        })
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          // Revert optimistic payment
          const curData = getLocalData();
          mem.paid_amount = Number(mem.paid_amount || 0) - paymentAmount;
          mem.balance_amount = currentBalance;
          mem.payment_status = currentBalance <= 0 ? 'paid' : (mem.paid_amount > 0 ? 'partially_paid' : 'pending');
          if (inv) {
            inv.paid_amount = mem.paid_amount;
            inv.balance_amount = mem.balance_amount;
            inv.payment_status = mem.payment_status;
          }
          curData.payments = curData.payments.filter(p => p.id !== paymentRecord.id);
          saveLocalData(curData);
          throw new Error(json.error || 'Failed to record payment in database.');
        }
        if (json.payment) {
          const curData = getLocalData();
          const pIdx = curData.payments.findIndex(p => p.id === paymentRecord.id);
          if (pIdx >= 0) curData.payments[pIdx] = json.payment;
          syncData.payment = json.payment;
          saveLocalData(curData);
        }
        return syncData;
      });
    }

    return makeSyncPromise(syncData, apiPromise);
  },

  renewMembership({
    userId,
    planName,
    originalAmount,
    discountAmount = 0,
    durationMonths,
    startDate,
    paymentStatus = 'paid',
    paidAmount = null,
    paymentMethod = 'UPI',
    reference = '',
    notes = ''
  }) {
    const data = getLocalData();
    const profile = data.profiles.find(p => p.id === userId);
    if (!profile) throw new Error('Member not found');

    const orig = Number(originalAmount) || 0;
    const disc = Number(discountAmount) || 0;
    if (disc < 0) throw new Error('Discount cannot be negative.');
    if (disc > orig) throw new Error('Discount cannot exceed original amount.');

    const computedFinal = orig - disc;

    let actualPaid = 0;
    if (paymentStatus === 'paid') {
      actualPaid = computedFinal;
    } else if (paymentStatus === 'pending') {
      actualPaid = 0;
    } else {
      actualPaid = Number(paidAmount) || 0;
    }

    if (actualPaid < 0) throw new Error('Paid amount cannot be negative.');
    if (actualPaid > computedFinal) throw new Error('Paid amount cannot exceed final price.');

    const actualBalance = computedFinal - actualPaid;

    let finalPaymentStatus = 'paid';
    if (actualBalance <= 0) {
      finalPaymentStatus = 'paid';
    } else if (actualPaid > 0) {
      finalPaymentStatus = 'partially_paid';
    } else {
      finalPaymentStatus = 'pending';
    }

    const duration = Number(durationMonths) || 1;
    const start = startDate ? new Date(startDate) : new Date();
    const end = addMonths(start, duration);
    const membershipId = generateUUID();

    // Preserve previous membership history by transitioning status to 'renewed'
    data.memberships.forEach(m => {
      if (m.user_id === userId && m.status === 'active') {
        m.status = 'renewed';
      }
    });

    const membership = {
      id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date: toISODateString(start),
      end_date: toISODateString(end),
      payment_status: finalPaymentStatus,
      status: 'active',
      notes: notes.trim(),
      created_at: new Date().toISOString()
    };
    data.memberships.push(membership);

    // Invoice
    const invoiceNumber = generateInvoiceNumber(data.invoice_counter++);
    const invoiceId = generateUUID();
    const secureToken = generateSecureToken();

    const invoice = {
      id: invoiceId,
      secure_token: secureToken,
      invoice_number: invoiceNumber,
      membership_id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      amount: computedFinal,
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date_snapshot: toISODateString(start),
      end_date_snapshot: toISODateString(end),
      payment_status: finalPaymentStatus,
      payment_method: paymentMethod,
      generated_at: new Date().toISOString(),
      notes: notes.trim()
    };
    data.invoices.push(invoice);

    if (actualPaid > 0) {
      data.payments.push({
        id: generateUUID(),
        membership_id: membershipId,
        invoice_id: invoiceId,
        user_id: userId,
        amount: actualPaid,
        status: 'paid',
        paid_at: new Date().toISOString(),
        payment_method: paymentMethod,
        reference: reference || '',
        notes: notes.trim(),
        created_at: new Date().toISOString()
      });
    }

    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: generateUUID(),
      user_id: userId,
      type: 'renewal_confirmation',
      title: 'Membership Renewed!',
      message: `Your membership has been renewed for ${planName} until ${formatDate(end)}. Thank you for continuing your journey!`,
      created_at: new Date().toISOString(),
      read: false
    });

    saveLocalData(data);

    const syncData = {
      membership,
      invoice
    };

    let apiPromise = Promise.resolve(syncData);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/admin/memberships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          planName,
          originalAmount: orig,
          discountAmount: disc,
          durationMonths: duration,
          customStartDate: startDate ? toISODateString(start) : undefined,
          paymentStatus: finalPaymentStatus,
          paidAmount: actualPaid,
          paymentMethod,
          reference,
          notes
        })
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          const curData = getLocalData();
          curData.memberships = curData.memberships.filter(m => m.id !== membership.id);
          curData.invoices = curData.invoices.filter(i => i.id !== invoice.id);
          saveLocalData(curData);
          throw new Error(json.error || 'Failed to renew membership in database.');
        }
        const curData = getLocalData();
        if (json.membership) {
          const mIdx = curData.memberships.findIndex(m => m.id === membership.id);
          if (mIdx >= 0) curData.memberships[mIdx] = json.membership;
          syncData.membership = json.membership;
        }
        if (json.invoice) {
          const iIdx = curData.invoices.findIndex(i => i.id === invoice.id);
          if (iIdx >= 0) curData.invoices[iIdx] = json.invoice;
          syncData.invoice = json.invoice;
        }
        saveLocalData(curData);
        return syncData;
      });
    }

    return makeSyncPromise(syncData, apiPromise);
  },

  // 5. Attendance Check-in with Day Number & Active Membership Validation
  // 5. Attendance Check-in with Day Number & Active Membership Validation
  checkInUser(userId, confirmedUsername, code = '') {
    const data = getLocalData();
    const profile = data.profiles.find(p => p.id === userId);
    if (!profile) throw new Error('Member not found');

    if (profile.username.toLowerCase() !== confirmedUsername.trim().toLowerCase()) {
      throw new Error('Username confirmation did not match your account.');
    }

    // 0. Check closed day or admin leave day
    const settings = this.getSettings();
    const todayHours = this.getTodayOperatingHours();
    if (todayHours?.isClosed) {
      throw new Error('Gym is closed today. No check-in allowed.');
    }
    const todayStr = toISODateString(new Date());
    const leaveDays = settings?.leave_dates || [];
    if (leaveDays.includes(todayStr)) {
      throw new Error('Gym holiday today. No check-in allowed.');
    }

    // Membership eligibility validation
    const currentMembership = this.getCurrentMembershipForUser(userId);
    if (!currentMembership) {
      throw new Error('Active membership required to check in. Please contact front desk.');
    }
    if (currentMembership.status === 'paused' || currentMembership.membershipStatus === 'paused') {
      throw new Error('Your membership is currently paused. Please resume your membership before checking in.');
    }
    const daysRemaining = getDaysRemaining(currentMembership.end_date);
    if (daysRemaining <= 0) {
      throw new Error('Your membership has expired. Please renew your membership to continue tracking attendance.');
    }
    const alreadyCheckedIn = data.attendance.some(a => a.user_id === userId && a.check_in_date === todayStr);
    if (alreadyCheckedIn) {
      throw new Error('You have already checked in today! See you tomorrow.');
    }

    // Determine attendance sequence day number
    const userPastAttendance = data.attendance.filter(a => a.user_id === userId);
    const dayNumber = userPastAttendance.length + 1;

    const newAttendance = {
      id: generateUUID(),
      user_id: userId,
      day_number: dayNumber,
      check_in_date: todayStr,
      check_in_time: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    data.attendance.push(newAttendance);
    saveLocalData(data);

    const syncData = {
      attendance: newAttendance,
      dayNumber
    };

    let apiPromise = Promise.resolve(syncData);
    if (isBrowser && typeof fetch !== 'undefined') {
      apiPromise = apiFetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, confirmedUsername, code })
      }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          const curData = getLocalData();
          curData.attendance = curData.attendance.filter(a => a.id !== newAttendance.id);
          saveLocalData(curData);
          throw new Error(json.error || 'Failed to record attendance in database.');
        }
        if (json.attendance) {
          const curData = getLocalData();
          const aIdx = curData.attendance.findIndex(a => a.id === newAttendance.id);
          if (aIdx >= 0) curData.attendance[aIdx] = json.attendance;
          syncData.attendance = json.attendance;
          saveLocalData(curData);
        }
        return syncData;
      });
    }

    return makeSyncPromise(syncData, apiPromise);
  },

  async getAttendanceLockoutStatus(userId) {
    if (!isBrowser || typeof fetch === 'undefined' || !userId) return { isLocked: false, attempts: 0, remainingAttempts: 3 };
    try {
      const res = await apiFetch(`/api/checkin?userId=${encodeURIComponent(userId)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          return {
            isLocked: Boolean(json.isLocked),
            attempts: Number(json.attempts || 0),
            remainingAttempts: Number(json.remainingAttempts ?? 3)
          };
        }
      }
    } catch (err) {
      console.warn('getAttendanceLockoutStatus error:', err);
    }
    return { isLocked: false, attempts: 0, remainingAttempts: 3 };
  },

  // 6. Real-Time Admin Statistics Calculation
  getAdminStats() {
    const data = getLocalData();
    const members = data.profiles.filter(p => p.role === 'member');
    const threshold = Number(data.settings.reminder_days_threshold) || 7;

    let activeCount = 0;
    let expiringSoonCount = 0;
    let expiring3Count = 0;
    let expiredCount = 0;
    let pausedCount = 0;
    let pendingPaymentsCount = 0;
    let totalBalanceDue = 0;

    members.forEach(m => {
      const { mem, days, status } = this.getMemberStatus(m.id);
      if (!mem) return;
      if (status === 'expired') expiredCount++;
      else if (status === 'expiring_soon') {
        expiringSoonCount++;
        if (days <= 3) expiring3Count++;
      } else if (status === 'paused') {
        pausedCount++;
      } else {
        activeCount++;
      }

      if (Number(mem.balance_amount || 0) > 0) {
        pendingPaymentsCount++;
        totalBalanceDue += Number(mem.balance_amount);
      }
    });

    const totalCollected = data.payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const todayStr = toISODateString(new Date());
    const todayCheckIns = data.attendance.filter(a => a.check_in_date === todayStr).length;
    const recentMembers = [...members].reverse().slice(0, 5);

    return {
      totalMembers: members.length,
      // "Active" = valid floor access (more than threshold days left, or paused)
      activeMembers: activeCount + pausedCount,
      pausedMembers: pausedCount,
      expiringSoon: expiringSoonCount,
      expiring3Days: expiring3Count,
      expiredMembers: expiredCount,
      reminderThreshold: threshold,
      pendingPaymentsCount,
      totalBalanceDue,
      totalCollected,
      paidRevenue: totalCollected,
      todayCheckIns,
      todayAttendanceCount: todayCheckIns,
      recentMembers,
      enquiriesCount: data.enquiries.length
    };
  },

  // 7. Member Notifications System
  addNotification({ userId, type = 'general', title, message }) {
    const data = getLocalData();
    data.notifications = data.notifications || [];
    const notif = {
      id: generateUUID(),
      user_id: userId,
      type,
      title: title || `Notice from ${GYM_NAME_FULL}`,
      message: message || '',
      created_at: new Date().toISOString(),
      read: false
    };
    data.notifications.unshift(notif);
    saveLocalData(data);
    return notif;
  },

  getUserNotifications(userId) {
    const data = getLocalData();
    return (data.notifications || []).filter(n => n.user_id === userId);
  },

  dismissNotification(notificationId) {
    const data = getLocalData();
    data.notifications = (data.notifications || []).filter(n => n.id !== notificationId);
    saveLocalData(data);
  },

  markNotificationRead(notificationId) {
    const data = getLocalData();
    const notif = (data.notifications || []).find(n => n.id === notificationId);
    if (notif) {
      notif.read = true;
      saveLocalData(data);
    }
  },

  // 8. Member Splash Announcement System (Owner Triggered)
  sendMemberSplashMessage({
    userId,
    type = 'owner_message',
    title = `Message from ${GYM_NAME_FULL}`,
    message
  }) {
    const data = getLocalData();
    data.member_splashes = data.member_splashes || [];
    const splash = {
      id: generateUUID(),
      user_id: userId,
      type,
      title: title || `Message from ${GYM_NAME_FULL}`,
      message: message || '',
      created_at: new Date().toISOString(),
      dismissed: false
    };
    data.member_splashes.unshift(splash);

    // Also register in member notifications feed
    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: generateUUID(),
      user_id: userId,
      type,
      title,
      message,
      created_at: splash.created_at,
      read: false
    });

    saveLocalData(data);

    if (isBrowser && typeof fetch !== 'undefined') {
      apiFetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          type,
          title,
          message
        })
      }).catch(err => console.warn('sendMemberSplashMessage backend sync error:', err));
    }

    return splash;
  },

  getActiveMemberSplash(userId) {
    if (!userId) return null;
    const data = getLocalData();
    // Strict user isolation: only return splashes intended for this specific user
    const userSplashes = (data.member_splashes || []).filter(s => s.user_id === userId && !s.dismissed);
    return userSplashes[0] || null;
  },

  dismissMemberSplash(splashId, userId) {
    const data = getLocalData();
    const splash = (data.member_splashes || []).find(s => s.id === splashId && (!userId || s.user_id === userId));
    if (splash) {
      splash.dismissed = true;
      saveLocalData(data);
    }

    if (isBrowser && typeof fetch !== 'undefined') {
      apiFetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'dismiss', splashId })
      }).catch(err => console.warn('dismissMemberSplash backend sync error:', err));
    }
  },

  // ── Enquiries ─────────────────────────────────────────────────────────────
  getEnquiries() {
    const data = getLocalData();
    return (data.enquiries || []).slice();
  },

  async fetchEnquiries() {
    if (!isBrowser || typeof fetch === 'undefined') return this.getEnquiries();
    try {
      const res = await apiFetch('/api/admin/enquiries');
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.enquiries) {
          const data = getLocalData();
          data.enquiries = json.enquiries;
          saveLocalData(data);
          return json.enquiries;
        }
      }
    } catch (err) {
      console.warn('fetchEnquiries error:', err);
    }
    return this.getEnquiries();
  },

  async addEnquiry(enquiry) {
    const data = getLocalData();
    const newEnquiry = {
      id: generateUUID(),
      full_name: enquiry.full_name || enquiry.name || 'Anonymous',
      name: enquiry.name || enquiry.full_name || 'Anonymous',
      mobile: enquiry.mobile || '',
      plan_name: enquiry.plan_name || enquiry.planName || 'General',
      notes: enquiry.notes || '',
      status: 'new',
      created_at: new Date().toISOString()
    };
    data.enquiries = data.enquiries || [];
    data.enquiries.unshift(newEnquiry);
    saveLocalData(data);

    if (isBrowser && typeof fetch !== 'undefined') {
      apiFetch('/api/admin/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEnquiry)
      }).catch(err => console.warn('addEnquiry backend sync error:', err));
    }

    return newEnquiry;
  },

  async updateEnquiryStatus(id, status, notes = '') {
    const data = getLocalData();
    data.enquiries = data.enquiries || [];
    const item = data.enquiries.find(e => e.id === id);
    if (item) {
      item.status = status;
      if (notes) item.notes = notes;
      item.updated_at = new Date().toISOString();
      saveLocalData(data);
    }

    if (isBrowser && typeof fetch !== 'undefined') {
      apiFetch('/api/admin/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update', id, status, notes })
      }).catch(err => console.warn('updateEnquiryStatus backend sync error:', err));
    }
  },

  // ── Pause Requests & Membership Pause Controls ─────────────────────────────
  getPauseRequests() {
    const data = getLocalData();
    return (data.pause_requests || []).slice().sort((a, b) => 
      (b.requestedAt || b.created_at || '').localeCompare(a.requestedAt || a.created_at || '')
    );
  },

  async fetchPauseRequests() {
    if (!isBrowser || typeof fetch === 'undefined') return this.getPauseRequests();
    try {
      const res = await apiFetch('/api/admin/pause-requests');
      if (res.ok) {
        const json = await res.json();
        if (json.success && (json.pauseRequests || json.data)) {
          const list = json.pauseRequests || json.data;
          const data = getLocalData();
          data.pause_requests = list;
          saveLocalData(data);
          notifyStorageSubscribers();
          return list;
        }
      }
    } catch (err) {
      console.warn('fetchPauseRequests error:', err);
    }
    return this.getPauseRequests();
  },

  async createPauseRequest({ memberId, memberName, memberPhone, daysRequested, reason }) {
    const data = getLocalData();
    const newReq = {
      id: generateUUID(),
      memberId,
      memberName: memberName || '',
      memberPhone: memberPhone || '',
      daysRequested: Number(daysRequested) || 0,
      reason: reason || '',
      type: 'pause',
      status: 'pending',
      requestedAt: new Date().toISOString()
    };
    data.pause_requests = data.pause_requests || [];
    data.pause_requests.unshift(newReq);
    saveLocalData(data);
    notifyStorageSubscribers();

    if (isBrowser && typeof fetch !== 'undefined') {
      try {
        await apiFetch('/api/admin/pause-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newReq)
        });
      } catch (err) {
        console.warn('createPauseRequest API sync error:', err);
      }
    }
    return newReq;
  },

  async createResumeRequest({ memberId, memberName, memberPhone, originalPauseEndDate }) {
    const data = getLocalData();
    const newReq = {
      id: generateUUID(),
      memberId,
      memberName: memberName || '',
      memberPhone: memberPhone || '',
      daysRequested: 0,
      type: 'resume',
      reason: 'Member requested early resume',
      originalPauseEndDate: originalPauseEndDate || null,
      status: 'pending',
      requestedAt: new Date().toISOString()
    };
    data.pause_requests = data.pause_requests || [];
    data.pause_requests.unshift(newReq);
    saveLocalData(data);
    notifyStorageSubscribers();

    if (isBrowser && typeof fetch !== 'undefined') {
      try {
        await apiFetch('/api/admin/pause-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newReq)
        });
      } catch (err) {
        console.warn('createResumeRequest API sync error:', err);
      }
    }
    return newReq;
  },

  async updatePauseRequestStatus(id, status) {
    const data = getLocalData();
    data.pause_requests = data.pause_requests || [];
    const item = data.pause_requests.find(r => r.id === id);
    if (item) {
      item.status = status;
      item.updatedAt = new Date().toISOString();
      saveLocalData(data);
      notifyStorageSubscribers();
    }

    if (isBrowser && typeof fetch !== 'undefined') {
      try {
        await apiFetch('/api/admin/pause-requests', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, status })
        });
      } catch (err) {
        console.warn('updatePauseRequestStatus API sync error:', err);
      }
    }
  },

  async pauseMembership(membershipId, pauseDays) {
    const data = getLocalData();
    const mem = data.memberships.find(m => m.id === membershipId);
    if (!mem) throw new Error('Membership record not found.');

    const days = parseInt(pauseDays, 10);
    if (isNaN(days) || days <= 0) throw new Error('Pause duration must be at least 1 day.');

    const todayStr = toISODateString(new Date());
    const autoResumeObj = new Date();
    autoResumeObj.setDate(autoResumeObj.getDate() + days);
    const autoResumeDateStr = toISODateString(autoResumeObj);

    const currentExpiry = mem.end_date || todayStr;
    const newExpiryObj = parseLocalDate ? parseLocalDate(currentExpiry) : new Date(currentExpiry);
    newExpiryObj.setDate(newExpiryObj.getDate() + days);
    const newEndDateStr = toISODateString(newExpiryObj);

    mem.membershipStatus = 'paused';
    mem.status = 'paused';
    mem.pausedOn = todayStr;
    mem.pauseDurationDays = days;
    mem.autoResumeDate = autoResumeDateStr;
    mem.originalExpiryDate = mem.originalExpiryDate || mem.end_date;
    mem.end_date = newEndDateStr;

    saveLocalData(data);
    notifyStorageSubscribers();

    if (isBrowser && typeof fetch !== 'undefined') {
      try {
        await apiFetch('/api/admin/memberships', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'pause', membershipId, pauseDays: days })
        });
      } catch (err) {
        console.warn('pauseMembership API sync error:', err);
      }
    }
    return mem;
  },

  async resumeMembership(membershipId) {
    const data = getLocalData();
    const mem = data.memberships.find(m => m.id === membershipId);
    if (!mem) throw new Error('Membership record not found.');

    mem.membershipStatus = 'active';
    mem.status = 'active';
    mem.pausedOn = null;
    mem.pauseDurationDays = null;
    mem.autoResumeDate = null;

    saveLocalData(data);
    notifyStorageSubscribers();

    if (isBrowser && typeof fetch !== 'undefined') {
      try {
        await apiFetch('/api/admin/memberships', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'resume', membershipId })
        });
      } catch (err) {
        console.warn('resumeMembership API sync error:', err);
      }
    }
    return mem;
  },

  checkAutoResume() {
    const data = getLocalData();
    const todayStr = toISODateString(new Date());
    let changed = false;

    (data.memberships || []).forEach(mem => {
      if ((mem.status === 'paused' || mem.membershipStatus === 'paused') && mem.autoResumeDate && mem.autoResumeDate <= todayStr) {
        mem.status = 'active';
        mem.membershipStatus = 'active';
        mem.pausedOn = null;
        mem.pauseDurationDays = null;
        mem.autoResumeDate = null;
        changed = true;
      }
    });

    if (changed) {
      saveLocalData(data);
      notifyStorageSubscribers();
    }
  },

  // ── Daily Attendance Code ──────────────────────────────────────────────────
  getDailyAttendanceCode() {
    const settings = this.getSettings();
    const todayStr = toISODateString(new Date());
    if (settings?.dailyAttendanceCode && settings.dailyAttendanceCode.setDate === todayStr) {
      return settings.dailyAttendanceCode;
    }
    return null;
  },

  async setDailyAttendanceCode(code5Digits) {
    const todayStr = toISODateString(new Date());
    const codeObj = {
      code: String(code5Digits).trim(),
      setDate: todayStr
    };
    return this.updateSettings({ dailyAttendanceCode: codeObj });
  }
};

if (typeof window !== 'undefined' && import.meta.env?.DEV) {
  window.GymStore = GymStore;
}
