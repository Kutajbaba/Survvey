import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Survey } from '../types';
import { getAllSurveys, deleteSurvey, getResponsesForSurvey } from '../storage';
import ShareModal from '../components/ShareModal';

export default function Dashboard() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [shareTarget, setShareTarget] = useState<Survey | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = () => setSurveys(getAllSurveys());
  useEffect(() => { load(); }, []);

  const handleDelete = (id: string) => {
    deleteSurvey(id);
    setDeleteConfirm(null);
    load();
  };

  const responseCount = (surveyId: string) => getResponsesForSurvey(surveyId).length;

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      {/* Nav */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        background: 'rgba(246,243,238,0.85)',
        backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        <div className="page-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 500 }}>Survvey</span>
            <span className="mono" style={{ color: 'var(--ink-4)' }}>v1</span>
          </div>
          <Link to="/create" className="btn btn-primary btn-sm">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
            </svg>
            New survey
          </Link>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <div className="page-wrap" style={{ paddingTop: 48, paddingBottom: 64 }}>
          {/* Hero */}
          <div className="anim-fade-up" style={{ marginBottom: 48 }}>
            <p className="mono" style={{ color: 'var(--gold)', marginBottom: 8 }}>Researcher dashboard</p>
            <h1 style={{ marginBottom: 12 }}>Your surveys</h1>
            <p style={{ color: 'var(--ink-3)', maxWidth: 480, fontSize: '1rem' }}>
              Create AI-powered surveys or build manually. Share via form or conversational chat.
            </p>
          </div>

          {surveys.length === 0 ? (
            /* Empty state */
            <div className="card anim-fade-up" style={{ animationDelay: '60ms' }}>
              <div className="empty-state">
                <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
                  <rect x="8" y="10" width="40" height="36" rx="5" stroke="var(--ink-3)" strokeWidth="1.5"/>
                  <path d="M18 20h20M18 28h14M18 36h10" stroke="var(--ink-3)" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <h3>No surveys yet</h3>
                <p style={{ fontSize: '0.9rem', maxWidth: 300 }}>
                  Create your first survey with AI generation or start from scratch.
                </p>
                <Link to="/create" className="btn btn-primary" style={{ marginTop: 8 }}>
                  Create your first survey
                </Link>
              </div>
            </div>
          ) : (
            <div
              className="stagger"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}
            >
              {surveys.map(survey => {
                const count = responseCount(survey.id);
                return (
                  <div
                    key={survey.id}
                    className="card anim-fade-up"
                    style={{
                      padding: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 16,
                      cursor: 'pointer',
                      transition: 'box-shadow 0.2s, transform 0.2s',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 32px rgba(0,0,0,0.10)';
                      (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLDivElement).style.boxShadow = '';
                      (e.currentTarget as HTMLDivElement).style.transform = '';
                    }}
                    onClick={() => navigate(`/create/${survey.id}`)}
                  >
                    {/* Card top */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p className="mono" style={{ color: 'var(--ink-4)', marginBottom: 4 }}>
                          {formatDate(survey.createdAt)}
                        </p>
                        <h3 style={{
                          fontSize: '1.15rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>{survey.title}</h3>
                      </div>
                      <div
                        style={{
                          width: 42, height: 42, borderRadius: 10,
                          background: 'var(--accent-lite)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                          <rect x="2" y="3" width="14" height="12" rx="2" stroke="var(--accent)" strokeWidth="1.4"/>
                          <path d="M5 7h8M5 10h5" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round"/>
                        </svg>
                      </div>
                    </div>

                    {/* Description */}
                    {survey.description && (
                      <p style={{
                        fontSize: '0.88rem',
                        color: 'var(--ink-3)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        lineHeight: 1.5,
                      }}>{survey.description}</p>
                    )}

                    {/* Meta */}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-neutral">{survey.questions.length} questions</span>
                      <span className="badge badge-accent">{count} response{count !== 1 ? 's' : ''}</span>
                    </div>

                    <div className="divider" style={{ margin: '0' }} />

                    {/* Actions */}
                    <div
                      style={{ display: 'flex', gap: 8 }}
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => setShareTarget(survey)}
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <circle cx="11" cy="3" r="1.5" stroke="currentColor" strokeWidth="1.3"/>
                          <circle cx="3" cy="7" r="1.5" stroke="currentColor" strokeWidth="1.3"/>
                          <circle cx="11" cy="11" r="1.5" stroke="currentColor" strokeWidth="1.3"/>
                          <path d="M4.5 6l5-2.5M4.5 8l5 2.5" stroke="currentColor" strokeWidth="1.3"/>
                        </svg>
                        Share
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => navigate(`/create/${survey.id}`)}
                        title="Edit"
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M8.5 2.5l3 3-7 7H1.5v-3l7-7z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                        </svg>
                      </button>
                      {deleteConfirm === survey.id ? (
                        <>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(survey.id)}>Confirm</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => setDeleteConfirm(null)}>Cancel</button>
                        </>
                      ) : (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setDeleteConfirm(survey.id)}
                          title="Delete"
                          style={{ color: 'var(--ink-4)' }}
                        >
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M2 3.5h10M5.5 3.5V2h3v1.5M5.5 6v4.5M8.5 6v4.5M3.5 3.5l.5 8h6l.5-8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {shareTarget && (
        <ShareModal
          shareId={shareTarget.shareId}
          title={shareTarget.title}
          onClose={() => setShareTarget(null)}
        />
      )}
    </div>
  );
}
