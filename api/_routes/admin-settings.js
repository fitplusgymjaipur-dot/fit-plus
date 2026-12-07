import { db, isFirebaseAdminConfigured, docToObj } from '../_lib/firestore.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

// Default settings document that will be created if gym_settings/main doesn't exist
const DEFAULT_SETTINGS = {
  gym_name: 'FIT PLUS',
  gym_tagline: 'DO IT ACCORDING TO YOU',
  gym_phone: '+91 8078 624 048',
  gym_whatsapp: '918078624048',
  gym_email: 'contact@fitplus.in',
  gym_address: 'MANGLAM CITY KALWAR ROAD JAIPUR',
  owner_name: '',
  currency: '₹',
  sunday_status: 'closed',
  weekly_hours: null,
  homepage_splash: null,
  member_splash: null,
  primary_color: '#3B7BFF',
  accent_color: '#3B7BFF',
  reminder_days_threshold: 7,
  member_announcement: '',
  announcement_active: false,
  opening_hours: '',
  membershipPauseEnabled: false,
  dailyAttendanceCode: null,
  updated_at: new Date().toISOString()
};

function formatSettingsRow(data) {
  if (!data) return {};
  return {
    ...data,
    gym_name: data.gym_name || 'FIT PLUS',
    gym_tagline: data.gym_tagline || data.tagline || 'DO IT ACCORDING TO YOU',
    tagline: data.tagline || data.gym_tagline || 'DO IT ACCORDING TO YOU',
    gym_phone: data.gym_phone || data.phone || '+91 8078 624 048',
    phone: data.phone || data.gym_phone || '+91 8078 624 048',
    gym_whatsapp: data.gym_whatsapp || data.whatsapp || '918078624048',
    whatsapp: data.whatsapp || data.gym_whatsapp || '918078624048',
    gym_email: data.gym_email || data.email || '',
    email: data.email || data.gym_email || '',
    gym_address: data.gym_address || data.address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    address: data.address || data.gym_address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    owner_name: data.owner_name || '',
    currency: data.currency || '₹',
    sunday_status: data.sunday_status || 'closed',
    primary_color: data.primary_color || '#3B7BFF',
    accent_color: data.accent_color || '#3B7BFF',
    hero_badge_image: data.hero_badge_image || '',
    member_announcement: data.member_announcement || '',
    opening_hours: data.opening_hours || '',
    reminder_days_threshold: data.reminder_days_threshold || 7,
    announcement_active: data.announcement_active || false,
    membershipPauseEnabled: Boolean(data.membershipPauseEnabled),
    dailyAttendanceCode: data.dailyAttendanceCode || null,
    weekly_hours: data.weekly_hours || null,
    homepage_splash: data.homepage_splash || null,
    member_splash: data.member_splash || null
  };
}

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured. Missing Firebase credentials.' });
  }

  const settingsRef = db.collection('gym_settings').doc('main');

  // ─── GET: Fetch gym settings ─────────────────────────────────────────────────
  if (req.method === 'GET') {
    try {
      let snap = await settingsRef.get();

      // Auto-create default document if it doesn't exist yet (owner only)
      if (!snap.exists && req.session?.role === 'admin') {
        await settingsRef.set(DEFAULT_SETTINGS);
        snap = await settingsRef.get();
      }
      if (!snap.exists) {
        const fallback = formatSettingsRow({ ...DEFAULT_SETTINGS });
        delete fallback.dailyAttendanceCode;
        return sendJson(res, 200, { success: true, settings: fallback });
      }

      const settings = formatSettingsRow(docToObj(snap));
      // Today's attendance code is only visible to the owner
      if (req.session?.role !== 'admin') delete settings.dailyAttendanceCode;
      return sendJson(res, 200, { success: true, settings });
    } catch (err) {
      console.error('Settings fetch exception:', err);
      return sendJson(res, 500, { error: 'Failed to fetch settings.' });
    }
  }

  // ─── POST / PATCH / PUT: Update gym settings ─────────────────────────────────
  if (req.method === 'POST' || req.method === 'PATCH' || req.method === 'PUT') {
    try {
      const updates = await parseBody(req);

      // Normalise phone/email/whatsapp/address aliases
      const gym_phone = updates.phone !== undefined ? updates.phone : updates.gym_phone;
      const gym_whatsapp = updates.whatsapp !== undefined ? updates.whatsapp : updates.gym_whatsapp;
      const gym_email = updates.email !== undefined ? updates.email : updates.gym_email;
      const gym_address = updates.address !== undefined ? updates.address : updates.gym_address;

      const payload = {
        updated_at: new Date().toISOString()
      };

      // Copy known fields to payload (ignore undefined)
      const setField = (key, value) => { if (value !== undefined) payload[key] = value; };

      setField('gym_name', updates.gym_name);
      setField('gym_tagline', updates.gym_tagline || updates.tagline);
      setField('owner_name', updates.owner_name);
      setField('currency', updates.currency);
      setField('sunday_status', updates.sunday_status);
      setField('weekly_hours', updates.weekly_hours);
      setField('homepage_splash', updates.homepage_splash);
      setField('member_splash', updates.member_splash);
      setField('primary_color', updates.primary_color);
      setField('accent_color', updates.accent_color);
      setField('member_announcement', updates.member_announcement);
      setField('announcement_active', updates.announcement_active);
      setField('opening_hours', updates.opening_hours);
      setField('reminder_days_threshold', updates.reminder_days_threshold);
      setField('hero_badge_image', updates.hero_badge_image);
      setField('membershipPauseEnabled', updates.membershipPauseEnabled !== undefined ? Boolean(updates.membershipPauseEnabled) : undefined);
      setField('dailyAttendanceCode', updates.dailyAttendanceCode);

      if (gym_phone !== undefined) { payload.gym_phone = gym_phone; payload.phone = gym_phone; }
      if (gym_whatsapp !== undefined) { payload.gym_whatsapp = gym_whatsapp; payload.whatsapp = gym_whatsapp; }
      if (gym_email !== undefined) { payload.gym_email = gym_email; payload.email = gym_email; }
      if (gym_address !== undefined) { payload.gym_address = gym_address; payload.address = gym_address; }

      // Use set with merge: true — creates doc if missing, updates fields if exists
      await settingsRef.set(payload, { merge: true });

      const updatedSnap = await settingsRef.get();
      const resultData = docToObj(updatedSnap);

      return sendJson(res, 200, { success: true, settings: formatSettingsRow(resultData) });
    } catch (err) {
      console.error('Settings update exception:', err);
      return sendJson(res, 500, { error: 'Internal server error updating settings.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
