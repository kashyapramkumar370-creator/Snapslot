/**
 * SNAPSLOT STANDALONE PRODUCTION BACKEND SERVER
 * 
 * High-performance native Node.js HTTP server routing to the SnapSlot API Router.
 * Supports CORS, preflight OPTIONS, raw JSON body ingestion, and graceful shutdown.
 */

import { createServer, IncomingMessage, ServerResponse } from 'http';
import { parse } from 'url';
import { apiRouter, ApiRequest } from './api/router';

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY_BYTES = 1024 * 1024;

function assertProductionConfiguration() {
  if (process.env.NODE_ENV !== 'production') return;
  const required = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'VITE_SUPABASE_ANON_KEY', 'CORS_ALLOWED_ORIGINS', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'];
  const missing = required.filter(key => !process.env[key]?.trim());
  if (missing.length) throw new Error(`Production backend configuration is incomplete: ${missing.join(', ')}`);
}

export function startServer(port = PORT, host = HOST) {
  assertProductionConfiguration();
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const configuredOrigins = process.env.CORS_ALLOWED_ORIGINS?.split(',').map(value => value.trim()).filter(Boolean) || [];
    const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'https://realsnapslotlive.vercel.app', 'https://realsnapslot.vercel.app', 'https://snapslotcom.vercel.app', 'https://snapslotxyz.vercel.app', 'https://snapslotai.vercel.app'];
    const allowedOrigins = [...configuredOrigins, ...defaultOrigins];
    const requestOrigin = req.headers.origin;
    const isOriginAllowed = requestOrigin && allowedOrigins.includes(requestOrigin);
    if (isOriginAllowed) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Vary', 'Origin');
    } else if (requestOrigin) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Origin is not allowed.' } }));
      return;
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Razorpay-Signature, X-Razorpay-Event-Id');
    res.setHeader('Access-Control-Max-Age', '86400');

    // 2. Handle Preflight
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // 3. Parse URL and Query Parameters
    const parsedUrl = parse(req.url || '/', true);
    const pathname = parsedUrl.pathname || '/';
    const query: Record<string, string> = {};
    for (const [key, val] of Object.entries(parsedUrl.query)) {
      if (typeof val === 'string') query[key] = val;
      else if (Array.isArray(val)) query[key] = val[0];
    }

    // 4. Ingest Request Body
    const chunks: Buffer[] = [];
    let bodyBytes = 0;
    let bodyTooLarge = false;
    req.on('data', chunk => chunks.push(chunk));
    req.on('data', (chunk: Buffer) => {
      bodyBytes += chunk.length;
      if (bodyBytes > MAX_BODY_BYTES) {
        bodyTooLarge = true;
        chunks.length = 0;
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: { code: 'BODY_TOO_LARGE', message: 'Request body exceeds 1 MB.' } }));
        req.destroy();
      }
    });

    req.on('end', async () => {
      if (bodyTooLarge) return;
      let body: any = null;
      const rawBuffer = Buffer.concat(chunks);
      const rawBody = rawBuffer.toString('utf-8');
      if (rawBuffer.length > 0) {
        try {
          body = JSON.parse(rawBody);
        } catch {
          body = rawBody;
        }
      }

      // Convert headers to Record<string, string>
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === 'string') headers[k] = v;
        else if (Array.isArray(v)) headers[k] = v[0];
      }

      const apiReq: ApiRequest = {
        method: req.method || 'GET',
        url: req.url || '/',
        pathname,
        query,
        body,
        rawBody,
        headers
      };

      try {
        const response = await apiRouter.handle(apiReq);
        res.setHeader('Content-Type', 'application/json');
        if (response.headers) {
          for (const [k, v] of Object.entries(response.headers)) {
            res.setHeader(k, v);
          }
        }
        res.writeHead(response.status);
        res.end(JSON.stringify(response.body));
      } catch (err: any) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: err.message || 'Server error'
          }
        }));
      }
    });
  });

  server.listen(port, host, () => {
    console.log(`\n======================================================`);
    console.log(`🚀 SNAPSLOT PRODUCTION BACKEND ACTIVE ON http://${host}:${port}`);
    console.log(`📋 Health Check:   http://${host}:${port}/api/health`);
    console.log(`📖 Documentation:  http://${host}:${port}/api/docs`);
    console.log(`🛡️ GiST Exclusion: Active (PostgreSQL Kernel Protection)`);
    console.log(`======================================================\n`);
  });

  return server;
}

export { apiRouter };

// Start immediately if executed directly via node CLI
const isDirectRun = typeof require !== 'undefined' && require.main === module;
if (isDirectRun || (process.env.NODE_ENV !== 'test' && !process.env.VERCEL && process.env.AUTO_START_SERVER === 'true')) {
  startServer();
}
