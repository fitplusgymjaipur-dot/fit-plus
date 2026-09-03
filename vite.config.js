import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load environment variables for server-side Node dev middleware (server secrets never exposed to client)
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      {
        name: 'server-admin-auth-middleware',
        configureServer(server) {
          server.middlewares.use('/api/admin/login', (req, res) => {
            if (req.method !== 'POST') {
              res.setHeader('Content-Type', 'application/json');
              res.statusCode = 405;
              res.end(JSON.stringify({ error: 'Method Not Allowed' }));
              return;
            }

            let body = '';
            req.on('data', chunk => { body += chunk; });
            req.on('end', () => {
              try {
                const { identifier, password } = JSON.parse(body || '{}');
                const serverAdminUser = (env.ADMIN_USERNAME || process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
                const serverAdminPass = String(env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'admin123');

                const cleanUser = String(identifier || '').trim().toLowerCase();
                const cleanPass = String(password || '');

                if (cleanUser === serverAdminUser && cleanPass === serverAdminPass) {
                  res.setHeader('Content-Type', 'application/json');
                  res.statusCode = 200;
                  res.end(JSON.stringify({
                    success: true,
                    user: {
                      id: 'admin-001',
                      role: 'admin',
                      fullName: 'Gym Administrator',
                      username: serverAdminUser
                    }
                  }));
                  return;
                }

                res.setHeader('Content-Type', 'application/json');
                res.statusCode = 401;
                res.end(JSON.stringify({ error: 'Invalid administrator credentials.' }));
              } catch {
                res.setHeader('Content-Type', 'application/json');
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'Malformed request payload.' }));
              }
            });
          });
        }
      }
    ],
    server: {
      port: 5173,
      host: true
    }
  };
});
