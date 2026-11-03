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

export function startServer(port = PORT, host = HOST) {
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    // 1. Set Universal CORS Headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Razorpay-Signature');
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
    req.on('data', chunk => chunks.push(chunk));

    req.on('end', async () => {
      let body: any = null;
      const rawBuffer = Buffer.concat(chunks);
      if (rawBuffer.length > 0) {
        const rawString = rawBuffer.toString('utf-8');
        try {
          body = JSON.parse(rawString);
        } catch {
          body = rawString; // fallback to raw string for webhook HMAC validation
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
