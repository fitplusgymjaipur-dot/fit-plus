import cmsHandler from './cms.js';
export default async function handler(req, res) {
  req.query = { ...req.query, type: 'plans' };
  return cmsHandler(req, res);
}
