import React from 'react';
import {Star} from 'lucide-react';
import {CATEGORY_EMOJI} from '../../utils/categories';
import type {RankedAppRow} from '../../utils/rankings';
import {useApp} from '../../context/AppContext';
import {translateCategory} from '../../i18n';
import {AppLogo} from '../../components/common/AppLogo';
import {PodiumMedal} from '../../components/ui/PodiumMedal';

interface AppsLeaderboardCardProps {
  title: string;
  subtitle: string;
  rows: RankedAppRow[];
  mode: 'weekly' | 'historical';
}

export const AppsLeaderboardCard: React.FC<AppsLeaderboardCardProps> = ({
  title,
  subtitle,
  rows,
  mode,
}) => {
  const {navigate, lang, tr} = useApp();

  return (
    <section className="bento-surface rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
        <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">{title}</h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
      </div>

      {rows.length === 0 ? (
        <div className="p-6 text-xs text-[var(--text-secondary)]">
          {mode === 'historical'
            ? tr(
                'Se requieren al menos 3 reseñas aprobadas para entrar al ranking bayesiano.',
                'At least 3 approved reviews are required to enter the weighted ranking.'
              )
            : tr(
                'Todavía no hay apps con pruebas aprobadas en los últimos 7 días.',
                'No apps with approved tests over the last 7 days yet.'
              )}
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)]">
          {rows.slice(0, 10).map((row) => {
            return (
              <button
                key={row.app.id}
                type="button"
                onClick={() => navigate(`/app/${row.app.slug}`)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 inline-flex items-center justify-center font-mono tabular-nums text-sm shrink-0">
                    {row.rank <= 3 ? (
                      <PodiumMedal rank={row.rank} size={20} />
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">#{row.rank}</span>
                    )}
                  </span>
                  <AppLogo
                    name={row.app.name}
                    targetUrl={row.app.targetUrl}
                    logoUrl={row.app.logoUrl}
                    size={32}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {row.app.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {CATEGORY_EMOJI[row.app.category]} {translateCategory(row.app.category, lang)}
                      {row.creator ? ` · @${row.creator.handle}` : ''}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono tabular-nums">
                  {mode === 'weekly' ? (
                    <>
                      <div className="text-sm font-semibold text-[var(--accent-primary)]">
                        {row.approvedCount} {tr('pruebas', 'tests')}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] inline-flex items-center justify-end gap-1">
                        <Star className="w-3 h-3" />
                        {row.rawAverage.toFixed(2)}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-sm font-semibold text-[var(--text-primary)] inline-flex items-center justify-end gap-1">
                        <Star className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        {row.weightedScore.toFixed(2)}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {row.approvedCount} {tr('res.', 'rev.')} · raw {row.rawAverage.toFixed(1)}
                      </div>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
