import React, {useMemo, useState} from 'react';
import {Clock} from 'lucide-react';
import {
  computeHistoricalTopApps,
  computeHistoricalTopTesters,
  computeWeeklyMostTestedApps,
  computeWeeklyTopTesters,
} from '../../utils/rankings';
import {formatCountdownMs, getNextMondayUtc} from '../../utils/timers';
import {useApp} from '../../context/AppContext';
import {useSlidingIndicator} from '../../hooks/useSlidingIndicator';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {LeaderboardChestsBanner} from './LeaderboardChestsBanner';
import {TestersLeaderboardCard} from './TestersLeaderboardCard';
import {AppsLeaderboardCard} from './AppsLeaderboardCard';

export const RankingsPage: React.FC = () => {
  const {store, lang, tr} = useApp();
  const [scope, setScope] = useState<'weekly' | 'historical'>('weekly');
  const {containerRef, setItemRef, indicator} = useSlidingIndicator<HTMLDivElement>(scope, {
    deps: [lang],
  });

  const weeklyTesters = useMemo(
    () => computeWeeklyTopTesters(store.profiles, store.submissions),
    [store.profiles, store.submissions]
  );

  const historicalTesters = useMemo(
    () => computeHistoricalTopTesters(store.profiles, store.submissions),
    [store.profiles, store.submissions]
  );

  const weeklyApps = useMemo(
    () => computeWeeklyMostTestedApps(store.apps, store.profiles, store.submissions),
    [store.apps, store.profiles, store.submissions]
  );

  const historicalApps = useMemo(
    () => computeHistoricalTopApps(store.apps, store.profiles, store.submissions),
    [store.apps, store.profiles, store.submissions]
  );

  const nextResetMs = getNextMondayUtc().getTime() - Date.now();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {tr('Rankings y Liga Semanal', 'Rankings & Weekly League')}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center flex-wrap gap-1">
              <span>{tr('Top 3 testers reciben medalla', 'Top 3 testers earn a')}</span>
              <span className="inline-flex items-center gap-0.5 mx-0.5">
                <PodiumMedal rank={1} size={16} />
                <PodiumMedal rank={2} size={16} />
                <PodiumMedal rank={3} size={16} />
              </span>
              <span>
                {tr('visible junto a su @handle.', 'medal next to their @handle.')}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-xs text-[var(--text-muted)]">
              <Clock className="w-3.5 h-3.5" />
              {tr('Cierre semanal en', 'Weekly reset in')} {formatCountdownMs(nextResetMs)}
            </span>
          </p>
        </div>

        <div
          ref={containerRef}
          role="tablist"
          aria-label={tr('Periodo del ranking', 'Ranking scope')}
          className="relative inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] self-start"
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
            ref={setItemRef('weekly')}
            type="button"
            role="tab"
            aria-selected={scope === 'weekly'}
            onClick={() => setScope('weekly')}
            className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'weekly'
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tr('Liga Semanal', 'Weekly League')}
          </button>
          <button
            ref={setItemRef('historical')}
            type="button"
            role="tab"
            aria-selected={scope === 'historical'}
            onClick={() => setScope('historical')}
            className={`relative z-10 h-8 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'historical'
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tr('Histórico', 'All-time')}
          </button>
        </div>
      </div>

      <LeaderboardChestsBanner />

      <div
        key={scope}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start animate-tab-enter"
      >
        <TestersLeaderboardCard
          title={
            scope === 'weekly'
              ? tr('Top Testers de la semana', 'Top Testers this week')
              : tr('Top Testers históricos', 'All-time Top Testers')
          }
          subtitle={
            scope === 'weekly'
              ? tr(
                  '10 pts por prueba aprobada + 3 pts por voto Útil esta semana',
                  '10 pts per approved test + 3 pts per Helpful vote this week'
                )
              : tr(
                  '10 pts por prueba aprobada + 4 pts por voto Útil acumulados',
                  '10 pts per approved test + 4 pts per Helpful vote all-time'
                )
          }
          rows={scope === 'weekly' ? weeklyTesters : historicalTesters}
        />

        <AppsLeaderboardCard
          title={
            scope === 'weekly'
              ? tr('Apps más probadas (7 días)', 'Most tested apps (7 days)')
              : tr('Apps mejor valoradas (histórico)', 'Highest rated apps (all-time)')
          }
          subtitle={
            scope === 'weekly'
              ? tr(
                  'Ordenadas por volumen de pruebas aprobadas en la última semana',
                  'Ranked by approved test volume over the last 7 days'
                )
              : tr(
                  'Promedio ponderado bayesiano (mínimo 3 reseñas verificadas)',
                  'Bayesian weighted average (minimum 3 verified reviews)'
                )
          }
          rows={scope === 'weekly' ? weeklyApps : historicalApps}
          mode={scope}
        />
      </div>
    </div>
  );
};
