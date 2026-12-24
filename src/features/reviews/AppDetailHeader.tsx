import React from 'react';
import {Check, ExternalLink, Flag, Star} from 'lucide-react';
import type {AppCampaign, Profile, TestSubmission} from '../../types';
import {CATEGORY_EMOJI} from '../../utils/categories';
import {useApp} from '../../context/AppContext';
import {translateCategory} from '../../i18n';
import {AppLogo} from '../../components/common/AppLogo';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {ProgressBar} from '../../components/ui/ProgressBar';
import {StageDot} from '../../components/ui/StageDot';

interface AppDetailHeaderProps {
  app: AppCampaign;
  creator: Profile | undefined;
  isOwnApp: boolean;
  existingSubmission: TestSubmission | undefined;
  onReserve: () => void;
  onToggleReport: () => void;
}

export const AppDetailHeader: React.FC<AppDetailHeaderProps> = ({
  app,
  creator,
  isOwnApp,
  existingSubmission,
  onReserve,
  onToggleReport,
}) => {
  const {navigate, requestExternalOpen, lang, tr} = useApp();
  const freeSlots = Math.max(0, app.slotsTotal - app.slotsReserved - app.slotsCompleted);
  const usedSlots = app.slotsTotal - freeSlots;

  return (
    <header className="bento-surface rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <AppLogo name={app.name} targetUrl={app.targetUrl} logoUrl={app.logoUrl} size={48} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {app.name}
              </h1>
              <StageDot stage={app.stage} />
            </div>
            <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
              {app.tagline}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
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
                    onClick={() => navigate(`/@${creator.handle}`)}
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                  >
                    <span>
                      {tr('por', 'by')} @{creator.handle}
                    </span>
                    <PodiumMedal rank={creator.weeklyRankBadge} size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
          <div className="text-left sm:text-right">
            <div className="font-mono tabular-nums text-xl font-semibold text-[var(--accent-primary)]">
              +{app.rewardPerTest} cr
            </div>
            <div className="font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
              {app.bonusReward > 0
                ? `${app.baseReward} base + ${app.bonusReward} ${tr('bono', 'bonus')}`
                : tr('recompensa base', 'base reward')}
            </div>
          </div>
        </div>
      </div>

      {/* Metrics & Slot Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-[var(--border-hairline)] items-center">
        <div>
          <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
            <span className="text-[var(--text-secondary)]">
              {tr('Cupos disponibles', 'Available slots')}
            </span>
            <span className="font-medium text-[var(--text-primary)]">
              {freeSlots}/{app.slotsTotal} {tr('libres', 'open')}
            </span>
          </div>
          <ProgressBar
            value={usedSlots}
            max={app.slotsTotal}
            height="sm"
            tone={freeSlots === 0 ? 'muted' : 'brand'}
          />
        </div>

        <div className="flex items-center gap-5 text-xs">
          <div>
            <span className="block text-[var(--text-muted)]">{tr('Valoración', 'Rating')}</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              {app.approvedReviewsCount > 0 ? app.avgRating.toFixed(2) : '—'}
            </span>
          </div>
          <div>
            <span className="block text-[var(--text-muted)]">{tr('Reseñas', 'Reviews')}</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)]">
              {app.approvedReviewsCount}
            </span>
          </div>
          <div>
            <span className="block text-[var(--text-muted)]">{tr('En curso', 'In progress')}</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)]">
              {app.slotsReserved}
            </span>
          </div>
        </div>

        {/* Contextual CTA */}
        <div className="flex flex-wrap items-center sm:justify-end gap-2">
          <button
            type="button"
            onClick={() => requestExternalOpen(app.targetUrl, app.name)}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-hairline)]/60 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {tr('Abrir enlace', 'Open link')}
          </button>

          {isOwnApp ? (
            <button
              type="button"
              onClick={() => navigate('/my-apps')}
              className="h-9 px-4 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
            >
              {tr('Gestionar campaña', 'Manage campaign')}
            </button>
          ) : existingSubmission ? (
            <button
              type="button"
              onClick={() => navigate('/my-tests')}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-[var(--accent-tint)] text-[var(--accent-primary)] hover:opacity-85 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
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
          ) : app.status === 'active' && freeSlots > 0 ? (
            <button
              type="button"
              onClick={onReserve}
              className="h-9 px-4 text-xs font-semibold rounded-lg btn-primary whitespace-nowrap cursor-pointer"
            >
              {tr('Reservar prueba (60m)', 'Reserve test (60m)')}
            </button>
          ) : (
            <span className="text-xs text-[var(--text-muted)] font-medium px-2">
              {app.status !== 'active'
                ? tr('Campaña inactiva', 'Inactive campaign')
                : tr('Sin cupos libres', 'No open slots')}
            </span>
          )}

          {!isOwnApp && (
            <button
              type="button"
              onClick={onToggleReport}
              title={tr('Reportar problema', 'Report issue')}
              aria-label={tr('Reportar app', 'Report app')}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--status-danger)] active:scale-[0.96] transition-all cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
