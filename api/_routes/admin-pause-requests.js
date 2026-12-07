import { db, isFirebaseAdminConfigured, docToObj, snapToArray } from '../_lib/firestore.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (!isFirebaseAdminConfigured) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  const collectionRef = db.collection('pauseRequests');

  // ─── GET: Fetch Pause Requests ──────────────────────────────────────────────
  if (req.method === 'GET') {
    try {
      const snap = await collectionRef.get();
      const list = snapToArray(snap).sort((a, b) => 
        (b.requestedAt || '').localeCompare(a.requestedAt || '')
      );
      return sendJson(res, 200, { success: true, pauseRequests: list, data: list });
    } catch (err) {
      console.error('Error fetching pause requests:', err);
      return sendJson(res, 500, { error: 'Failed to fetch pause requests.' });
    }
  }

  // ─── POST: Create Pause / Resume Request ────────────────────────────────────
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const isAdmin = req.session?.role === 'admin';
      // A member can only file a request for their own membership
      if (!isAdmin) body.memberId = req.session?.userId;
      const {
        memberId,
        memberName,
        memberPhone,
        daysRequested,
        reason = '',
        originalPauseEndDate = null
      } = body;
      const status = isAdmin && body.status ? body.status : 'pending';

      if (!memberId) {
        return sendJson(res, 400, { error: 'Member ID is required.' });
      }

      const id = generateUUID();
      const newRequest = {
        id,
        memberId,
        memberName: String(memberName || '').trim(),
        memberPhone: String(memberPhone || '').trim(),
        type: body.type === 'resume' || body.type === 'pause' ? body.type : (Number(daysRequested) > 0 ? 'pause' : 'resume'),
        daysRequested: Math.min(365, Math.max(0, Number(daysRequested) || 0)),
        reason: String(reason || '').trim().slice(0, 500),
        status,
        originalPauseEndDate: originalPauseEndDate || null,
        requestedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await collectionRef.doc(id).set(newRequest);
      return sendJson(res, 201, { success: true, pauseRequest: newRequest });
    } catch (err) {
      console.error('Error creating pause request:', err);
      return sendJson(res, 500, { error: 'Failed to create pause request.' });
    }
  }

  // ─── PATCH: Update Request Status ───────────────────────────────────────────
  if (req.method === 'PATCH' || req.method === 'PUT') {
    try {
      const body = await parseBody(req);
      const { id, status } = body;
      if (!id || !status) {
        return sendJson(res, 400, { error: 'Request ID and status are required.' });
      }

      await collectionRef.doc(id).set({
        status,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      const updatedSnap = await collectionRef.doc(id).get();
      return sendJson(res, 200, { success: true, pauseRequest: docToObj(updatedSnap) });
    } catch (err) {
      console.error('Error updating pause request:', err);
      return sendJson(res, 500, { error: 'Failed to update pause request.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'PUT']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
