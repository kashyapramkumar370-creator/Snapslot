/**
 * VERCEL SERVERLESS CATCH-ALL API HANDLER
 *
 * The build creates api/api-router.cjs so Vercel does not need to resolve
 * TypeScript path aliases (@/*) at function compile time.
 *
 * IMPORTANT: load the router lazily inside the request handler. A top-level
 * require failure otherwise becomes FUNCTION_INVOCATION_FAILED with no JSON body.
 */

import { createRequire } from 'module';
import { join } from 'path';

export const config = {
  maxDuration: 30,
};

const projectRoot = process.cwd();
const require = createRequire(join(projectRoot, 'package.json'));
const routerPath = join(projectRoot, 'api', 'api-router.cjs');

function loadRouter() {
  const { apiRouter } = require(routerPath);
  if (!apiRouter) throw new Error(`API router export missing from ${routerPath}`);
  return apiRouter;
}

function allowedOrigin(origin: string | undefined): string | null {
  const configured = (process.env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
  const defaults = [
    'https://realsnapslotlive.vercel.app',
    'https://realsnapslot.vercel.app',
    'https://snapslotcom.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ];
  const allow = new Set([...configured, ...defaults]);
  if (!origin) return null;
  if (allow.has(origin)) return origin;
  // Allow all Vercel deployment preview and production domains
  if (origin.endsWith('.vercel.app')) return origin;
  return null;
}

export default async function handler(req: any, res: any) {
  try {
    const origin = typeof req.headers?.origin === 'string' ? req.headers.origin : undefined;
    const allowed = allowedOrigin(origin);
    if (allowed) {
      res.setHeader('Access-Control-Allow-Origin', allowed);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With, X-Razorpay-Signature, X-Razorpay-Event-Id'
    );
    res.setHeader('Access-Control-Max-Age', '86400');

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    if (origin && !allowed && process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Origin is not allowed.' },
      });
    }

    const url = req.url || '/api/health';
    const [pathname] = url.split('?');
    const query: Record<string, string> = { ...(req.query || {}) };
    delete query.path;

    const rawBody =
      typeof req.body === 'string'
        ? req.body
        : req.body != null
          ? JSON.stringify(req.body)
          : undefined;

    const apiRouter = loadRouter();
    const apiReq = {
      method: req.method || 'GET',
      url,
      pathname,
      query,
      body: req.body,
      rawBody,
      headers: req.headers || {},
    };

    const response = await apiRouter.handle(apiReq);
    if (response.headers) {
      for (const [k, v] of Object.entries(response.headers)) {
        res.setHeader(k, String(v));
      }
    }
    return res.status(response.status).json(response.body);
  } catch (err: any) {
    console.error('[SnapSlot API]', err);
    return res.status(500).json({
      success: false,
      error: {
        code: 'FUNCTION_INVOCATION_FAILED',
        message: err?.message || 'API handler crashed',
      },
    });
  }
}
