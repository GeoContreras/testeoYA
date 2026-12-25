import React, {useId} from 'react';
import type {
  AvatarAccessory,
  AvatarEarrings,
  AvatarExpression,
  AvatarFacialHair,
  AvatarGlasses,
  AvatarHairStyle,
  AvatarHat,
  AvatarMouth,
  AvatarOutfit,
} from '../../types';
import {
  getAccentHex,
  getBgOption,
  getHairColorHex,
  getSkinOption,
  getTrimHex,
  type NormalizedAvatarConfig,
} from './avatarCatalog';

const INK = '#18181B';

function starPath(x: number, y: number, r: number): string {
  return `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;
}

const HairBackLayer: React.FC<{style: AvatarHairStyle; color: string}> = ({style, color}) => {
  switch (style) {
    case 'bob':
      return (
        <path
          d="M46 108 C44 50 70 36 100 36 C130 36 156 50 154 108 L158 148 Q138 158 128 144 L72 144 Q62 158 42 148 Z"
          fill={color}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      );
    case 'long-wave':
      return (
        <path
          d="M44 108 C42 48 68 34 100 34 C132 34 158 48 156 108 C164 134 166 168 156 196 L44 196 C34 168 36 134 44 108 Z"
          fill={color}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      );
    case 'ponytail':
      return (
        <g>
          <path
            d="M126 52 C156 46 172 78 164 128 C160 144 148 150 140 138 C144 114 144 88 128 74 Z"
            fill={color}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M54 96 C54 52 74 40 100 40 C126 40 146 52 146 96 Z"
            fill={color}
            stroke={INK}
            strokeWidth="2.4"
          />
        </g>
      );
    case 'bun':
      return (
        <g>
          <circle cx="100" cy="34" r="20" fill={color} stroke={INK} strokeWidth="2.4" />
          <path
            d="M54 96 C54 52 74 40 100 40 C126 40 146 52 146 96 Z"
            fill={color}
            stroke={INK}
            strokeWidth="2.4"
          />
        </g>
      );
    case 'twintails':
      return (
        <g>
          <circle cx="56" cy="48" r="19" fill={color} stroke={INK} strokeWidth="2.4" />
          <circle cx="144" cy="48" r="19" fill={color} stroke={INK} strokeWidth="2.4" />
          <path
            d="M54 96 C54 52 74 42 100 42 C126 42 146 52 146 96 Z"
            fill={color}
            stroke={INK}
            strokeWidth="2.4"
          />
        </g>
      );
    case 'curly':
      return (
        <g fill={color} stroke={INK} strokeWidth="2.2">
          <circle cx="62" cy="64" r="20" />
          <circle cx="84" cy="48" r="21" />
          <circle cx="114" cy="48" r="21" />
          <circle cx="138" cy="64" r="20" />
          <circle cx="54" cy="88" r="16" />
          <circle cx="146" cy="88" r="16" />
        </g>
      );
    default:
      return null;
  }
};

const HairFrontLayer: React.FC<{style: AvatarHairStyle; color: string; trim: string}> = ({
  style,
  color,
  trim,
}) => {
  switch (style) {
    case 'bald':
      return (
        <path
          d="M84 64 Q100 58 116 64"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    case 'quiff':
      return (
        <g>
          <path
            d="M55 92 C51 56 68 34 106 36 C134 38 150 56 145 92 C137 72 122 65 98 67 C78 69 64 75 55 92 Z"
            fill={color}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M78 48 Q100 40 120 49"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.2"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
      );
    case 'short':
      return (
        <path
          d="M56 90 C54 54 74 42 100 42 C126 42 146 54 144 90 C134 74 118 68 100 68 C82 68 66 74 56 90 Z"
          fill={color}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      );
    case 'fade':
      return (
        <path
          d="M58 84 C58 50 76 38 104 38 C130 38 144 52 142 84 C132 70 116 64 96 66 C78 68 66 74 58 84 Z"
          fill={color}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      );
    case 'messy':
      return (
        <path
          d="M54 92 C50 62 64 42 84 38 L92 48 L106 35 L114 47 L130 39 C146 48 150 68 146 92 C138 78 128 70 116 74 L106 66 L94 76 L80 68 C68 72 60 80 54 92 Z"
          fill={color}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      );
    case 'curly':
      return (
        <g fill={color}>
          <circle cx="76" cy="57" r="14" />
          <circle cx="101" cy="52" r="15" />
          <circle cx="126" cy="58" r="13" />
          <circle cx="62" cy="70" r="10" />
          <circle cx="138" cy="70" r="10" />
        </g>
      );
    case 'bob':
    case 'long-wave':
      return (
        <path
          d="M54 90 C58 52 84 44 106 46 C128 48 144 62 146 88 C134 74 116 68 92 70 C74 72 62 80 54 90 Z"
          fill={color}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    case 'ponytail':
      return (
        <g>
          <path
            d="M56 88 C64 60 84 56 100 62 C116 56 136 60 144 88 C130 72 114 68 100 72 C86 68 70 72 56 88 Z"
            fill={color}
            stroke={INK}
            strokeWidth="2.2"
          />
          <circle cx="135" cy="57" r="5.5" fill={trim} stroke={INK} strokeWidth="1.8" />
        </g>
      );
    case 'bun':
      return (
        <g>
          <path
            d="M56 88 C64 60 84 56 100 62 C116 56 136 60 144 88 C130 72 114 68 100 72 C86 68 70 72 56 88 Z"
            fill={color}
            stroke={INK}
            strokeWidth="2.2"
          />
          <path
            d="M84 46 Q100 52 116 46"
            fill="none"
            stroke={trim}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </g>
      );
    case 'twintails':
      return (
        <g>
          <path
            d="M56 88 C62 58 84 54 100 60 C116 54 138 58 144 88 C130 74 114 70 100 72 C86 70 70 74 56 88 Z"
            fill={color}
            stroke={INK}
            strokeWidth="2.2"
          />
          <circle cx="65" cy="58" r="4.8" fill={trim} stroke={INK} strokeWidth="1.6" />
          <circle cx="135" cy="58" r="4.8" fill={trim} stroke={INK} strokeWidth="1.6" />
        </g>
      );
    case 'pixie':
      return (
        <path
          d="M55 92 C54 52 74 40 102 40 C128 40 146 54 145 90 C134 76 122 68 108 72 L96 80 L88 70 C74 74 63 82 55 92 Z"
          fill={color}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      );
  }
};

const OutfitLayer: React.FC<{
  outfit: AvatarOutfit;
  topHex: string;
  trimHex: string;
  skinHex: string;
  skinShadow: string;
}> = ({outfit, topHex, trimHex, skinHex, skinShadow}) => {
  return (
    <g>
      {/* Base shoulders */}
      <path
        d="M34 204 C36 164 62 152 100 152 C138 152 164 164 166 204 Z"
        fill={topHex}
        stroke={INK}
        strokeWidth="2.6"
      />

      {/* Neck */}
      <rect x="86" y="136" width="28" height="24" rx="10" fill={skinShadow} />

      {outfit === 'tshirt' && (
        <path
          d="M78 153 Q100 172 122 153"
          fill={skinHex}
          stroke={INK}
          strokeWidth="2.6"
        />
      )}

      {outfit === 'hoodie' && (
        <g>
          <path
            d="M72 152 Q100 174 128 152"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <line x1="87" y1="164" x2="85" y2="190" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="113" y1="164" x2="115" y2="190" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="85" cy="191" r="2.6" fill={trimHex} />
          <circle cx="115" cy="191" r="2.6" fill={trimHex} />
        </g>
      )}

      {outfit === 'collar' && (
        <g>
          <path d="M84 152 L100 174 L116 152 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M74 152 L88 172 L100 164 L84 148 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M126 152 L112 172 L100 164 L116 148 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="100" cy="182" r="2.4" fill={trimHex} />
        </g>
      )}

      {outfit === 'sweater' && (
        <g>
          <rect x="78" y="144" width="44" height="18" rx="8" fill={topHex} stroke={INK} strokeWidth="2.5" />
          <line x1="88" y1="146" x2="88" y2="160" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" />
          <line x1="100" y1="146" x2="100" y2="160" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" />
          <line x1="112" y1="146" x2="112" y2="160" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" />
        </g>
      )}

      {outfit === 'jacket' && (
        <g>
          <path d="M82 153 L100 198 L118 153 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
          <path d="M70 154 L88 198 L76 198 L62 162 Z" fill={trimHex} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M130 154 L112 198 L124 198 L138 162 Z" fill={trimHex} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      )}

      {outfit === 'blouse' && (
        <g>
          <path d="M78 152 L100 178 L122 152 Z" fill={skinHex} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path
            d="M84 156 Q100 168 116 156"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="100" cy="164" r="3" fill={trimHex} stroke={INK} strokeWidth="1.3" />
        </g>
      )}
    </g>
  );
};

const EyesLayer: React.FC<{expr: AvatarExpression; isFemale: boolean; trimHex: string}> = ({
  expr,
  isFemale,
  trimHex,
}) => {
  const lashes = isFemale ? (
    <g stroke={INK} strokeWidth="2.2" strokeLinecap="round">
      <line x1="72" y1="99" x2="68" y2="95" />
      <line x1="128" y1="99" x2="132" y2="95" />
    </g>
  ) : null;

  switch (expr) {
    case 'smile':
      return (
        <g>
          <path d="M74 104 Q82 95 90 104" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M110 104 Q118 95 126 104" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          {lashes}
        </g>
      );
    case 'wink':
      return (
        <g>
          <circle cx="82" cy="103" r="4.8" fill={INK} />
          <circle cx="80.5" cy="101.2" r="1.6" fill="#FFFFFF" />
          <path d="M110 104 Q118 96 126 104" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          {lashes}
        </g>
      );
    case 'focused':
      return (
        <g>
          <rect x="75" y="100" width="13" height="6.5" rx="3.2" fill={INK} />
          <rect x="112" y="100" width="13" height="6.5" rx="3.2" fill={INK} />
          <circle cx="79" cy="102.5" r="1.4" fill="#FFFFFF" />
          <circle cx="116" cy="102.5" r="1.4" fill="#FFFFFF" />
        </g>
      );
    case 'curious':
      return (
        <g>
          <circle cx="82" cy="103" r="5.5" fill={INK} />
          <circle cx="80.5" cy="101" r="1.9" fill="#FFFFFF" />
          <circle cx="118" cy="104" r="4" fill={INK} />
          <circle cx="117" cy="102.5" r="1.3" fill="#FFFFFF" />
          {lashes}
        </g>
      );
    case 'cool':
      return (
        <g>
          <path d="M75 102 H89" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="82" cy="105" r="3.2" fill={INK} />
          <path d="M111 102 H125" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="118" cy="105" r="3.2" fill={INK} />
        </g>
      );
    case 'surprised':
      return (
        <g>
          <circle cx="82" cy="103" r="6.2" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
          <circle cx="82" cy="103" r="2.8" fill={INK} />
          <circle cx="118" cy="103" r="6.2" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
          <circle cx="118" cy="103" r="2.8" fill={INK} />
          {lashes}
        </g>
      );
    case 'star':
      return (
        <g>
          <path d={starPath(82, 103, 7.5)} fill={trimHex} stroke={INK} strokeWidth="1.6" />
          <path d={starPath(118, 103, 7.5)} fill={trimHex} stroke={INK} strokeWidth="1.6" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="82" cy="103" r="4.8" fill={INK} />
          <circle cx="80.4" cy="101.2" r="1.6" fill="#FFFFFF" />
          <circle cx="118" cy="103" r="4.8" fill={INK} />
          <circle cx="116.4" cy="101.2" r="1.6" fill="#FFFFFF" />
          {lashes}
        </g>
      );
  }
};

const FacialHairLayer: React.FC<{style: AvatarFacialHair; color: string}> = ({style, color}) => {
  switch (style) {
    case 'stubble':
      return (
        <path
          d="M66 118 C68 142 84 148 100 148 C116 148 132 142 134 118 C126 126 116 130 100 130 C84 130 74 126 66 118 Z"
          fill={color}
          fillOpacity="0.22"
        />
      );
    case 'mustache':
      return (
        <path
          d="M84 122 Q92 117 100 121 Q108 117 116 122 Q108 126 100 124 Q92 126 84 122 Z"
          fill={color}
          stroke={INK}
          strokeWidth="1.4"
        />
      );
    case 'goatee':
      return (
        <path
          d="M84 124 Q100 119 116 124 L112 146 Q100 152 88 146 Z"
          fill={color}
          fillOpacity="0.92"
        />
      );
    case 'full-beard':
      return (
        <path
          d="M61 114 C63 146 82 154 100 154 C118 154 137 146 139 114 C131 123 120 127 100 127 C80 127 69 123 61 114 Z"
          fill={color}
          fillOpacity="0.92"
          stroke={INK}
          strokeWidth="1.8"
        />
      );
    default:
      return null;
  }
};

const MouthLayer: React.FC<{mouth: AvatarMouth; hasBeard: boolean}> = ({mouth, hasBeard}) => {
  const stroke = hasBeard ? '#FFFFFF' : INK;
  switch (mouth) {
    case 'grin':
      return (
        <path
          d="M88 124 Q100 137 112 124 Z"
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      );
    case 'calm':
      return <path d="M92 128 H108" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" />;
    case 'smirk':
      return (
        <path
          d="M91 128 Q103 130 112 123"
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    case 'open':
      return (
        <g>
          <path d="M90 124 Q100 140 110 124 Z" fill={INK} stroke={INK} strokeWidth="2" />
          <path d="M94 132 Q100 136 106 132" fill="#FB7185" />
        </g>
      );
    case 'cat':
      return (
        <path
          d="M88 127 Q94 133 100 127 Q106 133 112 127"
          fill="none"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      );
    default:
      return (
        <path
          d="M90 126 Q100 134 110 126"
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
  }
};

const EarringsLayer: React.FC<{kind: AvatarEarrings}> = ({kind}) => {
  if (kind === 'stud') {
    return (
      <g>
        <circle cx="55" cy="116" r="3" fill="#F8FAFC" stroke={INK} strokeWidth="1.4" />
        <circle cx="145" cy="116" r="3" fill="#F8FAFC" stroke={INK} strokeWidth="1.4" />
      </g>
    );
  }
  if (kind === 'hoop') {
    return (
      <g fill="none" stroke="#F59E0B" strokeWidth="2.6">
        <circle cx="54" cy="120" r="5.5" />
        <circle cx="146" cy="120" r="5.5" />
      </g>
    );
  }
  return null;
};

const GlassesLayer: React.FC<{kind: AvatarGlasses; trimHex: string}> = ({kind, trimHex}) => {
  switch (kind) {
    case 'round':
      return (
        <g>
          <circle cx="82" cy="103" r="13" fill="#FFFFFF" fillOpacity="0.16" stroke={INK} strokeWidth="2.8" />
          <circle cx="118" cy="103" r="13" fill="#FFFFFF" fillOpacity="0.16" stroke={INK} strokeWidth="2.8" />
          <line x1="95" y1="103" x2="105" y2="103" stroke={INK} strokeWidth="2.8" />
        </g>
      );
    case 'square':
      return (
        <g>
          <rect x="67" y="92" width="28" height="21" rx="5" fill="#FFFFFF" fillOpacity="0.14" stroke={INK} strokeWidth="2.8" />
          <rect x="105" y="92" width="28" height="21" rx="5" fill="#FFFFFF" fillOpacity="0.14" stroke={INK} strokeWidth="2.8" />
          <line x1="95" y1="100" x2="105" y2="100" stroke={INK} strokeWidth="2.8" />
        </g>
      );
    case 'cat-eye':
      return (
        <g>
          <path
            d="M64 94 L94 97 C94 109 86 115 78 114 C69 113 64 105 64 94 Z"
            fill="#FFFFFF"
            fillOpacity="0.16"
            stroke={trimHex}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M136 94 L106 97 C106 109 114 115 122 114 C131 113 136 105 136 94 Z"
            fill="#FFFFFF"
            fillOpacity="0.16"
            stroke={trimHex}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <line x1="94" y1="99" x2="106" y2="99" stroke={trimHex} strokeWidth="2.8" />
        </g>
      );
    case 'sunglasses':
      return (
        <g>
          <rect x="65" y="92" width="31" height="20" rx="6" fill="#09090B" stroke="#27272A" strokeWidth="2" />
          <rect x="104" y="92" width="31" height="20" rx="6" fill="#09090B" stroke="#27272A" strokeWidth="2" />
          <line x1="96" y1="100" x2="104" y2="100" stroke="#09090B" strokeWidth="3.2" />
          <line x1="71" y1="97" x2="80" y2="97" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
          <line x1="110" y1="97" x2="119" y2="97" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'visor-tech':
      return (
        <g>
          <rect
            x="60"
            y="91"
            width="80"
            height="23"
            rx="11"
            fill="#06B6D4"
            fillOpacity="0.34"
            stroke="#22D3EE"
            strokeWidth="2.8"
          />
          <line x1="70" y1="97" x2="92" y2="97" stroke="#FFFFFF" strokeOpacity="0.78" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
};

const HatLayer: React.FC<{hat: AvatarHat; trimHex: string; topHex: string}> = ({
  hat,
  trimHex,
  topHex,
}) => {
  switch (hat) {
    case 'cap':
      return (
        <g>
          <path d="M54 74 C56 38 144 38 146 74 Z" fill={trimHex} stroke={INK} strokeWidth="2.4" />
          <path d="M52 72 Q104 64 162 74 L166 80 Q114 78 52 78 Z" fill={trimHex} stroke={INK} strokeWidth="2.4" />
          <circle cx="100" cy="56" r="7" fill="#FFFFFF" />
          <text x="100" y="60" textAnchor="middle" fontSize="10" fontWeight="800" fill={trimHex} fontFamily="sans-serif">
            T
          </text>
        </g>
      );
    case 'beanie':
      return (
        <g>
          <path d="M54 78 C56 36 144 36 146 78 Z" fill={trimHex} stroke={INK} strokeWidth="2.4" />
          <rect x="50" y="67" width="100" height="15" rx="7.5" fill={trimHex} stroke={INK} strokeWidth="2.4" />
          <line x1="76" y1="69" x2="76" y2="80" stroke={INK} strokeOpacity="0.22" strokeWidth="2" />
          <line x1="100" y1="69" x2="100" y2="80" stroke={INK} strokeOpacity="0.22" strokeWidth="2" />
          <line x1="124" y1="69" x2="124" y2="80" stroke={INK} strokeOpacity="0.22" strokeWidth="2" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M46 102 C46 42 154 42 154 102" fill="none" stroke={trimHex} strokeWidth="7.5" strokeLinecap="round" />
          <rect x="37" y="88" width="16" height="33" rx="7.5" fill={trimHex} stroke={INK} strokeWidth="2.3" />
          <rect x="147" y="88" width="16" height="33" rx="7.5" fill={trimHex} stroke={INK} strokeWidth="2.3" />
        </g>
      );
    case 'headband':
      return (
        <path
          d="M56 76 Q100 66 144 76 L144 85 Q100 75 56 85 Z"
          fill={trimHex}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    case 'beret':
      return (
        <g>
          <path
            d="M48 74 C44 46 82 34 120 40 C146 44 156 58 148 74 Q100 66 48 74 Z"
            fill={trimHex}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M98 38 L103 30" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'bucket':
      return (
        <g>
          <path d="M60 70 L66 44 Q100 38 134 44 L140 70 Z" fill={topHex} stroke={INK} strokeWidth="2.4" />
          <path d="M40 78 Q100 64 160 78 Q100 84 40 78 Z" fill={trimHex} stroke={INK} strokeWidth="2.4" />
        </g>
      );
    case 'crown-gold':
      return (
        <g>
          <path
            d="M66 56 L72 28 L88 42 L100 22 L112 42 L128 28 L134 56 Z"
            fill="#F59E0B"
            stroke={INK}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="100" cy="44" r="3.8" fill="#38BDF8" stroke={INK} strokeWidth="1.2" />
        </g>
      );
    default:
      return null;
  }
};

export const IndiePortraitSvg: React.FC<{config: NormalizedAvatarConfig}> = ({config}) => {
  const uid = useId().replace(/:/g, '');
  const bg = getBgOption(config.background);
  const skin = getSkinOption(config.base);
  const hairHex = getHairColorHex(config.hairColor);
  const topHex = getAccentHex(config.topColor);
  const trimHex = getTrimHex(config.trimColor);
  const isFemale = config.gender === 'female';
  const hasBeard = config.facialHair === 'full-beard' || config.facialHair === 'goatee';

  return (
    <svg viewBox="0 0 200 200" className="w-full h-full block" aria-hidden="true">
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bg.hex} />
          <stop offset="100%" stopColor={bg.hex2} />
        </linearGradient>
      </defs>

      <rect width="200" height="200" fill={`url(#bg-${uid})`} />
      <circle cx="100" cy="112" r="76" fill="#FFFFFF" fillOpacity={config.background === 'midnight' ? '0.07' : '0.32'} />

      {/* Back hair layer */}
      <HairBackLayer style={config.hair} color={hairHex} />

      {/* Shoulders, neck & outfit */}
      <OutfitLayer
        outfit={config.outfit}
        topHex={topHex}
        trimHex={trimHex}
        skinHex={skin.hex}
        skinShadow={skin.shadowHex}
      />

      {/* Ears */}
      <circle cx="56" cy="108" r="10" fill={skin.hex} stroke={INK} strokeWidth="2.4" />
      <circle cx="144" cy="108" r="10" fill={skin.hex} stroke={INK} strokeWidth="2.4" />
      <EarringsLayer kind={config.earrings} />

      {/* Head shape */}
      <rect x="58" y="54" width="84" height="94" rx="42" fill={skin.hex} stroke={INK} strokeWidth="2.6" />

      {/* Eyebrows */}
      <path
        d={isFemale ? 'M72 89 Q82 84 91 88' : 'M71 90 Q82 86 91 89'}
        fill="none"
        stroke={INK}
        strokeWidth={isFemale ? '2.2' : '2.8'}
        strokeLinecap="round"
      />
      <path
        d={isFemale ? 'M109 88 Q118 84 128 89' : 'M109 89 Q118 86 129 90'}
        fill="none"
        stroke={INK}
        strokeWidth={isFemale ? '2.2' : '2.8'}
        strokeLinecap="round"
      />

      {/* Cheeks blush */}
      <ellipse cx="70" cy="115" rx="6" ry="3.4" fill="#FB7185" fillOpacity={isFemale ? '0.42' : '0.26'} />
      <ellipse cx="130" cy="115" rx="6" ry="3.4" fill="#FB7185" fillOpacity={isFemale ? '0.42' : '0.26'} />

      {/* Nose */}
      <path
        d="M100 105 L97 114 L103 115"
        fill="none"
        stroke={skin.shadowHex}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Eyes, Facial hair & Mouth */}
      <EyesLayer expr={config.eyes} isFemale={isFemale} trimHex={trimHex} />
      <FacialHairLayer style={config.facialHair} color={hairHex} />
      <MouthLayer mouth={config.mouth} hasBeard={hasBeard} />

      {/* Front hair */}
      <HairFrontLayer style={config.hair} color={hairHex} trim={trimHex} />

      {/* Glasses / Visor */}
      <GlassesLayer kind={config.glasses} trimHex={trimHex} />

      {/* Hats & Headwear */}
      <HatLayer hat={config.hat} trimHex={trimHex} topHex={topHex} />
    </svg>
  );
};

