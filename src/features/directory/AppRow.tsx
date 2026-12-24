import React from 'react';
import {Check, Star} from 'lucide-react';
import type {AppCampaign, Profile, TestSubmission} from '../../types';
import {CATEGORY_EMOJI} from '../../utils/categories';
import {AppLogo} from '../../components/common/AppLogo';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {ProgressBar} from '../../components/ui/ProgressBar';
import {StageDot} from '../../components/ui/StageDot';
import {useApp} from '../../context/AppContext';
import {translateCategory} from '../../i18n';

interface AppRowProps {
  app: AppCampaign;
  creator: Profile | undefined;
  isOwnApp: boolean;
  existingSubmission: TestSubmission | undefined;
  onReserve: (appId: string) => void;
}

export const AppRow: React.FC<AppRowProps> = ({
  app,
  creator,
  isOwnApp,
  existingSubmission,
  onReserve,
}) => {
  const {navigate, lang, tr} = useApp();
  const freeSlots = Math.max(0, app.slotsTotal - app.slotsReserved - app.slotsCompleted);
  const usedSlots = app.slotsTotal - freeSlots;
  const isBoosted = Boolean(app.boostedUntil && new Date(app.boostedUntil).getTime() > Date.now());

  return (
    <article className="group border-b last:border-b-0 border-[var(--border-hairline)] hover:bg-[var(--bg-canvas)] transition-colors duration-150">
      <div className="py-4 sm:py-5 px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left & Center */}
        <div
          role="link"
          tabIndex={0}
          onClick={() => navigate(`/app/${app.slug}`)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate(`/app/${app.slug}`);
            }
          }}
          className="flex items-start gap-3.5 min-w-0 flex-1 cursor-pointer rounded-lg"
        >
          <AppLogo name={app.name} targetUrl={app.targetUrl} logoUrl={app.logoUrl} size={42} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors break-words">
                {app.name}
              </h2>
              <StageDot stage={app.stage} />
              {isBoosted && (
                <span className="text-[11px] font-semibold text-[var(--accent-primary)]">
                  · {tr('Destacada', 'Featured')}
                </span>
              )}
            </div>

            <p className="text-[13px] text-[var(--text-secondary)] mt-0.5 leading-snug break-words">
              {app.tagline}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
              <span>
                {CATEGORY_EMOJI[app.category]} {translateCategory(app.category, lang)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{app.platforms.join(', ')}</span>
              {creator && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/@${creator.handle}`);
                    }}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <span>@{creator.handle}</span>
                    <PodiumMedal rank={creator.weeklyRankBadge} size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Micro-bar + Rating + Reward + Single Contextual CTA */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4 sm:gap-5 shrink-0 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[var(--border-hairline)]/60">
          <div className="flex items-center gap-4 text-xs">
            {/* Slot Micro-bar + Direct Status */}
            <div className="w-[74px]">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1.5">
                <span
                  className={
                    freeSlots === 0
                      ? 'text-[var(--text-muted)]'
                      : 'text-[var(--text-primary)] font-medium'
                  }
                >
                  {freeSlots === 0
                    ? tr('Lleno', 'Full')
                    : `${freeSlots} ${tr('libres', 'open')}`}
                </span>
              </div>
              <ProgressBar
                value={usedSlots}
                max={app.slotsTotal}
                height="xs"
                tone={freeSlots === 0 ? 'muted' : 'brand'}
              />
            </div>

            {/* Rating */}
            <div className="text-right min-w-[44px]">
              <div className="font-mono tabular-nums text-[var(--text-primary)] flex items-center justify-end gap-1">
                <Star className="w-3 h-3 text-[var(--text-muted)]" />
                {app.approvedReviewsCount > 0 ? app.avgRating.toFixed(1) : '—'}
              </div>
              <div className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                {app.approvedReviewsCount} {tr('res.', 'rev.')}
              </div>
            </div>

            {/* Reward */}
            <div className="text-right min-w-[54px]">
              <div className="font-mono tabular-nums font-semibold text-[var(--accent-primary)]">
                +{app.rewardPerTest} cr
              </div>
              <div className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                {app.bonusReward > 0 ? `${app.baseReward}+${app.bonusReward}` : 'base'}
              </div>
            </div>
          </div>

          <div className="shrink-0">
            {isOwnApp ? (
              <button
                type="button"
                onClick={() => navigate('/my-apps')}
                className="h-9 px-3.5 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                {tr('Gestionar', 'Manage')}
              </button>
            ) : existingSubmission ? (
              <button
                type="button"
                onClick={() => navigate('/my-tests')}
                className="h-9 px-3.5 inline-flex items-center gap-1 text-xs font-semibold rounded-lg bg-[var(--accent-tint)] text-[var(--accent-primary)] hover:opacity-85 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                {existingSubmission.status === 'approved' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    {tr('Probada', 'Tested')}
                  </>
                ) : (
                  tr('Ver mi prueba', 'View my test')
                )}
              </button>
            ) : freeSlots === 0 ? (
              <button
                type="button"
                onClick={() => navigate(`/app/${app.slug}`)}
                className="h-9 px-3.5 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                {tr('Lleno', 'Full')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onReserve(app.id)}
                className="h-9 px-4 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
              >
                {tr('Reservar', 'Reserve')}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
