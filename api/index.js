import authLogin from './_routes/auth-login.js';
import adminMembers from './_routes/admin-members.js';
import adminMemberships from './_routes/admin-memberships.js';
import adminPayments from './_routes/admin-payments.js';
import adminSettings from './_routes/admin-settings.js';
import adminNotifications from './_routes/admin-notifications.js';
import adminEnquiries from './_routes/admin-enquiries.js';
import adminPauseRequests from './_routes/admin-pause-requests.js';
import adminCms, { config as cmsConfig } from './_routes/admin-cms.js';
import checkin from './_routes/checkin.js';
import invoices from './_routes/invoices.js';
import memberData from './_routes/member-data.js';
import { getAuthSession, isAdminSession, isMemberSession } from './_lib/security.js';
import { sendJson } from './_lib/helpers.js';

export const config = cmsConfig || {
  api: { bodyParser: { sizeLimit: '6mb' } }
};

const unauthorized = (res) => sendJson(res, 401, { error: 'Session expired or not authorized. Please log in again.', code: 'UNAUTHORIZED' });

export default async function handler(req, res) {
  // Determine route path from query parameter __route, x-matched-path header, or req.url
  let pathname = '';

  if (req.query && req.query.__route) {
    pathname = '/' + String(req.query.__route).replace(/^\/+/, '');
    delete req.query.__route;
  } else {
    const rawUrl = req.headers['x-matched-path'] || req.url || '';
    try {
      const parsed = new URL(rawUrl, `https://${req.headers.host || 'localhost'}`);
      pathname = parsed.pathname;
    } catch {
      pathname = rawUrl.split('?')[0];
    }
  }

  // Normalize pathname: ensure leading slash, remove trailing slash
  pathname = pathname.replace(/\/+$/, '') || '/';
  if (!pathname.startsWith('/api')) {
    pathname = '/api' + (pathname.startsWith('/') ? pathname : '/' + pathname);
  }

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Verified session (signed token) — attached for route handlers
  const session = getAuthSession(req);
  req.session = session;
  const isAdmin = isAdminSession(session);
  const method = String(req.method || 'GET').toUpperCase();
  const isRead = method === 'GET';

  // ── Public ──────────────────────────────────────────────────────────────
  if (pathname === '/api/auth/login' || pathname === '/api/admin/login') {
    return authLogin(req, res);
  }
  if (pathname === '/api/invoices') {
    return invoices(req, res);
  }

  // ── Public read, admin write ───────────────────────────────────────────
  if (pathname === '/api/admin/settings') {
    if (!isRead && !isAdmin) return unauthorized(res);
    return adminSettings(req, res);
  }
  if (pathname === '/api/admin/plans' || pathname === '/api/admin/homepage-sections' || pathname === '/api/admin/cms') {
    if (!isRead && !isAdmin) return unauthorized(res);
    if (pathname === '/api/admin/plans') req.query = { ...req.query, type: 'plans' };
    if (pathname === '/api/admin/homepage-sections') req.query = { ...req.query, type: 'sections' };
    if (pathname === '/api/admin/cms' && String(req.query?.type || '') === 'upload' && !isAdmin) return unauthorized(res);
    return adminCms(req, res);
  }

  // ── Admin only ─────────────────────────────────────────────────────────
  if (pathname === '/api/admin/upload') {
    if (!isAdmin) return unauthorized(res);
    req.query = { ...req.query, type: 'upload' };
    return adminCms(req, res);
  }
  if (pathname === '/api/admin/memberships') {
    if (!isAdmin) return unauthorized(res);
    return adminMemberships(req, res);
  }
  if (pathname === '/api/admin/payments') {
    if (!isAdmin) return unauthorized(res);
    return adminPayments(req, res);
  }
  if (pathname === '/api/admin/members') {
    if (!isAdmin) return unauthorized(res);
    return adminMembers(req, res);
  }

  // ── Mixed access (checked inside the handler) ──────────────────────────
  if (pathname === '/api/admin/enquiries') {
    // Public may only create an enquiry (POST); everything else is admin-only.
    if (method !== 'POST' && !isAdmin) return unauthorized(res);
    return adminEnquiries(req, res);
  }
  if (pathname === '/api/admin/notifications') {
    if (!isAdmin && !isMemberSession(session)) return unauthorized(res);
    return adminNotifications(req, res);
  }
  if (pathname === '/api/admin/pause-requests') {
    if (!isAdmin && !(isMemberSession(session) && method === 'POST')) return unauthorized(res);
    return adminPauseRequests(req, res);
  }
  if (pathname === '/api/checkin') {
    if (!isMemberSession(session)) return unauthorized(res);
    return checkin(req, res);
  }
  if (pathname === '/api/member/data') {
    if (!session) return unauthorized(res);
    return memberData(req, res);
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: 'Not found' }));
}