export const PortraitBadgeSvg: React.FC<{badge: Exclude<AvatarAccessory, 'none'>}> = ({badge}) => {
  switch (badge) {
    case 'smartphone':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#0F172A" />
          <rect x="11" y="6" width="18" height="28" rx="4" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
          <rect x="13" y="9" width="14" height="21" rx="2" fill="#F8FAFC" />
          <circle cx="20" cy="18.5" r="5" fill="#22C55E" />
          <path d="M17.5 18.6 L19.3 20.4 L22.7 16.8" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'tablet':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#0F172A" />
          <rect x="8" y="7" width="24" height="26" rx="3.5" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
          <rect x="10.5" y="9.5" width="19" height="20" rx="1.8" fill="#F8FAFC" />
          <rect x="12.5" y="12" width="12" height="2.6" rx="1.2" fill="#0EA5E9" />
          <rect x="12.5" y="16.5" width="15" height="2.6" rx="1.2" fill="#22C55E" />
          <rect x="12.5" y="21" width="9.5" height="2.6" rx="1.2" fill="#F97316" />
        </svg>
      );
    case 'coffee':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#29170E" />
          <path d="M12 14 H28 L25.5 33 H14.5 Z" fill="#F8FAFC" />
          <path d="M13 20 H27 L26.2 28 H13.8 Z" fill="#C28157" />
          <rect x="10.5" y="10.5" width="19" height="4" rx="2" fill="#E2E8F0" />
          <path d="M17 7.5 Q18.5 5.5 17 4 M22 7.5 Q23.5 5.5 22 4" fill="none" stroke="#FDE68A" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'bug-badge':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#064E3B" />
          <circle cx="20" cy="21" r="8" fill="#34D399" />
          <circle cx="20" cy="12" r="4" fill="#065F46" />
          <line x1="20" y1="14" x2="20" y2="29" stroke="#064E3B" strokeWidth="1.8" />
          <path d="M9 17 H13 M9 22 H12 M9 27 H13 M27 17 H31 M28 22 H31 M27 27 H31" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'laptop':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#1E3A8A" />
          <rect x="9" y="10" width="22" height="15" rx="2.5" fill="#0F172A" stroke="#60A5FA" strokeWidth="1.5" />
          <path d="M14 17.5 L17 15.5 M14 17.5 L17 19.5 M26 17.5 L23 15.5 M26 17.5 L23 19.5 M19 20 L21 15" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M6 26.5 H34 L31.5 29.5 H8.5 Z" fill="#CBD5E1" />
        </svg>
      );
    case 'crown-badge':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#451A03" />
          <path d="M8 28 L11 14 L17 20 L20 11 L23 20 L29 14 L32 28 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="20" cy="22" r="2.2" fill="#38BDF8" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#312E81" />
          <path d="M22 7 L11 22 H19 L17 33 L29 18 H21 Z" fill="#FACC15" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
          <rect width="40" height="40" fill="#1E1B4B" />
          <path d={starPath(20, 20, 12)} fill="#38BDF8" />
          <path d={starPath(20, 20, 5.5)} fill="#FFFFFF" />
        </svg>
      );
  }
};
