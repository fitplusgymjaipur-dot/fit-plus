import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method === 'GET') {
    try {
      const { data: enquiries } = await supabaseAdmin
        .from('membership_enquiries')
        .select('*')
        .order('created_at', { ascending: false });

      return sendJson(res, 200, {
        success: true,
        enquiries: enquiries || []
      });
    } catch (err) {
      console.error('Enquiries fetch error:', err);
      return sendJson(res, 500, { error: 'Failed to fetch enquiries.' });
    }
  }

  if (req.method === 'POST' || req.method === 'PATCH') {
    try {
      const body = await parseBody(req);
      const { action = 'create', id, status, name, mobile, planName, notes } = body;

      if (action === 'update' || id) {
        const { data, error } = await supabaseAdmin
          .from('membership_enquiries')
          .update({ status, notes, updated_at: new Date().toISOString() })
          .eq('id', id)
          .select();

        if (error) {
          return sendJson(res, 500, { error: error.message });
        }
        return sendJson(res, 200, { success: true, enquiry: data && data[0] });
      }

      // Public enquiry creation
      const enquiryRow = {
        id: generateUUID(),
        name: String(name || '').trim(),
        mobile: String(mobile || '').trim(),
        plan_name: String(planName || 'General').trim(),
        status: 'new',
        notes: String(notes || '').trim(),
        created_at: new Date().toISOString()
      };

      const { error: insErr } = await supabaseAdmin
        .from('membership_enquiries')
        .insert([enquiryRow]);

      if (insErr) {
        return sendJson(res, 500, { error: insErr.message });
      }

      return sendJson(res, 201, { success: true, enquiry: enquiryRow });
    } catch (err) {
      console.error('Enquiry handler error:', err);
      return sendJson(res, 500, { error: 'Internal server error with enquiry.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
