import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Survey } from '../types';
import { getSurveyByShareId } from '../storage';

export default function SurveyLanding() {
  const { shareId } = useParams<{ shareId: string }>();
  const navigate = useNavigate();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!shareId) return;
    const s = getSurveyByShareId(shareId);
    if (s) setSurvey(s);
    else setNotFound(true);
  }, [shareId]);

  if (notFound) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card anim-fade-up" style={{ padding: '48px 40px', maxWidth: 420, textAlign: 'center' }}>
          <p className="mono" style={{ color: 'var(--ink-4)', marginBottom: 12 }}>404</p>
          <h2 style={{ marginBottom: 12 }}>Survey not found</h2>
          <p style={{ color: 'var(--ink-3)', fontSize: '0.9rem' }}>
            This link may be invalid or the survey has been deleted.
          </p>
        </div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
      <div className="card anim-fade-up" style={{ width: '100%', maxWidth: 560, padding: '48px 44px' }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <p className="mono" style={{ color: 'var(--gold)', marginBottom: 10 }}>Survey</p>
          <h1 style={{ marginBottom: 12 }}>{survey.title}</h1>
          {survey.description && (
            <p style={{ color: 'var(--ink-2)', fontSize: '1rem', lineHeight: 1.6 }}>{survey.description}</p>
          )}
        </div>

        {/* Meta */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 36 }}>
          <span className="badge badge-neutral">{survey.questions.length} question{survey.questions.length !== 1 ? 's' : ''}</span>
          <span className="badge badge-neutral">{survey.questions.filter(q => q.required).length} required</span>
        </div>

        {/* Mode selector */}
        <p className="mono" style={{ color: 'var(--ink-3)', marginBottom: 16 }}>Choose your experience</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Form mode */}
          <button
            className="card"
            style={{
              display: 'flex', alignItems: 'center', gap: 16,
              padding: '20px 22px', textAlign: 'left',
              cursor: 'pointer', border: '1px solid var(--border)',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent)';
              (e.currentTarget as HTMLButtonElement).style.background = 'var(--accent-lite)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = '';
              (e.currentTarget as HTMLButtonElement).style.background = '';
            }}
            onClick={() => navigate(`/survey/${shareId}/form`)}
          >
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'var(--bg-inset)', border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <rect x="3" y="3" width="14" height="14" rx="2.5" stroke="var(--accent)" strokeWidth="1.4"/>
                <path d="M6 7.5h8M6 10.5h8M6 13.5h5" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: 2 }}>Traditional form</div>
              <div style={{ fontSize: '0.83rem', color: 'var(--ink-3)' }}>All questions visible at once. Scroll and submit.</div>
            </div>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ color: 'var(--ink-4)', flexShrink: 0 }}>
              <path d="M5 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          {/* Chat mode */}
          <button
            className="card"
            style={{
              display: 'flex', alignItems: 'center', gap: 16,
              padding: '20px 22px', textAlign: 'left',
              cursor: 'pointer', border: '1px solid var(--border)',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--gold)';
              (e.currentTarget as HTMLButtonElement).style.background = 'var(--gold-lite)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = '';
              (e.currentTarget as HTMLButtonElement).style.background = '';
            }}
            onClick={() => navigate(`/survey/${shareId}/chat`)}
          >
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'var(--bg-inset)', border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M3 4.5C3 3.67 3.67 3 4.5 3h11c.83 0 1.5.67 1.5 1.5v8c0 .83-.67 1.5-1.5 1.5H7l-4 3V4.5z" stroke="var(--gold)" strokeWidth="1.4" strokeLinejoin="round"/>
                <circle cx="7.5" cy="8.5" r="1" fill="var(--gold)"/>
                <circle cx="10" cy="8.5" r="1" fill="var(--gold)"/>
                <circle cx="12.5" cy="8.5" r="1" fill="var(--gold)"/>
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: 2 }}>Conversational chat</div>
              <div style={{ fontSize: '0.83rem', color: 'var(--ink-3)' }}>One question at a time. Feels like a conversation.</div>
            </div>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ color: 'var(--ink-4)', flexShrink: 0 }}>
              <path d="M5 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
