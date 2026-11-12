import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function backendApiPlugin(): Plugin {
  let apiRouterPromise: Promise<{ apiRouter: { handle: (request: any) => Promise<any> } }> | undefined;

  return {
    name: 'snapslot-backend-api-plugin',
    configureServer(server) {
      // Load server-only credentials for the local API without defining them in the browser bundle.
      const serverEnv = loadEnv(server.config.mode, server.config.root, '');
      for (const [key, value] of Object.entries(serverEnv)) {
        if (process.env[key] === undefined) process.env[key] = value;
      }
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || (!req.url.startsWith('/api') && !req.url.startsWith('/api/v1'))) {
          return next();
        }

        const [pathname, queryString] = req.url.split('?');
        const query: Record<string, string> = {};
        if (queryString) {
          const params = new URLSearchParams(queryString);
          params.forEach((v, k) => { query[k] = v; });
        }

        // Buffer body if present
        const chunks: Buffer[] = [];
        req.on('data', chunk => chunks.push(chunk));
        req.on('end', async () => {
          let body: any = null;
          const rawBuffer = Buffer.concat(chunks);
          if (rawBuffer.length > 0) {
            const raw = rawBuffer.toString('utf-8');
            try { body = JSON.parse(raw); } catch { body = raw; }
          }

          const headers: Record<string, string> = {};
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers[k] = v;
            else if (Array.isArray(v)) headers[k] = v[0];
          }

          try {
            apiRouterPromise ??= server.ssrLoadModule('/src/backend/api/router.ts') as Promise<{ apiRouter: { handle: (request: any) => Promise<any> } }>;
            const { apiRouter } = await apiRouterPromise;
            const apiRes = await apiRouter.handle({
              method: req.method || 'GET',
              url: req.url || '/',
              pathname,
              query,
              body,
              rawBody: rawBuffer.toString('utf-8'),
              headers
            });

            res.statusCode = apiRes.status;
            res.setHeader('Content-Type', 'application/json');
            if (apiRes.headers) {
              for (const [hk, hv] of Object.entries(apiRes.headers)) {
                if (hv !== undefined) res.setHeader(hk, String(hv));
              }
            }
            res.end(JSON.stringify(apiRes.body));
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } }));
          }
        });
      });
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), backendApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['lucide-react', 'clsx', 'tailwind-merge'],
          'vendor-state': ['zustand'],
          'vendor-utils': ['qrcode'],
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
  server: {
    port: 5173,
    host: true,
  },
});
