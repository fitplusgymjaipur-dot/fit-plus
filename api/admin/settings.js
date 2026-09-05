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
    gym_email: row.gym_email || row.email || extended.email || 'contact@fitplus.in',
    email: row.email || row.gym_email || extended.email || 'contact@fitplus.in',
    gym_address: row.gym_address || row.address || extended.address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    address: row.address || row.gym_address || extended.address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    owner_name: row.owner_name || extended.owner_name || '',
    currency: row.currency || extended.currency || '₹',
    sunday_status: row.sunday_status || extended.sunday_status || 'closed',
    weekly_hours: row.weekly_hours || extended.weekly_hours || null,
    homepage_splash: row.homepage_splash || extended.homepage_splash || null,
    member_splash: row.member_splash || extended.member_splash || null,
    primary_color: row.primary_color || '#3B7BFF',
    accent_color: row.accent_color || '#3B7BFF',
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
      const sanitizedUpdate = {};

      // 1. Direct standard columns
      if (updates.gym_name !== undefined) sanitizedUpdate.gym_name = updates.gym_name;
      if (updates.owner_name !== undefined) sanitizedUpdate.owner_name = updates.owner_name;
      if (updates.currency !== undefined) sanitizedUpdate.currency = updates.currency;
      if (updates.sunday_status !== undefined) sanitizedUpdate.sunday_status = updates.sunday_status;
      if (updates.weekly_hours !== undefined) sanitizedUpdate.weekly_hours = updates.weekly_hours;
      if (updates.primary_color !== undefined) sanitizedUpdate.primary_color = updates.primary_color;
      if (updates.accent_color !== undefined) sanitizedUpdate.accent_color = updates.accent_color;

      // 2. Map phone, whatsapp, email, address
      const gym_phone = updates.gym_phone || updates.phone;
      if (gym_phone !== undefined) sanitizedUpdate.gym_phone = gym_phone;

      const gym_whatsapp = updates.gym_whatsapp || updates.whatsapp;
      if (gym_whatsapp !== undefined) sanitizedUpdate.gym_whatsapp = gym_whatsapp;

      const gym_email = updates.gym_email || updates.email;
      if (gym_email !== undefined) sanitizedUpdate.gym_email = gym_email;

      const gym_address = updates.gym_address || updates.address;
      if (gym_address !== undefined) sanitizedUpdate.gym_address = gym_address;

      if (updates.member_splash !== undefined) {
        sanitizedUpdate.member_splash = updates.member_splash;
      }

      // 3. Stash extended CMS attributes safely inside homepage_splash.__extended_cms
      let homepage_splash = updates.homepage_splash ? { ...updates.homepage_splash } : {};
      const existingExtended = homepage_splash.__extended_cms || {};
      const newExtended = {
        ...existingExtended,
        tagline: updates.tagline || updates.gym_tagline || existingExtended.tagline || '',
        hero_badge_image: updates.hero_badge_image !== undefined ? updates.hero_badge_image : (existingExtended.hero_badge_image || ''),
        member_announcement: updates.member_announcement !== undefined ? updates.member_announcement : (existingExtended.member_announcement || ''),
        opening_hours: updates.opening_hours || existingExtended.opening_hours || '',
        phone: gym_phone || existingExtended.phone || '',
        whatsapp: gym_whatsapp || existingExtended.whatsapp || '',
        email: gym_email || existingExtended.email || '',
        address: gym_address || existingExtended.address || ''
      };
      homepage_splash.__extended_cms = newExtended;
      sanitizedUpdate.homepage_splash = homepage_splash;
      sanitizedUpdate.updated_at = new Date().toISOString();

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

      // Always prepare social_links.__extended_cms for databases that store extended CMS in social_links
      const existingSocial = (existingRow && existingRow.social_links) || {};
      const existingExt = existingSocial.__extended_cms || {};

      const extendedCmsData = {
        ...existingExt,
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

      if (updates.gym_name !== undefined) payload.gym_name = updates.gym_name;
      if (updates.phone || updates.gym_phone) {
        payload.phone = updates.phone || updates.gym_phone;
        payload.gym_phone = updates.phone || updates.gym_phone;
      }
      if (updates.whatsapp || updates.gym_whatsapp) {
        payload.whatsapp = updates.whatsapp || updates.gym_whatsapp;
        payload.gym_whatsapp = updates.whatsapp || updates.gym_whatsapp;
      }
      if (updates.email || updates.gym_email) {
        payload.email = updates.email || updates.gym_email;
        payload.gym_email = updates.email || updates.gym_email;
      }
      if (updates.address || updates.gym_address) {
        payload.address = updates.address || updates.gym_address;
        payload.gym_address = updates.address || updates.gym_address;
      }
      if (updates.owner_name !== undefined) payload.owner_name = updates.owner_name;
      if (updates.currency !== undefined) payload.currency = updates.currency;
      if (updates.sunday_status !== undefined) payload.sunday_status = updates.sunday_status;
      if (updates.weekly_hours !== undefined) payload.weekly_hours = updates.weekly_hours;
      if (updates.homepage_splash !== undefined) payload.homepage_splash = updates.homepage_splash;
      if (updates.member_splash !== undefined) payload.member_splash = updates.member_splash;
      if (updates.primary_color !== undefined) payload.primary_color = updates.primary_color;
      if (updates.accent_color !== undefined) payload.accent_color = updates.accent_color;
      if (updates.member_announcement !== undefined) payload.member_announcement = updates.member_announcement;
      if (updates.opening_hours !== undefined) payload.opening_hours = updates.opening_hours;

      // Include social_links with __extended_cms as well for dual-schema compatibility
      payload.social_links = {
        ...existingSocial,
        __extended_cms: extendedCmsData
      };

      let resultRow = null;

      if (existingRow && existingRow.id) {
        // UPDATE existing row with adaptive retry
        let currentPayload = { ...payload };
        let updateError = null;
        let attempts = 0;

        while (attempts < 10) {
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
          if (updateError.code === 'PGRST204') {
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
