import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Survey, Answer } from '../types';
import { getSurveyByShareId, saveResponse } from '../storage';

type AnswerMap = Record<string, Answer>;

// ── Answer input component ───────────────────────────────────────────────────
function AnswerInput({
  question,
  value,
  onChange,
  onNext,
}: {
  question: Survey['questions'][0];
  value: string | number | undefined;
  onChange: (v: string | number) => void;
  onNext: () => void;
}) {
  if (question.type === 'yes_no') {
    return (
      <div style={{ display: 'flex', gap: 10 }}>
        {['Yes', 'No'].map(opt => (
          <button
            key={opt}
            className={value === opt ? 'btn btn-primary btn-lg' : 'btn btn-secondary btn-lg'}
            onClick={() => { onChange(opt); setTimeout(onNext, 300); }}
          >
            {opt}
          </button>
        ))}
      </div>
    );
  }

  if (question.type === 'multiple_choice') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {(question.options ?? []).map(opt => {
          const selected = value === opt;
          return (
            <button
              key={opt}
              onClick={() => { onChange(opt); setTimeout(onNext, 350); }}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 18px',
                borderRadius: 10,
                border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--border)'}`,
                background: selected ? 'var(--accent-lite)' : 'var(--bg-card)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.95rem',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.15s var(--ease-spring)',
                transform: selected ? 'scale(1.01)' : 'scale(1)',
              }}
            >
              <div style={{
                width: 18, height: 18,
                borderRadius: '50%',
                border: `2px solid ${selected ? 'var(--accent)' : 'var(--border-dark)'}`,
                background: selected ? 'var(--accent)' : 'transparent',
                transition: 'all 0.15s',
                flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {selected && <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#fff' }} />}
              </div>
              {opt}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === 'rating') {
    const max = question.maxRating ?? 5;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {Array.from({ length: max }, (_, i) => i + 1).map(n => {
            const selected = value === n;
            return (
              <button
                key={n}
                onClick={() => onChange(n)}
                style={{
                  width: 52, height: 52,
                  borderRadius: 12,
                  border: `2px solid ${selected ? 'var(--accent)' : 'var(--border)'}`,
                  background: selected ? 'var(--accent)' : 'var(--bg-card)',
                  color: selected ? '#fff' : 'var(--ink)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '1rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s var(--ease-spring)',
                  transform: selected ? 'scale(1.12)' : 'scale(1)',
                }}
              >
                {n}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--ink-4)', fontFamily: 'var(--font-mono)' }}>
          <span>1 — Low</span>
          <span>{max} — High</span>
        </div>
      </div>
    );
  }

  // short_text / long_text
  return (
    <form onSubmit={e => { e.preventDefault(); if (value !== '' && value !== undefined) onNext(); }}>
      {question.type === 'long_text' ? (
        <textarea
          autoFocus
          rows={4}
          value={(value as string) ?? ''}
          onChange={e => onChange(e.target.value)}
          placeholder="Type your answer…"
          style={{ fontSize: '1rem', marginBottom: 12 }}
        />
      ) : (
        <input
          autoFocus
          type="text"
          value={(value as string) ?? ''}
          onChange={e => onChange(e.target.value)}
          placeholder="Type your answer…"
          style={{ fontSize: '1rem', marginBottom: 12 }}
        />
      )}
      <p style={{ fontSize: '0.78rem', color: 'var(--ink-4)', fontFamily: 'var(--font-mono)' }}>Press Enter or click Next ↓</p>
    </form>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export default function ChatView() {
  const { shareId } = useParams<{ shareId: string }>();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [draftValue, setDraftValue] = useState<string | number>('');
  const [submitted, setSubmitted] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [animKey, setAnimKey] = useState(0);

  const responseId = useRef(crypto.randomUUID());

  useEffect(() => {
    if (!shareId) return;
    const s = getSurveyByShareId(shareId);
    if (s) setSurvey(s);
    else setNotFound(true);
  }, [shareId]);

  // Sync draft value when navigating between questions
  useEffect(() => {
    if (!survey) return;
    const q = survey.questions[currentIndex];
    if (!q) return;
    const existing = answers[q.id];
    setDraftValue(existing?.value ?? '');
    setValidationError('');
    setAnimKey(k => k + 1);
  }, [currentIndex, survey]);

  // Persist progress on every answer change
  useEffect(() => {
    if (!survey) return;
    saveResponse({
      id: responseId.current,
      surveyId: survey.id,
      answers,
      currentQuestionIndex: currentIndex,
    });
  }, [answers, currentIndex, survey]);

  if (notFound) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="card" style={{ padding: '48px 40px', textAlign: 'center', maxWidth: 400 }}>
        <h2 style={{ marginBottom: 12 }}>Survey not found</h2>
      </div>
    </div>
  );

  if (!survey) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner spinner-lg" />
    </div>
  );

  const question = survey.questions[currentIndex];
  const total = survey.questions.length;
  const isLast = currentIndex === total - 1;
  const pct = Math.round(((currentIndex) / total) * 100);

  const saveCurrentDraft = () => {
    if (draftValue === '' || draftValue === undefined) return false;
    setAnswers(prev => ({
      ...prev,
      [question.id]: { questionId: question.id, value: draftValue },
    }));
    return true;
  };

  const handleNext = () => {
    setValidationError('');
    const hasValue = draftValue !== '' && draftValue !== undefined;
    if (question.required && !hasValue) {
      setValidationError('Please answer this question before continuing.');
      return;
    }
    if (hasValue) {
      setAnswers(prev => ({
        ...prev,
        [question.id]: { questionId: question.id, value: draftValue },
      }));
    }
    if (isLast) {
      // Submit
      const finalAnswers = hasValue
        ? { ...answers, [question.id]: { questionId: question.id, value: draftValue } }
        : answers;
      // Final required check
      const missing = survey.questions.filter(q => q.required && !finalAnswers[q.id]?.value && finalAnswers[q.id]?.value !== 0);
      if (missing.length > 0) {
        setValidationError('Please answer this required question.');
        return;
      }
      saveResponse({
        id: responseId.current,
        surveyId: survey.id,
        answers: finalAnswers,
        completedAt: Date.now(),
        currentQuestionIndex: total,
      });
      setSubmitted(true);
    } else {
      setCurrentIndex(i => i + 1);
    }
  };

  const handleBack = () => {
    saveCurrentDraft();
    setCurrentIndex(i => Math.max(0, i - 1));
  };

  if (submitted) {
    return (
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
          <p className="mono" style={{ color: 'var(--success)', marginBottom: 12 }}>Complete</p>
          <h2 style={{ marginBottom: 12 }}>Thank you!</h2>
          <p style={{ color: 'var(--ink-3)', marginBottom: 28 }}>
            Your response to <em>{survey.title}</em> has been recorded.
          </p>
          <button className="btn btn-secondary" onClick={() => navigate(`/survey/${shareId}`)}>
            Back to survey
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--bg)',
    }}>
      {/* Top progress bar */}
      <div style={{
        height: 4,
        background: 'var(--border)',
        position: 'fixed',
        top: 0, left: 0, right: 0,
        zIndex: 100,
      }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: 'var(--accent)',
          transition: 'width 0.5s var(--ease-out)',
        }} />
      </div>

      {/* Header */}
      <header style={{
        padding: '20px 24px 16px',
        borderBottom: '1px solid var(--border)',
        background: 'rgba(246,243,238,0.9)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate(`/survey/${shareId}`)}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9 2L3 7l6 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <span style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1rem',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: 240,
          }}>{survey.title}</span>
        </div>
        <span className="mono" style={{ color: 'var(--ink-3)', fontSize: '0.72rem' }}>
          {currentIndex + 1} / {total}
        </span>
      </header>

      {/* Chat area */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px 24px',
      }}>
        <div style={{ width: '100%', maxWidth: 600 }}>
          {/* Previously answered questions as "chat messages" */}
          <div style={{ marginBottom: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {survey.questions.slice(0, currentIndex).map((q, i) => {
              const a = answers[q.id];
              if (!a) return null;
              return (
                <div key={q.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {/* Question bubble */}
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: 10,
                      background: 'var(--accent-lite)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                        <path d="M6.5 1l1.2 3.3H11L8.4 6.7l1.2 3.3L6.5 8 3.4 10l1.2-3.3L2 4.3h3.3z" fill="var(--accent)"/>
                      </svg>
                    </div>
                    <div style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px 12px 12px 3px',
                      padding: '10px 14px',
                      fontSize: '0.88rem',
                      color: 'var(--ink-2)',
                      maxWidth: '80%',
                      lineHeight: 1.5,
                    }}>
                      <span className="mono" style={{ color: 'var(--ink-4)', fontSize: '0.65rem', display: 'block', marginBottom: 2 }}>
                        Q{String(i+1).padStart(2,'0')}
                      </span>
                      {q.text}
                    </div>
                  </div>
                  {/* Answer bubble */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <div style={{
                      background: 'var(--accent)',
                      color: '#fff',
                      borderRadius: '12px 12px 3px 12px',
                      padding: '10px 14px',
                      fontSize: '0.9rem',
                      maxWidth: '70%',
                      lineHeight: 1.4,
                    }}>
                      {String(a.value)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Current question */}
          <div
            key={animKey}
            className="anim-fade-up"
            style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
          >
            {/* Question bubble */}
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
              <div style={{
                width: 36, height: 36, borderRadius: 12,
                background: 'linear-gradient(135deg, var(--accent), var(--accent-mid))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1l1.5 4H14l-3.5 2.5 1.5 4L8 9 4 11.5l1.5-4L2 5h4.5z" fill="white"/>
                </svg>
              </div>
              <div
                className="card"
                style={{
                  flex: 1,
                  padding: '18px 20px',
                  borderRadius: '14px 14px 14px 4px',
                }}
              >
                {question.required && (
                  <span className="mono" style={{ color: 'var(--danger)', fontSize: '0.65rem', display: 'block', marginBottom: 4 }}>
                    Required
                  </span>
                )}
                <p style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 'clamp(1.1rem, 2.5vw, 1.4rem)',
                  fontWeight: 500,
                  lineHeight: 1.4,
                }}>{question.text}</p>
              </div>
            </div>

            {/* Answer area */}
            <div style={{ paddingLeft: 48 }}>
              <AnswerInput
                question={question}
                value={draftValue}
                onChange={setDraftValue}
                onNext={handleNext}
              />
              {validationError && (
                <p style={{ fontSize: '0.83rem', color: 'var(--danger)', marginTop: 10 }}>{validationError}</p>
              )}
            </div>

            {/* Navigation */}
            <div style={{ paddingLeft: 48, display: 'flex', gap: 10, alignItems: 'center' }}>
              {currentIndex > 0 && (
                <button className="btn btn-secondary" onClick={handleBack}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M9 2L3 7l6 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Back
                </button>
              )}
              <button
                className="btn btn-primary"
                onClick={handleNext}
                disabled={question.required && (draftValue === '' || draftValue === undefined)}
              >
                {isLast ? 'Submit' : 'Next'}
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M5 2l6 5-6 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {!question.required && (
                <button className="btn btn-ghost btn-sm" onClick={handleNext} style={{ color: 'var(--ink-4)' }}>
                  Skip
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
