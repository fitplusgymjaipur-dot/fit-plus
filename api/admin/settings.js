import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

function formatSettingsRow(row) {
  if (!row) return {};
  const extended = row.homepage_splash?.__extended_cms || row.social_links?.__extended_cms || {};
  return {
    ...row,
    gym_name: row.gym_name || 'FIT PLUS',
    gym_tagline: row.gym_tagline || row.tagline || extended.tagline || 'DO IT ACCORDING TO YOU',
    tagline: row.tagline || row.gym_tagline || extended.tagline || 'DO IT ACCORDING TO YOU',
    gym_phone: row.gym_phone || row.phone || extended.phone || '+91 8078 624 048',
    phone: row.phone || row.gym_phone || extended.phone || '+91 8078 624 048',
    gym_whatsapp: row.gym_whatsapp || row.whatsapp || extended.whatsapp || '918078624048',
    whatsapp: row.whatsapp || row.gym_whatsapp || extended.whatsapp || '918078624048',
    gym_email: row.gym_email || row.email || extended.email || '',
    email: row.email || row.gym_email || extended.email || '',
    gym_address: row.gym_address || row.address || extended.address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    address: row.address || row.gym_address || extended.address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    owner_name: row.owner_name || extended.owner_name || '',
    currency: row.currency || extended.currency || '₹',
    sunday_status: row.sunday_status || extended.sunday_status || 'closed',
    weekly_hours: row.weekly_hours || extended.weekly_hours || null,
    homepage_splash: row.homepage_splash || extended.homepage_splash || null,
    member_splash: row.member_splash || extended.member_splash || null,
    primary_color: row.primary_color || extended.primary_color || '#3B7BFF',
    accent_color: row.accent_color || extended.accent_color || '#3B7BFF',
    hero_badge_image: row.hero_badge_image || extended.hero_badge_image || '',
    member_announcement: row.member_announcement || extended.member_announcement || '',
    opening_hours: row.opening_hours || extended.opening_hours || ''
  };
}

