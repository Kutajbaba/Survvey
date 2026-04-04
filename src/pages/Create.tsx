import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { Survey, Question, AISurvey } from '../types';
import { saveSurvey, getSurvey } from '../storage';
import QuestionEditor from '../components/QuestionEditor';
import ShareModal from '../components/ShareModal';

function newQuestion(): Question {
  return {
    id: crypto.randomUUID(),
    type: 'short_text',
    text: '',
    required: false,
  };
}

function scaffoldFromAI(ai: AISurvey): Omit<Survey, 'id' | 'createdAt' | 'shareId'> {
  return {
    title: ai.title,
    description: ai.description,
    questions: ai.questions.map(q => ({
      id: crypto.randomUUID(),
      type: q.type,
      text: q.text,
      required: q.required,
      options: q.options,
      maxRating: q.type === 'rating' ? 5 : undefined,
    })),
  };
}

export default function Create() {
  const { surveyId } = useParams<{ surveyId: string }>();
  const navigate = useNavigate();

  const [title, setTitle] = useState('Untitled survey');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<Question[]>([newQuestion()]);
  const [shareId] = useState(() => crypto.randomUUID().substring(0, 8));
  const [existingId, setExistingId] = useState<string | null>(null);
  const [showShare, setShowShare] = useState(false);

  // AI generation state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiPanelOpen, setAiPanelOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const lastSaveRef = useRef(0);

  // Load existing survey
  useEffect(() => {
    if (!surveyId) return;
    const s = getSurvey(surveyId);
    if (s) {
      setTitle(s.title);
      setDescription(s.description);
      setQuestions(s.questions);
      setExistingId(s.id);
    }
  }, [surveyId]);

  const buildSurvey = (): Survey => ({
    id: existingId ?? crypto.randomUUID(),
    title: title.trim() || 'Untitled survey',
    description,
    questions,
    createdAt: Date.now(),
    shareId: existingId ? (getSurvey(existingId)?.shareId ?? shareId) : shareId,
  });

  const save = () => {
    const now = Date.now();
    if (now - lastSaveRef.current < 500) return;
    lastSaveRef.current = now;
    setSaving(true);
    const survey = buildSurvey();
    saveSurvey(survey);
    if (!existingId) setExistingId(survey.id);
    setTimeout(() => { setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2000); }, 300);
    return survey;
  };

  const handleSaveAndShare = () => {
    save();
    setShowShare(true);
  };

  // AI generation
  const generateSurvey = async () => {
    if (!aiPrompt.trim()) return;
    const now = Date.now();
    if (now - lastSaveRef.current < 2000) {
      setAiError('Please wait a moment before generating again.');
      return;
    }
    lastSaveRef.current = now;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/anthropic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const raw = await res.text();
      let data: { detail?: string; error?: string; title?: string; questions?: unknown[] };
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(res.ok ? 'Invalid response from server' : `Server error (${res.status}). Is the API server running? Run: node server.mjs`);
      }
      if (!res.ok) {
        const hint =
          res.status === 500 && !raw.trim()
            ? ' API server may be down. Run npm run dev (starts Vite + API) or in a second terminal: node server.mjs'
            : '';
        const msg =
          (typeof data?.detail === 'string' && data.detail) ||
          (typeof data?.error === 'string' && data.error) ||
          (raw.trim().length > 0 && raw.length < 400 ? raw.trim() : '') ||
          `Request failed (${res.status}).${hint} Set ANTHROPIC_API_KEY in .env if missing.`;
        throw new Error(msg);
      }
      const { title: t, description: d, questions: qs } = scaffoldFromAI(data as AISurvey);
      setTitle(t);
      setDescription(d);
      setQuestions(qs);
      setAiPanelOpen(false);
      setAiPrompt('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate survey. Check your API key and try again.';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  // Question operations
  const updateQuestion = (i: number, q: Question) => {
    setQuestions(prev => prev.map((old, idx) => idx === i ? q : old));
  };
  const deleteQuestion = (i: number) => setQuestions(prev => prev.filter((_, idx) => idx !== i));
  const moveUp   = (i: number) => setQuestions(prev => { const a = [...prev]; [a[i-1], a[i]] = [a[i], a[i-1]]; return a; });
  const moveDown = (i: number) => setQuestions(prev => { const a = [...prev]; [a[i], a[i+1]] = [a[i+1], a[i]]; return a; });

  const currentShareId = existingId ? (getSurvey(existingId)?.shareId ?? shareId) : shareId;

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      {/* Sticky header */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        background: 'rgba(246,243,238,0.9)',
        backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        <div className="page-wrap" style={{ display: 'flex', alignItems: 'center', gap: 12, height: 60 }}>
          <Link to="/" className="btn btn-ghost btn-sm" style={{ flexShrink: 0 }}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9 2L3 7l6 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Back
          </Link>

          <div className="divider" style={{ width: 1, height: 24, margin: '0 4px' }} />

          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              fontFamily: 'var(--font-serif)',
              fontSize: '1.1rem',
              fontWeight: 500,
              padding: '4px 0',
              boxShadow: 'none',
              outline: 'none',
              color: 'var(--ink)',
            }}
            placeholder="Survey title…"
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {saving && (
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-4)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <div className="spinner" style={{ width: 12, height: 12, borderWidth: 1.5 }} /> Saving…
              </span>
            )}
            {saved && (
              <span style={{ fontSize: '0.78rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Saved
              </span>
            )}
            <button className="btn btn-secondary btn-sm" onClick={save}>Save</button>
            <button className="btn btn-primary btn-sm" onClick={handleSaveAndShare}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="11" cy="3" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="3" cy="7" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="11" cy="11" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M4.5 6l5-2.5M4.5 8l5 2.5" stroke="currentColor" strokeWidth="1.2"/>
              </svg>
              Share
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <div className="page-wrap" style={{ paddingTop: 36, paddingBottom: 80 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr min(380px, 38%)', gap: 28, alignItems: 'start' }}>

            {/* Left: questions */}
            <div>
              {/* Description */}
              <div style={{ marginBottom: 28 }}>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Survey description (optional)…"
                  rows={2}
                  style={{ fontSize: '0.95rem', color: 'var(--ink-2)' }}
                />
              </div>

              {/* Questions */}
              <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {questions.map((q, i) => (
                  <QuestionEditor
                    key={q.id}
                    question={q}
                    index={i}
                    total={questions.length}
                    onChange={updated => updateQuestion(i, updated)}
                    onDelete={() => deleteQuestion(i)}
                    onMoveUp={() => moveUp(i)}
                    onMoveDown={() => moveDown(i)}
                  />
                ))}
              </div>

              {/* Add question */}
              <button
                className="btn btn-secondary"
                style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}
                onClick={() => setQuestions(prev => [...prev, newQuestion()])}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                Add question
              </button>
            </div>

            {/* Right: AI panel + stats */}
            <div style={{ position: 'sticky', top: 76, display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* AI generation */}
              <div className="card" style={{ overflow: 'hidden' }}>
                <button
                  onClick={() => setAiPanelOpen(p => !p)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 20px',
                    background: 'transparent',
                    color: 'var(--ink)',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.9rem',
                    fontWeight: 500,
                    gap: 8,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{
                      width: 28, height: 28,
                      borderRadius: 8,
                      background: 'linear-gradient(135deg, var(--accent) 0%, var(--gold) 100%)',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M7 1l1.5 4H13l-3.5 2.5 1.5 4L7 9 3 11.5l1.5-4L1 5h4.5z" fill="white"/>
                      </svg>
                    </span>
                    Generate with AI
                  </span>
                  <svg
                    width="14" height="14" viewBox="0 0 14 14" fill="none"
                    style={{ transform: aiPanelOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
                  >
                    <path d="M2 4l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>

                {aiPanelOpen && (
                  <div
                    className="anim-fade-up"
                    style={{ padding: '0 20px 20px', borderTop: '1px solid var(--border)' }}
                  >
                    <p style={{ fontSize: '0.83rem', color: 'var(--ink-3)', margin: '14px 0 10px', lineHeight: 1.5 }}>
                      Describe the survey you need — topic, audience, goal — and AI will generate it.
                    </p>
                    <textarea
                      value={aiPrompt}
                      onChange={e => setAiPrompt(e.target.value)}
                      placeholder="e.g. Customer satisfaction survey for a SaaS product, focused on onboarding experience…"
                      rows={4}
                      style={{ fontSize: '0.88rem', marginBottom: 10 }}
                      onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) generateSurvey(); }}
                    />
                    {aiError && (
                      <p style={{ fontSize: '0.82rem', color: 'var(--danger)', marginBottom: 10 }}>{aiError}</p>
                    )}
                    <button
                      className="btn btn-primary"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={generateSurvey}
                      disabled={aiLoading || !aiPrompt.trim()}
                    >
                      {aiLoading ? (
                        <><div className="spinner" />Generating…</>
                      ) : (
                        <>Generate survey</>
                      )}
                    </button>
                    <p style={{ fontSize: '0.75rem', color: 'var(--ink-4)', marginTop: 8, textAlign: 'center' }}>
                      ⌘↵ to generate
                    </p>
                  </div>
                )}
              </div>

              {/* Survey stats */}
              <div className="card" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p className="mono" style={{ color: 'var(--ink-3)' }}>Survey info</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { label: 'Questions', value: questions.length },
                    { label: 'Required', value: questions.filter(q => q.required).length },
                    { label: 'Optional', value: questions.filter(q => !q.required).length },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--ink-3)' }}>{label}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink)' }}>{value}</span>
                    </div>
                  ))}
                </div>
                <div className="divider" style={{ margin: '4px 0' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p style={{ fontSize: '0.8rem', color: 'var(--ink-3)' }}>Question types</p>
                  {(['multiple_choice', 'short_text', 'long_text', 'rating', 'yes_no'] as const).map(type => {
                    const count = questions.filter(q => q.type === type).length;
                    if (count === 0) return null;
                    const labels = { multiple_choice: 'Multiple choice', short_text: 'Short answer', long_text: 'Long answer', rating: 'Rating', yes_no: 'Yes/No' };
                    return (
                      <div key={type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--ink-2)' }}>{labels[type]}</span>
                        <span className="badge badge-neutral" style={{ padding: '1px 8px', fontSize: '0.72rem' }}>{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Preview links */}
              {existingId && (
                <div className="card" style={{ padding: '16px 20px' }}>
                  <p className="mono" style={{ color: 'var(--ink-3)', marginBottom: 12 }}>Preview</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <a
                      href={`/survey/${currentShareId}/form`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                      style={{ justifyContent: 'center' }}
                    >
                      Open form mode ↗
                    </a>
                    <a
                      href={`/survey/${currentShareId}/chat`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                      style={{ justifyContent: 'center' }}
                    >
                      Open chat mode ↗
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {showShare && (
        <ShareModal
          shareId={currentShareId}
          title={title}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}
