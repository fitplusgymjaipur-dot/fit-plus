import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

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

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  // GET: Fetch all custom homepage sections
  if (req.method === 'GET') {
    try {
      const { data, error } = await supabaseAdmin
        .from('homepage_sections')
        .select('*')
        .order('display_order', { ascending: true });

      if (error && error.code === 'PGRST205') {
        // Table not created yet; retrieve from fallback
        const fallback = await getFallbackSections();
        const sorted = (fallback || []).sort((a, b) => (a.display_order ?? 2) - (b.display_order ?? 2));
        return sendJson(res, 200, { success: true, sections: sorted });
      }

      if (error) {
        console.warn('homepage_sections query warning:', error.message);
        const fallback = await getFallbackSections();
        return sendJson(res, 200, { success: true, sections: fallback || [] });
      }

      return sendJson(res, 200, {
        success: true,
        sections: data || []
      });
    } catch (err) {
      console.error('Homepage sections GET exception:', err);
      const fallback = await getFallbackSections();
      return sendJson(res, 200, { success: true, sections: fallback || [] });
    }
  }

  // POST: Create a new custom homepage section
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const {
        title,
        subtitle = '',
        content,
        secondary_text = '',
        button_text = '',
        button_url = '',
        image_url = '',
        badge = '',
        display_order = 2,
        is_active = true
      } = body;

      if (!title || !String(title).trim()) {
        return sendJson(res, 400, { error: 'Section title is required.' });
      }
      if (!content || !String(content).trim()) {
        return sendJson(res, 400, { error: 'Section content is required.' });
      }

      const sectionId = generateUUID();
      const sectionRow = {
        id: sectionId,
        title: String(title).trim(),
        subtitle: String(subtitle || '').trim(),
        content: String(content).trim(),
        secondary_text: String(secondary_text || '').trim(),
        button_text: String(button_text || '').trim(),
        button_url: String(button_url || '').trim(),
        image_url: String(image_url || '').trim(),
        badge: String(badge || '').trim().toUpperCase(),
        display_order: Number(display_order) || 2,
        is_active: Boolean(is_active),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabaseAdmin
        .from('homepage_sections')
        .insert([sectionRow])
        .select();

      if (error && error.code === 'PGRST205') {
        // Table not created yet; save to fallback
        const existing = await getFallbackSections();
        const updated = [...existing, sectionRow];
        await saveFallbackSections(updated);
        return sendJson(res, 201, { success: true, section: sectionRow });
      }

      if (error) {
        console.error('Homepage section insert error:', error);
        return sendJson(res, 500, { error: `Failed to create section: ${error.message}` });
      }

      return sendJson(res, 201, {
        success: true,
        section: data && data.length > 0 ? data[0] : sectionRow
      });
    } catch (err) {
      console.error('Homepage section create exception:', err);
      return sendJson(res, 500, { error: 'Internal server error creating homepage section.' });
    }
  }

  // PATCH / PUT: Update an existing custom homepage section
  if (req.method === 'PATCH' || req.method === 'PUT') {
    try {
      const body = await parseBody(req);
      const { id, ...updates } = body;

      if (!id) {
        return sendJson(res, 400, { error: 'Section ID is required for update.' });
      }

      const sanitizedUpdates = { ...updates, updated_at: new Date().toISOString() };
      if (sanitizedUpdates.display_order !== undefined) {
        sanitizedUpdates.display_order = Number(sanitizedUpdates.display_order) || 2;
      }
      if (sanitizedUpdates.is_active !== undefined) {
        sanitizedUpdates.is_active = Boolean(sanitizedUpdates.is_active);
      }

      const { data, error } = await supabaseAdmin
        .from('homepage_sections')
        .update(sanitizedUpdates)
        .eq('id', id)
        .select();

      if (error && error.code === 'PGRST205') {
        const existing = await getFallbackSections();
        const idx = existing.findIndex(s => s.id === id);
        if (idx >= 0) {
          existing[idx] = { ...existing[idx], ...sanitizedUpdates };
          await saveFallbackSections(existing);
          return sendJson(res, 200, { success: true, section: existing[idx] });
        }
        return sendJson(res, 404, { error: 'Section not found.' });
      }

      if (error) {
        console.error('Homepage section update error:', error);
        return sendJson(res, 500, { error: `Failed to update section: ${error.message}` });
      }

      return sendJson(res, 200, {
        success: true,
        section: data && data.length > 0 ? data[0] : { id, ...sanitizedUpdates }
      });
    } catch (err) {
      console.error('Homepage section update exception:', err);
      return sendJson(res, 500, { error: 'Internal server error updating section.' });
    }
  }

  // DELETE: Delete a custom homepage section
  if (req.method === 'DELETE') {
    try {
      const body = await parseBody(req);
      const id = body?.id || req.query?.id;

      if (!id) {
        return sendJson(res, 400, { error: 'Section ID is required for deletion.' });
      }

      const { error } = await supabaseAdmin
        .from('homepage_sections')
        .delete()
        .eq('id', id);

      if (error && error.code === 'PGRST205') {
        const existing = await getFallbackSections();
        const filtered = existing.filter(s => s.id !== id);
        await saveFallbackSections(filtered);
        return sendJson(res, 200, { success: true, deletedId: id });
      }

      if (error) {
        console.error('Homepage section delete error:', error);
        return sendJson(res, 500, { error: `Failed to delete section: ${error.message}` });
      }

      return sendJson(res, 200, {
        success: true,
        deletedId: id
      });
    } catch (err) {
      console.error('Homepage section delete exception:', err);
      return sendJson(res, 500, { error: 'Internal server error deleting section.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
