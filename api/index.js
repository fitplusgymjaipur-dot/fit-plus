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
import debug from './_routes/debug.js';

export const config = cmsConfig || {
  api: { bodyParser: { sizeLimit: '6mb' } }
};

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

  // Match routes
  if (pathname === '/api/auth/login' || pathname === '/api/admin/login') {
    return authLogin(req, res);
  }
  if (pathname === '/api/admin/members') {
    return adminMembers(req, res);
  }
  if (pathname === '/api/admin/memberships') {
    return adminMemberships(req, res);
  }
  if (pathname === '/api/admin/payments') {
    return adminPayments(req, res);
  }
  if (pathname === '/api/admin/settings') {
    return adminSettings(req, res);
  }
  if (pathname === '/api/admin/notifications') {
    return adminNotifications(req, res);
  }
  if (pathname === '/api/admin/enquiries') {
    return adminEnquiries(req, res);
  }
  if (pathname === '/api/admin/pause-requests') {
    return adminPauseRequests(req, res);
  }
  if (pathname === '/api/admin/plans') {
    req.query = { ...req.query, type: 'plans' };
    return adminCms(req, res);
  }
  if (pathname === '/api/admin/homepage-sections') {
    req.query = { ...req.query, type: 'sections' };
    return adminCms(req, res);
  }
  if (pathname === '/api/admin/upload') {
    req.query = { ...req.query, type: 'upload' };
    return adminCms(req, res);
  }
  if (pathname === '/api/admin/cms') {
    return adminCms(req, res);
  }
  if (pathname === '/api/checkin') {
    return checkin(req, res);
  }
  if (pathname === '/api/invoices') {
    return invoices(req, res);
  }
  if (pathname === '/api/member/data') {
    return memberData(req, res);
  }
  if (pathname === '/api/debug') {
    return debug(req, res);
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: `API route not found: ${pathname}` }));
}
