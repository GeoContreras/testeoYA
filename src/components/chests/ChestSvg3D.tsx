import React, {useId} from 'react';
import type {WeeklyChestTier} from '../../types';

export type ChestVisualState = 'locked' | 'ready' | 'claimed';

interface ChestSvg3DProps {
  tier: WeeklyChestTier;
  state: ChestVisualState;
  opening?: boolean;
  size?: number;
  className?: string;
}

interface TierPalette {
  topStart: string;
  topEnd: string;
  frontStart: string;
  frontEnd: string;
  sideStart: string;
  sideEnd: string;
  trimLight: string;
  trimMid: string;
  trimDark: string;
  clasp: string;
  glow: string;
  cavity: string;
  sparkle: string;
}

const PALETTES: Record<WeeklyChestTier, TierPalette> = {
  bronze: {
    topStart: '#E8A87C',
    topEnd: '#C87849',
    frontStart: '#C97B4B',
    frontEnd: '#9A542B',
    sideStart: '#965028',
    sideEnd: '#6E3719',
    trimLight: '#F7D5B8',
    trimMid: '#D99364',
    trimDark: '#854621',
    clasp: '#FDE4CE',
    glow: '#EA8C55',
    cavity: '#54260F',
    sparkle: '#FDBA74',
  },
  silver: {
    topStart: '#F8FAFC',
    topEnd: '#CBD5E1',
    frontStart: '#E2E8F0',
    frontEnd: '#94A3B8',
    sideStart: '#94A3B8',
    sideEnd: '#64748B',
    trimLight: '#FFFFFF',
    trimMid: '#CBD5E1',
    trimDark: '#475569',
    clasp: '#F8FAFC',
    glow: '#3B82F6',
    cavity: '#334155',
    sparkle: '#93C5FD',
  },
  gold: {
    topStart: '#FEF08A',
    topEnd: '#EAB308',
    frontStart: '#FACC15',
    frontEnd: '#CA8A04',
    sideStart: '#CA8A04',
    sideEnd: '#854D0E',
    trimLight: '#FEF9C3',
    trimMid: '#FDE047',
    trimDark: '#A16207',
    clasp: '#FFFBEB',
    glow: '#F59E0B',
    cavity: '#713F12',
    sparkle: '#FDE047',
  },
};

