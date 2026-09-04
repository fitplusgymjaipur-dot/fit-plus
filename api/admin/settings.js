import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  // GET: Fetch gym settings
  if (req.method === 'GET') {
    try {
      const { data: settings, error } = await supabaseAdmin
        .from('gym_settings')
        .select('*')
        .limit(1);

      if (error) {
        console.error('Settings fetch error:', error);
        return sendJson(res, 500, { error: 'Failed to fetch settings.' });
      }

      const row = settings && settings.length > 0 ? settings[0] : {};
      const extended = row.social_links?.__extended_cms || {};

      // Merge first-class columns with extended JSON fields
      const mergedSettings = {
        ...row,
        owner_name: row.owner_name || extended.owner_name || 'Gym Owner',
        currency: row.currency || extended.currency || '₹',
        sunday_status: row.sunday_status || extended.sunday_status || 'closed',
        weekly_hours: row.weekly_hours || extended.weekly_hours || null,
        homepage_splash: row.homepage_splash || extended.homepage_splash || null,
        member_splash: row.member_splash || extended.member_splash || null
      };

      return sendJson(res, 200, {
        success: true,
        settings: mergedSettings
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
      const updateData = {
        ...updates,
        updated_at: new Date().toISOString()
      };

      // 1. Try updating with native columns
      let { data, error } = await supabaseAdmin
        .from('gym_settings')
        .upsert({ id: 1, ...updateData })
        .select();

      // 2. If new columns not in schema cache yet (pending migration execution), store safely in social_links.__extended_cms
      if (error && error.code === 'PGRST204') {
        const fallbackData = { ...updateData };
        const extendedFields = {};
        for (const key of ['weekly_hours', 'homepage_splash', 'member_splash', 'owner_name', 'currency', 'sunday_status']) {
          if (fallbackData[key] !== undefined) {
            extendedFields[key] = fallbackData[key];
            delete fallbackData[key];
          }
        }

        const existingSocial = typeof fallbackData.social_links === 'object' && fallbackData.social_links !== null
          ? fallbackData.social_links
          : {};

        fallbackData.social_links = {
          ...existingSocial,
          __extended_cms: {
            ...(existingSocial.__extended_cms || {}),
            ...extendedFields
          }
        };

        const fallbackRes = await supabaseAdmin
          .from('gym_settings')
          .upsert({ id: 1, ...fallbackData })
          .select();

        if (fallbackRes.error) {
          console.error('Settings fallback update error:', fallbackRes.error);
          return sendJson(res, 500, { error: `Failed to update settings: ${fallbackRes.error.message}` });
        }

        data = fallbackRes.data;
        error = null;
      }

      if (error) {
        console.error('Settings update error:', error);
        return sendJson(res, 500, { error: `Failed to update settings: ${error.message}` });
      }

      const row = data && data.length > 0 ? data[0] : updateData;
      const extended = row.social_links?.__extended_cms || {};

      const finalSettings = {
        ...row,
        owner_name: row.owner_name || extended.owner_name || updateData.owner_name || 'Gym Owner',
        currency: row.currency || extended.currency || updateData.currency || '₹',
        sunday_status: row.sunday_status || extended.sunday_status || updateData.sunday_status || 'closed',
        weekly_hours: row.weekly_hours || extended.weekly_hours || updateData.weekly_hours || null,
        homepage_splash: row.homepage_splash || extended.homepage_splash || updateData.homepage_splash || null,
        member_splash: row.member_splash || extended.member_splash || updateData.member_splash || null
      };

      return sendJson(res, 200, {
        success: true,
        settings: finalSettings
      });
    } catch (err) {
      console.error('Settings update exception:', err);
      return sendJson(res, 500, { error: 'Internal server error updating settings.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
