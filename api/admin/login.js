/**
 * Server-Side Admin Authentication Endpoint (Vercel Serverless / Node Handler)
 * 
 * SECURITY:
 * Runs strictly on the server.
 * Uses process.env.ADMIN_USERNAME and process.env.ADMIN_PASSWORD.
 * Secrets are NEVER bundled into client-side code.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      body = JSON.parse(body);
    }
    const { identifier, password } = body || {};

    const serverAdminUser = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
    const serverAdminPass = String(process.env.ADMIN_PASSWORD || 'admin123');

    const cleanUser = String(identifier || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (cleanUser === serverAdminUser && cleanPass === serverAdminPass) {
      return res.status(200).json({
        success: true,
        user: {
          id: 'admin-001',
          role: 'admin',
          fullName: 'Gym Administrator',
          username: serverAdminUser
        }
      });
    }

    return res.status(401).json({ error: 'Invalid administrator credentials.' });
  } catch (err) {
    return res.status(400).json({ error: 'Malformed request payload.' });
  }
}
