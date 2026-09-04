import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  // GET: Retrieve all membership plans
  if (req.method === 'GET') {
    try {
      let query = supabaseAdmin.from('membership_plans').select('*');
      
      // Order by display_order ascending, fallback to created_at
      const { data, error } = await query.order('created_at', { ascending: true });
      if (error) {
        console.error('Error fetching plans:', error);
        return sendJson(res, 500, { error: error.message });
      }

      // In-memory sort by display_order if present
      const sortedPlans = (data || []).sort((a, b) => {
        const orderA = a.display_order ?? 99;
        const orderB = b.display_order ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        return Number(a.amount || 0) - Number(b.amount || 0);
      });

      return sendJson(res, 200, {
        success: true,
        plans: sortedPlans
      });
    } catch (err) {
      console.error('Plans GET exception:', err);
      return sendJson(res, 500, { error: 'Failed to fetch plans.' });
    }
  }

  // POST: Create a new membership plan
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const {
        name,
        amount = 0,
        original_amount = null,
        discount_amount = 0,
        duration_months = 1,
        tag = 'STANDARD',
        description = '',
        features = [],
        active = true,
        featured = false,
        display_order = 1
      } = body;

      if (!name || !String(name).trim()) {
        return sendJson(res, 400, { error: 'Plan name is required.' });
      }

      const planId = generateUUID();
      const planRow = {
        id: planId,
        name: String(name).trim().toUpperCase(),
        amount: Math.max(0, Number(amount) || 0),
        original_amount: original_amount !== null && original_amount !== undefined ? Number(original_amount) : Number(amount) || 0,
        discount_amount: Math.max(0, Number(discount_amount) || 0),
        duration_months: Math.max(0, Number(duration_months) || 0),
        tag: String(tag || 'STANDARD').trim().toUpperCase(),
        description: String(description || '').trim(),
        features: Array.isArray(features) ? features : [],
        active: Boolean(active),
        featured: Boolean(featured),
        display_order: Number(display_order) || 1,
        created_at: new Date().toISOString()
      };

      const { data, error } = await supabaseAdmin
        .from('membership_plans')
        .insert([planRow])
        .select();

      if (error) {
        console.error('Plan insert error:', error);
        return sendJson(res, 500, { error: `Failed to insert plan: ${error.message}` });
      }

      return sendJson(res, 201, {
        success: true,
        plan: data && data.length > 0 ? data[0] : planRow
      });
    } catch (err) {
      console.error('Plan create exception:', err);
      return sendJson(res, 500, { error: 'Internal server error creating plan.' });
    }
  }

  // PATCH / PUT: Update an existing membership plan
  if (req.method === 'PATCH' || req.method === 'PUT') {
    try {
      const body = await parseBody(req);
      const { id, ...updates } = body;

      if (!id) {
        return sendJson(res, 400, { error: 'Plan ID is required for update.' });
      }

      const sanitizedUpdates = { ...updates };
      if (sanitizedUpdates.name) sanitizedUpdates.name = String(sanitizedUpdates.name).trim().toUpperCase();
      if (sanitizedUpdates.amount !== undefined) sanitizedUpdates.amount = Math.max(0, Number(sanitizedUpdates.amount) || 0);
      if (sanitizedUpdates.duration_months !== undefined) sanitizedUpdates.duration_months = Math.max(0, Number(sanitizedUpdates.duration_months) || 0);
      if (sanitizedUpdates.tag !== undefined) sanitizedUpdates.tag = String(sanitizedUpdates.tag || '').trim().toUpperCase();
      if (sanitizedUpdates.display_order !== undefined) sanitizedUpdates.display_order = Number(sanitizedUpdates.display_order) || 1;
      if (sanitizedUpdates.updated_at === undefined) sanitizedUpdates.updated_at = new Date().toISOString();

      const { data, error } = await supabaseAdmin
        .from('membership_plans')
        .update(sanitizedUpdates)
        .eq('id', id)
        .select();

      if (error) {
        console.error('Plan update error:', error);
        return sendJson(res, 500, { error: `Failed to update plan: ${error.message}` });
      }

      return sendJson(res, 200, {
        success: true,
        plan: data && data.length > 0 ? data[0] : { id, ...sanitizedUpdates }
      });
    } catch (err) {
      console.error('Plan update exception:', err);
      return sendJson(res, 500, { error: 'Internal server error updating plan.' });
    }
  }

  // DELETE: Remove a membership plan
  if (req.method === 'DELETE') {
    try {
      const body = await parseBody(req);
      const id = body.id || req.query?.id;

      if (!id) {
        return sendJson(res, 400, { error: 'Plan ID is required for deletion.' });
      }

      const { error } = await supabaseAdmin
        .from('membership_plans')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Plan delete error:', error);
        return sendJson(res, 500, { error: `Failed to delete plan: ${error.message}` });
      }

      return sendJson(res, 200, {
        success: true,
        deletedId: id
      });
    } catch (err) {
      console.error('Plan delete exception:', err);
      return sendJson(res, 500, { error: 'Internal server error deleting plan.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
