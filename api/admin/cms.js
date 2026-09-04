import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '6mb'
    }
  }
};

// Fallback persistence for homepage sections
async function getFallbackSections() {
  try {
    const { data } = await supabaseAdmin.from('gym_settings').select('social_links').eq('id', 1).single();
    return data?.social_links?.__homepage_sections || [];
  } catch {
    return [];
  }
}

async function saveFallbackSections(sections) {
  try {
    const { data: cur } = await supabaseAdmin.from('gym_settings').select('social_links').eq('id', 1).single();
    const existingSocial = cur?.social_links || {};
    const updatedSocial = {
      ...existingSocial,
      __homepage_sections: sections
    };
    await supabaseAdmin.from('gym_settings').update({ social_links: updatedSocial }).eq('id', 1);
    return true;
  } catch (err) {
    console.error('Save fallback sections error:', err);
    return false;
  }
}

// -------------------------------------------------------------
// 1. PLANS HANDLER
// -------------------------------------------------------------
async function handlePlans(req, res) {
  // GET: Fetch plans
  if (req.method === 'GET') {
    try {
      const { data, error } = await supabaseAdmin
        .from('membership_plans')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching plans:', error);
        return sendJson(res, 500, { error: error.message });
      }

      const sortedPlans = (data || []).sort((a, b) => {
        const orderA = a.display_order ?? 99;
        const orderB = b.display_order ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        return Number(a.amount || 0) - Number(b.amount || 0);
      });

      return sendJson(res, 200, { success: true, plans: sortedPlans });
    } catch (err) {
      return sendJson(res, 500, { error: 'Failed to fetch plans.' });
    }
  }

  // POST: Create plan
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const {
        name,
        amount = 0,
        original_amount = null,
        discount_amount = 0,
        duration_months = 1,
        tag = 'Best for everyday athletes',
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
        tag: String(tag || 'Best for everyday athletes').trim(),
        description: String(description || '').trim(),
        features: Array.isArray(features) ? features : [],
        active: Boolean(active),
        featured: Boolean(featured),
        display_order: Number(display_order) || 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabaseAdmin
        .from('membership_plans')
        .insert([planRow])
        .select();

      if (error) {
        return sendJson(res, 500, { error: `Failed to insert plan: ${error.message}` });
      }

      return sendJson(res, 201, {
        success: true,
        plan: data && data.length > 0 ? data[0] : planRow
      });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error creating plan.' });
    }
  }

  // PATCH / PUT: Update plan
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
      if (sanitizedUpdates.tag !== undefined) sanitizedUpdates.tag = String(sanitizedUpdates.tag || '').trim();
      if (sanitizedUpdates.display_order !== undefined) sanitizedUpdates.display_order = Number(sanitizedUpdates.display_order) || 1;
      sanitizedUpdates.updated_at = new Date().toISOString();

      const { data, error } = await supabaseAdmin
        .from('membership_plans')
        .update(sanitizedUpdates)
        .eq('id', id)
        .select();

      if (error) {
        return sendJson(res, 500, { error: `Failed to update plan: ${error.message}` });
      }

      return sendJson(res, 200, {
        success: true,
        plan: data && data.length > 0 ? data[0] : { id, ...sanitizedUpdates }
      });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error updating plan.' });
    }
  }

  // DELETE: Delete plan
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
        return sendJson(res, 500, { error: `Failed to delete plan: ${error.message}` });
      }

      return sendJson(res, 200, { success: true, deletedId: id });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error deleting plan.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}

