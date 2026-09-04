import authLoginHandler from '../auth/login.js';

export default async function handler(req, res) {
  if (req.body && typeof req.body === 'object') {
    req.body.role = 'admin';
  }
  return authLoginHandler(req, res);
}

