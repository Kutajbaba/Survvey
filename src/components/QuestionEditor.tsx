import { useRef } from 'react';
import type { Question, QuestionType } from '../types';

interface Props {
  question: Question;
  index: number;
  total: number;
  onChange: (q: Question) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'Multiple choice',
  short_text:      'Short answer',
  long_text:       'Long answer',
  rating:          'Rating scale',
  yes_no:          'Yes / No',
};

const TYPE_ICONS: Record<QuestionType, string> = {
  multiple_choice: '⊙',
  short_text:      '—',
  long_text:       '≡',
  rating:          '★',
  yes_no:          '◑',
};

export default function QuestionEditor({ question, index, total, onChange, onDelete, onMoveUp, onMoveDown }: Props) {
  const dragHandle = useRef<HTMLDivElement>(null);

  const update = (patch: Partial<Question>) => onChange({ ...question, ...patch });

  const addOption = () => {
    const options = [...(question.options ?? []), ''];
    update({ options });
  };

  const updateOption = (i: number, val: string) => {
    const options = [...(question.options ?? [])];
    options[i] = val;
    update({ options });
  };

  const removeOption = (i: number) => {
    const options = (question.options ?? []).filter((_, idx) => idx !== i);
    update({ options });
  };

  return (
    <div
      className="card anim-fade-up"
      style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        {/* Drag handle + index */}
        <div ref={dragHandle} style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
          paddingTop: 2, flexShrink: 0,
        }}>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.7rem',
            color: 'var(--ink-4)',
            lineHeight: 1,
          }}>
            {String(index + 1).padStart(2, '0')}
          </span>
          <div style={{
            display: 'flex', flexDirection: 'column', gap: 3, cursor: 'grab',
            color: 'var(--ink-4)', padding: '2px 4px',
          }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
              <circle cx="3" cy="2" r="1.5"/><circle cx="9" cy="2" r="1.5"/>
              <circle cx="3" cy="6" r="1.5"/><circle cx="9" cy="6" r="1.5"/>
              <circle cx="3" cy="10" r="1.5"/><circle cx="9" cy="10" r="1.5"/>
            </svg>
          </div>
        </div>

        {/* Type badge */}
        <div style={{ flexShrink: 0, paddingTop: 1 }}>
          <span className="badge badge-accent" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
            {TYPE_ICONS[question.type]} {TYPE_LABELS[question.type]}
          </span>
        </div>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Actions */}
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button
            className="btn-icon btn-sm"
            onClick={onMoveUp}
            disabled={index === 0}
            title="Move up"
            style={{ opacity: index === 0 ? 0.3 : 1 }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 9l4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button
            className="btn-icon btn-sm"
            onClick={onMoveDown}
            disabled={index === total - 1}
            title="Move down"
            style={{ opacity: index === total - 1 ? 0.3 : 1 }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className="btn-icon btn-sm btn-danger" onClick={onDelete} title="Delete question">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 3.5h10M5.5 3.5V2h3v1.5M5.5 6v4.5M8.5 6v4.5M3.5 3.5l.5 8h6l.5-8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Question text */}
      <div>
        <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--ink-2)', display: 'block', marginBottom: 6 }}>
          Question text <span style={{ color: 'var(--danger)' }}>*</span>
        </label>
        <textarea
          value={question.text}
          onChange={e => update({ text: e.target.value })}
          placeholder="Enter your question…"
          rows={2}
          style={{ minHeight: 60 }}
        />
      </div>

      {/* Controls row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        {/* Type selector */}
        <div style={{ flex: '1 1 180px' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--ink-2)', display: 'block', marginBottom: 6 }}>
            Type
          </label>
          <select
            value={question.type}
            onChange={e => update({ type: e.target.value as QuestionType, options: e.target.value === 'multiple_choice' ? (question.options ?? ['Option 1', 'Option 2']) : undefined })}
          >
            {(Object.keys(TYPE_LABELS) as QuestionType[]).map(t => (
              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
            ))}
          </select>
        </div>

        {/* Rating max */}
        {question.type === 'rating' && (
          <div style={{ flex: '0 0 120px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--ink-2)', display: 'block', marginBottom: 6 }}>
              Max rating
            </label>
            <input
              type="number"
              min={2} max={10}
              value={question.maxRating ?? 5}
              onChange={e => update({ maxRating: Number(e.target.value) })}
            />
          </div>
        )}

        {/* Required toggle */}
        <label style={{
          display: 'flex', alignItems: 'center', gap: 8,
          fontSize: '0.85rem', fontWeight: 500, color: 'var(--ink-2)',
          cursor: 'pointer', paddingBottom: 2,
        }}>
          <div
            onClick={() => update({ required: !question.required })}
            style={{
              width: 36, height: 20,
              background: question.required ? 'var(--accent)' : 'var(--border-dark)',
              borderRadius: 99,
              position: 'relative',
              transition: 'background 0.2s',
              flexShrink: 0,
            }}
          >
            <div style={{
              position: 'absolute',
              top: 3, left: question.required ? 19 : 3,
              width: 14, height: 14,
              background: '#fff',
              borderRadius: '50%',
              transition: 'left 0.2s var(--ease-spring)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
            }} />
          </div>
          Required
        </label>
      </div>

      {/* Options editor for multiple_choice */}
      {question.type === 'multiple_choice' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--ink-2)' }}>Answer options</label>
          {(question.options ?? []).map((opt, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{
                width: 16, height: 16, borderRadius: '50%',
                border: '2px solid var(--border-dark)',
                flexShrink: 0,
              }} />
              <input
                type="text"
                value={opt}
                onChange={e => updateOption(i, e.target.value)}
                placeholder={`Option ${i + 1}`}
                style={{ flex: 1 }}
              />
              <button
                className="btn-icon btn-sm"
                onClick={() => removeOption(i)}
                style={{ color: 'var(--ink-4)' }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          ))}
          <button
            className="btn btn-ghost btn-sm"
            onClick={addOption}
            style={{ alignSelf: 'flex-start', color: 'var(--accent)' }}
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M6.5 1v11M1 6.5h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            Add option
          </button>
        </div>
      )}
    </div>
  );
}