// Allowed direct database columns in public.gym_settings
const KNOWN_SETTINGS_COLUMNS = new Set([
  'gym_name',
  'gym_phone',
  'gym_whatsapp',
  'gym_email',
  'gym_address',
  'owner_name',
  'currency',
  'sunday_status',
  'weekly_hours',
  'homepage_splash',
  'member_splash',
  'primary_color',
  'accent_color',
  'updated_at'
]);

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured. Missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_URL.' });
  }

  // GET: Fetch gym settings
  if (req.method === 'GET') {
    try {
      let { data: row, error } = await supabaseAdmin
        .from('gym_settings')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Settings fetch error:', error);
        return sendJson(res, 500, { error: `Failed to fetch settings: ${error.message}` });
      }

      // If no row exists yet in fresh database, auto-insert initial baseline row
      if (!row) {
        const { data: newRow, error: insertError } = await supabaseAdmin
          .from('gym_settings')
          .insert([{
            gym_name: 'FIT PLUS',
            gym_phone: '+91 8078 624 048',
            gym_whatsapp: '918078624048',
            gym_email: 'contact@fitplus.in',
            gym_address: 'MANGLAM CITY KALWAR ROAD JAIPUR',
            owner_name: '',
            currency: '₹',
            sunday_status: 'closed',
            primary_color: '#3B7BFF',
            accent_color: '#3B7BFF'
          }])
          .select()
          .single();

        if (insertError) {
          console.error('Settings default insert error:', insertError);
        } else {
          row = newRow;
        }
      }

      return sendJson(res, 200, {
        success: true,
        settings: formatSettingsRow(row)
      });
    } catch (err) {
      console.error('Settings fetch exception:', err);
      return sendJson(res, 500, { error: 'Failed to fetch settings.' });
    }
  }

  // POST / PATCH / PUT: Update gym settings
  if (req.method === 'POST' || req.method === 'PATCH' || req.method === 'PUT') {
    try {
      const updates = await parseBody(req);
      const gym_phone = updates.phone !== undefined ? updates.phone : updates.gym_phone;
      const gym_whatsapp = updates.whatsapp !== undefined ? updates.whatsapp : updates.gym_whatsapp;
      const gym_email = updates.email !== undefined ? updates.email : updates.gym_email;
      const gym_address = updates.address !== undefined ? updates.address : updates.gym_address;

      // Check if a settings row exists in gym_settings
      const { data: existingRow, error: checkError } = await supabaseAdmin
        .from('gym_settings')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (checkError) {
        console.error('Settings table check error:', checkError);
        return sendJson(res, 500, { error: `Failed to update settings: ${checkError.message}` });
      }

      // Known database columns for the active table row
      const validTableColumns = existingRow ? new Set(Object.keys(existingRow)) : null;

      // Always prepare social_links.__extended_cms for databases that store extended CMS in social_links
      const existingSocial = (existingRow && existingRow.social_links) || {};
      const existingExt = existingSocial.__extended_cms || {};

      const extendedCmsData = {
        ...existingExt,
        email: gym_email !== undefined ? gym_email : (existingExt.email || ''),
        phone: gym_phone !== undefined ? gym_phone : (existingExt.phone || ''),
        whatsapp: gym_whatsapp !== undefined ? gym_whatsapp : (existingExt.whatsapp || ''),
        address: gym_address !== undefined ? gym_address : (existingExt.address || ''),
        owner_name: updates.owner_name !== undefined ? updates.owner_name : (existingExt.owner_name || ''),
        currency: updates.currency !== undefined ? updates.currency : (existingExt.currency || '₹'),
        sunday_status: updates.sunday_status !== undefined ? updates.sunday_status : (existingExt.sunday_status || 'closed'),
        weekly_hours: updates.weekly_hours !== undefined ? updates.weekly_hours : (existingExt.weekly_hours || null),
        homepage_splash: updates.homepage_splash !== undefined ? updates.homepage_splash : (existingExt.homepage_splash || null),
        member_splash: updates.member_splash !== undefined ? updates.member_splash : (existingExt.member_splash || null),
        primary_color: updates.primary_color || existingExt.primary_color || '#3B7BFF',
        accent_color: updates.accent_color || existingExt.accent_color || '#3B7BFF',
        tagline: updates.tagline || updates.gym_tagline || existingExt.tagline || 'DO IT ACCORDING TO YOU',
        hero_badge_image: updates.hero_badge_image !== undefined ? updates.hero_badge_image : (existingExt.hero_badge_image || ''),
        member_announcement: updates.member_announcement !== undefined ? updates.member_announcement : (existingExt.member_announcement || ''),
        opening_hours: updates.opening_hours || existingExt.opening_hours || ''
      };

      const payload = {
        updated_at: new Date().toISOString()
      };

      const setIfValid = (key, value) => {
        if (value !== undefined) {
          if (!validTableColumns || validTableColumns.has(key)) {
            payload[key] = value;
          }
        }
      };

      setIfValid('gym_name', updates.gym_name);
      setIfValid('owner_name', updates.owner_name);
      setIfValid('currency', updates.currency);
      setIfValid('sunday_status', updates.sunday_status);
      setIfValid('weekly_hours', updates.weekly_hours);
      setIfValid('homepage_splash', updates.homepage_splash);
      setIfValid('member_splash', updates.member_splash);
      setIfValid('primary_color', updates.primary_color);
      setIfValid('accent_color', updates.accent_color);
      setIfValid('member_announcement', updates.member_announcement);
      setIfValid('opening_hours', updates.opening_hours);

      // Handle phone / gym_phone
      if (gym_phone !== undefined) {
        if (!validTableColumns || validTableColumns.has('phone')) payload.phone = gym_phone;
        if (!validTableColumns || validTableColumns.has('gym_phone')) payload.gym_phone = gym_phone;
      }

      // Handle whatsapp / gym_whatsapp
      if (gym_whatsapp !== undefined) {
        if (!validTableColumns || validTableColumns.has('whatsapp')) payload.whatsapp = gym_whatsapp;
        if (!validTableColumns || validTableColumns.has('gym_whatsapp')) payload.gym_whatsapp = gym_whatsapp;
      }

      // Handle email / gym_email
      if (gym_email !== undefined) {
        if (!validTableColumns || validTableColumns.has('email')) payload.email = gym_email;
        if (!validTableColumns || validTableColumns.has('gym_email')) payload.gym_email = gym_email;
      }

      // Handle address / gym_address
      if (gym_address !== undefined) {
        if (!validTableColumns || validTableColumns.has('address')) payload.address = gym_address;
        if (!validTableColumns || validTableColumns.has('gym_address')) payload.gym_address = gym_address;
      }

      // Include social_links with __extended_cms as well for dual-schema compatibility
      if (!validTableColumns || validTableColumns.has('social_links')) {
        payload.social_links = {
          ...existingSocial,
          __extended_cms: extendedCmsData
        };
      }

      let resultRow = null;

      if (existingRow && existingRow.id) {
        // UPDATE existing row with adaptive retry
        let currentPayload = { ...payload };
        let updateError = null;
        let attempts = 0;

        while (attempts < 30) {
          attempts++;
          const resUpdate = await supabaseAdmin
            .from('gym_settings')
            .update(currentPayload)
            .eq('id', existingRow.id)
            .select()
            .single();

          if (!resUpdate.error) {
            resultRow = resUpdate.data;
            updateError = null;
            break;
          }

          updateError = resUpdate.error;
          if (updateError.code === 'PGRST204' || (updateError.message && updateError.message.includes('column'))) {
            const match = updateError.message.match(/Could not find the '([^']+)' column/i);
            if (match && match[1]) {
              const missingCol = match[1];
              console.warn(`Removing nonexistent column '${missingCol}' from gym_settings update and retrying...`);
              delete currentPayload[missingCol];
              continue;
            }
          }
          break;
        }

        if (updateError) {
          console.error('Settings update error after retries:', updateError);
          return sendJson(res, 500, { error: `Failed to update settings: ${updateError.message}` });
        }
      } else {
        // INSERT new row with adaptive retry
        let currentPayload = { ...payload };
        let insertError = null;
        let attempts = 0;

        while (attempts < 10) {
          attempts++;
          const resInsert = await supabaseAdmin
            .from('gym_settings')
            .insert([currentPayload])
            .select()
            .single();

          if (!resInsert.error) {
            resultRow = resInsert.data;
            insertError = null;
            break;
          }

          insertError = resInsert.error;
          if (insertError.code === 'PGRST204') {
            const match = insertError.message.match(/Could not find the '([^']+)' column/i);
            if (match && match[1]) {
              const missingCol = match[1];
              console.warn(`Removing nonexistent column '${missingCol}' from gym_settings insert and retrying...`);
              delete currentPayload[missingCol];
              continue;
            }
          }
          break;
        }

        if (insertError) {
          console.error('Settings insert error after retries:', insertError);
          return sendJson(res, 500, { error: `Failed to update settings: ${insertError.message}` });
        }
      }

      return sendJson(res, 200, {
        success: true,
        settings: formatSettingsRow(resultRow)
      });
    } catch (err) {
      console.error('Settings update exception:', err);
      return sendJson(res, 500, { error: 'Internal server error updating settings.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
