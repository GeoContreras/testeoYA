import React from 'react';

export type EmptyStateVariant = 'directory' | 'search' | 'tests' | 'notifications';

interface EmptyStateGlyphProps {
  variant: EmptyStateVariant;
  className?: string;
}

/** Ilustración SVG editorial minimalista para estados vacíos. */
export const EmptyStateGlyph: React.FC<EmptyStateGlyphProps> = ({variant, className = ''}) => {
  return (
    <div
      className={`mx-auto w-14 h-14 rounded-2xl bg-[var(--bg-subtle)]/80 border border-[var(--border-hairline)] flex items-center justify-center ${className}`}
      aria-hidden="true"
    >
      {variant === 'directory' && (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <rect
            x="4.5"
            y="6.5"
            width="23"
            height="7"
            rx="2.5"
            stroke="var(--text-muted)"
            strokeWidth="1.4"
          />
          <rect
            x="4.5"
            y="16.5"
            width="15"
            height="7"
            rx="2.5"
            stroke="var(--border-hairline)"
            strokeWidth="1.4"
            fill="var(--bg-surface)"
          />
          <circle cx="8.5" cy="10" r="1.4" fill="var(--text-muted)" />
          <path
            d="M12.5 10H23"
            stroke="var(--text-muted)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="24" cy="21" r="4.5" fill="var(--accent-tint)" stroke="var(--accent-primary)" strokeWidth="1.4" />
          <path
            d="M24 19V23M22 21H26"
            stroke="var(--accent-primary)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      )}

      {variant === 'search' && (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <path
            d="M6 10H13M6 16H10M6 22H14"
            stroke="var(--border-hairline)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle
            cx="18.5"
            cy="14.5"
            r="6"
            fill="var(--bg-surface)"
            stroke="var(--text-muted)"
            strokeWidth="1.5"
          />
          <path
            d="M23 19L26.5 22.5"
            stroke="var(--accent-primary)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M16.5 13C17.2 12.1 18.2 11.8 19.3 12"
            stroke="var(--accent-primary)"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      )}

      {variant === 'tests' && (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <rect
            x="6.5"
            y="5.5"
            width="16"
            height="21"
            rx="3"
            fill="var(--bg-surface)"
            stroke="var(--text-muted)"
            strokeWidth="1.4"
          />
          <path
            d="M10.5 11H18.5M10.5 15.5H16.5M10.5 20H14"
            stroke="var(--text-muted)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="22.5" cy="21.5" r="5" fill="var(--accent-tint)" stroke="var(--accent-primary)" strokeWidth="1.4" />
          <path
            d="M20.3 21.5L21.8 23L24.8 20"
            stroke="var(--accent-primary)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {variant === 'notifications' && (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <path
            d="M15.5 7C12.2 7 9.8 9.4 9.8 12.8V16.2L8 18.5H23L21.2 16.2V12.8C21.2 9.4 18.8 7 15.5 7Z"
            fill="var(--bg-surface)"
            stroke="var(--text-muted)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 21C14 22.1 14.7 22.6 15.5 22.6C16.3 22.6 17 22.1 17.5 21"
            stroke="var(--text-muted)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="22.5" cy="10" r="3.5" fill="var(--accent-tint)" stroke="var(--accent-primary)" strokeWidth="1.4" />
          <path
            d="M21 10L22.1 11.1L24.1 9.1"
            stroke="var(--accent-primary)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
};
