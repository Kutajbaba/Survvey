import type { VercelRequest, VercelResponse } from '@vercel/node';
import Anthropic from '@anthropic-ai/sdk';
import { collectTextFromContent, parseSurveyJsonFromModelText } from './parseSurveyAI';

const SURVEY_USER_PROMPT = (prompt: string) => `Generate a survey based on this request: ${prompt}

Return ONLY valid JSON matching this schema:
{
  "title": "string",
  "description": "string",
  "questions": [
    {
      "type": "multiple_choice|short_text|long_text|rating|yes_no",
      "text": "string",
      "required": boolean,
      "options": ["string"]
    }
  ]
}

Use SurveyMonkey best practices. 5–12 questions. No markdown, no explanations, no code fences.`;

function errDetail(err: unknown): string {
  const e = err as { message?: string; status?: number; statusCode?: number };
  const msg = e?.message ?? String(err);
  const status = e?.status ?? e?.statusCode;
  if (status === 401 || /api_key|authentication|invalid.*key|unauthorized/i.test(msg)) {
    return 'Invalid or missing API key. Set ANTHROPIC_API_KEY in Vercel env.';
  }
  return msg || 'Failed to generate survey';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    return res.status(500).json({
      error: 'Missing API key',
      detail: 'Set ANTHROPIC_API_KEY in your Vercel project environment variables.',
    });
  }

  const { prompt } = req.body as { prompt: string };
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Missing prompt' });
  }

  const client = new Anthropic({ apiKey });
  const primary = process.env.ANTHROPIC_MODEL?.trim() || 'claude-sonnet-4-20250514';
  const models = [...new Set([primary, 'claude-sonnet-4-20250514', 'claude-3-5-sonnet-20241022'])];

  try {
    let message: Awaited<ReturnType<typeof client.messages.create>> | null = null;
    let lastErr: unknown;
    for (const model of models) {
      try {
        message = await client.messages.create({
          model,
          max_tokens: 2048,
          messages: [{ role: 'user', content: SURVEY_USER_PROMPT(prompt) }],
        });
        break;
      } catch (e) {
        lastErr = e;
        const st = (e as { status?: number })?.status;
        const msg = String((e as Error)?.message ?? e);
        const modelMissing = st === 404 || /not_found|model/i.test(msg);
        if (modelMissing && models.indexOf(model) < models.length - 1) continue;
        throw e;
      }
    }
    if (!message) throw lastErr ?? new Error('No model response');

    const text = collectTextFromContent(message.content as { type: string; text?: string }[]);
    const parsed = parseSurveyJsonFromModelText(text);
    return res.status(200).json(parsed);
  } catch (err) {
    console.error('Anthropic API error:', err);
    return res.status(500).json({
      error: 'Failed to generate survey',
      detail: errDetail(err),
    });
  }
}
