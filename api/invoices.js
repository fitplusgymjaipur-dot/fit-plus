import { supabaseAdmin } from './_lib/supabaseAdmin.js';
import { sendJson } from './_lib/helpers.js';

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const { id } = req.query || {};
    const searchVal = String(id || '').trim();

    if (!searchVal) {
      return sendJson(res, 400, { error: 'Invoice identifier is required.' });
    }

    // Lookup by id (if UUID), secure_token, or invoice_number
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(searchVal);
    let invoiceQuery = supabaseAdmin.from('invoices').select('*');
    if (isUUID) {
      invoiceQuery = invoiceQuery.or(`id.eq.${searchVal},secure_token.eq.${searchVal}`);
    } else {
      invoiceQuery = invoiceQuery.or(`secure_token.eq.${searchVal},invoice_number.eq.${searchVal}`);
    }
    const { data: invoices, error: invErr } = await invoiceQuery.limit(1);

    if (invErr) {
      console.error('Invoice query error:', invErr);
      return sendJson(res, 500, { error: 'Database error retrieving invoice.' });
    }

    const invoice = invoices && invoices.length > 0 ? invoices[0] : null;
    if (!invoice) {
      return sendJson(res, 404, { error: 'Invoice not found.' });
    }

    // Fetch associated member and membership snapshot
    const [{ data: profiles }, { data: memberships }, { data: gymSettings }] = await Promise.all([
      supabaseAdmin.from('profiles').select('id, full_name, mobile, username').eq('id', invoice.user_id).limit(1),
      supabaseAdmin.from('memberships').select('*').eq('id', invoice.membership_id).limit(1),
      supabaseAdmin.from('gym_settings').select('*').limit(1)
    ]);

    const member = profiles && profiles.length > 0 ? profiles[0] : null;
    const membership = memberships && memberships.length > 0 ? memberships[0] : null;
    const settings = gymSettings && gymSettings.length > 0 ? gymSettings[0] : null;

    return sendJson(res, 200, {
      success: true,
      invoice: {
        ...invoice,
        member,
        membership
      },
      settings
    });
  } catch (err) {
    console.error('Invoice lookup exception:', err);
    return sendJson(res, 500, { error: 'Internal server error resolving invoice.' });
  }
}
