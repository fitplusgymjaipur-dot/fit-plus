import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const { action = 'create', userId, type = 'owner_message', title, message, splashId } = body;

      if (action === 'dismiss') {
        if (splashId) {
          await supabaseAdmin
            .from('member_splashes')
            .update({ dismissed: true })
            .eq('id', splashId);
        }
        return sendJson(res, 200, { success: true });
      }

      if (!userId || !title || !message) {
        return sendJson(res, 400, { error: 'userId, title, and message are required.' });
      }

      // 1. Insert into member_splashes for in-app alert
      const splashRow = {
        id: `splash-${Date.now()}`,
        user_id: userId,
        type,
        title: String(title).trim(),
        message: String(message).trim(),
        dismissed: false,
        created_at: new Date().toISOString()
      };
      await supabaseAdmin.from('member_splashes').insert([splashRow]);

      // 2. Insert into notifications
      const notifRow = {
        id: `notif-${Date.now()}-owner`,
        user_id: userId,
        type,
        title: String(title).trim(),
        message: String(message).trim(),
        read: false,
        created_at: new Date().toISOString()
      };
      await supabaseAdmin.from('notifications').insert([notifRow]);

      return sendJson(res, 201, {
        success: true,
        splash: splashRow,
        notification: notifRow
      });
    } catch (err) {
      console.error('Notification dispatch error:', err);
      return sendJson(res, 500, { error: 'Internal server error sending notification.' });
    }
  }

  res.setHeader('Allow', ['POST']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
