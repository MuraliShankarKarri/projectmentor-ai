import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import dotenv from 'dotenv';
import type { IncomingMessage, ServerResponse } from 'node:http';

dotenv.config();

const MAX_DEV_BODY_BYTES = 256 * 1024;

class BodyLimitError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_DEV_BODY_BYTES) {
        reject(new BodyLimitError(413, 'Request payload exceeds 256 KB limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new BodyLimitError(400, 'Malformed JSON request body.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function projectMentorApiPlugin(): Plugin {
  return {
    name: 'projectmentor-api-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          next();
          return;
        }

        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
          return;
        }

        try {
          const body = await readJsonBody(req);
          const handlers = (await server.ssrLoadModule('/server/geminiHandlers.ts')) as {
            handleGenerateIdeas: (input: unknown, ip?: string) => Promise<{ ideas: unknown[] }>;
            handleMentorChat: (body: unknown, ip?: string) => Promise<{ reply: string }>;
          };
          const clientIp = req.socket?.remoteAddress || 'local';

          if (req.url === '/api/generate-ideas') {
            const result = await handlers.handleGenerateIdeas(body, clientIp);
            sendJson(res, 200, result);
            return;
          }

          if (req.url === '/api/mentor-chat') {
            const result = await handlers.handleMentorChat(body, clientIp);
            sendJson(res, 200, result);
            return;
          }

          sendJson(res, 404, { error: 'API route not found.' });
        } catch (err) {
          if (err instanceof BodyLimitError) {
            sendJson(res, err.statusCode, { error: err.message });
            return;
          }
          const status =
            err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
              ? err.statusCode
              : 500;
          const retryAfter =
            err && typeof err === 'object' && 'retryAfterSeconds' in err && typeof err.retryAfterSeconds === 'number'
              ? err.retryAfterSeconds
              : undefined;
          if (retryAfter) {
            res.setHeader('Retry-After', String(retryAfter));
          }
          const message = err instanceof Error ? err.message : 'Internal server error.';
          sendJson(res, status, { error: message });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), projectMentorApiPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
});
