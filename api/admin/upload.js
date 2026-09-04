import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { parseBody, sendJson } from '../_lib/helpers.js';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '6mb'
    }
  }
};

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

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

    // Extract base64 payload if data URL passed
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

    // Sanitize file name & generate unique storage path
    const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : 'jpg';
    const uniqueName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

    const { data: uploadData, error: uploadErr } = await supabaseAdmin
      .storage
      .from('gym-assets')
      .upload(uniqueName, buffer, {
        contentType: mime,
        upsert: true
      });

    if (uploadErr) {
      console.error('Supabase storage upload error:', uploadErr);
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
    console.error('Upload exception:', err);
    return sendJson(res, 500, { error: 'Internal server error during upload.' });
  }
}
