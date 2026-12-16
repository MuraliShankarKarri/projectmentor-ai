import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpError, handleGenerateIdeas } from '../server/geminiHandlers.js';

const MAX_BODY_BYTES = 256 * 1024;

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

function getClientIp(req: IncomingMessage): string {
  const realIp = req.headers['x-real-ip'] ?? req.headers['x-vercel-forwarded-for'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.split(',')[0].trim();
  }
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    const parts = fwd.split(',').map((p) => p.trim()).filter(Boolean);
    return parts[parts.length - 1] || 'unknown';
  }
  if (Array.isArray(fwd) && fwd[0]) {
    const parts = fwd[0].split(',').map((p) => p.trim()).filter(Boolean);
    return parts[parts.length - 1] || 'unknown';
  }
  return req.socket?.remoteAddress || 'unknown';
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  try {
    let body: unknown = req.body;
    if (typeof body === 'string') {
      if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
        res.status(413).json({ error: 'Request payload exceeds 256 KB limit.' });
        return;
      }
      try {
        body = JSON.parse(body);
      } catch {
        res.status(400).json({ error: 'Request body must be valid JSON.' });
        return;
      }
    } else if (body && Buffer.byteLength(JSON.stringify(body), 'utf8') > MAX_BODY_BYTES) {
      res.status(413).json({ error: 'Request payload exceeds 256 KB limit.' });
      return;
    }

    const result = await handleGenerateIdeas(body, getClientIp(req));
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof HttpError) {
      if (err.retryAfterSeconds) {
        res.setHeader('Retry-After', String(err.retryAfterSeconds));
      }
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Failed to generate capstone ideas.' });
  }
}
