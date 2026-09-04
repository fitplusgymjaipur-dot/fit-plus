import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method === 'GET') {
    try {
      const { data: settings } = await supabaseAdmin
        .from('gym_settings')
        .select('*')
        .limit(1);

      return sendJson(res, 200, {
        success: true,
        settings: settings && settings.length > 0 ? settings[0] : null
      });
    } catch (err) {
      console.error('Settings fetch error:', err);
      return sendJson(res, 500, { error: 'Failed to fetch settings.' });
    }
  }

  if (req.method === 'POST') {
    try {
      const updates = await parseBody(req);
      const updateData = {
        ...updates,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabaseAdmin
        .from('gym_settings')
        .upsert({ id: 1, ...updateData })
        .select();

      if (error) {
        console.error('Settings update error:', error);
        return sendJson(res, 500, { error: `Failed to update settings: ${error.message}` });
      }

      return sendJson(res, 200, {
        success: true,
        settings: data && data.length > 0 ? data[0] : updateData
      });
    } catch (err) {
      console.error('Settings update exception:', err);
      return sendJson(res, 500, { error: 'Internal server error updating settings.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
