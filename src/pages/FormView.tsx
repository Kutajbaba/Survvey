import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Survey, Answer } from '../types';
import { getSurveyByShareId, saveResponse } from '../storage';
import ProgressBar from '../components/ProgressBar';

type AnswerMap = Record<string, Answer>;

export default function FormView() {
  const { shareId } = useParams<{ shareId: string }>();
  const navigate = useNavigate();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const responseId = useRef(crypto.randomUUID());

  useEffect(() => {
    if (!shareId) return;
    const s = getSurveyByShareId(shareId);
    if (s) setSurvey(s);
    else setNotFound(true);
  }, [shareId]);

  const setAnswer = (questionId: string, value: string | number) => {
    setAnswers(prev => ({ ...prev, [questionId]: { questionId, value } }));
    setErrors(prev => { const n = { ...prev }; delete n[questionId]; return n; });
  };

  const answeredCount = survey
    ? survey.questions.filter(q => answers[q.id]?.value !== undefined && answers[q.id]?.value !== '').length
    : 0;

  const validate = () => {
    if (!survey) return false;
    const errs: Record<string, string> = {};
    survey.questions.forEach(q => {
      if (q.required) {
        const a = answers[q.id];
        if (!a || a.value === '' || a.value === undefined || a.value === null) {
          errs[q.id] = 'This question is required.';
        }
      }
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate() || !survey) return;
    saveResponse({
      id: responseId.current,
      surveyId: survey.id,
      answers,
      completedAt: Date.now(),
      currentQuestionIndex: survey.questions.length,
    });
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (notFound) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="card" style={{ padding: '48px 40px', textAlign: 'center', maxWidth: 400 }}>
        <h2 style={{ marginBottom: 12 }}>Survey not found</h2>
        <p style={{ color: 'var(--ink-3)' }}>This link may be invalid.</p>
      </div>
    </div>
  );

  if (!survey) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner spinner-lg" />
    </div>
  );

  if (submitted) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
      <div className="card anim-fade-up" style={{ maxWidth: 480, width: '100%', padding: '56px 44px', textAlign: 'center' }}>
        <div style={{
          width: 64, height: 64, borderRadius: 20,
          background: 'var(--success-lite)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 24px',
        }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M5 14l7 7 11-11" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h2 style={{ marginBottom: 12 }}>Thank you!</h2>
        <p style={{ color: 'var(--ink-3)', marginBottom: 28 }}>
          Your response to <em>{survey.title}</em> has been submitted successfully.
        </p>
        <button
          className="btn btn-secondary"
          onClick={() => navigate(`/survey/${shareId}`)}
        >
          Back to survey
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100dvh' }}>
      {/* Sticky progress header */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(246,243,238,0.9)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        padding: '14px 24px',
      }}>
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          <ProgressBar answered={answeredCount} total={survey.questions.length} />
        </div>
      </header>

      <div style={{ maxWidth: 680, margin: '0 auto', padding: '40px 24px 80px' }}>
        {/* Title */}
        <div className="anim-fade-up" style={{ marginBottom: 40 }}>
          <p className="mono" style={{ color: 'var(--ink-3)', marginBottom: 8 }}>Form</p>
          <h1 style={{ marginBottom: 10 }}>{survey.title}</h1>
          {survey.description && (
            <p style={{ color: 'var(--ink-2)', fontSize: '1rem', lineHeight: 1.6 }}>{survey.description}</p>
          )}
        </div>

        {/* Questions */}
        <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {survey.questions.map((q, i) => {
            const answer = answers[q.id];
            const error = errors[q.id];

            return (
              <div
                key={q.id}
                className="card anim-fade-up"
                style={{
                  padding: '24px 26px',
                  border: error ? '1.5px solid var(--danger)' : undefined,
                  transition: 'border-color 0.2s',
                }}
              >
                {/* Question header */}
                <div style={{ marginBottom: 16 }}>
                  <span className="mono" style={{ color: 'var(--ink-4)', fontSize: '0.7rem', display: 'block', marginBottom: 4 }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', fontWeight: 500, lineHeight: 1.4 }}>
                    {q.text}
                    {q.required && <span style={{ color: 'var(--danger)', marginLeft: 4 }}>*</span>}
                  </p>
                </div>

                {/* Answer input */}
                {q.type === 'short_text' && (
                  <input
                    type="text"
                    placeholder="Your answer…"
                    value={(answer?.value as string) ?? ''}
                    onChange={e => setAnswer(q.id, e.target.value)}
                  />
                )}

                {q.type === 'long_text' && (
                  <textarea
                    placeholder="Your answer…"
                    rows={4}
                    value={(answer?.value as string) ?? ''}
                    onChange={e => setAnswer(q.id, e.target.value)}
                  />
                )}

                {q.type === 'yes_no' && (
                  <div style={{ display: 'flex', gap: 10 }}>
                    {['Yes', 'No'].map(opt => (
                      <button
                        key={opt}
                        className={answer?.value === opt ? 'btn btn-primary' : 'btn btn-secondary'}
                        onClick={() => setAnswer(q.id, opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {q.type === 'multiple_choice' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(q.options ?? []).map(opt => {
                      const selected = answer?.value === opt;
                      return (
                        <label
                          key={opt}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '10px 14px',
                            borderRadius: 8,
                            border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--border)'}`,
                            background: selected ? 'var(--accent-lite)' : 'transparent',
                            cursor: 'pointer',
                            transition: 'all 0.15s',
                            fontSize: '0.9rem',
                          }}
                        >
                          <div style={{
                            width: 16, height: 16,
                            borderRadius: '50%',
                            border: `2px solid ${selected ? 'var(--accent)' : 'var(--border-dark)'}`,
                            background: selected ? 'var(--accent)' : 'transparent',
                            transition: 'all 0.15s',
                            flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            {selected && (
                              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff' }} />
                            )}
                          </div>
                          <input
                            type="radio"
                            name={q.id}
                            value={opt}
                            checked={selected}
                            onChange={() => setAnswer(q.id, opt)}
                            style={{ display: 'none' }}
                          />
                          {opt}
                        </label>
                      );
                    })}
                  </div>
                )}

                {q.type === 'rating' && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {Array.from({ length: q.maxRating ?? 5 }, (_, idx) => idx + 1).map(n => {
                      const selected = answer?.value === n;
                      return (
                        <button
                          key={n}
                          onClick={() => setAnswer(q.id, n)}
                          style={{
                            width: 44, height: 44,
                            borderRadius: 10,
                            border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--border)'}`,
                            background: selected ? 'var(--accent)' : 'var(--bg-card)',
                            color: selected ? '#fff' : 'var(--ink)',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.9rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.15s var(--ease-spring)',
                            transform: selected ? 'scale(1.1)' : 'scale(1)',
                          }}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                )}

                {error && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--danger)', marginTop: 8 }}>{error}</p>
                )}
              </div>
            );
          })}
        </div>

        {/* Submit */}
        <div style={{ marginTop: 32, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleSubmit}
          >
            Submit response
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          {Object.keys(errors).length > 0 && (
            <p style={{ fontSize: '0.85rem', color: 'var(--danger)' }}>
              Please answer all required questions.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
