interface Props {
  answered: number;
  total: number;
  label?: string;
}

export default function ProgressBar({ answered, total, label }: Props) {
  const pct = total === 0 ? 0 : Math.round((answered / total) * 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label !== undefined ? (
        <span style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>
          {label}
        </span>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>
            Progress
          </span>
          <span style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-3)' }}>
            {answered} / {total}
          </span>
        </div>
      )}
      <div style={{
        height: 5,
        background: 'var(--border)',
        borderRadius: 99,
        overflow: 'hidden',
      }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: pct === 100 ? 'var(--success)' : 'var(--accent)',
          borderRadius: 99,
          transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        }} />
      </div>
    </div>
  );
}
