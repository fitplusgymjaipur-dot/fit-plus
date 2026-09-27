import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

export const config = {
  api: { bodyParser: { sizeLimit: '6mb' } }
};

// ── Cloudinary upload helper (server-side base64 → Cloudinary) ─────────────
async function uploadToCloudinary(fileData, contentType = 'image/jpeg') {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
    || process.env.VITE_CLOUDINARY_CLOUD_NAME
    || 'dzutkykw';
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET
    || process.env.VITE_CLOUDINARY_UPLOAD_PRESET
    || 'fit-plus';

  // Build full data URL if plain base64 was sent
  const dataUrl = fileData.startsWith('data:')
    ? fileData
    : `data:${contentType};base64,${fileData}`;

  const form = new URLSearchParams();
  form.append('file', dataUrl);
  form.append('upload_preset', uploadPreset);

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: 'POST', body: form }
  );

  const result = await uploadRes.json();
  if (result.error) throw new Error(result.error.message || 'Cloudinary upload failed');
  return result.secure_url;
}

// ─── 1. PLANS HANDLER ─────────────────────────────────────────────────────────
async function handlePlans(req, res) {
  if (req.method === 'GET') {
    try {
      const snap = await db.collection('membership_plans').orderBy('display_order', 'asc').get();
      const plans = snapToArray(snap).map(p => ({
        ...p,
        features: Array.isArray(p.features)
          ? p.features.filter(f => !String(f).toLowerCase().includes('locker'))
          : p.features
      }));
      return sendJson(res, 200, { success: true, plans });
    } catch (err) {
      return sendJson(res, 500, { error: 'Failed to fetch plans.' });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const {
        name, amount = 0, original_amount = null, discount_amount = 0,
        duration_months = 1, tag = 'Best for everyday athletes',
        description = '', features = [], active = true, featured = false, display_order = 1
      } = body;

      if (!name || !String(name).trim()) {
        return sendJson(res, 400, { error: 'Plan name is required.' });
      }

      const planId = generateUUID();
      const planRow = {
        id: planId,
        name: String(name).trim().toUpperCase(),
        amount: Math.max(0, Number(amount) || 0),
        original_amount: original_amount !== null ? Number(original_amount) : Number(amount) || 0,
        discount_amount: Math.max(0, Number(discount_amount) || 0),
        duration_months: Math.max(0, Number(duration_months) || 0),
        tag: String(tag || 'Best for everyday athletes').trim(),
        description: String(description || '').trim(),
        features: Array.isArray(features) ? features : [],
        active: Boolean(active),
        featured: Boolean(featured),
        display_order: Number(display_order) || 1,
        created_at: new Date().toISOString()
      };

      await db.collection('membership_plans').doc(planId).set(planRow);
      return sendJson(res, 201, { success: true, plan: planRow });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error creating plan.' });
    }
  }

  if (req.method === 'PATCH' || req.method === 'PUT') {
    try {
      const body = await parseBody(req);
      const { id, ...updates } = body;
      if (!id) return sendJson(res, 400, { error: 'Plan ID is required for update.' });

      const sanitized = { ...updates };
      if (sanitized.name) sanitized.name = String(sanitized.name).trim().toUpperCase();
      if (sanitized.amount !== undefined) sanitized.amount = Math.max(0, Number(sanitized.amount) || 0);
      if (sanitized.duration_months !== undefined) sanitized.duration_months = Math.max(0, Number(sanitized.duration_months) || 0);
      if (sanitized.display_order !== undefined) sanitized.display_order = Number(sanitized.display_order) || 1;
      delete sanitized.created_at;

      await db.collection('membership_plans').doc(id).update(sanitized);
      const snap = await db.collection('membership_plans').doc(id).get();
      return sendJson(res, 200, { success: true, plan: docToObj(snap) });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error updating plan.' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const body = await parseBody(req);
      const id = body.id || req.query?.id;
      if (!id) return sendJson(res, 400, { error: 'Plan ID is required for deletion.' });
      await db.collection('membership_plans').doc(id).delete();
      return sendJson(res, 200, { success: true, deletedId: id });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error deleting plan.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}

// ─── 2. HOMEPAGE SECTIONS HANDLER ────────────────────────────────────────────
async function handleSections(req, res) {
  if (req.method === 'GET') {
    try {
      const snap = await db.collection('homepage_sections').orderBy('display_order', 'asc').get();
      return sendJson(res, 200, { success: true, sections: snapToArray(snap) });
    } catch (err) {
      return sendJson(res, 200, { success: true, sections: [] });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const {
        title, subtitle = '', badge = 'FEATURED', content = '',
        secondary_text = '', button_text = '', button_url = '',
        image_url = '', display_order = 2, is_active = true
      } = body;

      if (!title || !String(title).trim()) {
        return sendJson(res, 400, { error: 'Section title is required.' });
      }

      const sectionId = generateUUID();
      const sectionRow = {
        id: sectionId, title: String(title).trim(),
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

      await db.collection('homepage_sections').doc(sectionId).set(sectionRow);
      return sendJson(res, 201, { success: true, section: sectionRow });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error creating section.' });
    }
  }

  if (req.method === 'PATCH' || req.method === 'PUT') {
    try {
      const body = await parseBody(req);
      const { id, ...updates } = body;
      if (!id) return sendJson(res, 400, { error: 'Section ID is required for update.' });

      const sanitized = { ...updates, updated_at: new Date().toISOString() };
      await db.collection('homepage_sections').doc(id).update(sanitized);
      const snap = await db.collection('homepage_sections').doc(id).get();
      return sendJson(res, 200, { success: true, section: docToObj(snap) });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error updating section.' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const body = await parseBody(req);
      const id = body.id || req.query?.id;
      if (!id) return sendJson(res, 400, { error: 'Section ID is required for deletion.' });
      await db.collection('homepage_sections').doc(id).delete();
      return sendJson(res, 200, { success: true, deletedId: id });
    } catch (err) {
      return sendJson(res, 500, { error: 'Internal server error deleting section.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}

// ─── 3. IMAGE UPLOAD HANDLER (Cloudinary) ────────────────────────────────────
async function handleUpload(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const { fileData, contentType = 'image/jpeg' } = body;

    if (!fileData) return sendJson(res, 400, { error: 'File data is required.' });

    // Validate size (rough check on base64 length — actual bytes ≈ length * 0.75)
    const estimatedBytes = fileData.length * 0.75;
    if (estimatedBytes > 5 * 1024 * 1024) {
      return sendJson(res, 400, { error: 'File size exceeds 5MB limit.' });
    }

    const secureUrl = await uploadToCloudinary(fileData, contentType);

    return sendJson(res, 200, { success: true, url: secureUrl });
  } catch (err) {
    console.error('Upload error:', err);
    return sendJson(res, 500, { error: err.message || 'Internal server error during upload.' });
  }
}

// ─── ROOT DISPATCHER ──────────────────────────────────────────────────────────
export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  const url = req.url || '';
  const type = req.query?.type ||
    (url.includes('upload') ? 'upload' : url.includes('sections') ? 'sections' : 'plans');

  if (type === 'upload') return handleUpload(req, res);
  if (type === 'sections' || type === 'homepage-sections' || type === 'homepage_sections') {
    return handleSections(req, res);
  }
  return handlePlans(req, res);
}
