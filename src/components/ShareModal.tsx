import { useState, useEffect, useRef } from 'react';

interface Props {
  shareId: string;
  title: string;
  onClose: () => void;
}

export default function ShareModal({ shareId, title, onClose }: Props) {
  const [copied, setCopied] = useState<'form' | 'chat' | 'root' | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const base = `${window.location.origin}/survey/${shareId}`;
  const links = [
    { key: 'root' as const, label: 'Landing page', url: base, desc: 'Participant chooses their preferred mode' },
    { key: 'form' as const, label: 'Form mode',    url: `${base}/form`, desc: 'Traditional scrollable form' },
    { key: 'chat' as const, label: 'Chat mode',    url: `${base}/chat`, desc: 'Conversational, one question at a time' },
  ];

  const copy = async (key: 'form' | 'chat' | 'root', url: string) => {
    await navigator.clipboard.writeText(url);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      ref={overlayRef}
      onClick={e => { if (e.target === overlayRef.current) onClose(); }}
      className="anim-fade-in"
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(28,26,23,0.55)',
        backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        className="card anim-fade-up"
        style={{ width: '100%', maxWidth: 520, padding: '32px 32px 28px' }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <div>
            <p className="mono" style={{ color: 'var(--ink-3)', marginBottom: 6 }}>Share survey</p>
            <h2 style={{ fontSize: '1.5rem' }}>{title}</h2>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <p style={{ color: 'var(--ink-3)', fontSize: '0.9rem', marginBottom: 28 }}>
          Share one of these links with your participants.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {links.map(({ key, label, url, desc }) => (
            <div key={key} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '14px 16px',
              background: 'var(--bg-inset)',
              border: '1px solid var(--border)',
              borderRadius: 10,
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: '0.9rem', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-3)', marginBottom: 4 }}>{desc}</div>
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  color: 'var(--accent)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>{url}</div>
              </div>
              <button
                className={`btn btn-sm ${copied === key ? 'btn-secondary' : 'btn-primary'}`}
                style={{ flexShrink: 0 }}
                onClick={() => copy(key, url)}
              >
                {copied === key ? (
                  <>
                    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                      <path d="M2 6.5l3 3 6-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Copied
                  </>
                ) : 'Copy'}
              </button>
            </div>
          ))}
        </div>

        <div className="divider" style={{ margin: '24px 0 20px' }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
