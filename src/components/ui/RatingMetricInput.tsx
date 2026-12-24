import React, {useState} from 'react';
import {Star} from 'lucide-react';
import {useApp} from '../../context/AppContext';

export const SCORE_LEVELS = [1, 2, 3, 4, 5] as const;

export function getScoreDescriptor(score: number | null, lang: 'es' | 'en'): string {
  if (score === null) {
    return lang === 'en' ? 'Not rated' : 'Sin puntuar';
  }
  const rounded = Math.min(5, Math.max(1, Math.round(score)));
  const labelsEs: Record<number, string> = {
    1: 'Deficiente',
    2: 'Mejorable',
    3: 'Aceptable',
    4: 'Muy buena',
    5: 'Excelente',
  };
  const labelsEn: Record<number, string> = {
    1: 'Poor',
    2: 'Needs work',
    3: 'Decent',
    4: 'Very good',
    5: 'Excellent',
  };
  return lang === 'en' ? labelsEn[rounded] : labelsEs[rounded];
}

interface RatingMetricInputProps {
  label: string;
  hint?: string;
  code?: string;
  value: number | null;
  onChange: (value: number) => void;
  highlighted?: boolean;
  onFocusRow?: () => void;
  compact?: boolean;
}

export const RatingMetricInput: React.FC<RatingMetricInputProps> = ({
  label,
  hint,
  code,
  value,
  onChange,
  highlighted = false,
  onFocusRow,
  compact = false,
}) => {
  const {lang} = useApp();
  const [hovered, setHovered] = useState<number | null>(null);

  const displayScore = hovered ?? value;
  const descriptor = getScoreDescriptor(displayScore, lang);

  return (
    <div
      onMouseEnter={onFocusRow}
      className={`rounded-xl border transition-all duration-200 ${
        compact ? 'px-3 py-2.5 space-y-2' : 'px-3.5 py-3 space-y-2.5'
      } ${
        highlighted
          ? 'bg-[var(--accent-tint)]/55 border-[var(--accent-primary)]/40'
          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]/85 hover:border-[var(--border-hairline)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onFocusRow}
          className={`flex items-center gap-2 min-w-0 text-left ${onFocusRow ? 'cursor-pointer' : 'cursor-default'}`}
        >
          {code && (
            <span
              className={`font-mono text-[10.5px] font-semibold shrink-0 transition-colors ${
                highlighted || value !== null
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {code}
            </span>
          )}
          <div className="min-w-0">
            <span
              className={`block text-xs font-semibold truncate transition-colors ${
                highlighted || value !== null
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {label}
            </span>
            {hint && (
              <span className="block text-[10.5px] text-[var(--text-muted)] truncate">
                {hint}
              </span>
            )}
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`text-[11px] font-medium transition-colors ${
              displayScore !== null ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {descriptor}
          </span>
          <span className="text-[var(--border-hairline)]" aria-hidden="true">
            ·
          </span>
          <span
            className={`font-mono tabular-nums text-xs font-bold min-w-[28px] text-right transition-colors ${
              displayScore !== null ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
            }`}
          >
            {displayScore !== null ? `${displayScore}/5` : '—'}
          </span>
        </div>
      </div>

      {/* 5-segment full-width tactile rating bar */}
      <div
        role="group"
        aria-label={label}
        onMouseLeave={() => setHovered(null)}
        className="grid grid-cols-5 gap-1.5"
      >
        {SCORE_LEVELS.map((n) => {
          const isSelected = value !== null && n <= value;
          const isExactSelected = value === n;
          const isHoveredPreview = hovered !== null && n <= hovered;
          const isActiveVisual = hovered !== null ? isHoveredPreview : isSelected;

          return (
            <button
              key={n}
              type="button"
              onMouseEnter={() => {
                setHovered(n);
                onFocusRow?.();
              }}
              onFocus={() => {
                setHovered(n);
                onFocusRow?.();
              }}
              onBlur={() => setHovered(null)}
              onClick={() => {
                onFocusRow?.();
                onChange(n);
              }}
              aria-label={`${label}: ${n}/5 (${getScoreDescriptor(n, lang)})`}
              aria-pressed={isExactSelected}
              className={`group/seg relative ${
                compact ? 'h-8' : 'h-9'
              } rounded-lg border font-mono tabular-nums text-xs font-semibold flex items-center justify-center gap-1 transition-all duration-150 active:scale-[0.95] cursor-pointer ${
                isActiveVisual
                  ? hovered !== null && !isSelected
                    ? 'bg-[var(--accent-primary)]/75 border-[var(--accent-primary)]/70 text-white shadow-xs'
                    : 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white shadow-[0_2px_10px_-3px_rgba(37,99,235,0.55)]'
                  : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/40'
              }`}
            >
              <Star
                className={`w-3 h-3 transition-transform duration-150 ${
                  isActiveVisual
                    ? 'fill-current scale-105'
                    : 'opacity-45 group-hover/seg:opacity-80'
                }`}
              />
              <span>{n}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface ReviewScoreBadgeProps {
  scoreUx: number | null;
  scoreUtility: number | null;
  scoreStability: number | null;
  overallScore: number | null;
  compact?: boolean;
}

export const ReviewScoreBadge: React.FC<ReviewScoreBadgeProps> = ({
  scoreUx,
  scoreUtility,
  scoreStability,
  overallScore,
  compact = false,
}) => {
  const {tr} = useApp();

  const metrics = [
    {key: 'ux', label: 'UX', score: scoreUx ?? 0},
    {key: 'util', label: tr('Util', 'Val'), score: scoreUtility ?? 0},
    {key: 'est', label: tr('Est', 'Stab'), score: scoreStability ?? 0},
  ];

  return (
    <div
      className={`inline-flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
      } shrink-0`}
    >
      {/* Overall score callout */}
      <div className="flex items-center gap-1.5 pr-3 border-r border-[var(--border-hairline)]">
        <Star className="w-3.5 h-3.5 text-[var(--accent-primary)] fill-[var(--accent-primary)] shrink-0" />
        <div className="font-mono tabular-nums leading-none">
          <span className="text-sm font-bold text-[var(--text-primary)]">
            {overallScore !== null ? overallScore.toFixed(2) : '—'}
          </span>
          <span className="text-[10.5px] text-[var(--text-muted)]">/5</span>
        </div>
      </div>

      {/* 3 mini 5-segment visual meters */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {metrics.map((m) => (
          <div key={m.key} className="space-y-1">
            <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono tabular-nums leading-none">
              <span className="text-[var(--text-muted)]">{m.label}</span>
              <span className="font-semibold text-[var(--text-primary)]">{m.score}</span>
            </div>
            <div className="flex items-center gap-[2px]" aria-hidden="true">
              {SCORE_LEVELS.map((step) => (
                <span
                  key={step}
                  className={`w-1.5 h-1 rounded-[1px] ${
                    step <= m.score
                      ? 'bg-[var(--accent-primary)]'
                      : 'bg-[var(--border-hairline)]'
                  }`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
