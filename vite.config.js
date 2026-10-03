import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { pathToFileURL } from 'url';

export default defineConfig(({ mode }) => {
  // Load environment variables for server-side Node execution
  const env = loadEnv(mode, process.cwd(), '');
  for (const [k, v] of Object.entries(env)) {
    if (!process.env[k]) {
      process.env[k] = v;
    }
  }

  return {
    plugins: [
      react(),
      {
        name: 'api-serverless-middleware',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            const url = new URL(req.url, 'http://localhost');
            const pathname = url.pathname;

            if (!pathname.startsWith('/api/')) {
              return next();
            }

            try {
              // Pre-buffer request body stream immediately before any async imports
              if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE') {
                const buffers = [];
                for await (const chunk of req) {
                  buffers.push(chunk);
                }
                const rawBody = Buffer.concat(buffers).toString('utf8');
                req.rawBody = rawBody;
                try {
                  req.body = JSON.parse(rawBody);
                } catch {
                  req.body = {};
                }
              }

              const searchParamsObj = Object.fromEntries(url.searchParams.entries());
              req.query = { ...searchParamsObj };

              let handlerModule = null;
              const loadApiModule = (relPath) => import(pathToFileURL(path.resolve(process.cwd(), relPath)).href + `?t=${Date.now()}`);

              if (pathname === '/api/auth/login' || pathname === '/api/admin/login') {
                handlerModule = await loadApiModule('api/auth/login.js');
              } else if (pathname === '/api/admin/members') {
                handlerModule = await loadApiModule('api/admin/members.js');
              } else if (pathname === '/api/admin/memberships') {
                handlerModule = await loadApiModule('api/admin/memberships.js');
              } else if (pathname === '/api/admin/payments') {
                handlerModule = await loadApiModule('api/admin/payments.js');
              } else if (pathname === '/api/admin/settings') {
                handlerModule = await loadApiModule('api/admin/settings.js');
              } else if (pathname === '/api/admin/notifications') {
                handlerModule = await loadApiModule('api/admin/notifications.js');
              } else if (pathname === '/api/admin/enquiries') {
                handlerModule = await loadApiModule('api/admin/enquiries.js');
              } else if (pathname === '/api/checkin') {
                handlerModule = await loadApiModule('api/checkin.js');
              } else if (pathname === '/api/invoices') {
                handlerModule = await loadApiModule('api/invoices.js');
              } else if (pathname === '/api/member/data') {
                handlerModule = await loadApiModule('api/member/data.js');
              } else if (pathname === '/api/admin/plans') {
                req.query.type = 'plans';
                handlerModule = await loadApiModule('api/admin/cms.js');
              } else if (pathname === '/api/admin/homepage-sections') {
                req.query.type = 'sections';
                handlerModule = await loadApiModule('api/admin/cms.js');
              } else if (pathname === '/api/admin/upload') {
                req.query.type = 'upload';
                handlerModule = await loadApiModule('api/admin/cms.js');
              } else if (pathname === '/api/admin/cms') {
                handlerModule = await loadApiModule('api/admin/cms.js');
              } else if (pathname === '/api/admin/pause-requests') {
                handlerModule = await loadApiModule('api/admin/pause-requests.js');
              } else if (pathname === '/api/debug') {
                handlerModule = await loadApiModule('api/debug.js');
              }

              if (handlerModule && handlerModule.default) {
                await handlerModule.default(req, res);
                return;
              }
            } catch (err) {
              console.error(`Dev server API error on ${pathname}:`, err);
              res.setHeader('Content-Type', 'application/json');
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message || 'API error' }));
              return;
            }

            next();
          });
        }
      }
    ],
    server: {
      port: 5173,
      host: true
    },
    build: {
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('@supabase')) return 'supabase';
              if (id.includes('lucide-react')) return 'icons';
              return 'vendor';
            }
          }
        }
      }
    }
  };
});