export const ChestSvg3D: React.FC<ChestSvg3DProps> = ({
  tier,
  state,
  opening = false,
  size = 88,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const p = PALETTES[tier];
  const isOpen = state === 'claimed' || opening;
  const isReady = state === 'ready' && !opening;
  const isLocked = state === 'locked' && !opening;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{width: size, height: size}}
      aria-hidden="true"
    >
      {/* Subtle ambient glow behind ready or open chests */}
      {(isReady || isOpen) && (
        <span
          className={`pointer-events-none absolute inset-2 rounded-full blur-xl ${
            isReady ? 'animate-chest-aura' : 'opacity-45'
          }`}
          style={{backgroundColor: p.glow}}
        />
      )}

      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`relative z-10 overflow-visible transition-all duration-300 ${
          isReady ? 'animate-chest-float' : ''
        } ${isLocked ? 'saturate-[0.45] opacity-80' : ''}`}
      >
        <defs>
          <linearGradient id={`${uid}-top`} x1="20" y1="26" x2="96" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.topStart} />
            <stop offset="100%" stopColor={p.topEnd} />
          </linearGradient>
          <linearGradient id={`${uid}-front`} x1="18" y1="54" x2="64" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.frontStart} />
            <stop offset="100%" stopColor={p.frontEnd} />
          </linearGradient>
          <linearGradient id={`${uid}-side`} x1="60" y1="54" x2="104" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.sideStart} />
            <stop offset="100%" stopColor={p.sideEnd} />
          </linearGradient>
          <linearGradient id={`${uid}-trim`} x1="18" y1="30" x2="104" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.trimLight} />
            <stop offset="55%" stopColor={p.trimMid} />
            <stop offset="100%" stopColor={p.trimDark} />
          </linearGradient>
          <radialGradient id={`${uid}-beam`} cx="50%" cy="68%" r="55%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="45%" stopColor={p.sparkle} stopOpacity="0.55" />
            <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse
          cx="60"
          cy="104"
          rx={isReady ? 34 : 38}
          ry="8.5"
          fill="currentColor"
          className="text-black/12 dark:text-black/45 transition-all duration-300"
        />

        {/* CHEST LOWER BODY (Isometric cube base) */}
        <g>
          {/* Left-front wall */}
          <path
            d="M22 57 L60 75 L60 100 L22 82 Z"
            fill={`url(#${uid}-front)`}
          />
          {/* Right-side wall */}
          <path
            d="M60 75 L98 57 L98 82 L60 100 Z"
            fill={`url(#${uid}-side)`}
          />
          {/* Inner cavity top rim (visible when lid opens) */}
          <path
            d="M22 57 L60 39 L98 57 L60 75 Z"
            fill={p.cavity}
          />
          {/* Inner recessed rim bevel */}
          <path
            d="M27 57 L60 41.5 L93 57 L60 72.5 Z"
            stroke={p.trimDark}
            strokeWidth="1.2"
            fill="none"
            opacity="0.55"
          />

          {/* Metallic vertical bands on base */}
          <path d="M31 61.3 L37 64.1 L37 89.1 L31 86.3 Z" fill={`url(#${uid}-trim)`} opacity="0.88" />
          <path d="M83 64.1 L89 61.3 L89 86.3 L83 89.1 Z" fill={`url(#${uid}-trim)`} opacity="0.72" />

          {/* Bottom base lip */}
          <path
            d="M22 80 L60 98 L98 80 L98 83 L60 101 L22 83 Z"
            fill={p.trimDark}
            opacity="0.45"
          />

          {/* Crisp specular edge on center corner */}
          <path d="M60 75 L60 100" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1" />
        </g>

        {/* LUMINOUS INTERIOR GLOW + PARTICLES (when open or opening) */}
        {isOpen && (
          <g>
            <path
              d="M28 57 L60 43 L92 57 L60 71 Z"
              fill={`url(#${uid}-beam)`}
            />
            <polygon
              points="34,56 86,56 76,20 44,20"
              fill={`url(#${uid}-beam)`}
              opacity="0.72"
            />
            {/* Geometric floating sparkles */}
            <g className="animate-chest-sparkle" style={{animationDelay: '0ms'}}>
              <path d="M58 34 L60 29 L62 34 L67 36 L62 38 L60 43 L58 38 L53 36 Z" fill="#FFFFFF" />
            </g>
            <g className="animate-chest-sparkle" style={{animationDelay: '450ms'}}>
              <circle cx="44" cy="40" r="2.4" fill={p.sparkle} />
            </g>
            <g className="animate-chest-sparkle" style={{animationDelay: '850ms'}}>
              <circle cx="75" cy="36" r="2.2" fill="#FFFFFF" />
            </g>
          </g>
        )}

        {/* CHEST LID (Isometric beveled lid — closed, nudging when ready, tilted open when claimed/opening) */}
        <g
          className={isReady ? 'animate-chest-lid-ready' : ''}
          style={{
            transition: 'transform 460ms cubic-bezier(0.16, 1, 0.3, 1)',
            transformOrigin: '78px 46px',
            transform: isOpen ? 'translate(-6px, -15px) rotate(-18deg)' : 'translate(0px, 0px) rotate(0deg)',
          }}
        >
          {/* Lid top face */}
          <path
            d="M20 45 L60 26 L100 45 L60 64 Z"
            fill={`url(#${uid}-top)`}
          />
          {/* Subtle top specular highlight */}
          <path
            d="M25 45 L60 28.5 L95 45 L60 61.5 Z"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="1"
            fill="none"
          />
          {/* Lid front lip */}
          <path
            d="M20 45 L60 64 L60 74 L20 55 Z"
            fill={`url(#${uid}-front)`}
          />
          {/* Lid right lip */}
          <path
            d="M60 64 L100 45 L100 55 L60 74 Z"
            fill={`url(#${uid}-side)`}
          />

          {/* Metallic lid straps */}
          <path
            d="M30 40.3 L36 37.5 L76 56.5 L70 59.3 Z"
            fill={`url(#${uid}-trim)`}
            opacity="0.82"
          />
          <path
            d="M30 50 L36 52.8 L36 62.5 L30 59.7 Z"
            fill={`url(#${uid}-trim)`}
            opacity="0.9"
          />
          <path
            d="M84 52.8 L90 50 L90 59.7 L84 62.5 Z"
            fill={`url(#${uid}-trim)`}
            opacity="0.72"
          />

          {/* Center front metallic clasp */}
          <path
            d="M54 61 L60 64 L66 61 L66 74.5 L60 77.5 L54 74.5 Z"
            fill={p.clasp}
            stroke={p.trimDark}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Clasp emblem: keyhole when locked, diamond/crown when ready or gold */}
          {isLocked ? (
            <g fill={p.trimDark} opacity="0.75">
              <circle cx="60" cy="68" r="1.8" />
              <path d="M59.2 69.2 L60.8 69.2 L61.3 73 L58.7 73 Z" />
            </g>
          ) : tier === 'gold' ? (
            <path
              d="M56.5 71 L57.5 66.5 L60 68.8 L62.5 66.5 L63.5 71 Z"
              fill={p.trimDark}
            />
          ) : (
            <path
              d="M60 65.5 L62.6 69 L60 72.5 L57.4 69 Z"
              fill={tier === 'silver' ? '#2563EB' : p.trimDark}
            />
          )}
        </g>
      </svg>
    </div>
  );
};
