import React from 'react';
import type {AppCategory, AppPlatform, AppStage} from '../../types';
import {CATEGORY_EMOJI} from '../../utils/categories';
import {useApp} from '../../context/AppContext';
import {translateCategory} from '../../i18n';
import {AppLogo} from '../../components/common/AppLogo';
import {StageDot} from '../../components/ui/StageDot';

interface PublishLivePreviewProps {
  name: string;
  tagline: string;
  targetUrl: string;
  logoUrl: string;
  category: AppCategory;
  platforms: AppPlatform[];
  stage: AppStage;
  rewardPerTest: number;
  slotsTotal: number;
}

export const PublishLivePreview: React.FC<PublishLivePreviewProps> = ({
  name,
  tagline,
  targetUrl,
  logoUrl,
  category,
  platforms,
  stage,
  rewardPerTest,
  slotsTotal,
}) => {
  const {lang, tr} = useApp();

  return (
    <div className="bento-surface rounded-2xl p-4 sm:p-5 flex items-center gap-3.5">
      <AppLogo
        name={name || tr('Tu App', 'Your App')}
        targetUrl={targetUrl || 'https://myapp.com'}
        logoUrl={logoUrl || null}
        size={44}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] truncate">
            {name.trim() || tr('Nombre de tu app', 'Your app name')}
          </span>
          <StageDot stage={stage} />
        </div>
        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
          {tagline.trim() ||
            tr(
              'Descripción breve en una línea para los testers',
              'Short one-line description for testers'
            )}
        </p>
        <p className="text-[11px] text-[var(--text-muted)] mt-1">
          {CATEGORY_EMOJI[category]} {translateCategory(category, lang)} · {platforms.join(', ')}
        </p>
      </div>
      <div className="text-right shrink-0">
        <div className="font-mono tabular-nums text-sm font-semibold text-[var(--accent-primary)]">
          +{rewardPerTest} cr
        </div>
        <div className="font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
          {slotsTotal} {tr('cupos', 'slots')}
        </div>
      </div>
    </div>
  );
};
