import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  handleMentorChat,
  MissingApiKeyError,
  RequestValidationError,
  type MentorChatRequestBody,
} from '../server/geminiHandlers.js';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  let body: unknown;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    res.status(400).json({ error: 'Request body must be valid JSON.' });
    return;
  }

  try {
    const result = await handleMentorChat(body as MentorChatRequestBody);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof RequestValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof MissingApiKeyError) {
      res.status(503).json({ error: 'The AI service is not configured on this deployment.' });
      return;
    }
    console.error('mentor-chat failed:', err);
    res.status(500).json({ error: 'Failed to get AI mentor reply.' });
  }
}
