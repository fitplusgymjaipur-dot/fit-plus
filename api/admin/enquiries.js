import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method === 'GET') {
    try {
      const snap = await db.collection('membership_enquiries')
        .orderBy('created_at', 'desc').get();
      return sendJson(res, 200, { success: true, enquiries: snapToArray(snap) });
    } catch (err) {
      console.error('Enquiries fetch error:', err);
      return sendJson(res, 500, { error: 'Failed to fetch enquiries.' });
    }
  }

  if (req.method === 'POST' || req.method === 'PATCH') {
    try {
      const body = await parseBody(req);
      const { action = 'create', id, status, name, full_name, mobile, planName, plan_name, notes } = body;

      if (action === 'update') {
        if (!id) return sendJson(res, 400, { error: 'Enquiry ID is required for update.' });
        await db.collection('membership_enquiries').doc(id).update({
          status, notes, updated_at: new Date().toISOString()
        });
        const snap = await db.collection('membership_enquiries').doc(id).get();
        return sendJson(res, 200, { success: true, enquiry: docToObj(snap) });
      }

      // ── Create new enquiry (public form submission) ─────────────────────────
      const enquiryId = id || generateUUID();
      const resolvedName = String(name || full_name || '').trim();
      const resolvedPlan = String(planName || plan_name || 'General').trim();
      const enquiryRow = {
        id: enquiryId,
        full_name: resolvedName,
        name: resolvedName,
        mobile: String(mobile || '').trim(),
        plan_name: resolvedPlan,
        status: 'new',
        notes: String(notes || '').trim(),
        created_at: new Date().toISOString()
      };

      await db.collection('membership_enquiries').doc(enquiryId).set(enquiryRow);
      return sendJson(res, 201, { success: true, enquiry: enquiryRow });
    } catch (err) {
      console.error('Enquiry handler error:', err);
      return sendJson(res, 500, { error: 'Internal server error with enquiry.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