// -------------------------------------------------------------
// 2. HOMEPAGE SECTIONS HANDLER
// -------------------------------------------------------------
async function handleSections(req, res) {
  // GET: Fetch sections
  if (req.method === 'GET') {
    try {
      const { data, error } = await supabaseAdmin
        .from('homepage_sections')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) {
        const fallback = await getFallbackSections();
        const sorted = (fallback || []).sort((a, b) => (a.display_order ?? 2) - (b.display_order ?? 2));
        return sendJson(res, 200, { success: true, sections: sorted });
      }

      return sendJson(res, 200, { success: true, sections: data || [] });
    } catch (err) {
      const fallback = await getFallbackSections();
      return sendJson(res, 200, { success: true, sections: fallback || [] });
    }
  }

  // POST: Create section
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const {
        title,
        subtitle = '',
        badge = 'FEATURED',
        content = '',
        secondary_text = '',
        button_text = '',
        button_url = '',
        image_url = '',
        display_order = 2,
        is_active = true
      } = body;

      if (!title || !String(title).trim()) {
        return sendJson(res, 400, { error: 'Section title is required.' });
      }

      const sectionId = generateUUID();
      const sectionRow = {
        id: sectionId,
        title: String(title).trim(),
        subtitle: String(subtitle || '').trim(),
        badge: String(badge || 'FEATURED').trim().toUpperCase(),
        content: String(content || '').trim(),
        secondary_text: String(secondary_text || '').trim(),
        button_text: String(button_text || '').trim(),
        button_url: String(button_url || '').trim(),
        image_url: String(image_url || '').trim(),
        display_order: Number(display_order) || 2,
        is_active: Boolean(is_active),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabaseAdmin
        .from('homepage_sections')
        .insert([sectionRow])
        .select();

      if (error) {
        const curFallback = await getFallbackSections();
        curFallback.push(sectionRow);
        await saveFallbackSections(curFallback);
        return sendJson(res, 201, { success: true, section: sectionRow, fallback: true });
      }

      return sendJson(res, 201, {
        success: true,
        section: data && data.length > 0 ? data[0] : sectionRow
      });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error creating section.' });
    }
  }

  // PATCH / PUT: Update section
  if (req.method === 'PATCH' || req.method === 'PUT') {
    try {
      const body = await parseBody(req);
      const { id, ...updates } = body;

      if (!id) {
        return sendJson(res, 400, { error: 'Section ID is required for update.' });
      }

      const sanitized = { ...updates, updated_at: new Date().toISOString() };
      const { data, error } = await supabaseAdmin
        .from('homepage_sections')
        .update(sanitized)
        .eq('id', id)
        .select();

      if (error) {
        const curFallback = await getFallbackSections();
        const updated = curFallback.map(s => s.id === id ? { ...s, ...sanitized } : s);
        await saveFallbackSections(updated);
        return sendJson(res, 200, { success: true, section: { id, ...sanitized }, fallback: true });
      }

      return sendJson(res, 200, {
        success: true,
        section: data && data.length > 0 ? data[0] : { id, ...sanitized }
      });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error updating section.' });
    }
  }

  // DELETE: Remove section
  if (req.method === 'DELETE') {
    try {
      const body = await parseBody(req);
      const id = body.id || req.query?.id;

      if (!id) {
        return sendJson(res, 400, { error: 'Section ID is required for deletion.' });
      }

      const { error } = await supabaseAdmin
        .from('homepage_sections')
        .delete()
        .eq('id', id);

      if (error) {
        const curFallback = await getFallbackSections();
        const filtered = curFallback.filter(s => s.id !== id);
        await saveFallbackSections(filtered);
      }

      return sendJson(res, 200, { success: true, deletedId: id });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error deleting section.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}

// -------------------------------------------------------------
// 3. IMAGE UPLOAD HANDLER
// -------------------------------------------------------------
async function handleUpload(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const { fileData, fileName = 'upload.jpg', contentType = 'image/jpeg', folder = 'splashes' } = body;

    if (!fileData) {
      return sendJson(res, 400, { error: 'File data is required.' });
    }

    let base64 = fileData;
    let mime = contentType;
    if (fileData.startsWith('data:')) {
      const match = fileData.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mime = match[1];
        base64 = match[2];
      }
    }

    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return sendJson(res, 400, { error: 'File size exceeds maximum limit of 5MB.' });
    }

    const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : 'jpg';
    const uniqueName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

    const { error: uploadErr } = await supabaseAdmin
      .storage
      .from('gym-assets')
      .upload(uniqueName, buffer, {
        contentType: mime,
        upsert: true
      });

    if (uploadErr) {
      return sendJson(res, 500, { error: `Upload failed: ${uploadErr.message}` });
    }

    const { data: urlData } = supabaseAdmin
      .storage
      .from('gym-assets')
      .getPublicUrl(uniqueName);

    return sendJson(res, 200, {
      success: true,
      url: urlData.publicUrl,
      path: uniqueName
    });
  } catch (err) {
    return sendJson(res, 500, { error: 'Internal server error during upload.' });
  }
}

// -------------------------------------------------------------
// ROOT HANDLER: DISPATCHES BASED ON TYPE QUERY / PATH
// -------------------------------------------------------------
export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  const url = req.url || '';
  const type = req.query?.type ||
    (url.includes('plans') ? 'plans' : url.includes('upload') ? 'upload' : url.includes('sections') ? 'sections' : 'plans');

  if (type === 'upload') {
    return handleUpload(req, res);
  }
  if (type === 'sections' || type === 'homepage-sections') {
    return handleSections(req, res);
  }
  return handlePlans(req, res);
}
