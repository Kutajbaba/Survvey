import type { Survey, SurveyResponse } from './types';

const PREFIX = 'survvey:';

function get<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function set<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    console.error('Storage write failed');
  }
}

function remove(key: string): void {
  localStorage.removeItem(PREFIX + key);
}

// ── Surveys ────────────────────────────────────────────────────────────────

export function saveSurvey(survey: Survey): void {
  set(`survey:${survey.id}`, survey);
  const index = get<string[]>('survey-index') ?? [];
  if (!index.includes(survey.id)) {
    set('survey-index', [survey.id, ...index]);
  }
}

export function getSurvey(id: string): Survey | null {
  return get<Survey>(`survey:${id}`);
}

export function getSurveyByShareId(shareId: string): Survey | null {
  const index = get<string[]>('survey-index') ?? [];
  for (const id of index) {
    const s = get<Survey>(`survey:${id}`);
    if (s?.shareId === shareId) return s;
  }
  return null;
}

export function getAllSurveys(): Survey[] {
  const index = get<string[]>('survey-index') ?? [];
  return index
    .map(id => get<Survey>(`survey:${id}`))
    .filter((s): s is Survey => s !== null);
}

export function deleteSurvey(id: string): void {
  remove(`survey:${id}`);
  const index = get<string[]>('survey-index') ?? [];
  set('survey-index', index.filter(i => i !== id));
}

// ── Responses ──────────────────────────────────────────────────────────────

export function saveResponse(response: SurveyResponse): void {
  set(`response:${response.id}`, response);
  const key = `responses:${response.surveyId}`;
  const list = get<string[]>(key) ?? [];
  if (!list.includes(response.id)) {
    set(key, [...list, response.id]);
  }
}

export function getResponse(id: string): SurveyResponse | null {
  return get<SurveyResponse>(`response:${id}`);
}

export function getResponsesForSurvey(surveyId: string): SurveyResponse[] {
  const list = get<string[]>(`responses:${surveyId}`) ?? [];
  return list
    .map(id => get<SurveyResponse>(`response:${id}`))
    .filter((r): r is SurveyResponse => r !== null);
}
