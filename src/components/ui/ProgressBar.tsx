import React from 'react';

interface ProgressBarProps {
  value: number;
  max: number;
  height?: 'xs' | 'sm';
  tone?: 'brand' | 'ok' | 'warn' | 'muted';
  className?: string;
}

const TONE_CLASS: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  brand: 'bg-[var(--accent-primary)]',
  ok: 'bg-[var(--accent-primary)]',
  warn: 'bg-[var(--status-warn)]',
  muted: 'bg-[var(--text-muted)]',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max,
  height = 'xs',
  tone = 'brand',
  className = '',
}) => {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  const hClass = height === 'xs' ? 'h-1' : 'h-1.5';

  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] ${hClass} ${className}`}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ease-out ${TONE_CLASS[tone]}`}
        style={{width: `${pct}%`}}
      />
    </div>
  );
};
