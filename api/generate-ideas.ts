import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleGenerateIdeas } from '../server/geminiHandlers.js';
import type { IdeaGeneratorInput } from '../src/types/project';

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

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as IdeaGeneratorInput;
    const result = await handleGenerateIdeas(body);
    res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate capstone ideas.';
    res.status(500).json({ error: message });
  }
}
