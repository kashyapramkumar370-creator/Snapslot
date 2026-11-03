/**
 * VERCEL SERVERLESS CATCH-ALL API HANDLER
 * 
 * Proxies all Vercel /api/* incoming requests directly to the SnapSlot ApiRouter.
 */

import { apiRouter, ApiRequest } from '../src/backend/api/router';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Razorpay-Signature');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const url = req.url || '/api/health';
  const [pathname, queryStr] = url.split('?');
  const query: Record<string, string> = { ...req.query };

  const apiReq: ApiRequest = {
    method: req.method || 'GET',
    url,
    pathname,
    query,
    body: req.body,
    headers: req.headers || {}
  };

  const response = await apiRouter.handle(apiReq);
  res.status(response.status).json(response.body);
}
