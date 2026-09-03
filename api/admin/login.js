import authLoginHandler from '../auth/login.js';

export default async function handler(req, res) {
  return authLoginHandler(req, res);
}
