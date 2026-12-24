import React from 'react';
import type {AvatarConfig} from '../../types';
import {getBgOption, normalizeAvatarConfig} from './avatarCatalog';
import {CyberCritterBadgeSvg, CyberCritterHeadSvg} from './CyberCritterSvg';

interface ModularAvatarProps {
  config?: Partial<AvatarConfig> | null;
  size?: number;
  className?: string;
}

export const ModularAvatar: React.FC<ModularAvatarProps> = ({
  config,
  size = 40,
  className = '',
}) => {
  const normalized = normalizeAvatarConfig(config);
  const bgOption = getBgOption(normalized.background);

  const hasGoldCrown = normalized.hair === 'crown-gold';
  const hasTechVisor = normalized.glasses === 'visor-tech';
  const badgeKey = normalized.accessory;
  const badgePx = size >= 120 ? 34 : size >= 72 ? 24 : size >= 52 ? 20 : 16;

  const borderColor = hasGoldCrown
    ? '#F59E0B'
    : hasTechVisor
      ? '#2DD4BF'
      : bgOption.ring;

  const radiusClass =
    size >= 96 ? 'rounded-2xl' : size >= 56 ? 'rounded-xl' : size >= 36 ? 'rounded-lg' : 'rounded-md';

  return (
    <div
      className={`relative shrink-0 select-none ${className}`}
      style={{width: size, height: size}}
    >
      <div
        className={`w-full h-full ${radiusClass} overflow-hidden border-[1.5px] transition-colors`}
        style={{
          borderColor,
          backgroundColor: bgOption.hex,
          boxShadow: hasGoldCrown
            ? '0 0 0 1px rgba(245, 158, 11, 0.4)'
            : hasTechVisor
              ? '0 0 0 1px rgba(45, 212, 191, 0.4)'
              : undefined,
        }}
      >
        <CyberCritterHeadSvg config={normalized} />
      </div>

      {size >= 34 && badgeKey !== 'none' && (
        <span
          className="absolute -bottom-1 -right-1 rounded-full overflow-hidden border-[1.5px] border-[var(--bg-canvas)] shadow-sm"
          style={{width: badgePx, height: badgePx}}
          aria-hidden="true"
        >
          <CyberCritterBadgeSvg badge={badgeKey} />
        </span>
      )}
    </div>
  );
};
