import cmsHandler, { config } from './cms.js';
export { config };
export default async function handler(req, res) {
  req.query = { ...req.query, type: 'upload' };
  return cmsHandler(req, res);
}
