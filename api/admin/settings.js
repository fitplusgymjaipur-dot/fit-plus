import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

function formatSettingsRow(row) {
  if (!row) return {};
  const extended = row.social_links?.__extended_cms || {};
  return {
    ...row,
    gym_name: row.gym_name || 'FIT PLUS',
    gym_tagline: row.gym_tagline || row.tagline || 'DO IT ACCORDING TO YOU',
    tagline: row.tagline || row.gym_tagline || 'DO IT ACCORDING TO YOU',
    gym_phone: row.gym_phone || row.phone || '+91 8078 624 048',
    phone: row.phone || row.gym_phone || '+91 8078 624 048',
    gym_whatsapp: row.gym_whatsapp || row.whatsapp || '918078624048',
    whatsapp: row.whatsapp || row.gym_whatsapp || '918078624048',
    gym_email: row.gym_email || row.email || 'contact@fitplus.in',
    email: row.email || row.gym_email || 'contact@fitplus.in',
    gym_address: row.gym_address || row.address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    address: row.address || row.gym_address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
    owner_name: row.owner_name || extended.owner_name || 'Gym Owner',
    currency: row.currency || extended.currency || '₹',
    sunday_status: row.sunday_status || extended.sunday_status || 'closed',
    weekly_hours: row.weekly_hours || extended.weekly_hours || null,
    homepage_splash: row.homepage_splash || extended.homepage_splash || null,
    member_splash: row.member_splash || extended.member_splash || null,
    primary_color: row.primary_color || '#3B7BFF',
    accent_color: row.accent_color || '#3B7BFF',
    hero_badge_image: row.hero_badge_image || ''
  };
}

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
            gym_tagline: 'DO IT ACCORDING TO YOU',
            gym_phone: '+91 8078 624 048',
            gym_whatsapp: '918078624048',
            gym_email: 'contact@fitplus.in',
            gym_address: 'MANGLAM CITY KALWAR ROAD JAIPUR',
            owner_name: 'Gym Owner',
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
      const updateData = { ...updates };

      // Ensure id is not accidentally overwritten with string/int if not a valid uuid
      delete updateData.id;

      // Keep column aliases synchronized
      if (updateData.phone && !updateData.gym_phone) updateData.gym_phone = updateData.phone;
      if (updateData.gym_phone && !updateData.phone) updateData.phone = updateData.gym_phone;
      if (updateData.whatsapp && !updateData.gym_whatsapp) updateData.gym_whatsapp = updateData.whatsapp;
      if (updateData.gym_whatsapp && !updateData.whatsapp) updateData.whatsapp = updateData.gym_whatsapp;
      if (updateData.email && !updateData.gym_email) updateData.gym_email = updateData.email;
      if (updateData.gym_email && !updateData.email) updateData.email = updateData.gym_email;
      if (updateData.address && !updateData.gym_address) updateData.gym_address = updateData.address;
      if (updateData.gym_address && !updateData.address) updateData.address = updateData.gym_address;
      if (updateData.tagline && !updateData.gym_tagline) updateData.gym_tagline = updateData.tagline;
      if (updateData.gym_tagline && !updateData.tagline) updateData.tagline = updateData.gym_tagline;

      updateData.updated_at = new Date().toISOString();

      // Check if a settings row exists in gym_settings
      const { data: existingRow, error: checkError } = await supabaseAdmin
        .from('gym_settings')
        .select('id')
        .limit(1)
        .maybeSingle();

      if (checkError) {
        console.error('Settings table check error:', checkError);
        return sendJson(res, 500, { error: `Failed to update settings: ${checkError.message}` });
      }

      let resultRow = null;

      if (existingRow && existingRow.id) {
        // UPDATE existing row
        const { data: updatedData, error: updateError } = await supabaseAdmin
          .from('gym_settings')
          .update(updateData)
          .eq('id', existingRow.id)
          .select()
          .single();

        if (updateError) {
          console.error('Settings update error:', updateError);
          return sendJson(res, 500, { error: `Failed to update settings: ${updateError.message}` });
        }
        resultRow = updatedData;
      } else {
        // INSERT new row if none exists yet
        const { data: insertedData, error: insertError } = await supabaseAdmin
          .from('gym_settings')
          .insert([updateData])
          .select()
          .single();

        if (insertError) {
          console.error('Settings insert error:', insertError);
          return sendJson(res, 500, { error: `Failed to update settings: ${insertError.message}` });
        }
        resultRow = insertedData;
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
