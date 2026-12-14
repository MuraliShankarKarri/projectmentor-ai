import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import dotenv from 'dotenv';
import type { IncomingMessage, ServerResponse } from 'node:http';

dotenv.config();

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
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
            handleGenerateIdeas: (input: unknown) => Promise<{ ideas: unknown[] }>;
            handleMentorChat: (body: unknown) => Promise<{ reply: string }>;
          };

          if (req.url === '/api/generate-ideas') {
            const result = await handlers.handleGenerateIdeas(body);
            sendJson(res, 200, result);
            return;
          }

          if (req.url === '/api/mentor-chat') {
            const result = await handlers.handleMentorChat(body);
            sendJson(res, 200, result);
            return;
          }

          sendJson(res, 404, { error: 'API route not found.' });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Internal server error.';
          sendJson(res, 500, { error: message });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), projectMentorApiPlugin()],
});
