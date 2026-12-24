import React, {useState} from 'react';
import {Star} from 'lucide-react';
import type {AppCampaign, CreditLedgerEntry, TestSubmission} from '../../types';
import {CATEGORY_EMOJI} from '../../utils/categories';
import {formatRelativeDate} from '../../utils/timers';
import {translateCategory} from '../../i18n';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {AppLogo} from '../../components/common/AppLogo';
import {StageDot} from '../../components/ui/StageDot';
import {CreditLedgerTable} from '../reviews/CreditLedgerTable';

interface ProfileActivityListsProps {
  publishedApps: AppCampaign[];
  approvedReviews: TestSubmission[];
  ledgerEntries: CreditLedgerEntry[];
  isOwnProfile: boolean;
}

export const ProfileActivityLists: React.FC<ProfileActivityListsProps> = ({
  publishedApps,
  approvedReviews,
  ledgerEntries,
  isOwnProfile,
}) => {
  const {store, navigate, lang, tr} = useApp();
  const [tab, setTab] = useState<'apps' | 'reviews' | 'ledger'>('apps');
  const {containerRef, setItemRef, indicator} = useSlidingIndicator<HTMLDivElement>(tab, {
    deps: [lang, publishedApps.length, approvedReviews.length, ledgerEntries.length, isOwnProfile],
  });

  return (
    <section className="space-y-4">
      <div
        ref={containerRef}
        role="tablist"
        aria-label={tr('Actividad del perfil', 'Profile activity')}
        className="relative flex sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] max-w-full overflow-x-auto no-scrollbar"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 left-0 rounded-lg bg-[var(--bg-surface)] shadow-[0_1px_2px_rgba(9,9,11,0.06)] ring-1 ring-inset ring-[var(--border-hairline)]/60 ${
            indicator.animate
              ? 'transition-[transform,width,height,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
              : 'transition-opacity duration-150'
          }`}
          style={{
            width: indicator.width,
            height: indicator.height,
            transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
            opacity: indicator.visible ? 1 : 0,
          }}
        />
        <button
          ref={setItemRef('apps')}
          type="button"
          role="tab"
          aria-selected={tab === 'apps'}
          onClick={() => setTab('apps')}
          className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tab === 'apps'
              ? 'text-[var(--accent-primary)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {tr(`Apps publicadas (${publishedApps.length})`, `Published apps (${publishedApps.length})`)}
        </button>
        <button
          ref={setItemRef('reviews')}
          type="button"
          role="tab"
          aria-selected={tab === 'reviews'}
          onClick={() => setTab('reviews')}
          className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tab === 'reviews'
              ? 'text-[var(--accent-primary)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {tr(
            `Reseñas verificadas (${approvedReviews.length})`,
            `Verified reviews (${approvedReviews.length})`
          )}
        </button>
        {isOwnProfile && (
          <button
            ref={setItemRef('ledger')}
            type="button"
            role="tab"
            aria-selected={tab === 'ledger'}
            onClick={() => setTab('ledger')}
            className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'ledger'
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tr(`Movimientos (${ledgerEntries.length})`, `Ledger (${ledgerEntries.length})`)}
          </button>
        )}
      </div>

      <div key={tab} className="animate-tab-enter">
        {tab === 'apps' && (
          <div className="bento-surface rounded-2xl overflow-hidden">
            {publishedApps.length === 0 ? (
              <div className="p-6 text-xs text-[var(--text-secondary)]">
                {tr('Sin aplicaciones publicadas todavía.', 'No published apps yet.')}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {publishedApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => navigate(`/app/${app.slug}`)}
                    className="w-full p-4 sm:px-5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-subtle)]/45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AppLogo
                        name={app.name}
                        targetUrl={app.targetUrl}
                        logoUrl={app.logoUrl}
                        size={36}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
                            {app.name}
                          </span>
                          <StageDot stage={app.stage} />
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {CATEGORY_EMOJI[app.category]} {translateCategory(app.category, lang)} ·{' '}
                          {app.tagline}
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums text-xs shrink-0">
                      <div className="font-semibold text-[var(--accent-primary)]">
                        +{app.rewardPerTest} cr
                      </div>
                      <div className="text-[var(--text-muted)]">
                        {app.approvedReviewsCount > 0
                          ? `★ ${app.avgRating.toFixed(1)}`
                          : tr('Nueva', 'New')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'reviews' && (
          <div className="bento-surface rounded-2xl overflow-hidden">
            {approvedReviews.length === 0 ? (
              <div className="p-6 text-xs text-[var(--text-secondary)]">
                {tr('Todavía no tiene reseñas aprobadas.', 'No approved reviews yet.')}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {approvedReviews.map((sub) => {
                  const app = store.apps.find((a) => a.id === sub.appId);
                  return (
                    <div key={sub.id} className="p-4 sm:px-5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                        <button
                          type="button"
                          onClick={() => app && navigate(`/app/${app.slug}`)}
                          className="font-display font-bold tracking-tight text-[var(--text-primary)] hover:underline cursor-pointer text-left"
                        >
                          {app?.name ?? 'App'}
                        </button>
                        <span className="font-mono tabular-nums text-[var(--text-secondary)] inline-flex items-center gap-1 shrink-0">
                          <Star className="w-3 h-3 text-[var(--accent-primary)]" />
                          {sub.overallScore?.toFixed(2)} · {sub.helpfulVoterIds.length}{' '}
                          {tr('útil', 'helpful')} ·{' '}
                          {formatRelativeDate(sub.resolvedAt ?? sub.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {sub.firstImpression}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'ledger' && isOwnProfile && <CreditLedgerTable entries={ledgerEntries} />}
      </div>
    </section>
  );
};
