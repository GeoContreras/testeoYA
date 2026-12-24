import React, {useId} from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const ICON_PX: Record<NonNullable<BrandLogoProps['size']>, number> = {
  sm: 22,
  md: 26,
  lg: 34,
};

const TEXT_SIZE: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'text-sm',
  md: 'text-[15px]',
  lg: 'text-lg',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const uid = useId();
  const clipId = `ty-win-${uid}`;
  const px = ICON_PX[size];

  return (
    <span className={`group inline-flex items-center gap-2 select-none ${className}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 overflow-visible"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="6" y="14" width="44" height="40" rx="8" />
          </clipPath>
        </defs>

        {/* Subtle window fill + header bar */}
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="6"
            y="14"
            width="44"
            height="40"
            className="fill-[var(--text-primary)]/[0.04]"
          />
          <path
            d="M6 14 H45 L39 24.5 H6 Z"
            className="fill-[var(--text-primary)]/[0.11]"
          />
          <line
            x1="6"
            y1="24.5"
            x2="39"
            y2="24.5"
            className="stroke-[var(--text-primary)]/18"
            strokeWidth="1.6"
          />
        </g>

        {/* Precision titlebar dots */}
        <circle cx="14.5" cy="19.2" r="2.1" className="fill-[var(--accent-brand)]" />
        <circle cx="20.7" cy="19.2" r="2.1" className="fill-[var(--text-primary)]/40" />
        <circle cx="26.9" cy="19.2" r="2.1" className="fill-[var(--text-primary)]/20" />

        {/* App window frame with clean top-right breakout opening */}
        <path
          d="M42.5 14 H14 C9.582 14 6 17.582 6 22 V46 C6 50.418 9.582 54 14 54 H42 C46.418 54 50 50.418 50 46 V30.5"
          className="stroke-[var(--text-primary)]"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Breakout verified checkmark */}
        <path
          d="M19 35.5 L28.2 44.7 L56 12.8"
          className="stroke-[var(--accent-brand)] transition-transform duration-200 ease-out group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
          strokeWidth="6.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-semibold tracking-tight leading-none text-[var(--text-primary)] ${TEXT_SIZE[size]}`}
        >
          Testeo<span className="text-[var(--accent-brand)]">YA</span>
        </span>
      )}
    </span>
  );
};
