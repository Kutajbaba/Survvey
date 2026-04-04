/** Extract plain text from Anthropic message content (handles multiple text blocks). */
export function collectTextFromContent(
  content: Array<{ type: string; text?: string }> | unknown
): string {
  if (!Array.isArray(content)) return '';
  return content
    .filter(
      (b): b is { type: 'text'; text: string } =>
        b?.type === 'text' && typeof (b as { text?: string }).text === 'string'
    )
    .map((b) => b.text)
    .join('\n');
}

/** Parse survey JSON from model output (handles code fences, preamble, trailing text). */
export function parseSurveyJsonFromModelText(text: string): Record<string, unknown> {
  if (!text || typeof text !== 'string') {
    throw new Error('Empty model response');
  }
  let s = text.trim();
  // Remove markdown code fence if present
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
  const tryParse = (json: string) => JSON.parse(json);
  try {
    return tryParse(s) as Record<string, unknown>;
  } catch {
    /* continue */
  }
  const start = s.indexOf('{');
  if (start === -1) {
    throw new Error('Model did not return JSON. Try again or shorten your prompt.');
  }
  let depth = 0;
  let inString = false;
  let escape = false;
  let end = -1;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (c === '\\' && inString) {
      escape = true;
      continue;
    }
    if (c === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === -1) {
    throw new Error('Incomplete JSON from model. Try generating again.');
  }
  return tryParse(s.slice(start, end + 1)) as Record<string, unknown>;
}
