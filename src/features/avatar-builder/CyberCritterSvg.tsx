import React, {useId} from 'react';
import type {AvatarAccessory, AvatarExpression, AvatarGlasses, AvatarHeadwear} from '../../types';
import {
  getAccentHex,
  getBgOption,
  getChassisHex,
  getLedHex,
  getTrimHex,
  type NormalizedAvatarConfig,
} from './avatarCatalog';

function shadeHex(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function isDarkHex(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum < 120;
}

function starPath(x: number, y: number, r: number): string {
  return `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;
}

const BEANIE_RIBS = [62, 74, 87, 100, 113, 126, 138];

const LedExpression: React.FC<{
  expr: AvatarExpression;
  led: string;
  isFemale: boolean;
  bloomId: string;
}> = ({expr, led, isFemale, bloomId}) => {
  const filter = `url(#${bloomId})`;
  const core = '#FFFFFF';

  switch (expr) {
    case 'happy':
      return (
        <g filter={filter}>
          <path d="M63 116 Q76 100 89 116" fill="none" stroke={led} strokeWidth="6.5" strokeLinecap="round" />
          <path d="M63 116 Q76 100 89 116" fill="none" stroke={core} strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
          <path d="M111 116 Q124 100 137 116" fill="none" stroke={led} strokeWidth="6.5" strokeLinecap="round" />
          <path d="M111 116 Q124 100 137 116" fill="none" stroke={core} strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
          <path d="M85 128 Q100 143 115 128 Z" fill={led} />
          <path d="M52 128 L57 133 L67 123" fill="none" stroke="#34D399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M133 128 L138 133 L148 123" fill="none" stroke="#34D399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );

    case 'determined':
      return (
        <g filter={filter}>
          <path d="M64 106 L84 115 L64 124" fill="none" stroke={led} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M64 106 L84 115 L64 124" fill="none" stroke={core} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
          <path d="M136 106 L116 115 L136 124" fill="none" stroke={led} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M136 106 L116 115 L136 124" fill="none" stroke={core} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
          <path d="M88 133 Q100 140 112 133" fill="none" stroke={led} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      );

    case 'curious':
      return (
        <g filter={filter} stroke={led} fill="none">
          <circle cx="75" cy="115" r="16" strokeWidth="3.2" />
          <circle cx="75" cy="115" r="6.5" strokeWidth="2.4" />
          <circle cx="75" cy="115" r="2" fill={core} stroke="none" />
          <line x1="55" y1="115" x2="95" y2="115" strokeWidth="2" />
          <line x1="75" y1="95" x2="75" y2="135" strokeWidth="2" />
          <circle cx="125" cy="115" r="16" strokeWidth="3.2" />
          <circle cx="125" cy="115" r="6.5" strokeWidth="2.4" />
          <circle cx="125" cy="115" r="2" fill={core} stroke="none" />
          <line x1="105" y1="115" x2="145" y2="115" strokeWidth="2" />
          <line x1="125" y1="95" x2="125" y2="135" strokeWidth="2" />
          <line x1="92" y1="138" x2="108" y2="138" strokeWidth="3.2" strokeLinecap="round" opacity="0.75" />
        </g>
      );

    case 'bug':
      return (
        <g filter={filter}>
          <ellipse cx="77" cy="114" rx="9.5" ry="13.5" fill="none" stroke={led} strokeWidth="5.2" />
          <ellipse cx="123" cy="114" rx="9.5" ry="13.5" fill="none" stroke={led} strokeWidth="5.2" />
          <circle cx="100" cy="135" r="6" fill={led} />
          <path d="M55 99 L58 117 M145 99 L142 117" stroke="#FF6B35" strokeWidth="5.2" strokeLinecap="round" />
          <circle cx="58.5" cy="126" r="3.4" fill="#FF6B35" />
          <circle cx="141.5" cy="126" r="3.4" fill="#FF6B35" />
        </g>
      );

    case 'glitch':
      return (
        <g filter={filter} fill="none">
          <path d="M75 115 m-12 0 a12 12 0 1 1 24 0 a8 8 0 1 1 -16 0 a4 4 0 1 1 8 0" stroke={led} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M125 115 m-12 0 a12 12 0 1 1 24 0 a8 8 0 1 1 -16 0 a4 4 0 1 1 8 0" stroke={led} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M76 135 L84 130 L92 138 L100 130 L108 138 L116 130 L124 135" stroke={led} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="52" y1="96" x2="78" y2="96" stroke="#FF7E67" strokeWidth="2.6" opacity="0.8" />
          <line x1="122" y1="138" x2="148" y2="138" stroke={led} strokeWidth="2.4" opacity="0.65" />
        </g>
      );

    case 'focused':
      return (
        <g filter={filter}>
          <text
            x="100"
            y="99"
            textAnchor="middle"
            fontFamily="ui-monospace,Menlo,monospace"
            fontSize="14"
            fontWeight="800"
            fill={led}
            opacity="0.92"
          >
            {'</>'}
          </text>
          <path d="M61 108 L89 115" stroke={led} strokeWidth="5.2" strokeLinecap="round" />
          <path d="M139 108 L111 115" stroke={led} strokeWidth="5.2" strokeLinecap="round" />
          <rect x="67" y="114" width="16" height="9.5" rx="4.7" fill={led} />
          <rect x="117" y="114" width="16" height="9.5" rx="4.7" fill={led} />
          <path d="M88 135 Q100 130 112 135" fill="none" stroke={led} strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    case 'minimal':
      return (
        <g filter={filter}>
          <path d="M62 116 Q75 126 88 116" fill="none" stroke={led} strokeWidth="5" strokeLinecap="round" />
          <path d="M112 116 Q125 126 138 116" fill="none" stroke={led} strokeWidth="5" strokeLinecap="round" />
          <line x1="92" y1="135" x2="108" y2="135" stroke={led} strokeWidth="3.8" strokeLinecap="round" />
          <text
            x="128"
            y="101"
            fontFamily="ui-monospace,Menlo,monospace"
            fontSize="14"
            fontWeight="800"
            fill={led}
          >
            Zz
          </text>
          <rect x="122" y="129" width="20" height="10" rx="2.5" fill="none" stroke="#FF6B35" strokeWidth="2.4" />
          <rect x="142" y="132" width="2.5" height="4" rx="1" fill="#FF6B35" />
          <rect x="125" y="132" width="5.5" height="4" fill="#FF6B35" />
        </g>
      );

    case 'surprised':
      return (
        <g filter={filter}>
          <ellipse cx="74" cy="113" rx="10" ry="14" fill="none" stroke={led} strokeWidth="5.5" />
          <ellipse cx="126" cy="113" rx="10" ry="14" fill="none" stroke={led} strokeWidth="5.5" />
          <circle cx="100" cy="134" r="6.5" fill="none" stroke={led} strokeWidth="4.2" />
        </g>
      );

    case 'wink':
      return (
        <g filter={filter}>
          {isFemale ? (
            <>
              <circle cx="74" cy="115" r="14.5" fill={led} />
              <circle cx="74" cy="115" r="7" fill="#070D17" />
              <circle cx="69.5" cy="109.5" r="3.6" fill={core} />
            </>
          ) : (
            <>
              <ellipse cx="74" cy="115" rx="11" ry="14" fill={led} />
              <ellipse cx="71" cy="109" rx="3.4" ry="4.5" fill={core} opacity="0.72" />
            </>
          )}
          <path d="M112 115 Q125 103 138 115" fill="none" stroke={led} strokeWidth="5.8" strokeLinecap="round" />
          <path d="M87 131 Q100 142 113 131" fill="none" stroke={led} strokeWidth="4.6" strokeLinecap="round" />
        </g>
      );

    case 'epic':
      return (
        <g filter={filter}>
          <path d={starPath(74, 114, 17)} fill={led} />
          <path d={starPath(74, 114, 8)} fill={core} opacity="0.85" />
          <path d={starPath(126, 114, 17)} fill={led} />
          <path d={starPath(126, 114, 8)} fill={core} opacity="0.85" />
          <path d="M85 130 Q100 145 115 130 Z" fill={led} />
        </g>
      );

    default:
      return isFemale ? (
        <g filter={filter}>
          <path d="M58 106 L51 101 M62 101 L57 95" stroke={led} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M142 106 L149 101 M138 101 L143 95" stroke={led} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="74" cy="115" r="14.5" fill={led} />
          <circle cx="74" cy="115" r="7.2" fill="#070D17" />
          <circle cx="69.5" cy="109.5" r="3.8" fill={core} />
          <circle cx="79.5" cy="119.5" r="1.9" fill={core} />
          <circle cx="126" cy="115" r="14.5" fill={led} />
          <circle cx="126" cy="115" r="7.2" fill="#070D17" />
          <circle cx="121.5" cy="109.5" r="3.8" fill={core} />
          <circle cx="131.5" cy="119.5" r="1.9" fill={core} />
          <path d="M87 132 Q100 142 113 132" fill="none" stroke={led} strokeWidth="4.4" strokeLinecap="round" />
        </g>
      ) : (
        <g filter={filter}>
          <ellipse cx="74" cy="115" rx="11.2" ry="14.5" fill={led} />
          <ellipse cx="126" cy="115" rx="11.2" ry="14.5" fill={led} />
          <ellipse cx="70.5" cy="108.5" rx="3.5" ry="4.8" fill={core} opacity="0.72" />
          <ellipse cx="122.5" cy="108.5" rx="3.5" ry="4.8" fill={core} opacity="0.72" />
          <path d="M86 131 Q100 143 114 131" fill="none" stroke={led} strokeWidth="5" strokeLinecap="round" />
          <path d="M88 132 Q100 141 112 132" fill="none" stroke={core} strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </g>
      );
  }
};

const HeadwearLayer: React.FC<{
  kind: AvatarHeadwear;
  trim: string;
  led: string;
  ids: {acc3d: string; capBrim: string; bun: string; metal: string; gold: string; bloom: string};
}> = ({kind, trim, led, ids}) => {
  if (kind === 'cap') {
    return (
      <g>
        <path d="M44 77 Q100 84 156 77 L150 86 Q100 92 50 86 Z" fill="#000000" opacity="0.22" />
        <path
          d="M142 69 C168 69, 185 77, 188 87 C176 91, 158 88, 141 82 Z"
          fill={`url(#${ids.capBrim})`}
          stroke="rgba(15,23,42,0.45)"
          strokeWidth="1.8"
        />
        <path
          d="M145 73 C165 74, 178 79, 182 84"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.25"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M45 77 C48 33, 152 33, 155 77 Q100 72 45 77 Z"
          fill={`url(#${ids.acc3d})`}
          stroke="rgba(15,23,42,0.45)"
          strokeWidth="2"
        />
        <path
          d="M80 44 Q74 58 73 74 M120 44 Q126 58 127 74"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.16"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <ellipse cx="100" cy="40" rx="6.5" ry="3" fill={trim} />
        <path d="M77 73 Q100 61 123 73" fill="none" stroke={trim} strokeWidth="7" strokeLinecap="round" />
        <path d="M81 73 Q100 64 119 73" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1.8" strokeLinecap="round" />
        <text x="100" y="61.5" textAnchor="middle" fontFamily="Plus Jakarta Sans,sans-serif" fontSize="18" fontWeight="900" fill="#000000" opacity="0.22">
          T
        </text>
        <text x="100" y="60" textAnchor="middle" fontFamily="Plus Jakarta Sans,sans-serif" fontSize="18" fontWeight="900" fill="#FFFFFF">
          T
        </text>
      </g>
    );
  }

  if (kind === 'beanie') {
    return (
      <g>
        <path d="M42 78 Q100 86 158 78 L153 86 Q100 92 47 86 Z" fill="#000000" opacity="0.24" />
        <path
          d="M44 76 C47 26, 153 26, 156 76 Z"
          fill={`url(#${ids.acc3d})`}
          stroke="rgba(15,23,42,0.45)"
          strokeWidth="2"
        />
        {BEANIE_RIBS.map((x) => {
          const drift = x < 100 ? -3 : x > 100 ? 3 : 0;
          const yTop = x === 100 ? 35 : 41;
          return (
            <g key={x}>
              <path
                d={`M${x} ${yTop} Q${x + drift} 56 ${x} 67`}
                stroke="#000000"
                strokeOpacity="0.22"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M${x + 2.2} ${yTop + 1} Q${x + 2.2 + drift} 56 ${x + 2.2} 67`}
                stroke="#FFFFFF"
                strokeOpacity="0.16"
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          );
        })}
        <rect
          x="39"
          y="63"
          width="122"
          height="19"
          rx="9.5"
          fill={`url(#${ids.capBrim})`}
          stroke="rgba(15,23,42,0.45)"
          strokeWidth="2"
        />
        <path d="M48 67 H152" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
        <rect x="88" y="67" width="24" height="11" rx="3" fill={trim} />
        <path d="M96 72.5 L99 75 L104.5 69.8" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }

  if (kind === 'headphones') {
    return (
      <g>
        <path
          d="M23 116 C21 20, 179 20, 177 116"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.32"
          strokeWidth="17"
          strokeLinecap="round"
          transform="translate(0, 4)"
        />
        <path d="M23 114 C21 18, 179 18, 177 114" fill="none" stroke="#1E293B" strokeWidth="16" strokeLinecap="round" />
        <path d="M25 112 C24 22, 176 22, 175 112" fill="none" stroke={`url(#${ids.acc3d})`} strokeWidth="9" strokeLinecap="round" />
        <path d="M46 46 Q100 22 154 46" fill="none" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="11" y="92" width="23" height="48" rx="11.5" fill={`url(#${ids.metal})`} stroke="rgba(15,23,42,0.6)" strokeWidth="2" />
        <rect x="166" y="92" width="23" height="48" rx="11.5" fill={`url(#${ids.metal})`} stroke="rgba(15,23,42,0.6)" strokeWidth="2" />
        <rect x="15" y="102" width="4.5" height="28" rx="2.2" fill={led} filter={`url(#${ids.bloom})`} />
        <rect x="180.5" y="102" width="4.5" height="28" rx="2.2" fill={led} filter={`url(#${ids.bloom})`} />
      </g>
    );
  }

  if (kind === 'bun') {
    return (
      <g>
        <circle cx="34" cy="74" r="20" fill={`url(#${ids.bun})`} stroke="rgba(15,23,42,0.35)" strokeWidth="1.8" />
        <ellipse cx="27" cy="65" rx="7" ry="4" transform="rotate(-25 27 65)" fill="#FFFFFF" opacity="0.45" />
        <circle cx="166" cy="74" r="20" fill={`url(#${ids.bun})`} stroke="rgba(15,23,42,0.35)" strokeWidth="1.8" />
        <ellipse cx="159" cy="65" rx="7" ry="4" transform="rotate(-25 159 65)" fill="#FFFFFF" opacity="0.45" />
        <path d="M148 59 L132 49 C130 56, 132 64, 137 68 Z" fill={trim} stroke="rgba(15,23,42,0.35)" strokeWidth="1.6" />
        <path d="M148 59 L161 46 C165 52, 166 59, 163 65 Z" fill={shadeHex(trim, 16)} stroke="rgba(15,23,42,0.35)" strokeWidth="1.6" />
        <circle cx="148" cy="59" r="5.2" fill="#FFFFFF" stroke="rgba(15,23,42,0.35)" strokeWidth="1.5" />
      </g>
    );
  }

  if (kind === 'crown-gold') {
    return (
      <g>
        <ellipse cx="100" cy="67" rx="34" ry="6" fill="#000000" opacity="0.28" />
        <path
          d="M64 65 L71 29 L88 47 L100 20 L112 47 L129 29 L136 65 Q100 71 64 65 Z"
          fill={`url(#${ids.gold})`}
          stroke="#78350F"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M100 20 L100 66 L112 47 Z" fill="#FFFFFF" opacity="0.22" />
        <path d="M71 29 L88 47 L78 65 Z" fill="#78350F" opacity="0.16" />
        <path d="M66 61 Q100 67 134 61" fill="none" stroke="#FEF9C3" strokeWidth="3" strokeLinecap="round" />
        <polygon points="100,40 107,50 100,58 93,50" fill={led} stroke="#78350F" strokeWidth="1.6" filter={`url(#${ids.bloom})`} />
        <polygon points="100,42 103,48 100,51 97,48" fill="#FFFFFF" opacity="0.7" />
      </g>
    );
  }

  return null;
};

const GlassesLayer: React.FC<{
  kind: AvatarGlasses;
  led: string;
  shadesId: string;
  bloomId: string;
}> = ({kind, led, shadesId, bloomId}) => {
  if (kind === 'round') {
    return (
      <g>
        <g stroke="#000000" strokeOpacity="0.35" strokeWidth="5" fill="none" transform="translate(0, 3)">
          <circle cx="74" cy="115" r="22" />
          <circle cx="126" cy="115" r="22" />
        </g>
        <circle cx="74" cy="115" r="22" fill="rgba(255,255,255,0.08)" stroke="#1E293B" strokeWidth="4.4" />
        <circle cx="126" cy="115" r="22" fill="rgba(255,255,255,0.08)" stroke="#1E293B" strokeWidth="4.4" />
        <circle cx="74" cy="115" r="22" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.4" />
        <circle cx="126" cy="115" r="22" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.4" />
        <path d="M61 104 L69 98 M113 104 L121 98" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
        <path d="M96 114 Q100 110 104 114" fill="none" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  }

  if (kind === 'sunglasses') {
    return (
      <g>
        <rect x="48" y="97" width="48" height="33" rx="9" fill={`url(#${shadesId})`} stroke="#334155" strokeWidth="2.6" />
        <rect x="104" y="97" width="48" height="33" rx="9" fill={`url(#${shadesId})`} stroke="#334155" strokeWidth="2.6" />
        <line x1="96" y1="108" x2="104" y2="108" stroke="#475569" strokeWidth="4.2" />
        <path d="M55 104 L76 104 M55 110 L65 110" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
        <path d="M111 104 L132 104 M111 110 L121 110" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  }

  if (kind === 'visor-tech') {
    return (
      <g>
        <rect
          x="38"
          y="93"
          width="124"
          height="44"
          rx="18"
          fill={led}
          fillOpacity="0.16"
          stroke={led}
          strokeWidth="2.8"
          filter={`url(#${bloomId})`}
        />
        <path d="M48 102 H102" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2.6" strokeLinecap="round" />
        <path
          d="M46 105 V99 H55 M154 105 V99 H145 M46 125 V131 H55 M154 125 V131 H145"
          fill="none"
          stroke={led}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="146" cy="115" r="3" fill={led} />
      </g>
    );
  }

  return null;
};

export const CyberCritterHeadSvg: React.FC<{config: NormalizedAvatarConfig}> = ({config}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bgHex = getBgOption(config.background).hex;
  const chassisHex = getChassisHex(config.base);
  const ledHex = getLedHex(config.hairColor);
  const accentHex = getAccentHex(config.topColor);
  const trimHex = getTrimHex(config.trimColor);

  const darkChassis = isDarkHex(chassisHex);
  const chTop = darkChassis ? shadeHex(chassisHex, 34) : '#FFFFFF';
  const chBot = shadeHex(chassisHex, darkChassis ? -18 : -34);
  const chStroke = darkChassis ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.28)';
  const isFemale = config.gender === 'female';
  const showAntennas = config.hair !== 'headphones';

  const ids = {
    bg: `cc-bg-${uid}`,
    ambient: `cc-amb-${uid}`,
    shell: `cc-sh-${uid}`,
    earInner: `cc-ei-${uid}`,
    visorGlass: `cc-vg-${uid}`,
    bezel: `cc-bz-${uid}`,
    metal: `cc-mt-${uid}`,
    acc3d: `cc-a3-${uid}`,
    capBrim: `cc-cb-${uid}`,
    bun: `cc-bn-${uid}`,
    gold: `cc-gd-${uid}`,
    shades: `cc-sd-${uid}`,
    bloom: `cc-bl-${uid}`,
    shadow: `cc-hd-${uid}`,
  };

  return (
    <svg viewBox="0 0 200 200" className="w-full h-full block" aria-hidden="true">
      <defs>
        <radialGradient id={ids.bg} cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor={shadeHex(bgHex, 22)} />
          <stop offset="100%" stopColor={shadeHex(bgHex, -18)} />
        </radialGradient>
        <radialGradient id={ids.ambient} cx="50%" cy="54%" r="48%">
          <stop offset="0%" stopColor={ledHex} stopOpacity="0.22" />
          <stop offset="100%" stopColor={ledHex} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ids.shell} x1="25%" y1="0%" x2="75%" y2="100%">
          <stop offset="0%" stopColor={chTop} />
          <stop offset="48%" stopColor={chassisHex} />
          <stop offset="100%" stopColor={chBot} />
        </linearGradient>
        <linearGradient id={ids.earInner} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={ids.visorGlass} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#1E2D42" />
          <stop offset="35%" stopColor="#0B1320" />
          <stop offset="100%" stopColor="#04070D" />
        </linearGradient>
        <linearGradient id={ids.bezel} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={ids.metal} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="50%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={ids.acc3d} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={shadeHex(accentHex, 34)} />
          <stop offset="55%" stopColor={accentHex} />
          <stop offset="100%" stopColor={shadeHex(accentHex, -38)} />
        </linearGradient>
        <linearGradient id={ids.capBrim} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={shadeHex(accentHex, -12)} />
          <stop offset="100%" stopColor={shadeHex(accentHex, -48)} />
        </linearGradient>
        <radialGradient id={ids.bun} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={shadeHex(accentHex, 44)} />
          <stop offset="60%" stopColor={accentHex} />
          <stop offset="100%" stopColor={shadeHex(accentHex, -44)} />
        </radialGradient>
        <linearGradient id={ids.gold} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={ids.shades} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <filter id={ids.bloom} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="3.4" result="b1" />
          <feGaussianBlur stdDeviation="1.2" result="b2" />
          <feMerge>
            <feMergeNode in="b1" />
            <feMergeNode in="b2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="9" stdDeviation="7" floodColor="#000000" floodOpacity="0.36" />
        </filter>
      </defs>

      <rect width="200" height="200" fill={`url(#${ids.bg})`} />
      <circle cx="100" cy="108" r="92" fill={`url(#${ids.ambient})`} />
      <ellipse cx="100" cy="183" rx="54" ry="8" fill="#000000" opacity="0.28" />

      <g filter={`url(#${ids.shadow})`}>
        {showAntennas && (
          <g>
            <line x1="29" y1="102" x2="18" y2="66" stroke={`url(#${ids.metal})`} strokeWidth="4.2" strokeLinecap="round" />
            <circle cx="17.5" cy="63" r="6" fill={ledHex} filter={`url(#${ids.bloom})`} />
            <circle cx="16" cy="61.5" r="2.2" fill="#FFFFFF" opacity="0.8" />
            <line x1="171" y1="102" x2="182" y2="66" stroke={`url(#${ids.metal})`} strokeWidth="4.2" strokeLinecap="round" />
            <circle cx="182.5" cy="63" r="6" fill={ledHex} filter={`url(#${ids.bloom})`} />
            <circle cx="181" cy="61.5" r="2.2" fill="#FFFFFF" opacity="0.8" />
          </g>
        )}

        {/* Cyber-cat sculpted ears */}
        <g>
          <path d="M36 86 C25 56, 26 32, 35 25 C45 19, 66 36, 79 60 Z" fill={`url(#${ids.shell})`} stroke={chStroke} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M40 75 C34 56, 35 42, 41 37 C48 33, 60 45, 68 61 Z" fill={`url(#${ids.earInner})`} />
          <path d="M44 50 L53 65" stroke={ledHex} strokeWidth="3.6" strokeLinecap="round" filter={`url(#${ids.bloom})`} />
          <circle cx="44" cy="48.5" r="3.8" fill={ledHex} filter={`url(#${ids.bloom})`} />
          <circle cx="43.5" cy="48" r="1.5" fill="#FFFFFF" />

          <path d="M164 86 C175 56, 174 32, 165 25 C155 19, 134 36, 121 60 Z" fill={`url(#${ids.shell})`} stroke={chStroke} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M160 75 C166 56, 165 42, 159 37 C152 33, 140 45, 132 61 Z" fill={`url(#${ids.earInner})`} />
          <path d="M156 50 L147 65" stroke={ledHex} strokeWidth="3.6" strokeLinecap="round" filter={`url(#${ids.bloom})`} />
          <circle cx="156" cy="48.5" r="3.8" fill={ledHex} filter={`url(#${ids.bloom})`} />
          <circle cx="155.5" cy="48" r="1.5" fill="#FFFFFF" />
        </g>

        {config.hair === 'bun' && (
          <HeadwearLayer kind="bun" trim={trimHex} led={ledHex} ids={ids} />
        )}

        {/* Metallic side ear pods */}
        <rect x="21" y="92" width="18" height="44" rx="9" fill={`url(#${ids.metal})`} stroke="rgba(15,23,42,0.4)" strokeWidth="1.6" />
        <rect x="161" y="92" width="18" height="44" rx="9" fill={`url(#${ids.metal})`} stroke="rgba(15,23,42,0.4)" strokeWidth="1.6" />
        <rect x="26.5" y="102" width="4" height="24" rx="2" fill={ledHex} filter={`url(#${ids.bloom})`} />
        <rect x="169.5" y="102" width="4" height="24" rx="2" fill={ledHex} filter={`url(#${ids.bloom})`} />

        {/* Main 3D sculpted helmet */}
        <rect x="33" y="56" width="134" height="112" rx="44" fill={`url(#${ids.shell})`} stroke={chStroke} strokeWidth="2.2" />
        <path
          d="M62 64 Q100 56 138 64"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={darkChassis ? 0.22 : 0.85}
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path d="M72 60 Q100 57 128 60" fill="none" stroke="#000000" strokeOpacity="0.14" strokeWidth="1.2" />
        <path d="M70 163 Q100 168 130 163" fill="none" stroke={ledHex} strokeOpacity="0.28" strokeWidth="3.2" strokeLinecap="round" />

        {/* Visor bezel & OLED glass */}
        <path
          d="M44 97 C44 79, 59 75, 78 75 L87 75 Q100 83 113 75 L122 75 C141 75, 156 79, 156 97 L156 125 C156 147, 141 155, 119 155 L81 155 C59 155, 44 147, 44 125 Z"
          fill={`url(#${ids.bezel})`}
        />
        <path
          d="M48 99 C48 83, 61 79, 79 79 L87 79 Q100 86.5 113 79 L121 79 C139 79, 152 83, 152 99 L152 124 C152 143, 138 150, 118 150 L82 150 C62 150, 48 143, 48 124 Z"
          fill={`url(#${ids.visorGlass})`}
        />
        <path d="M56 92 C66 84, 83 84, 96 86 C80 90, 66 96, 56 107 Z" fill="#FFFFFF" opacity="0.09" />
        <path d="M58 90 C68 83, 81 83, 88 84" fill="none" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2.4" strokeLinecap="round" />

        <LedExpression expr={config.eyes} led={ledHex} isFemale={isFemale} bloomId={ids.bloom} />
        <GlassesLayer kind={config.glasses} led={ledHex} shadesId={ids.shades} bloomId={ids.bloom} />
        {config.hair !== 'bun' && (
          <HeadwearLayer kind={config.hair} trim={trimHex} led={ledHex} ids={ids} />
        )}
      </g>
    </svg>
  );
};

export const CyberCritterBadgeSvg: React.FC<{badge: Exclude<AvatarAccessory, 'none'>}> = ({
  badge,
}) => {
  switch (badge) {
    case 'smartphone':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#0F172A" />
          <rect x="11" y="6" width="18" height="28" rx="4" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
          <rect x="13" y="9" width="14" height="21" rx="2" fill="#F8FAFC" />
          <circle cx="20" cy="18.5" r="5" fill="#22C55E" />
          <path d="M17.5 18.6 L19.3 20.4 L22.7 16.8" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="14.5" y="25.5" width="5" height="2.4" rx="1" fill="#00B4D8" />
          <rect x="20.5" y="25.5" width="5" height="2.4" rx="1" fill="#FF6B35" />
        </svg>
      );
    case 'tablet':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#0F172A" />
          <rect x="8" y="7" width="24" height="26" rx="3.5" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
          <rect x="10.5" y="9.5" width="19" height="20" rx="1.8" fill="#F8FAFC" />
          <rect x="12.5" y="12" width="12" height="2.6" rx="1.2" fill="#00B4D8" />
          <rect x="12.5" y="16.5" width="15" height="2.6" rx="1.2" fill="#22C55E" />
          <rect x="12.5" y="21" width="9.5" height="2.6" rx="1.2" fill="#FF6B35" />
          <rect x="12.5" y="25.2" width="13" height="2.2" rx="1.1" fill="#94A3B8" />
        </svg>
      );
    case 'coffee':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#231812" />
          <path d="M12 14 H28 L25.5 33 H14.5 Z" fill="#F8FAFC" />
          <path d="M13 20 H27 L26.2 28 H13.8 Z" fill="#B47B56" />
          <ellipse cx="20" cy="24" rx="2.8" ry="2" fill="#5C3A21" />
          <rect x="10.5" y="10.5" width="19" height="4" rx="2" fill="#E2E8F0" />
          <path d="M17 7.5 Q18.5 5.5 17 4 M22 7.5 Q23.5 5.5 22 4" fill="none" stroke="#FDE68A" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'bug-badge':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#0F2922" />
          <circle cx="20" cy="21" r="8" fill="#34D399" />
          <circle cx="20" cy="12" r="4" fill="#065F46" />
          <line x1="20" y1="14" x2="20" y2="29" stroke="#064E3B" strokeWidth="1.8" />
          <path d="M9 17 H13 M9 22 H12 M9 27 H13 M27 17 H31 M28 22 H31 M27 27 H31" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'laptop':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#172554" />
          <rect x="9" y="10" width="22" height="15" rx="2.5" fill="#0F172A" stroke="#60A5FA" strokeWidth="1.5" />
          <path d="M14 17.5 L17 15.5 M14 17.5 L17 19.5 M26 17.5 L23 15.5 M26 17.5 L23 19.5 M19 20 L21 15" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M6 26.5 H34 L31.5 29.5 H8.5 Z" fill="#CBD5E1" />
        </svg>
      );
    case 'crown-badge':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#2A1C07" />
          <path d="M8 28 L11 14 L17 20 L20 11 L23 20 L29 14 L32 28 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="20" cy="22" r="2.2" fill="#00E5FF" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#1E1B4B" />
          <path d="M22 7 L11 22 H19 L17 33 L29 18 H21 Z" fill="#FBBF24" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#1E1B4B" />
          <path d={starPath(20, 20, 12)} fill="#00E5FF" />
          <path d={starPath(20, 20, 5.5)} fill="#FFFFFF" />
        </svg>
      );
  }
};
