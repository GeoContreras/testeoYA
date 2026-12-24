import React, {useId} from 'react';

interface PodiumMedalProps {
  rank: number | null | undefined;
  size?: number;
  className?: string;
}

const MEDAL_PALETTE = {
  1: {
    rimStart: '#FEF3C7',
    rimEnd: '#B45309',
    faceStart: '#FDE047',
    faceMid: '#F59E0B',
    faceEnd: '#D97706',
    ribbon: '#2563EB',
    ribbonDark: '#1D4ED8',
    text: '#78350F',
    label: 'Top 1',
  },
  2: {
    rimStart: '#FFFFFF',
    rimEnd: '#71717A',
    faceStart: '#F4F4F5',
    faceMid: '#D4D4D8',
    faceEnd: '#A1A1AA',
    ribbon: '#52525B',
    ribbonDark: '#3F3F46',
    text: '#27272A',
    label: 'Top 2',
  },
  3: {
    rimStart: '#FFEDD5',
    rimEnd: '#9A3412',
    faceStart: '#FDBA74',
    faceMid: '#EA580C',
    faceEnd: '#C2410C',
    ribbon: '#7C2D12',
    ribbonDark: '#57200D',
    text: '#431407',
    label: 'Top 3',
  },
} as const;

/** Medalla vectorial SVG geométrica (oro, plata, bronce) alineada al lenguaje de cofres 3D. */
export const PodiumMedal: React.FC<PodiumMedalProps> = ({rank, size = 18, className = ''}) => {
  const uid = useId();
  if (rank !== 1 && rank !== 2 && rank !== 3) return null;

  const p = MEDAL_PALETTE[rank];
  const faceGradId = `medal-face-${rank}-${uid}`;
  const rimGradId = `medal-rim-${rank}-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={p.label}
      className={`inline-block shrink-0 align-[-0.18em] ${className}`}
    >
      <defs>
        <linearGradient id={faceGradId} x1="5" y1="6" x2="19" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.faceStart} />
          <stop offset="52%" stopColor={p.faceMid} />
          <stop offset="100%" stopColor={p.faceEnd} />
        </linearGradient>
        <linearGradient id={rimGradId} x1="4" y1="5" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.rimStart} />
          <stop offset="100%" stopColor={p.rimEnd} />
        </linearGradient>
      </defs>

      {/* Cinta superior geométrica */}
      <path d="M7.2 2.2H11.1L12 7.5H9.3L7.2 2.2Z" fill={p.ribbon} />
      <path d="M16.8 2.2H12.9L12 7.5H14.7L16.8 2.2Z" fill={p.ribbonDark} />

      {/* Aro exterior biselado */}
      <circle cx="12" cy="14.2" r="7.6" fill={`url(#${rimGradId})`} />

      {/* Cara metálica principal */}
      <circle cx="12" cy="14.2" r="6.35" fill={`url(#${faceGradId})`} />

      {/* Reflejo especular superior */}
      <path
        d="M7.6 11.4C8.8 9.4 10.7 8.7 13.1 8.8"
        stroke="white"
        strokeOpacity="0.65"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Número de posición */}
      <text
        x="12"
        y="17.2"
        textAnchor="middle"
        fill={p.text}
        fontSize="8.8"
        fontWeight="800"
        fontFamily="'JetBrains Mono', ui-monospace, monospace"
      >
        {rank}
      </text>
    </svg>
  );
};
