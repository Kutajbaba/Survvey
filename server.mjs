// Local dev proxy server — mirrors the Vercel serverless function.
// Run: node server.mjs  (in a separate terminal alongside `npm run dev`)
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { collectTextFromContent, parseSurveyJsonFromModelText } from './ai-survey-json.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const surveyPrompt = (prompt) => `Generate a survey based on this request: ${prompt}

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

// Load .env from script dir or cwd; strip BOM and \r so keys load reliably
function loadEnv(filename) {
  const paths = [path.join(__dirname, filename), path.join(process.cwd(), filename)];
  for (const fullPath of paths) {
    try {
      let env = readFileSync(fullPath, 'utf8');
      env = env.replace(/^\uFEFF/, ''); // BOM
      for (const line of env.split('\n')) {
        const trimmed = line.replace(/\r$/, '').trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        const value = trimmed.slice(eq + 1).trim();
        if (key) process.env[key] = value;
      }
      console.log('Loaded env from', fullPath);
      return true;
    } catch {
      continue;
    }
  }
  return false;
}
if (!loadEnv('.env')) loadEnv('survvey.env');

const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
if (!apiKey) {
  console.warn('Warning: ANTHROPIC_API_KEY is not set. Create a .env file with ANTHROPIC_API_KEY=your-key (see .env.example).');
} else {
  console.log('ANTHROPIC_API_KEY loaded (key length:', apiKey.length, ')');
}
const client = apiKey ? new Anthropic({ apiKey }) : null;

const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  if (req.url !== '/api/anthropic' || req.method !== 'POST') {
    res.writeHead(404); res.end('Not found'); return;
  }
  console.log('POST /api/anthropic received');

  let body = '';
  req.on('data', chunk => (body += chunk));
  req.on('end', async () => {
    try {
      if (!apiKey || !client) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Missing API key', detail: 'Add ANTHROPIC_API_KEY to your .env file (see .env.example).' }));
        return;
      }
      const { prompt } = JSON.parse(body);
      const primary = process.env.ANTHROPIC_MODEL?.trim() || 'claude-sonnet-4-20250514';
      const models = [...new Set([primary, 'claude-sonnet-4-20250514', 'claude-3-5-sonnet-20241022'])];
      let message = null;
      let lastErr = null;
      for (const model of models) {
        try {
          message = await client.messages.create({
            model,
            max_tokens: 2048,
            messages: [{ role: 'user', content: surveyPrompt(prompt) }],
          });
          break;
        } catch (e) {
          lastErr = e;
          const st = e?.status ?? e?.statusCode;
          const msg = String(e?.message ?? e);
          const modelMissing = st === 404 || /not_found|model/i.test(msg);
          if (modelMissing && models.indexOf(model) < models.length - 1) {
            console.warn('Model unavailable:', model, '→ trying fallback');
            continue;
          }
          throw e;
        }
      }
      if (!message) throw lastErr ?? new Error('No model response');

      const text = collectTextFromContent(message.content);
      const parsed = parseSurveyJsonFromModelText(text);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(parsed));
    } catch (err) {
      const msg = err?.message ?? String(err);
      const status = err?.status ?? err?.statusCode;
      console.error('Survey generation error:', status, msg, err);
      const isAuthError = status === 401 || /api_key|authentication|invalid.*key|unauthorized/i.test(msg);
      const isJsonError = /JSON|parse|incomplete|Empty model/i.test(msg);
      const detail = isAuthError
        ? 'Invalid or missing API key. Check ANTHROPIC_API_KEY in .env.'
        : isJsonError
          ? msg + ' You can try again.'
          : (msg || 'Failed to generate survey');
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to generate survey', detail: detail }));
    }
  });
});

const PORT = Number(process.env.PORT) || 3002;
server.listen(PORT, () => console.log('Dev API server → http://localhost:' + PORT));
