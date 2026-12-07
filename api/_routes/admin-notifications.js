import { db, isFirebaseAdminConfigured, docToObj } from '../_lib/firestore.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const { action = 'create', userId, type = 'owner_message', title, message, splashId } = body;

      // ── Dismiss a splash ────────────────────────────────────────────────────
      const session = req.session || {};
      const isAdmin = session.role === 'admin';

      if (action === 'dismiss') {
        if (splashId) {
          const ref = db.collection('member_splashes').doc(String(splashId));
          const snap = await ref.get();
          // Members may only dismiss their own splash messages
          if (snap.exists && (isAdmin || snap.data().user_id === session.userId)) {
            await ref.update({ dismissed: true });
          }
        }
        return sendJson(res, 200, { success: true });
      }

      if (!isAdmin) {
        return sendJson(res, 401, { error: 'Not authorized.', code: 'UNAUTHORIZED' });
      }

      if (!userId || !title || !message) {
        return sendJson(res, 400, { error: 'userId, title, and message are required.' });
      }

      // ── Create splash + notification ────────────────────────────────────────
      const splashRow = {
        id: generateUUID(), user_id: userId, type,
        title: String(title).trim(), message: String(message).trim(),
        dismissed: false, created_at: new Date().toISOString()
      };
      const notifRow = {
        id: generateUUID(), user_id: userId, type,
        title: String(title).trim(), message: String(message).trim(),
        read: false, created_at: new Date().toISOString()
      };

      const batch = db.batch();
      batch.set(db.collection('member_splashes').doc(splashRow.id), splashRow);
      batch.set(db.collection('notifications').doc(notifRow.id), notifRow);
      await batch.commit();

      return sendJson(res, 201, { success: true, splash: splashRow, notification: notifRow });
    } catch (err) {
      console.error('Notification dispatch error:', err);
      return sendJson(res, 500, { error: 'Internal server error sending notification.' });
    }
  }

  res.setHeader('Allow', ['POST']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
